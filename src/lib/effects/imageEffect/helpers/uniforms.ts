import { DebugConfig, Uniforms } from '../../../types';
import scaleMode from '../features/scaleMode';
import shapeModifier from '../features/shapeModifier';

function createBaseUniforms(): Uniforms {
  const baseUniforms: Uniforms = {
    uTime: { value: 0 },
    uTimeSpeed: { value: 1 },
  };
  return baseUniforms;
}

export function createUniforms(el: Element, debug?: boolean) {
  const uniforms: Uniforms = createBaseUniforms();
  uniforms.__el = el;

  scaleMode(el, uniforms, !!debug);
  shapeModifier(el, uniforms, !!debug);

  return uniforms;
}
