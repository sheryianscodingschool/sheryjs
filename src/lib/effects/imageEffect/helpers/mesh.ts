import * as THREE from 'three';
import vertexShader from '../shaders/vertex.glsl';
import fragmentShader from '../shaders/fragment.glsl';
import applyEffect from './effects';
import { getAvailableEffects, getEffect } from './effectRegistry';

export interface MeshMaterialOptions {
  textures: THREE.Texture[];
  uniforms: any;
  effect: string;
}

// One plane per subdivision count, shared by every item that uses it.
const geometries = new Map<number, THREE.PlaneGeometry>();

/** Shared plane geometry with enough subdivisions for the given effect. */
export function getGeometry(effect: string): THREE.PlaneGeometry {
  const segments = Math.max(1, Math.round(getEffect(effect).segments ?? 16));
  let geo = geometries.get(segments);
  if (!geo) {
    geo = new THREE.PlaneGeometry(1, 1, segments, segments);
    geometries.set(segments, geo);
  }
  return geo;
}

/** Shader material with the given effect inlined. */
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

/** Mesh with the given effect applied. */
export function createMesh(textures: THREE.Texture[], uniforms: any, effect: string) {
  const material = createMaterial({ textures, uniforms, effect });
  return new THREE.Mesh(getGeometry(effect), material);
}

export { getAvailableEffects };
