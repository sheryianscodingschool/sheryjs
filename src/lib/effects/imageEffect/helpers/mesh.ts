import * as THREE from 'three';
import vertexShader from '../shaders/vertex.glsl';
import fragmentShader from '../shaders/fragment.glsl';

export function createMaterial(uniforms: any, extraDefines?: Record<string, any>) {
  const defines = { USE_SCALE_MODE_UNIFORM: '' } as Record<string, any>;
  if (extraDefines) Object.assign(defines, extraDefines);

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    defines,
    opacity: 0,
    transparent: true
  });
  material.needsUpdate = true;
  return material;
}

export function createMesh(geometry: THREE.PlaneGeometry, material: THREE.ShaderMaterial) {
  return new THREE.Mesh(geometry, material);
}
