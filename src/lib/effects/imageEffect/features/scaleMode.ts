type ScaleMode = 0 | 1 | 2; // 0=stretch, 1=cover, 2=contain

// Single function export: returns scale mode uniform, deriving from element's CSS when available.
export default function scaleMode(el?: Element) {
    // default cover
    let mode: ScaleMode = 1;

    if (el && typeof window !== 'undefined') {
        try {
            const style = window.getComputedStyle(el as Element);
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

    return { uScaleMode: { value: mode } } as const;
}
