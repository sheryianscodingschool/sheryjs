// Minimal debug UI (pared down to essentials)
import { DebugHelper } from '../../../helpers/DebugHelper';
import { ThreeHelper } from '../../../helpers/ThreeHelper';
import { Uniforms } from '../../../types';
import { copyToClipboard } from '../../../Utils';
import { FolderApi, TabPageApi } from 'tweakpane';
import * as THREE from 'three';
import gsap from 'gsap';



// -----------------------------
// Types
// -----------------------------
type DebugStore = Record<string, Record<string, { value: unknown }>>;

interface GroupRecord { folder: FolderApi; uniforms?: Uniforms }

interface StoredBinding { proxy: { v: any }; handle?: BindingHandle }

interface BindingHandle { on?: (evt: string, fn: (e: { value: any }) => void) => void; refresh?: () => void }
type BindingOptions = Record<string, unknown> & { label?: string };
type BindingHost = { addBinding?: (obj: any, key: string, opts?: BindingOptions) => BindingHandle };

type AddFolderCapable = { addFolder?: (opts: { title: string }) => FolderApi };

// -----------------------------
// Internal state
// -----------------------------
let debugPane: DebugHelper | undefined;
let debugTabPages: TabPageApi[] | undefined;
let isDebugEnabled = false; // set via configureDebug()

let debugMesh: THREE.Mesh | null = null;
let threeInstance: ThreeHelper | null = null;

const debugStore: DebugStore = {};
let buttonsAdded = false;

const registeredGroups: GroupRecord[] = [];
const folderToGroupMap = new WeakMap<FolderApi, GroupRecord>();
// visibility loop removed in favor of event-driven updates via `setDebugElem`

// Track created bindings so we can refresh when external config applies
const storedBindings = new WeakMap<any, StoredBinding>();

// -----------------------------
// Helpers
// -----------------------------
function getElementKeyFromUniforms(uniforms?: Uniforms): string {
    if (!uniforms) return 'global';
    const el = (uniforms as any).__el as HTMLElement | undefined;
    if (!el) return 'global';
    if (el.dataset && el.dataset.key) return el.dataset.key;
    if (el.id) return `#${el.id}`;
    return 'el';
}

export function setDebugElem() {
    if (!isDebugEnabled) return;
    // Update folder visibility immediately based on uIsSelected
    for (const g of registeredGroups) {
        const sel = g.uniforms?.uIsSelected?.value;
        g.folder.hidden = !sel;
        if (debugMesh && threeInstance && sel && g.uniforms && g.uniforms.__el) {
            !debugMesh.visible && (debugMesh.visible = true);   
            threeInstance.scene.setTracking(debugMesh, g.uniforms.__el as HTMLElement | null);
        }
    }
}

function findAncestorGroup(folder: FolderApi): GroupRecord | undefined {
    const el = (folder as any).element as HTMLElement | undefined;
    if (!el) return;
    for (const g of registeredGroups) {
        const gel = (g.folder as any).element as HTMLElement | undefined;
        if (gel && gel !== el && gel.contains(el)) return g;
    }
    return undefined;
}

// -----------------------------
// Public API - Config access
// -----------------------------
export function getDebugConfig() { return debugStore; }

export function exportDebugConfigJSON(pretty = true) {
    // Keep backward-compatible stringify spacing
    return JSON.stringify(debugStore, null as any, pretty ? 2 : 0);
}

export function applyDebugConfig(cfg: DebugStore | undefined) {
    if (!cfg) return;
    for (const key in cfg) {
        if (!debugStore[key]) debugStore[key] = {} as any;
        Object.assign(debugStore[key], cfg[key]);
    }

    // Attempt live application to existing groups
    for (const g of registeredGroups) {
        const k = getElementKeyFromUniforms(g.uniforms);
        const block = debugStore[k];
        if (!block) continue;
        for (const uniformName in block) {
            const rec = block[uniformName];
            const target = (g.uniforms as any)[uniformName];
            if (target && typeof target === 'object' && 'value' in target) {
                try { target.value = rec.value; } catch { /* ignore */ }
            }
        }
    }
}

// Record initial (pre-change) uniform values coming from an external config (opts.config)
export function recordInitialConfig(uniforms: Uniforms, cfg: Record<string, any> | undefined) {
    if (!cfg) return;
    const key = getElementKeyFromUniforms(uniforms);
    if (!debugStore[key]) debugStore[key] = {} as any;
    for (const u in cfg) {
        const target = (uniforms as any)[u];
        if (target && typeof target === 'object' && 'value' in target) {
            try { debugStore[key][u] = { value: target.value }; } catch { /* ignore */ }
        }
    }
}

