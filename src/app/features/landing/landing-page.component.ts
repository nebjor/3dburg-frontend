import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, PLATFORM_ID, afterNextRender, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { PendingModelService } from '@core/quote/pending-model.service';
import { type ModelLoadState, ModelViewerComponent } from '@shared/model-viewer/model-viewer.component';
import { SmokeComponent } from './smoke/smoke.component';

/** When the smoke lifts on its own; the same moment as `--lift` in the style sheet. */
const LIFT_MS = 3000;
/** The smoke stays at least this long, so it reads as an intro and not as a flicker. */
const MIN_SMOKE_MS = 1200;

/** The intro plays once per page load, not on every return to the landing page. */
let introPlayed = false;

/**
 * One screen: smoke, then the model, then the three words, and one button that is usable from
 * the first moment. The style sheet holds the whole intro as one timeline that also runs without
 * JavaScript and lifts the smoke after {@link LIFT_MS}; a model that is ready earlier only moves
 * that timeline forward.
 */
@Component({
    selector: 'app-landing-page',
    imports: [ModelViewerComponent, SmokeComponent, TranslatePipe],
    templateUrl: './landing-page.component.html',
    styleUrl: './landing-page.component.scss',
    host: {
        '(document:dragover)': 'onDragOver($event)',
        '(document:dragleave)': 'onDragLeave($event)',
        '(document:drop)': 'onDrop($event)'
    },
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LandingPageComponent {
    private readonly router = inject(Router);
    private readonly pendingModel = inject(PendingModelService);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private liftTimer?: ReturnType<typeof setTimeout>;

    readonly reducedMotion =
        isPlatformBrowser(inject(PLATFORM_ID)) && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    readonly isDragging = signal(false);
    readonly modelShown = signal(false);
    readonly smokeGone = signal(false);

    constructor() {
        afterNextRender(() => {
            if (introPlayed || this.reducedMotion) {
                this.introAnimations().forEach((animation) => animation.finish());
                this.smokeGone.set(true);
            }
            introPlayed = true;
        });
        inject(DestroyRef).onDestroy(() => clearTimeout(this.liftTimer));
    }

    onModelLoadStateChange(state: ModelLoadState) {
        this.modelShown.set(state === 'loaded');
        if (state === 'loaded' || state === 'error') {
            this.liftSmoke();
        }
    }

    onFileInputChange(event: Event) {
        this.upload((event.target as HTMLInputElement).files?.item(0));
    }

    onDragOver(event: DragEvent) {
        // Without this the browser opens the dropped file instead of handing it over.
        event.preventDefault();
        this.isDragging.set(true);
    }

    onDragLeave(event: DragEvent) {
        // Set while the pointer only moves between elements; null when it leaves the window.
        if (!event.relatedTarget) {
            this.isDragging.set(false);
        }
    }

    onDrop(event: DragEvent) {
        event.preventDefault();
        this.isDragging.set(false);
        this.upload(event.dataTransfer?.files?.item(0));
    }

    /** The upload page checks the file type and shows its own message for a wrong one. */
    private upload(file: File | null | undefined) {
        if (file) {
            this.pendingModel.put(file);
            void this.router.navigateByUrl('/upload');
        }
    }

    /** Moves the timeline to the moment the smoke lifts, unless it has already got there. */
    private liftSmoke() {
        const animations = this.introAnimations();
        const elapsed = Number(animations[0]?.currentTime ?? LIFT_MS);
        if (elapsed < MIN_SMOKE_MS) {
            this.liftTimer = setTimeout(() => this.liftSmoke(), MIN_SMOKE_MS - elapsed);
        } else if (elapsed < LIFT_MS) {
            animations.forEach((animation) => (animation.currentTime = LIFT_MS));
        }
    }

    private introAnimations(): Animation[] {
        const elements = this.host.nativeElement.querySelectorAll('.intro');
        return [...elements].flatMap((element) => element.getAnimations?.() ?? []);
    }
}
