import "./styles.css";
import * as THREE from "three";
import * as core from "./lib/Shery";
import * as math from "./lib/math";
import * as shader3 from "shader3";
import { registerEffect, getAvailableEffects } from "./lib/effects/imageEffect/helpers/effectRegistry";

export * from "./lib/Shery";
export * from "./lib/math";
export { registerEffect, getAvailableEffects };
export type { EffectDefinition, EffectControl } from "./lib/effects/imageEffect/helpers/effectRegistry";
export type * from "./lib/types";
/** shader3: extendMaterial, extendShadows, shader materials and GLSL chunks (noise, fbm, voronoi...). */
export { THREE, shader3 };

/** Everything in one object, as `Shery.imageEffect(...)` (and the CDN global `Shery`). */
const Shery = { ...core, ...math, registerEffect, getAvailableEffects, THREE, shader3 };
export default Shery;