// -----------------------------
// Public API - enable / UI lifecycle
// -----------------------------
export function configureDebug(enable: boolean, three?: ThreeHelper) {
    isDebugEnabled = enable;
    threeInstance = three || null;
    if (enable && three) {
        // Create debug mesh and material
        const debugGeometry = new THREE.PlaneGeometry(1, 1);
        const debugMaterial = new THREE.MeshBasicMaterial({
            wireframe: true
        });
        debugMesh = new THREE.Mesh(debugGeometry, debugMaterial);
        debugMesh.position.z = 0.01;
        debugMesh.visible = false;

        // Animate color hue
        const color = { hue: 0, saturation: 1, lightness: 0.3 };
        debugMaterial.color = new THREE.Color().setHSL(color.hue, color.saturation, color.lightness);
        gsap.to(color, {
            duration: 5,
            repeat: -1,
            ease: "none",
            hue: 1,
            onUpdate: () => {
                debugMaterial.color.setHSL(color.hue, color.saturation, color.lightness);
            }
        });

        // Add to scene
        three.scene.add(debugMesh);
    }
}


export function debugUI() {
    if (!isDebugEnabled) return undefined;
    if (debugPane) return debugPane;
    debugPane = new DebugHelper({ title: 'ImageEffect Debug', width: 340 });
    injectButtons();
    const tab = debugPane.addTab({ pages: [{ title: 'Controls' }, { title: 'Shape' }, { title: 'Gooey' }] });
    debugTabPages = tab.pages;
    requestAnimationFrame(() => setDebugElem());
    return debugPane; 
}

function injectButtons() {
    if (!debugPane || buttonsAdded) return;
    buttonsAdded = true;
    const copyBtn = debugPane.addButton({ title: 'Copy Config' });
    copyBtn.on('click', () => {
        try { copyToClipboard(exportDebugConfigJSON(true)); } catch { /* ignore */ }
    });
}

// Folder creation with style trim (preserve original behavior)
export function createDebugGroup(container: TabPageApi | FolderApi, title: string = 'Group'): FolderApi | undefined {
    if (!isDebugEnabled) return undefined;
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

function registerGroup(folder: FolderApi) {
    if (folderToGroupMap.has(folder)) return;
    const rec: GroupRecord = { folder };
    registeredGroups.push(rec);
    folderToGroupMap.set(folder, rec);
}

// startVisibilityLoop removed: visibility is updated when `setDebugElem` is called.

export function createDebug(tabIndex: number, cb: (group: FolderApi) => void) {
    if (!isDebugEnabled) return; // gate entirely
    debugUI();
    if (!debugTabPages || !debugTabPages[tabIndex]) return;
    const page = debugTabPages[tabIndex];
    const group = createDebugGroup(page, 'Group');
    if (!group) return;
    registerGroup(group);
    cb(group);
}

// -----------------------------
// Bindings (addBinding / refresh)
// -----------------------------
export function addBinding(folder: FolderApi | undefined, uniforms: Uniforms, uniformRef: { value: any }, opts: BindingOptions) {
    if (!isDebugEnabled || !folder) return;
    const group = folderToGroupMap.get(folder) || findAncestorGroup(folder);
    if (group && !group.uniforms) group.uniforms = uniforms;
    const proxy = { v: uniformRef.value };
    const handle = (folder as unknown as BindingHost).addBinding?.(proxy, 'v', opts);

    const inferredName = (() => {
        // attempt to infer uniform name (best-effort)
        if (!group?.uniforms) return opts?.label || 'uniform';
        for (const k in group.uniforms) {
            if ((group.uniforms as any)[k] === uniformRef) return k;
        }
        return opts?.label || 'uniform';
    })();

    handle?.on?.('change', ev => {
        const v = (ev as any).value;
        uniformRef.value = v; proxy.v = v;
        const key = getElementKeyFromUniforms(group?.uniforms);
        if (!debugStore[key]) debugStore[key] = {} as any;
        debugStore[key][inferredName] = { value: v };
    });

    // store for future refresh (external config)
    storedBindings.set(uniformRef, { proxy, handle });
    return handle;
}

// Refresh displayed values for a set of uniforms (after external config application)
export function refreshBindingsForUniforms(uniforms: Uniforms | undefined) {
    if (!isDebugEnabled || !uniforms) return;
    for (const k in uniforms) {
        const ref = (uniforms as any)[k];
        if (ref && typeof ref === 'object' && 'value' in ref) {
            const stored = storedBindings.get(ref);
            if (stored) {
                try { stored.proxy.v = ref.value; stored.handle?.refresh && stored.handle.refresh(); } catch { /* ignore */ }
            }
        }
    }
}

// Apply an initial per-element config block to uniforms, mirror into debug store, and refresh UI bindings.
// cfg expected shape: { uniformName: { value: any } }
export function applyInitialElementConfig(uniforms: Uniforms, cfg: Record<string, any> | undefined) {
    if (!cfg || !uniforms) return;
    try {
        for (const u in cfg) {
            if ((uniforms as any)[u] && typeof cfg[u] === 'object' && 'value' in cfg[u]) {
                try { (uniforms as any)[u].value = cfg[u].value; } catch { /* ignore */ }
            }
        }
        try { recordInitialConfig(uniforms, cfg); } catch { /* ignore */ }
        try { refreshBindingsForUniforms(uniforms); } catch { /* ignore */ }
    } catch { /* ignore */ }
}

export default debugUI;
