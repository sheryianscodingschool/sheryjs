import { MathUtils } from "three";

// Same helpers sheryjs v1 exported, backed by three.js.
export const lerp = MathUtils.lerp;
export const damp = MathUtils.damp;
export const clamp = MathUtils.clamp;
export const degToRad = MathUtils.degToRad;
export const radToDeg = MathUtils.radToDeg;
export const seededRandom = MathUtils.seededRandom;
export const randInt = MathUtils.randInt;
export const randFloat = MathUtils.randFloat;
export const randFloatSpread = MathUtils.randFloatSpread;
export const normalize = MathUtils.normalize;

/** Resolves once `condition()` is truthy, checking every `checkInterval` ms. */
export const waitUntil = (condition: () => unknown, checkInterval = 100): Promise<void> =>
    new Promise((resolve) => {
        const check = () => (condition() ? resolve() : setTimeout(check, checkInterval));
        check();
    });
