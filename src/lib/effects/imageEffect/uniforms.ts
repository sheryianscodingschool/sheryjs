import * as THREE from 'three';
import scaleMode from './features/scaleMode';
import shapeModifier from './features/shapeModifier';

export function createBaseUniforms(texture: THREE.Texture, meshAspect: number, texAspect: number) {
  return {
    uTexture: { value: texture },
    uMeshAspect: { value: meshAspect },
    uTexAspect: { value: texAspect },
    uTime: { value: 0 },
    uTimeSpeed: { value: 1 }
  };
}

export function createMergedUniforms(texture: THREE.Texture, meshAspect: number, texAspect: number, opts: any, el: Element) {
  const base = createBaseUniforms(texture, meshAspect, texAspect);
  const scaleUniforms = scaleMode(el);

  const shapeUniforms = shapeModifier(el);

  return {
    ...base,
    ...scaleUniforms,
    ...shapeUniforms
  };
}
