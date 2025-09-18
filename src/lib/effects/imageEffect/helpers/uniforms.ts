import * as THREE from 'three';
import scaleModeHelper from '../features/scaleMode';
import shapeModifierHelper from '../features/shapeModifier';

export function createBaseUniforms() {
  return {
    uTime: { value: 0 },
    uTimeSpeed: { value: 1 }
  };
}

export function createUniforms(opts: any, el: Element) {
  const base = createBaseUniforms();
  const optMode = (opts && (opts as any).scaleMode);
  const scaleModeNum = scaleModeHelper.resolve(optMode, el);
  const scaleUniforms = scaleModeHelper.createUniforms(scaleModeNum);

  const cfgSection = (opts && (opts as any).config && (opts as any).config.shapeModifier)
    || (opts && (opts as any).shapeModifier)
    || (opts && (opts as any).shape)
    || undefined;
  const resolvedShape = shapeModifierHelper.resolve(cfgSection, el);
  const shapeUniforms = shapeModifierHelper.createUniforms(resolvedShape);

  return {
    ...base,
    ...scaleUniforms,
    ...shapeUniforms
  };
}
