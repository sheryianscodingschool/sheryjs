import { Uniforms } from '../../../types';
import { addBinding, createDebug, getEffectOptions } from '../helpers/debugUI';

// Store effect change callbacks by uniforms reference
const effectCallbacks = new WeakMap<Uniforms, (effect: string) => void>();

/**
 * Setup effect selector for an element - works like scaleMode
 * Assumes __uEffect uniform already exists in uniforms (set by UniformsBuilder)
 */
export default function effectSelector(
    uniforms: Uniforms,
    currentEffect: string,
    onEffectChange: (effect: string) => void
) {
    // Store callback for this uniforms object
    effectCallbacks.set(uniforms, onEffectChange);
    
    // The __uEffect uniform should already exist from UniformsBuilder
    if (!uniforms.__uEffect) {
        console.warn('effectSelector: __uEffect uniform not found, this should not happen');
        return;
    }

    // Tab index 0 corresponds to 'Controls'
    createDebug(0, (page) => {
        const effectUniform = uniforms.__uEffect;
        if (!effectUniform) return;
        
        const handle = addBinding(page, uniforms, effectUniform, { 
            options: getEffectOptions(), 
            label: 'Effect' 
        });
        
        // Listen for changes and call the callback
        handle?.on?.('change', (ev: { value: string }) => {
            const callback = effectCallbacks.get(uniforms);
            callback?.(ev.value);
        });
    });
}
