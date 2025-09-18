import { DebugConfig, Uniforms } from '../../../types';
import { addBinding, debugUI } from '../helpers/debugUI';

type ScaleMode = 0 | 1 | 2; // 0=stretch, 1=cover, 2=contain

export default function scaleMode(el?: Element, uniforms?: Uniforms, debug?: boolean) {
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
                    mode = 1; // cover
                    break;
            }
        } catch {
            // non-browser env: keep default cover
        }
    }

    const local = { uScaleMode: { value: mode as number } } as Uniforms;
    if (uniforms) Object.assign(uniforms, local);

    if (debug && uniforms && el) {
        const tabs = debugUI();
        addBinding(
            tabs?.controls!,
            uniforms,
            uniforms.uScaleMode!,
            { options: { Stretch: 0, Cover: 1, Contain: 2 }, label: 'Scale Mode' }
        );
    }

    return local;
}
