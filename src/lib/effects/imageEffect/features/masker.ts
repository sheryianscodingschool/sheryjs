import { Uniforms } from "../../../types";
import { addBinding, createDebug } from "../helpers/debugUI";

export default function masker(el: Element, uniforms: Uniforms) {

    Object.assign(uniforms, { uMasker: { value: false }, uMaskVal: { value: 0 } });

    // Tab index 1 corresponds to 'Shape'
    createDebug(1, (page) => {
        const maskZoom = page.addFolder({ title: 'Masker', expanded: false })
        addBinding(maskZoom, uniforms, uniforms.uMasker!, { label: 'Masker' });
        addBinding(maskZoom, uniforms, uniforms.uMaskVal!, { min: 0, max: 1, step: 0.01, label: 'Mask Value' });
    });

}