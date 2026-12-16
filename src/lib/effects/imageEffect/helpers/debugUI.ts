// Minimal debug UI (pared down to essentials)
import { DebugHelper } from '../../../helpers/DebugHelper';
import { ThreeHelper } from '../../../helpers/ThreeHelper';
import { Uniforms } from '../../../types';
import { copyToClipboard } from '../../../Utils';
import { FolderApi, TabPageApi } from 'tweakpane';
import * as THREE from 'three';
import gsap from 'gsap';
import { getAvailableEffects } from './effectRegistry';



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
    const el = (uniforms).__el as HTMLElement | undefined;
    if (!el) return 'global';
    if (el.dataset && el.dataset.key) return el.dataset.key;
    if (el.id) return `#${el.id}`;
    return 'el';
}

export function setDebugElem() {
    if (!isDebugEnabled) return;

    // Show the first image's controls until the user clicks another image
    if (!registeredGroups.some((g) => g.uniforms?.uIsSelected?.value)) {
        const first = registeredGroups.find((g) => g.uniforms?.uIsSelected);
        if (first) first.uniforms!.uIsSelected.value = true;
    }

    // Update folder visibility immediately based on uIsSelected
    for (const g of registeredGroups) {
        const sel = g.uniforms?.uIsSelected?.value;
        g.folder.hidden = !sel;
        if (debugMesh && threeInstance && sel && g.uniforms && g.uniforms.__el) {
            !debugMesh.visible && (debugMesh.visible = !!debugPane?.expanded);
            threeInstance.scene.setTracking(debugMesh, g.uniforms.__el as HTMLElement | null);
        }
    }

    return debugTabPages;
}

function findAncestorGroup(folder: FolderApi): GroupRecord | undefined {
    const el = (folder).element as HTMLElement | undefined;
    if (!el) return;
    for (const g of registeredGroups) {
        const gel = (g.folder).element as HTMLElement | undefined;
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
    return JSON.stringify(debugStore, null, pretty ? 2 : 0);
}

export function applyDebugConfig(cfg: DebugStore | undefined) {
    if (!cfg) return;
    for (const key in cfg) {
        if (!debugStore[key]) debugStore[key] = {};
        Object.assign(debugStore[key], cfg[key]);
    }

    // Attempt live application to existing groups
    for (const g of registeredGroups) {
        const k = getElementKeyFromUniforms(g.uniforms);
        const block = debugStore[k];
        if (!block) continue;
        for (const uniformName in block) {
            const rec = block[uniformName];
            const target = g.uniforms ? g.uniforms[uniformName] : undefined;
            if (target && typeof target === 'object' && 'value' in target) {
                target.value = rec.value;
            }
        }
    }
}

// Record initial (pre-change) uniform values coming from an external config (opts.config)
export function recordInitialConfig(uniforms: Uniforms, cfg: Record<string, any> | undefined) {
    if (!cfg) return;
    const key = getElementKeyFromUniforms(uniforms);
    if (!debugStore[key]) debugStore[key] = {};
    for (const u in cfg) {
        const target = (uniforms)[u];
        if (target && typeof target === 'object' && 'value' in target) {
            debugStore[key][u] = { value: target.value };
        }
    }
}

// -----------------------------
// Public API - enable / UI lifecycle
// -----------------------------
export function configureDebug(enable: boolean, three?: ThreeHelper) {
    // The panel is shared by every imageEffect on the page. Once one call asks for it,
    // later calls without debug must not switch it off again.
    if (!enable) return;
    isDebugEnabled = true;
    threeInstance = three || threeInstance;
    if (three && !debugMesh) {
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
    debugPane = new DebugHelper({ title: 'ImageEffect Debug', width: 340, expanded: true, top: 80 });
    debugPane.on('fold', () => debugMesh && (debugMesh.visible = !!debugPane?.expanded));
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
        copyToClipboard(exportDebugConfigJSON(true));
    });
}

