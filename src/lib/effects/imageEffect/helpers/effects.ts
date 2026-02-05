import { getEffect } from './effectRegistry';

export type ShaderType = 'fragment' | 'vertex';

/**
 * Apply an effect to shader code by inlining the effect's shader code.
 * This replaces the `#import <effect>` placeholder with the actual effect code.
 * 
 * @param effect - Effect name (e.g., 'ripple', 'default')
 * @param shaderCode - The base shader code containing `#import <effect>`
 * @param shaderType - 'fragment' or 'vertex' to determine which effect shader to use
 * @returns Shader code with effect inlined
 */
export default function applyEffect(effect: string, shaderCode: string, shaderType: ShaderType = 'fragment'): string {
    const effectShaders = getEffect(effect || 'default');
    const effectCode = shaderType === 'vertex' ? effectShaders.vertex : effectShaders.fragment;
    
    return shaderCode.replace('#import <effect>', effectCode);
}