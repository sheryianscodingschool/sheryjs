import { DebugHelper } from '../../../helpers/DebugHelper';
import { copyToClipboard } from '../../../Utils';
import { getSelectionManager } from './selection';
import { Uniforms } from '../../../types';
import { FolderApi, TabPageApi } from 'tweakpane';


export interface Tabs {
    controls?: FolderApi;
    shape?: FolderApi;
    gooey?: FolderApi;
    pane?: DebugHelper;
}

let cachedTabs: Tabs | undefined;

const debugConfig: Record<string, unknown> = {};

// Optional initial config provided by ImageEffect (keyed by element data-key)
export const initialDebugConfigs: Record<string, Record<string, any>> = {};
export function setInitialDebugConfig(config?: Record<string, Record<string, any>>) {
    if (!config) return;
    for (const k in config) {
        try { initialDebugConfigs[k] = config[k]; } catch { }
    }
}

function getElementKey(el: Element | undefined | null): string {
    if (!el) return 'global';
    const h = el as HTMLElement;
    if (h && h.dataset && h.dataset.key) return h.dataset.key;
    const id = h && h.id ? h.id : '';
    if (id) return `#${id}`;
    return 'el';
}

export function debugUI() {
    if (cachedTabs) return {
        controls: cachedTabs.controls,
        shape: cachedTabs.shape,
        gooey: cachedTabs.gooey,
        pane: cachedTabs.pane
    };

    const debug = new DebugHelper({ title: 'ImageEffect Debug', width: 360 });
    if (!debug) return undefined;

    const btn = debug.addButton({ title: 'Save To Clipboard' });
    const setBtnState = (button: HTMLButtonElement, ms = 400) => {
        const prev = button.textContent || '';
        button.textContent = 'Copied!';
        setTimeout(() => { button.textContent = prev; }, ms);
    };

    btn.on('click', (e: { native: MouseEvent }) => {
        let button: HTMLButtonElement | null = null;
        if (e && e.native && e.native.target)
            button = e.native.target instanceof HTMLButtonElement ? e.native.target : null;
        const json = JSON.stringify(debugConfig, null, 2);
        copyToClipboard(json).then(
            () => button && setBtnState(button, 1000),
            () => button && setBtnState(button, 800)
        );
    });

    const tabs = debug.addTab({
        pages: [
            { title: 'Controls' },
            { title: 'Shape' },
            { title: 'Gooey' }
        ]
    });

    // Create top-level groups per page so features can use folders directly
    const controlsGroup = createDebugGroup(tabs.pages[0], 'Controls');
    const shapeGroup = createDebugGroup(tabs.pages[1], 'Shape');
    const gooeyGroup = createDebugGroup(tabs.pages[2], 'Gooey');

    cachedTabs = {
        controls: controlsGroup,
        shape: shapeGroup,
        gooey: gooeyGroup,
        pane: debug
    };
    return cachedTabs;
}

type AddFolderCapable = { addFolder?: (opts: { title: string }) => FolderApi };

export function createDebugGroup(container: TabPageApi | FolderApi, title: string = 'Group'): FolderApi | undefined {
    const c = container as AddFolderCapable;
    const folder: FolderApi | undefined = c?.addFolder ? c.addFolder({ title }) : undefined;
    if (folder?.element) {
        const el = folder.element;
        el.parentElement && (el.parentElement.style.padding = '0');
        el.style.margin = '0';
        if (el.children.length >= 2) {
            el.removeChild(el.children[0]);
            el.removeChild(el.children[0]);
        }
    }
    return folder;
}

export default debugUI;

type GroupEntry = { el: Element; group?: FolderApi; onRefresh?: () => void };
const groupRegistry = new Map<string, { entries: GroupEntry[]; subscribed: boolean }>();

// Auto-generate a stable key per container (folder) so callers don't have to pass one
const containerKeys = new WeakMap<object, string>();
let containerKeyCounter = 0;
function getContainerKey(container: object): string {
    let k = containerKeys.get(container);
    if (!k) {
        k = `k${++containerKeyCounter}`;
        containerKeys.set(container, k);
    }
    return k;
}

