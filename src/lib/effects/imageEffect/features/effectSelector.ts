import { Uniforms } from '../../../types';
import { addBinding, createDebug, getEffectOptions, createDebugGroup } from '../helpers/debugUI';
import { getEffect, createEffectUniforms, EffectControl } from '../helpers/effectRegistry';
import { FolderApi } from 'tweakpane';

// Store effect change callbacks by uniforms reference
const effectCallbacks = new WeakMap<Uniforms, (effect: string) => void>();

// Store effect controls folder for each uniforms set (to rebuild on effect change)
const effectControlsFolders = new WeakMap<Uniforms, FolderApi>();

// Store current effect uniforms keys to remove on switch
const currentEffectUniformKeys = new WeakMap<Uniforms, string[]>();

/**
 * Add effect-specific uniforms to the uniforms object
 */
export function applyEffectUniforms(uniforms: Uniforms, effectName: string): string[] {
    // Remove old effect uniforms
    const oldKeys = currentEffectUniformKeys.get(uniforms) || [];
    for (const key of oldKeys) {
        delete uniforms[key];
    }
    
    // Add new effect uniforms
    const effectUniforms = createEffectUniforms(effectName);
    const newKeys = Object.keys(effectUniforms);
    Object.assign(uniforms, effectUniforms);
    
    // Track the new keys
    currentEffectUniformKeys.set(uniforms, newKeys);
    
    return newKeys;
}

/**
 * Build controls for an effect in the given folder
 */
function buildEffectControls(folder: FolderApi, uniforms: Uniforms, controls: EffectControl[]) {
    for (const ctrl of controls) {
        const uniformRef = uniforms[ctrl.uniform];
        if (!uniformRef) continue;
        
        const opts: Record<string, any> = { label: ctrl.label };
        
        switch (ctrl.type) {
            case 'slider':
                opts.min = ctrl.min ?? 0;
                opts.max = ctrl.max ?? 1;
                opts.step = ctrl.step ?? 0.01;
                break;
            case 'select':
                opts.options = ctrl.options || {};
                break;
            case 'color':
                opts.color = { type: 'float' };
                opts.picker = 'inline';
                break;
            case 'checkbox':
                // No extra opts needed
                break;
        }
        
        addBinding(folder, uniforms, uniformRef, opts);
    }
}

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
        console.warn('effectSelector: __uEffect uniform not found');
        return;
    }
    
    // Apply initial effect uniforms
    applyEffectUniforms(uniforms, uniforms.__uEffect.value || currentEffect);

    // Tab index 0 corresponds to 'Controls'
    createDebug(0, (page) => {
        const effectUniform = uniforms.__uEffect;
        if (!effectUniform) return;
        
        // Effect dropdown
        const handle = addBinding(page, uniforms, effectUniform, { 
            options: getEffectOptions(), 
            label: 'Effect' 
        });
        
        // Create Effect Controls subfolder (isSubfolder=true so it doesn't get hidden)
        const effectControlsFolder = createDebugGroup(page, 'Effect Controls', true);
        if (effectControlsFolder) {
            effectControlsFolders.set(uniforms, effectControlsFolder);
            
            // Build initial controls
            const effect = getEffect(effectUniform.value || 'default');
            buildEffectControls(effectControlsFolder, uniforms, effect.controls);
        }
        
        // Listen for changes and rebuild controls
        handle?.on?.('change', (ev: { value: string }) => {
            const newEffect = ev.value;
            
            // Apply new effect uniforms
            applyEffectUniforms(uniforms, newEffect);
            
            // Rebuild controls folder
            const folder = effectControlsFolders.get(uniforms);
            if (folder) {
                // Clear existing bindings by disposing folder children
                const children = (folder as any).children;
                if (children && Array.isArray(children)) {
                    while (children.length > 0) {
                        children[0].dispose?.();
                    }
                }
                
                // Build new controls
                const effect = getEffect(newEffect);
                buildEffectControls(folder, uniforms, effect.controls);
            }
            
            // Call the effect change callback (rebuilds material)
            const callback = effectCallbacks.get(uniforms);
            callback?.(newEffect);
        });
    });
}
