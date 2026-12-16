// Effect registry: every image effect, its shaders, uniforms and debug controls.
// Effects are picked by name with `imageEffect(sel, { style: 'liquid' })` and can be
// switched at runtime from the debug panel. Add your own with `registerEffect()`.

import * as THREE from 'three';

import rippleFragment from '../shaders/effects/ripple/fragment.glsl';
import flagVertex from '../shaders/effects/flag/vertex.glsl';
import liquidFragment from '../shaders/effects/liquid/fragment.glsl';
import distortionFragment from '../shaders/effects/distortion/fragment.glsl';
import waveVertex from '../shaders/effects/wave/vertex.glsl';
import windVertex from '../shaders/effects/wind/vertex.glsl';
import windFragment from '../shaders/effects/wind/fragment.glsl';
import wobbleFragment from '../shaders/effects/wobble/fragment.glsl';
import perlinFragment from '../shaders/effects/perlin/fragment.glsl';
import cyberVertex from '../shaders/effects/cyber/vertex.glsl';
import cyberFragment from '../shaders/effects/cyber/fragment.glsl';

export type ControlType = 'slider' | 'checkbox' | 'color' | 'select' | 'vec2' | 'vec3';

export interface EffectControl {
    uniform: string;           // Name of the uniform to bind
    label: string;             // Display label
    type: ControlType;         // Control type
    min?: number;              // For sliders
    max?: number;              // For sliders
    step?: number;             // For sliders
    options?: Record<string, number>; // For select dropdowns
}

export interface EffectUniform {
    value: any;
}

export interface EffectDefinition {
    /** GLSL defining `void effectModifier(inout vec2 uv, inout vec2 uvNext)`; may also `#define EFFECT_COLOR` and define `void effectColor(inout vec4 color, vec2 uv)`. */
    fragment: string;
    /** GLSL defining `void effectModifier(inout vec2 uv, inout vec2 uvNext, inout vec3 pos)`. Raise `pos.z` (in element heights) to lift the surface. */
    vertex: string;
    uniforms: Record<string, EffectUniform>;
    controls: EffectControl[];
    /** Plane subdivisions per side. Vertex effects need more. Default 16. */
    segments?: number;
}

export const defaultFragmentEffect = 'void effectModifier(inout vec2 uv, inout vec2 uvNext) {}';
export const defaultVertexEffect = 'void effectModifier(inout vec2 uv, inout vec2 uvNext, inout vec3 pos) {}';

const slider = (uniform: string, label: string, min: number, max: number, step = 0.01): EffectControl =>
    ({ uniform, label, type: 'slider', min, max, step });
const check = (uniform: string, label: string): EffectControl => ({ uniform, label, type: 'checkbox' });
const color = (uniform: string, label: string): EffectControl => ({ uniform, label, type: 'color' });
const select = (uniform: string, label: string, options: Record<string, number>): EffectControl =>
    ({ uniform, label, type: 'select', options });

const BLEND_MODES: Record<string, number> = {
    'Add': 1,
    'Subtract': 2,
    'Multiply': 3,
    'Divide': 4,
    'Screen': 5,
    'Overlay': 6,
    'Soft Light': 7,
    'Hard Light': 8,
    'Normal': 9,
    'Square Root': 10,
    'Color Dodge': 11,
    'Color Burn': 12,
    'Difference': 13,
    'Darken Only': 14,
    'Lighten Only': 15,
    'Linear Light': 16,
    'Color (Hue)': 17,
    'Color (Saturation)': 18,
    'Luminosity': 19,
    'Multiply (2x)': 20,
    'Multiply (4x)': 21,
    'Multiply (10x)': 22,
    'Divide (Reverse)': 23,
    'Divide (Forward)': 24,
    'Subtract (Darker)': 25,
    'Subtract (Lighter)': 26,
    'Exclusion': 27,
    'Pin Light': 28,
    'Hard Mix': 29,
    'Default': 30,
    'Vivid Light': 31,
    'Linear Burn': 32,
    'Linear Dodge': 33,
    'Overlay (Soft)': 34,
    'Sine Wave': 35,
    'Power': 36,
    'Logarithm': 37,
    'Reflect': 38,
    'Pinch': 39,
    'Swirl': 40,
    'Linear Light (2x)': 41,
    'Linear Light (4x)': 42,
    'Linear Light (6x)': 43,
    'Linear Light (8x)': 44,
    'Linear Light (10x)': 45,
    'Vivid Light (2x)': 46,
    'Vivid Light (4x)': 47,
    'Vivid Light (6x)': 48,
    'Vivid Light (8x)': 49,
    'Vivid Light (10x)': 50
};

const TRIG = { Sin: 0, Cos: 1, Tan: 2, Atan: 3 };

// ============================================
// EFFECT DEFINITIONS
// ============================================