export function createPerItemGroup(container: TabPageApi | FolderApi, key: string, title: string, el: Element, onRefresh?: () => void): FolderApi | undefined {
    const group = createDebugGroup(container as TabPageApi, title) as FolderApi | undefined;
    const reg = groupRegistry.get(key) || { entries: [], subscribed: false };
    reg.entries.push({ el, group, onRefresh });
    groupRegistry.set(key, reg);

    // initial visibility
    if (group) {
        const sel = getSelectionManager().getSelected();
        group.hidden = sel?.el !== el;
    }

    // subscribe once per key to toggle visibility based on selection
    if (!reg.subscribed) {
        getSelectionManager().onChange((it) => {
            const selEl = it?.el ?? null;
            const r = groupRegistry.get(key);
            if (!r) return;
            r.entries.forEach(entry => {
                if (entry.group) (entry.group as { hidden?: boolean }).hidden = selEl !== entry.el;
                if (selEl === entry.el && entry.onRefresh) entry.onRefresh();
            });
        });
        reg.subscribed = true;
        groupRegistry.set(key, reg);
    }
    return group;
}

// Trigger onRefresh for any registered entries that match the element
export function refreshDebugForElement(el: Element | null | undefined) {
    if (!el) return;
    for (const [, r] of groupRegistry) {
        for (const entry of r.entries) {
            try {
                if (entry.el === el && entry.onRefresh) entry.onRefresh();
            } catch { }
        }
    }
}
interface BindingController {
    binding: {
        value: {
            rawValue: unknown;
        };
    };
}

interface BindingLike {
    on?: (ev: string, cb: (arg: { value: unknown }) => void) => void;
    refresh?: () => void;
    controller_?: BindingController;
}

type BindingOpts = Record<string, unknown> & { label?: string };
type AddBindingCapable = { addBinding?: (obj: unknown, key: string, opts?: BindingOpts) => BindingLike };

// Accept a uniform reference object (e.g. uniforms.uScaleMode) to avoid string indexing and reduce casts
export function addBinding(container: FolderApi | undefined, uniforms: Uniforms, uniformRef: { value: unknown }, bindingOpts: BindingOpts,) {
    // Resolve element from uniforms if available
    const el: Element | undefined = uniforms.__el;
    // Infer label and internal uniform key
    const label = (bindingOpts && (bindingOpts as BindingOpts).label) || undefined;
    let inferredKey: string | undefined = undefined;
    for (const k in uniforms) if ((uniforms)[k] === uniformRef) { inferredKey = k; break; }
    const displayLabel = label || inferredKey || 'uniform';

    if (!el) {
        // Fallback: no element found, bind directly without per-item group
        const proxy = { v: uniformRef?.value } as { v: unknown };
        const binder = container as unknown as AddBindingCapable | undefined;
        const binding = binder?.addBinding ? binder.addBinding(proxy, 'v', bindingOpts) : undefined;
        if (binding && typeof binding.on === 'function') binding.on('change', (ev: { value: unknown }) => { uniformRef.value = ev.value; });
        return binding;
    }

    // proxy that tweakpane binds to
    const proxy = { v: uniformRef?.value } as { v: unknown };
    let binding: BindingLike | undefined;
    const featureKey = container ? getContainerKey(container as unknown as object) : `global`;
    const group = createPerItemGroup(container as unknown as TabPageApi, featureKey, displayLabel, el, () => {
        // keep tweakpane's model in sync with the uniform before refreshing UI
        proxy.v = uniformRef?.value;
        binding?.refresh?.();
    });

    const groupBinder = group as unknown as AddBindingCapable | undefined;
    binding = groupBinder?.addBinding ? groupBinder.addBinding(proxy, 'v', { ...(bindingOpts as BindingOpts), label } as BindingOpts) : undefined;
    if (binding && typeof binding.on === 'function') {
        binding.on('change', (ev: { value: unknown }) => {
            uniformRef.value = ev.value;
            proxy.v = ev.value;
            // update debugConfig for this element
            const elKey = getElementKey(el);
            const uName = inferredKey || (label ? String(label) : 'uniform');
            if (!debugConfig[elKey]) debugConfig[elKey] = {};
            (debugConfig[elKey] as Record<string, unknown>)[uName] = { value: ev.value };
        });
    }
    // no default recording: we only write when the binding actually fires
    return binding;
}
