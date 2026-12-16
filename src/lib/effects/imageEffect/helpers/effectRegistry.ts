// Effect Registry - imports all effect shaders at build time for runtime switching
// Each effect can have fragment.glsl, vertex.glsl, uniforms, and debug controls

import * as THREE from 'three';

// Import effect shaders as strings (resolved at build time)
import rippleFragment from '../shaders/effects/ripple/fragment.glsl';
import flagVertex from '../shaders/effects/flag/vertex.glsl';

// Types for effect controls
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
    // Could add more metadata here if needed
}

export interface EffectDefinition {
    fragment: string;
    vertex: string;
    uniforms: Record<string, EffectUniform>;
    controls: EffectControl[];
}


const defaultFragmentEffect = 'void effectModifier(inout vec2 uv, inout vec2 uvNext) {}';
const defaultVertexEffect = 'void effectModifier(inout vec2 uv, inout vec2 uvNext, inout vec3 pos) {}';



// ============================================
// EFFECT DEFINITIONS
// ============================================

const defaultEffectDef: EffectDefinition = {
    fragment: defaultFragmentEffect,
    vertex: defaultVertexEffect,
    uniforms: {},
    controls: [],
};

const rippleEffectDef: EffectDefinition = {
    fragment: rippleFragment,
    vertex: defaultVertexEffect,
    uniforms: {
        uRippleStrength: { value: 0.03 },
        uRippleFrequency: { value: 10.0 },
        uRippleSpeed: { value: 5.0 },
    },
    controls: [
        { uniform: 'uRippleStrength', label: 'Strength', type: 'slider', min: 0, max: 0.2, step: 0.001 },
        { uniform: 'uRippleFrequency', label: 'Frequency', type: 'slider', min: 1, max: 50, step: 0.1 },
        { uniform: 'uRippleSpeed', label: 'Speed', type: 'slider', min: 0, max: 20, step: 0.1 },
    ],
};

const flagEffectDef: EffectDefinition = {
    fragment: defaultFragmentEffect,
    vertex: flagVertex,
    uniforms: {
        uFlagAmplitude: { value: 0.1 },
        uFlagFrequency: { value: 4.0 },
        uFlagSpeed: { value: 2.0 },
    },
    controls: [
        { uniform: 'uFlagAmplitude', label: 'Amplitude', type: 'slider', min: 0, max: 0.5, step: 0.01 },
        { uniform: 'uFlagFrequency', label: 'Frequency', type: 'slider', min: 1, max: 20, step: 0.1 },
        { uniform: 'uFlagSpeed', label: 'Speed', type: 'slider', min: 0, max: 10, step: 0.1 },
    ],
};

// Registry of all available effects
const effectRegistry: Record<string, EffectDefinition> = {
    default: defaultEffectDef,
    ripple: rippleEffectDef,
    flag: flagEffectDef,
};

/**
 * Get list of all available effect names
 */
export function getAvailableEffects(): string[] {
    return Object.keys(effectRegistry);
}

/**
 * Get effect definition by name. Falls back to 'default' if not found.
 */
export function getEffect(name: string): EffectDefinition {
    return effectRegistry[name] || effectRegistry['default'];
}

/**
 * Register a new effect at runtime (for extensibility)
 */
export function registerEffect(name: string, definition: Partial<EffectDefinition>) {
    effectRegistry[name] = {
        fragment: definition.fragment || defaultFragmentEffect,
        vertex: definition.vertex || defaultVertexEffect,
        uniforms: definition.uniforms || {},
        controls: definition.controls || [],
    };
}

/**
 * Create uniform objects for an effect (clones default values)
 */
export function createEffectUniforms(effectName: string): Record<string, { value: any }> {
    const effect = getEffect(effectName);
    const uniforms: Record<string, { value: any }> = {};

    for (const [key, def] of Object.entries(effect.uniforms)) {
        // Clone values to avoid sharing state between instances
        let value = def.value;
        if (value instanceof THREE.Vector2) {
            value = value.clone();
        } else if (value instanceof THREE.Vector3) {
            value = value.clone();
        } else if (value instanceof THREE.Color) {
            value = value.clone();
        }
        uniforms[key] = { value };
    }

    return uniforms;
}

export default effectRegistry;
