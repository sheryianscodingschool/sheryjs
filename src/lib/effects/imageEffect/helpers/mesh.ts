import * as THREE from 'three';
import vertexShader from '../shaders/vertex.glsl';
import fragmentShader from '../shaders/fragment.glsl';

export function createMesh(geometry: THREE.PlaneGeometry, textures: THREE.Texture[], uniforms: any,) {

  const defines: Record<string, any> = { USE_SCALE_MODE_UNIFORM: '' };
  if (textures.length > 1) defines.USE_MULTIPLE_TEXTURES = '';

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    defines,
    opacity: 0,
    transparent: true,
  });
  
  material.needsUpdate = true;
  return new THREE.Mesh(geometry, material);
}
