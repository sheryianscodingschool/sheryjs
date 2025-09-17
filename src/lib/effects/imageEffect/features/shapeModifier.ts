import * as THREE from 'three';

type ShapeOpts = {
    // explicit numeric overrides (from config)
    shapeRadius?: number;
    shapeEdgeSoftness?: number;
    shapePosition?: [number, number];
    shapeScale?: [number, number];
    ignoreShapeAspect?: boolean;
    squareShape?: boolean;
}

class ShapeModifierHelper {
    // Resolve will accept a config object (likely this.opts.config.shapeModifier)
    // and the element so we can read CSS variables or data-attributes as fallbacks.
    resolve(configSection: unknown, el?: Element): ShapeOpts {
        const cfg: any = configSection || {};

        const result: ShapeOpts = {
            shapeRadius: typeof cfg.shapeRadius === 'number' ? cfg.shapeRadius : undefined,
            shapeEdgeSoftness: typeof cfg.shapeEdgeSoftness === 'number' ? cfg.shapeEdgeSoftness : undefined,
            shapePosition: Array.isArray(cfg.shapePosition) ? cfg.shapePosition as [number, number] : undefined,
            shapeScale: Array.isArray(cfg.shapeScale) ? cfg.shapeScale as [number, number] : undefined,
            ignoreShapeAspect: typeof cfg.ignoreShapeAspect === 'boolean' ? cfg.ignoreShapeAspect : undefined,
            squareShape: typeof cfg.squareShape === 'boolean' ? cfg.squareShape : undefined
        };

        // If element is provided, allow reading border-radius from CSS
        // Convert px or % to normalized fraction [0..1] relative to element size.
        if (el && el instanceof HTMLElement) {
            try {
                const style = window.getComputedStyle(el);

                // single rect read
                const rect = el.getBoundingClientRect();
                const denom = Math.max(1, Math.min(rect.width || 1, rect.height || 1));

                // regex extracts numbers and optional percent sign (handles '10px', '10', '10%')
                const numRe = /([0-9]*\.?[0-9]+)\s*(%|px)?/g;

                const parseCorner = (val: string | null): number | undefined => {
                    if (!val) return undefined;
                    let m: RegExpExecArray | null;
                    let maxFrac = -Infinity;
                    numRe.lastIndex = 0;
                    while ((m = numRe.exec(val)) !== null) {
                        const raw = m[1];
                        const unit = m[2];
                        const n = parseFloat(raw);
                        if (Number.isNaN(n)) continue;
                        let frac: number;
                        if (unit === '%') frac = n / 100.0; else frac = n / denom;
                        if (frac > maxFrac) maxFrac = frac;
                    }
                    return maxFrac === -Infinity ? undefined : maxFrac;
                };

                const corners = [
                    style.getPropertyValue('border-top-left-radius'),
                    style.getPropertyValue('border-top-right-radius'),
                    style.getPropertyValue('border-bottom-right-radius'),
                    style.getPropertyValue('border-bottom-left-radius')
                ];

                let maxCorner = -Infinity;
                for (const c of corners) {
                    const v = parseCorner(c || null);
                    if (typeof v === 'number' && !Number.isNaN(v) && v > maxCorner) maxCorner = v;
                }

                if (maxCorner !== -Infinity) {
                    // clamp to [0,1]
                    const clamped = Math.max(0, Math.min(1, maxCorner));
                    if (result.shapeRadius === undefined) result.shapeRadius = clamped;
                }

            } catch (e) {
                // ignore errors in non-browser env
            }            
        }
        return result;
    }
    

    createUniforms(opts?: ShapeOpts) {
        const o = opts || {};
        const shapeRadius = typeof o.shapeRadius === 'number' ? o.shapeRadius : 1.0
        const shapeEdgeSoftness = typeof o.shapeEdgeSoftness === 'number' ? o.shapeEdgeSoftness : 0.0;
        const shapePosition = Array.isArray(o.shapePosition) ? o.shapePosition : [0.0, 0.0];
        const shapeScale = Array.isArray(o.shapeScale) ? o.shapeScale : [1.0, 1.0];
        const ignoreShapeAspect = typeof o.ignoreShapeAspect === 'boolean' ? o.ignoreShapeAspect : true;
        const squareShape = typeof o.squareShape === 'boolean' ? o.squareShape : false;

        return {
            uShapeRadius: { value: shapeRadius },
            uShapeEdgeSoftness: { value: shapeEdgeSoftness },
            uShapePosition: { value: new THREE.Vector2(shapePosition[0], shapePosition[1]) },
            uShapeScale: { value: new THREE.Vector2(shapeScale[0], shapeScale[1]) },
            uIgnoreShapeAspect: { value: ignoreShapeAspect },
            uSquareShape: { value: squareShape }
        } as const;
    }
}

export default new ShapeModifierHelper();
