import * as THREE from 'three';
import vertexShader from '../shaders/vertex.glsl';
import fragmentShader from '../shaders/fragment.glsl';
import applyEffect from './effects';
import { getAvailableEffects } from './effectRegistry';

export interface MeshMaterialOptions {
  textures: THREE.Texture[];
  uniforms: any;
  effect: string;
}

/**
 * Create shader material with the given effect applied
 */
export function createMaterial(options: MeshMaterialOptions): THREE.ShaderMaterial {
  const { textures, uniforms, effect } = options;
  
  const defines: Record<string, any> = { USE_SCALE_MODE_UNIFORM: '' };

  if (textures.length > 1) {
    defines.USE_MULTIPLE_TEXTURES = '';
    defines.USE_GOOEY = '';
  }
 
  const material = new THREE.ShaderMaterial({
    vertexShader: applyEffect(effect, vertexShader, 'vertex'),
    fragmentShader: applyEffect(effect, fragmentShader, 'fragment'),
    uniforms,
    defines,
    opacity: 0,
    transparent: true,
  });
  
  material.needsUpdate = true;
  return material;
}

/**
 * Create mesh with the given effect applied
 */
export function createMesh(geometry: THREE.PlaneGeometry, textures: THREE.Texture[], uniforms: any, effect: string) {
  const material = createMaterial({ textures, uniforms, effect });
  return new THREE.Mesh(geometry, material);
}

/**
 * Get list of available effects for debug UI
 */
export { getAvailableEffects };
