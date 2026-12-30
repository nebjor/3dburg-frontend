export const VERTEX_SHADER = `
attribute vec2 corner;
void main() {
    gl_Position = vec4(corner, 0.0, 1.0);
}`;

/**
 * Rising smoke: layered noise that is bent by itself twice, which gives the curls. The slope of
 * the density towards the light stands in for real lighting. `lift` runs from 0 (dense) to 1
 * (gone) and opens the cloud from the middle, where the model stands.
 */
export const FRAGMENT_SHADER = `
precision highp float;
uniform vec2 size;
uniform float time;
uniform float lift;

const vec3 SHADE = vec3(0.043, 0.094, 0.141);
const vec3 BODY = vec3(0.290, 0.440, 0.450);
const vec3 LIGHT = vec3(0.860, 0.930, 0.915);

// Whole numbers only, so every graphics card gets the same value for a shared corner. The usual
// fract() one-liners round differently per card and leave visible seams between the cells.
float wrap(float x) {
    return x - 289.0 * floor((x + 0.5) / 289.0);
}

float shuffle(float x) {
    return wrap((34.0 * x + 1.0) * x);
}

float hash(vec2 cell) {
    return shuffle(wrap(shuffle(wrap(cell.x)) + wrap(cell.y))) / 288.0;
}

float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(
        mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
        mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x),
        f.y
    );
}

// Coarse layers only: they carry the slow billowing and never fold the smoke into hard edges.
float billow(vec2 p) {
    return 0.6 * noise(p) + 0.28 * noise(p * 2.03 + 11.7) + 0.12 * noise(p * 4.01 + 3.1);
}

float layers(vec2 p) {
    float sum = 0.0;
    float weight = 0.5;
    for (int i = 0; i < 6; i++) {
        sum += weight * noise(p);
        p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
        weight *= 0.48;
    }
    return sum;
}

void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * size) / max(size.x, size.y) * 2.0;
    float t = time * 0.22;
    vec2 p = uv * 1.5 - vec2(0.0, t * 0.9) - uv * lift * 0.45;

    vec2 q = vec2(billow(p * 1.1 + t * 0.5), billow(p * 1.1 + vec2(5.2, 1.3) - t * 0.4));
    vec2 r = vec2(billow(p + 1.5 * q + vec2(1.7, 9.2)), billow(p + 1.5 * q + vec2(8.3, 2.8) + t * 0.5));
    vec2 bent = p * 1.25 + 1.35 * r;
    float density = layers(bent);
    float towardsLight = layers(bent + vec2(-0.16, 0.24));

    float lit = smoothstep(-0.16, 0.22, density - towardsLight);
    float thick = smoothstep(0.18, 0.74, density);
    vec3 colour = mix(SHADE, BODY, smoothstep(0.0, 0.75, thick + (q.x - 0.5) * 0.5));
    colour = mix(colour, LIGHT, lit * thick * 0.8);

    float open = lift * 2.1 - length(uv) * 0.75;
    float alpha = 1.0 - smoothstep(density - 0.4, density + 0.4, open);
    alpha *= mix(1.0, thick, clamp(lift * 3.0, 0.0, 1.0));
    gl_FragColor = vec4(colour * alpha, alpha);
}`;