// Folder creation with style trim (preserve original behavior)
export function createDebugGroup(container: TabPageApi | FolderApi, title: string = 'Group', isSubfolder: boolean = false): FolderApi | undefined {
    if (!isDebugEnabled) return undefined;
    const c = container as AddFolderCapable;
    const folder: FolderApi | undefined = c?.addFolder ? c.addFolder({ title }) : undefined;

    if (folder?.element) {
        const el = folder.element;
        el.parentElement && (el.parentElement.style.padding = '0');
        el.style.margin = '0';
        // Only strip header elements for top-level groups, not subfolders
        if (!isSubfolder && el.children.length >= 2) {
            el.removeChild(el.children[0]);
            el.removeChild(el.children[0]);
        }
    }
    // Only hide top-level groups - subfolders inherit visibility from parent
    if (folder && !isSubfolder) folder.hidden = true;
    return folder;
}

function registerGroup(folder: FolderApi, uniforms?: Uniforms) {
    if (folderToGroupMap.has(folder)) return;
    const rec: GroupRecord = { folder, uniforms };
    registeredGroups.push(rec);
    folderToGroupMap.set(folder, rec);
    // Immediately update visibility if uniforms provided
    if (uniforms) {
        const sel = uniforms.uIsSelected?.value;
        folder.hidden = !sel;
    }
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

export function getTabs() {
    if (!isDebugEnabled) return undefined;
    return debugTabPages;
}
// -----------------------------
// Bindings (addBinding / refresh)
// -----------------------------
export function addBinding(folder: FolderApi | undefined, uniforms: Uniforms, uniformRef: { value: any }, opts: BindingOptions) {
    if (!isDebugEnabled || !folder) return;
    const group = folderToGroupMap.get(folder) || findAncestorGroup(folder);
    if (group && !group.uniforms) {
        group.uniforms = uniforms;
        // Update visibility now that uniforms are associated
        const sel = uniforms.uIsSelected?.value;
        group.folder.hidden = !sel;
    }
    const proxy = { v: uniformRef.value };
    const handle = (folder as unknown as BindingHost).addBinding?.(proxy, 'v', opts);

    const inferredName = (() => {
        // attempt to infer uniform name (best-effort)
        if (!group?.uniforms) return opts?.label || 'uniform';
        for (const k in group.uniforms) {
            if ((group.uniforms)[k] === uniformRef) return k;
        }
        return opts?.label || 'uniform';
    })();

    handle?.on?.('change', ev => {
        const v = (ev).value;
        uniformRef.value = v; proxy.v = v;
        const key = getElementKeyFromUniforms(group?.uniforms);
        if (!debugStore[key]) debugStore[key] = {};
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
        const ref = (uniforms)[k];
        if (ref && typeof ref === 'object' && 'value' in ref) {
            const stored = storedBindings.get(ref);
            if (stored) {
                stored.proxy.v = ref.value;
                stored.handle?.refresh && stored.handle.refresh();
            }
        }
    }
}

// Apply an initial per-element config block to uniforms, mirror into debug store, and refresh UI bindings.
// cfg expected shape: { uniformName: { value: any } }
export function applyInitialElementConfig(uniforms: Uniforms, cfg: Record<string, any> | undefined) {
    if (!cfg || !uniforms) return;
    for (const u in cfg) {
        if (uniforms[u] && typeof cfg[u] === 'object' && 'value' in cfg[u]) uniforms[u].value = cfg[u].value;
    }
    recordInitialConfig(uniforms, cfg);
    refreshBindingsForUniforms(uniforms);
}

/**
 * Build effect options for dropdown
 */
export function getEffectOptions(): Record<string, string> {
    const effects = getAvailableEffects();
    const options: Record<string, string> = {};
    effects.forEach(name => {
        const displayName = name.charAt(0).toUpperCase() + name.slice(1);
        options[displayName] = name;
    });
    return options;
}

export default debugUI;
