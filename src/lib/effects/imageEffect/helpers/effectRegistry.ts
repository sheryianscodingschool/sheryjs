// Effect Registry - imports all effect shaders at build time for runtime switching
// Each effect can have a fragment.glsl and/or vertex.glsl

// Import effect shaders as strings (resolved at build time)
import rippleFragment from '../shaders/effects/ripple/fragment.glsl';
import defaultEffect from '../shaders/effects/default.glsl';

export interface EffectShaders {
    fragment: string;
    vertex: string;
}

// Default no-op effect code
const defaultVertexEffect = `
void effectModifier(inout vec2 uv, inout vec2 uvNext) {}
`;

const defaultFragmentEffect = defaultEffect;

// Registry of all available effects
const effectRegistry: Record<string, EffectShaders> = {
    default: {
        fragment: defaultFragmentEffect,
        vertex: defaultVertexEffect,
    },
    ripple: {
        fragment: rippleFragment,
        vertex: defaultVertexEffect, // ripple only modifies fragment
    },
};

/**
 * Get list of all available effect names
 */
export function getAvailableEffects(): string[] {
    return Object.keys(effectRegistry);
}

/**
 * Get effect shaders by name. Falls back to 'default' if not found.
 */
export function getEffect(name: string): EffectShaders {
    return effectRegistry[name] || effectRegistry['default'];
}

/**
 * Register a new effect at runtime (for extensibility)
 */
export function registerEffect(name: string, shaders: Partial<EffectShaders>) {
    effectRegistry[name] = {
        fragment: shaders.fragment || defaultFragmentEffect,
        vertex: shaders.vertex || defaultVertexEffect,
    };
}

export default effectRegistry;
