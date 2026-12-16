import "./styles.css";
import * as THREE from "three";
import * as core from "./lib/Shery";
import * as math from "./lib/math";
import { registerEffect, getAvailableEffects } from "./lib/effects/imageEffect/helpers/effectRegistry";

export * from "./lib/Shery";
export * from "./lib/math";
export { registerEffect, getAvailableEffects };
export type { EffectDefinition, EffectControl } from "./lib/effects/imageEffect/helpers/effectRegistry";
export type * from "./lib/types";
export { THREE };

/** Everything in one object, as `Shery.imageEffect(...)` (and the CDN global `Shery`). */
const Shery = { ...core, ...math, registerEffect, getAvailableEffects, THREE };
export default Shery;