const effectRegistry: Record<string, EffectDefinition> = {
    default: {
        fragment: defaultFragmentEffect,
        vertex: defaultVertexEffect,
        uniforms: {},
        controls: [],
    },

    liquid: {
        fragment: liquidFragment,
        vertex: defaultVertexEffect,
        uniforms: {
            uLiquidSpeed: { value: 2 },
            uLiquidWobble: { value: 0.7 },
        },
        controls: [
            slider('uLiquidSpeed', 'Speed', 0, 30, 0.001),
            slider('uLiquidWobble', 'Wobbliness', -1, 1, 0.001),
        ],
    },

    distortion: {
        fragment: distortionFragment,
        vertex: defaultVertexEffect,
        uniforms: {
            uDistortion: { value: true },
            uDistMode: { value: 22 },
            uDistBlender: { value: 0 },
            uDistMouseMode: { value: 0 },
            uDistModeA: { value: 1 },
            uDistModeN: { value: 0 },
            uDistResolution: { value: 100 },
            uDistSpeed: { value: 1 },
            uDistFrequency: { value: 50 },
            uDistAngle: { value: 28.65 },
            uDistWaveFactor: { value: 1.4 },
            uDistColor: { value: new THREE.Color(0.33, 0.66, 1) },
            uDistPixelStrength: { value: 3 },
            uDistQuality: { value: 5 },
            uDistContrast: { value: 1 },
            uDistBrightness: { value: 1 },
            uDistColorExposer: { value: 0.182 },
            uDistStrength: { value: 0.2 },
            uDistExposer: { value: 0.08 },
        },
        controls: [
            check('uDistortion', 'Distort Image'),
            select('uDistMode', 'Blend Mode', BLEND_MODES),
            select('uDistBlender', 'Blend With', { Color: 0, UV: 1 }),
            color('uDistColor', 'Blend Color'),
            select('uDistMouseMode', 'Mouse Mode', { Off: 0, M1: 1, M2: 2, M3: 3 }),
            select('uDistModeA', 'Style Mode A', TRIG),
            select('uDistModeN', 'Style Mode N', TRIG),
            slider('uDistSpeed', 'Speed', 0, 10),
            slider('uDistFrequency', 'Frequency', 0, 200, 0.1),
            slider('uDistResolution', 'Resolution', 1, 300, 0.1),
            slider('uDistPixelStrength', 'Pixel Strength', -20, 50, 0.1),
            slider('uDistAngle', 'Angle', 0, 360, 0.1),
            slider('uDistWaveFactor', 'Wave Factor', -3, 3),
            slider('uDistQuality', 'Quality', 0, 10),
            slider('uDistStrength', 'Viscosity Strength', -5, 5),
            slider('uDistContrast', 'Contrast', -5, 5),
            slider('uDistBrightness', 'Brightness', -1, 5),
            slider('uDistColorExposer', 'Color Exposer', -5, 5),
            slider('uDistExposer', 'Exposer', -1, 1, 0.001),
        ],
    },

    wave: {
        fragment: defaultFragmentEffect,
        vertex: waveVertex,
        segments: 32,
        uniforms: {
            uWaveFrequencyX: { value: 12 },
            uWaveFrequencyY: { value: 12 },
            uWaveAmplitude: { value: 0.02 },
            uWaveSpeed: { value: 1 },
        },
        controls: [
            slider('uWaveFrequencyX', 'Frequency X', 0, 50),
            slider('uWaveFrequencyY', 'Frequency Y', 0, 50),
            slider('uWaveAmplitude', 'Amplitude', 0, 0.2, 0.001),
            slider('uWaveSpeed', 'Speed', 0, 10),
        ],
    },

    wind: {
        fragment: windFragment,
        vertex: windVertex,
        segments: 32,
        uniforms: {
            uWindFrequency: { value: 3.5 },
            uWindAmplitude: { value: 1.5 },
            uWindSpeed: { value: 0.6 },
            uWindColor: { value: false },
            uWindColorDepth: { value: 1 },
        },
        controls: [
            slider('uWindSpeed', 'Speed', 0, 5),
            slider('uWindAmplitude', 'Amplitude', 0, 5),
            slider('uWindFrequency', 'Frequency', 0, 20),
            check('uWindColor', 'Color Depth'),
            slider('uWindColorDepth', 'Color Depth Factor', 0, 1, 0.001),
        ],
    },

    wobble: {
        fragment: wobbleFragment,
        vertex: defaultVertexEffect,
        uniforms: {
            uWobbleSpeed: { value: 2 },
            uWobbleAmount: { value: 0.7 },
        },
        controls: [
            slider('uWobbleSpeed', 'Speed', 0, 30, 0.001),
            slider('uWobbleAmount', 'Wobbliness', -1, 1, 0.001),
        ],
    },

    perlin: {
        fragment: perlinFragment,
        vertex: defaultVertexEffect,
        uniforms: {
            uPerlinDetail: { value: 7.44 },
            uPerlinDistortion: { value: 2.98 },
            uPerlinScale: { value: 36.36 },
            uPerlinSpeed: { value: 0.79 },
        },
        controls: [
            slider('uPerlinSpeed', 'Speed', 0, 1),
            slider('uPerlinScale', 'Scale', 0, 100),
            slider('uPerlinDistortion', 'Distortion Amount', 0, 10),
            slider('uPerlinDetail', 'Noise Detail', 0, 100),
        ],
    },

    cyber: {
        fragment: cyberFragment,
        vertex: cyberVertex,
        segments: 64,
        uniforms: {
            uCyberPattern: { value: 5.58 },
            uCyberDensity: { value: 1 },
            uCyberScale: { value: 15 },
            uCyberClustering: { value: 5 },
            uCyberGapping: { value: 0.63 },
            uCyberSmoothness: { value: 1.44 },
            uCyberStyling: { value: 0.82 },
            uCyberBump: { value: 0.04 },
            uCyberShowBump: { value: true },
            uCyberShowColor: { value: true },
            uCyberColor: { value: new THREE.Color(0.8, 0.8, 0.8) },
            uCyberInvert: { value: false },
            uCyberBlender: { value: 0 },
        },
        controls: [
            check('uCyberShowBump', 'Show Bump'),
            check('uCyberShowColor', 'Show Color'),
            check('uCyberInvert', 'Invert'),
            select('uCyberBlender', 'Blend With', { Color: 0, UV: 1 }),
            color('uCyberColor', 'Color'),
            slider('uCyberBump', 'Bump Height', 0, 0.3, 0.001),
            slider('uCyberScale', 'Scale', 0, 50),
            slider('uCyberPattern', 'Pattern', 0, 20),
            slider('uCyberDensity', 'Density', 0, 1),
            slider('uCyberClustering', 'Clustering', 0, 20),
            slider('uCyberGapping', 'Gapping', 0, 2),
            slider('uCyberSmoothness', 'Smoothness', 0, 5),
            slider('uCyberStyling', 'Styling', 0, 2),
        ],
    },

    ripple: {
        fragment: rippleFragment,
        vertex: defaultVertexEffect,
        uniforms: {
            uRippleStrength: { value: 0.03 },
            uRippleFrequency: { value: 10.0 },
            uRippleSpeed: { value: 5.0 },
        },
        controls: [
            slider('uRippleStrength', 'Strength', 0, 0.2, 0.001),
            slider('uRippleFrequency', 'Frequency', 1, 50, 0.1),
            slider('uRippleSpeed', 'Speed', 0, 20, 0.1),
        ],
    },

    flag: {
        fragment: defaultFragmentEffect,
        vertex: flagVertex,
        segments: 32,
        uniforms: {
            uFlagAmplitude: { value: 0.1 },
            uFlagFrequency: { value: 4.0 },
            uFlagSpeed: { value: 2.0 },
        },
        controls: [
            slider('uFlagAmplitude', 'Amplitude', 0, 0.5),
            slider('uFlagFrequency', 'Frequency', 1, 20, 0.1),
            slider('uFlagSpeed', 'Speed', 0, 10, 0.1),
        ],
    },
};

