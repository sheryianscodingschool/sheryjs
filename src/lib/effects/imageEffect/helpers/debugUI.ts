import { DebugHelper } from '../../../helpers/DebugHelper';


export function buildImageEffectDebugUI(debugOpt: any, debugProxy: any, applyProxyToAll?: (k: string, v: any) => void, _configsOrUndefined?: any[] | undefined) {
    let debug: DebugHelper | null = null;
    let tab: any = null;

    debug = new DebugHelper({ title: 'ImageEffect Debug', width: 360 });

    if (!debug) return { debug: null, tab: null };

    // Save button above tabs: serialize the current global debugProxy
    debug.addSaveToClipboard(debugProxy);
    // Add a Load button to read JSON from clipboard and apply it to debugProxy
    try {
        const loadBtn = (debug as any).addButton({ title: 'Load From Clipboard' });
        loadBtn.on('click', async () => {
            try {
                const text = await navigator.clipboard.readText();
                const parsed = JSON.parse(text);
                if (parsed && typeof parsed === 'object') {
                    // apply each key to the proxy and to uniforms
                    Object.keys(parsed).forEach((k) => {
                        try { debugProxy[k] = parsed[k]; } catch (e) { console.warn('Failed to set proxy key', k, e); }
                        try { applyProxyToAll && applyProxyToAll(k, parsed[k]); } catch (e) { console.warn('Failed to apply proxy to uniforms', k, e); }
                    });
                }
            } catch (e) {
                console.warn('Failed to load config from clipboard', e);
            }
        });
    } catch (e) { console.warn('Failed to add Load button', e); }

    // Create tabs: Controls / Shape / Gooey
    tab = (debug as any).addTab({ pages: [{ title: 'Controls' }, { title: 'Shape' }, { title: 'Gooey' }] });

    const shapePage = tab ? tab.pages[1] : null;
    const target = shapePage || (debug as any);

    const setAndApply = (key: string, value: any) => {
        debugProxy[key] = value;
        applyProxyToAll && applyProxyToAll(key, value);
    };

    // Zoom folder nested under Shape page (only for masker & maskVal)
    const zoomFolder = typeof target.addFolder === 'function' ? target.addFolder({ title: 'Zoom Effect', expanded: false }) : null;
    zoomFolder.addBinding?.(debugProxy, 'masker', { label: 'Hover Zoom' })?.on?.('change', (e: any) => setAndApply('masker', e.value));
    zoomFolder.addBinding?.(debugProxy, 'maskVal', { label: 'Level', step: 0.01, min: 1 })?.on?.('change', (e: any) => setAndApply('maskVal', e.value));

    // Other shape controls directly on the Shape page (no extra top-level folder)
    target.addBinding?.(debugProxy, 'squareShape', { label: 'Square Shape' })?.on?.('change', (e: any) => setAndApply('squareShape', e.value));
    target.addBinding?.(debugProxy, 'ignoreShapeAspect', { label: 'Ignore Shape Aspect' })?.on?.('change', (e: any) => setAndApply('ignoreShapeAspect', e.value));

    target.addBinding?.(debugProxy, 'shapeRadius', { label: 'Radius', step: 0.001, min: 0, max: 1 })?.on?.('change', (e: any) => setAndApply('shapeRadius', e.value));
    target.addBinding?.(debugProxy, 'shapeEdgeSoftness', { label: 'Smoothness', step: 0.001, min: 0, max: 5 })?.on?.('change', (e: any) => setAndApply('shapeEdgeSoftness', e.value));

    target.addBinding?.(debugProxy, 'shapePosition', { label: 'Position', step: 0.001, x: { inverted: true, min: -1, max: 1, step: 0.01 }, y: { inverted: true, min: -1, max: 1, step: 0.01 } })?.on?.('change', (e: any) => setAndApply('shapePosition', e.value));

    target.addBinding?.(debugProxy, 'shapeScale', { label: 'Scale', x: { inverted: true, min: 0, step: 0.001 }, y: { inverted: true, min: 0, max: 1, step: 0.001 } })?.on?.('change', (e: any) => setAndApply('shapeScale', e.value));

    target.addBinding?.(debugProxy, 'shapeScaleAll', { label: 'Scale XY', step: 0.01 })?.on?.('change', (e: any) => setAndApply('shapeScaleAll', e.value));

    return { debug, tab };
}

export default buildImageEffectDebugUI;
