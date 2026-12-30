import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { FRAGMENT_SHADER, VERTEX_SHADER } from './smoke.shader';

/** Smoke has no sharp edges, so a small picture stretched by the browser looks the same. */
const MAX_BUFFER_SIDE = 560;

/**
 * The smoke of the landing intro. Plain CSS clouds are in the served page and show at once; the
 * moving WebGL smoke takes over when it can run. The parent's style sheet times the lifting with
 * an animation on this element, and the shader follows that animation's progress.
 */
@Component({
    selector: 'app-smoke',
    template: `
        <div class="clouds" [class.covered]="running()"></div>
        <canvas #canvas [class.running]="running()"></canvas>
    `,
    styleUrl: './smoke.component.scss',
    host: { 'aria-hidden': 'true' },
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SmokeComponent {
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    readonly running = signal(false);

    constructor() {
        const destroyRef = inject(DestroyRef);
        afterNextRender(() => {
            const stop = this.start(this.canvas().nativeElement);
            if (stop) {
                destroyRef.onDestroy(stop);
            }
        });
    }

    /** Starts drawing and returns how to stop it; null when the browser cannot run the shader. */
    private start(canvas: HTMLCanvasElement): (() => void) | null {
        const lifting = this.host.nativeElement.getAnimations?.()[0];
        const gl = lifting ? canvas.getContext('webgl', { antialias: false, depth: false }) : null;
        const program = gl && buildProgram(gl);
        if (!gl || !program) {
            return null;
        }

        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        // One triangle that covers the whole canvas.
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const corner = gl.getAttribLocation(program, 'corner');
        gl.enableVertexAttribArray(corner);
        gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
        const size = gl.getUniformLocation(program, 'size');
        const time = gl.getUniformLocation(program, 'time');
        const lift = gl.getUniformLocation(program, 'lift');

        let frame = 0;
        const draw = (now: number) => {
            const scale = Math.min(1, MAX_BUFFER_SIDE / Math.max(canvas.clientWidth, canvas.clientHeight, 1));
            const width = Math.max(1, Math.round(canvas.clientWidth * scale));
            const height = Math.max(1, Math.round(canvas.clientHeight * scale));
            if (canvas.width !== width || canvas.height !== height) {
                canvas.width = width;
                canvas.height = height;
                gl.viewport(0, 0, width, height);
            }
            gl.uniform2f(size, width, height);
            gl.uniform1f(time, now / 1000);
            gl.uniform1f(lift, lifting?.effect?.getComputedTiming().progress ?? 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            frame = requestAnimationFrame(draw);
        };
        draw(performance.now());
        this.running.set(true);
        canvas.addEventListener('webglcontextlost', () => {
            cancelAnimationFrame(frame);
            this.running.set(false);
        });

        return () => {
            cancelAnimationFrame(frame);
            gl.getExtension('WEBGL_lose_context')?.loseContext();
        };
    }
}

function buildProgram(gl: WebGLRenderingContext): WebGLProgram | null {
    const program = gl.createProgram();
    for (const [type, source] of [
        [gl.VERTEX_SHADER, VERTEX_SHADER],
        [gl.FRAGMENT_SHADER, FRAGMENT_SHADER]
    ] as const) {
        const shader = gl.createShader(type);
        if (!shader) {
            return null;
        }
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}
