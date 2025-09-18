import * as THREE from 'three';

type ShapeOpts = {
    shapeRadius?: number;
    shapeEdgeSoftness?: number;
    shapePosition?: [number, number];
    shapeScale?: [number, number];
    ignoreShapeAspect?: boolean;
    squareShape?: boolean;
}

/**
 * Simplified helper: accept a partial config and optional element, resolve defaults,
 * read CSS border-radius (if element provided) as a fallback for shapeRadius,
 * and return a uniforms object ready to pass to shaders.
 *
 * Defaults kept from the original implementation:
 * - shapeRadius: 1.0
 * - shapeEdgeSoftness: 0.0
 * - shapePosition: [0,0]
 * - shapeScale: [1,1]
 * - ignoreShapeAspect: true
 * - squareShape: false
 */
export function solveShapeModifierConfig(config?: Partial<ShapeOpts>, el?: Element) {
    // Reuse the resolver to obtain a ShapeOpts with possible undefined fields,
    // then apply defaults and return uniforms.
    const resolved = resolveShapeModifierConfig(config as any, el);

    const shapeRadius = typeof resolved.shapeRadius === 'number' ? resolved.shapeRadius : 1.0;
    const shapeEdgeSoftness = typeof resolved.shapeEdgeSoftness === 'number' ? resolved.shapeEdgeSoftness : 0.0;
    const shapePosition = Array.isArray(resolved.shapePosition) ? resolved.shapePosition : [0.0, 0.0];
    const shapeScale = Array.isArray(resolved.shapeScale) ? resolved.shapeScale : [1.0, 1.0];
    const ignoreShapeAspect = typeof resolved.ignoreShapeAspect === 'boolean' ? resolved.ignoreShapeAspect : true;
    const squareShape = typeof resolved.squareShape === 'boolean' ? resolved.squareShape : false;

    return {
        uShapeRadius: { value: shapeRadius },
        uShapeEdgeSoftness: { value: shapeEdgeSoftness },
        uShapePosition: { value: new THREE.Vector2(shapePosition[0], shapePosition[1]) },
        uShapeScale: { value: new THREE.Vector2(shapeScale[0], shapeScale[1]) },
        uIgnoreShapeAspect: { value: ignoreShapeAspect },
        uSquareShape: { value: squareShape }
    } as const;
}

/**
 * Resolve config into a partial ShapeOpts. Mirrors the old class.resolve behavior.
 */
export function resolveShapeModifierConfig(configSection: unknown, el?: Element): ShapeOpts {
    const cfg: any = configSection || {};

    const result: ShapeOpts = {
        shapeRadius: typeof cfg.shapeRadius === 'number' ? cfg.shapeRadius : undefined,
        shapeEdgeSoftness: typeof cfg.shapeEdgeSoftness === 'number' ? cfg.shapeEdgeSoftness : undefined,
        shapePosition: Array.isArray(cfg.shapePosition) ? cfg.shapePosition as [number, number] : undefined,
        shapeScale: Array.isArray(cfg.shapeScale) ? cfg.shapeScale as [number, number] : undefined,
        ignoreShapeAspect: typeof cfg.ignoreShapeAspect === 'boolean' ? cfg.ignoreShapeAspect : undefined,
        squareShape: typeof cfg.squareShape === 'boolean' ? cfg.squareShape : undefined
    };

    if (el && el instanceof HTMLElement) {
        try {
            const style = window.getComputedStyle(el);

            const rect = el.getBoundingClientRect();
            const denom = Math.max(1, Math.min(rect.width || 1, rect.height || 1));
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
                const clamped = Math.max(0, Math.min(1, maxCorner));
                if (result.shapeRadius === undefined) result.shapeRadius = clamped;
            }
        } catch (e) {
            // ignore errors in non-browser env
        }
    }

    return result;
}

// Keep a default export for existing imports that expect an object with createUniforms
export default { resolve: resolveShapeModifierConfig, createUniforms: (cfg?: Partial<ShapeOpts>, el?: Element) => solveShapeModifierConfig(cfg, el) };
