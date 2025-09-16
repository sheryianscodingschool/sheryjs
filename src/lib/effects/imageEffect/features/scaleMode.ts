import * as THREE from 'three';

type ScaleMode = 0 | 1 | 2;

class ScaleModeHelper {
    // Map option or element object-fit to numeric scale mode
    // 0 = stretch, 1 = cover, 2 = contain
    resolve(optMode?: unknown, el?: Element): ScaleMode {
        if (typeof optMode === 'number') {
            return Math.max(0, Math.min(2, Math.floor(optMode))) as ScaleMode;
        }
        if (typeof optMode === 'string') {
            const s = optMode.toLowerCase();
            if (['stretch', 'fill', 'none'].includes(s)) return 0;
            if (['contain', 'scale-down'].includes(s)) return 2;
            return 1;
        }
        if (el) {
            try {
                const objectFit = window.getComputedStyle(el).getPropertyValue('object-fit').toLowerCase();
                if ((objectFit === 'fill' || objectFit === 'none') && el.tagName !== 'DIV') return 0;
                if (objectFit === 'contain' || objectFit === 'scale-down') return 2;
            } catch {
                // ignore in non-browser environments
            }
        }

        return 1;
    }

    createUniforms(mode: ScaleMode) {
        return { uScaleMode: { value: mode } };
    }
}

export default new ScaleModeHelper();