/** sheryjs v1 `style` numbers mapped to effect names. */
export const V1_STYLES: Record<number, string> = {
    1: 'liquid',
    2: 'distortion',
    3: 'wave',
    4: 'wind',
    5: 'wobble',
    6: 'perlin',
    7: 'cyber',
};

/**
 * Turns a `style` option (name or v1 number) into a registered effect name,
 * warning and falling back to 'default' when it is unknown.
 */
export function resolveEffectName(style: string | number | undefined): string {
    if (style === undefined || style === null || style === '') return 'default';
    const name = typeof style === 'number' ? V1_STYLES[style] : (V1_STYLES[Number(style)] ?? String(style));
    if (name && effectRegistry[name]) return name;
    console.warn(`[Shery] imageEffect: unknown style "${style}". Available: ${getAvailableEffects().join(', ')}. Using "default".`);
    return 'default';
}

/** Names of all registered effects. */
export function getAvailableEffects(): string[] {
    return Object.keys(effectRegistry);
}

/** Effect definition by name, falling back to 'default'. */
export function getEffect(name: string): EffectDefinition {
    return effectRegistry[name] || effectRegistry['default'];
}

/** Adds (or replaces) an effect. Call before `imageEffect()` so it shows up in the debug panel. */
export function registerEffect(name: string, definition: Partial<EffectDefinition>) {
    effectRegistry[name] = {
        fragment: definition.fragment || defaultFragmentEffect,
        vertex: definition.vertex || defaultVertexEffect,
        uniforms: definition.uniforms || {},
        controls: definition.controls || [],
        segments: definition.segments,
    };
}

/** Fresh uniform objects for an effect (values cloned so instances never share state). */
export function createEffectUniforms(effectName: string): Record<string, { value: any }> {
    const effect = getEffect(effectName);
    const uniforms: Record<string, { value: any }> = {};
    for (const [key, def] of Object.entries(effect.uniforms)) {
        const v = def.value;
        uniforms[key] = { value: v && typeof v.clone === 'function' ? v.clone() : v };
    }
    return uniforms;
}

export default effectRegistry;
