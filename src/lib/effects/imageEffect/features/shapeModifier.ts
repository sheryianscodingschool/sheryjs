import * as THREE from 'three';
import { Uniforms, DebugConfig } from '../../../types';
import { addBinding, createDebug } from '../helpers/debugUI';

export default function shapeModifier(el: Element, uniforms: Uniforms) {
    let shapeRadius = 0.0; // default

    if (el && typeof window !== 'undefined' && el instanceof HTMLElement) {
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
                shapeRadius = clamped;
            }
        } catch {
            // ignore in non-browser envs
        }
    }


    Object.assign(uniforms, {
        uShapeRadius: { value: shapeRadius },
        uShapeEdgeSoftness: { value: 0.0 },
        uShapePosition: { value: new THREE.Vector2(0.0, 0.0) },
        uShapeScale: { value: new THREE.Vector2(1.0, 1.0) },
        uIgnoreShapeAspect: { value: true },
        uSquareShape: { value: false }
    });

    // Tab index 1 corresponds to 'Shape'
    createDebug(1, (page) => {
        addBinding(page, uniforms, uniforms.uShapeRadius!, { min: 0, max: 1, step: 0.001, label: 'Radius' });
        addBinding(page, uniforms, uniforms.uShapeEdgeSoftness!, { min: 0, max: 1, step: 0.001, label: 'Edge Softness' });
        addBinding(page, uniforms, uniforms.uIgnoreShapeAspect!, { label: 'Ignore Aspect' });
        addBinding(page, uniforms, uniforms.uSquareShape!, { label: 'Square Shape' });
        addBinding(page, uniforms, uniforms.uShapePosition!, { min: -1, max: 1, step: 0.001, label: 'Position' });
        addBinding(page, uniforms, uniforms.uShapeScale!, { min: 0, max: 2, step: 0.001, label: 'Scale' });
    });
}
