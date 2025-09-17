type ScaleMode = 0 | 1 | 2; // 0=stretch, 1=cover, 2=contain

class ScaleModeHelper {
    resolve(_: unknown, el?: Element): ScaleMode {
        // default cover
        let mode: ScaleMode = 1;

        if (el) {
            try {
                const style = window.getComputedStyle(el)
                const fit = (style.getPropertyValue('object-fit') || '').toLowerCase().trim();
                switch (fit) {
                    case 'fill':
                    case 'none':
                        mode = 0; // stretch
                        break;
                    case 'cover':
                        mode = 1; // cover
                        break;
                    case 'contain':
                    case 'scale-down':
                        mode = 2; // contain
                        break;
                    default:
                        // leave as cover
                        break;
                }
            } catch {
                // non-browser env: keep default cover
            }
        }

        return mode;
    }

    createUniforms(mode: ScaleMode) {
        return { uScaleMode: { value: mode } } as const;
    }
}

export default new ScaleModeHelper();
