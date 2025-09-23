import { Uniforms } from "../../../types";
import { addBinding, createDebug } from "../helpers/debugUI";

export default function masker(el: Element, uniforms: Uniforms) {

    Object.assign(uniforms, { uMasker: { value: 0 }, uMaskVal: { value: 1 } });

    // Tab index 1 corresponds to 'Shape'
    createDebug(1, (page) => {
        const maskZoom = page.addFolder({ title: 'Masker', expanded: false })
        addBinding(maskZoom, uniforms, uniforms.uMasker!, {
            label: 'Mask Mode',
            options: [
            { text: 'Always', value: 0 },
            { text: 'On Mouse', value: 1 },
            { text: 'Off Mouse', value: 2 }
            ]
        });
        addBinding(maskZoom, uniforms, uniforms.uMaskVal!, { min: 1, step: 0.01, label: 'Zoom Level' });
    });

}