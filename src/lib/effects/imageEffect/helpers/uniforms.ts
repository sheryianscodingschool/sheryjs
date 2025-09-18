import * as THREE from 'three';
import scaleMode from '../features/scaleMode';
import shapeModifier from '../features/shapeModifier';

export function createBaseUniforms() {
  return {
    uTime: { value: 0 },
    uTimeSpeed: { value: 1 }
  };
}

export function createUniforms(opts: any, el: Element) {
  const base = createBaseUniforms();
  const scaleUniforms = scaleMode(el);

  const shapeUniforms = shapeModifier(el);

  return {
    ...base,
    ...scaleUniforms,
    ...shapeUniforms
  };
}
