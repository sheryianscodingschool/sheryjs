// Minimal debug UI (pared down to essentials)
import { DebugHelper } from '../../../helpers/DebugHelper';
import { Uniforms } from '../../../types';
import { FolderApi, TabPageApi } from 'tweakpane';

// Internal state
let pane: DebugHelper | undefined;
let tabPages: TabPageApi[] | undefined;
let debugEnabled = false; // set via configureDebug()

interface Group { folder: FolderApi; uniforms?: Uniforms }
const groups: Group[] = [];
const groupLookup = new WeakMap<FolderApi, Group>();
let visLoopActive = false;

export function configureDebug(enable: boolean) { debugEnabled = enable; }

export function debugUI() {
    if (!debugEnabled) return undefined;
    if (pane) return pane;
    pane = new DebugHelper({ title: 'ImageEffect Debug', width: 320 });
    const tab = pane.addTab({ pages: [ { title: 'Controls' }, { title: 'Shape' }, { title: 'Gooey' } ] });
    tabPages = tab.pages;
    startVisibilityLoop();
    return pane;
}

// Folder creation with style trim (exact user-requested implementation)
type AddFolderCapable = { addFolder?: (opts: { title: string }) => FolderApi };
export function createDebugGroup(container: TabPageApi | FolderApi, title: string = 'Group'): FolderApi | undefined {
    if (!debugEnabled) return undefined;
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
    if (groupLookup.has(folder)) return;
    const rec: Group = { folder };
    groups.push(rec);
    groupLookup.set(folder, rec);
}

function startVisibilityLoop() {
    if (!debugEnabled || visLoopActive) return;
    visLoopActive = true;
    const frame = () => {
        if (!debugEnabled) return; // stop updating if debug disabled later
        for (const g of groups) {
            const sel = g.uniforms?.uIsSelected?.value;
            const selected = typeof sel === 'number' ? sel > 0.5 : !!sel;
            (g.folder as any).hidden = !selected;
        }
        requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
}

export function createDebug(tabIndex: number, cb: (group: FolderApi) => void) {
    if (!debugEnabled) return; // gate entirely
    debugUI();
    if (!tabPages || !tabPages[tabIndex]) return;
    const page = tabPages[tabIndex];
    const group = createDebugGroup(page, 'Group');
    if (!group) return;
    registerGroup(group);
    cb(group);
}

interface BindingHandle { on?: (evt: string, fn: (e: { value: any }) => void) => void }
type BindingOptions = Record<string, unknown> & { label?: string };
type BindingHost = { addBinding?: (obj: any, key: string, opts?: BindingOptions) => BindingHandle };

export function addBinding(folder: FolderApi | undefined, uniforms: Uniforms, uniformRef: { value: any }, opts: BindingOptions) {
    if (!debugEnabled || !folder) return;
    // Associate uniforms with the top-level group containing this folder.
    const group = groupLookup.get(folder) || findAncestorGroup(folder);
    if (group && !group.uniforms) group.uniforms = uniforms;
    const proxy = { v: uniformRef.value };
    const handle = (folder as unknown as BindingHost).addBinding?.(proxy, 'v', opts);
    handle?.on?.('change', ev => { const v = (ev as any).value; uniformRef.value = v; proxy.v = v; });
    return handle;
}

function findAncestorGroup(folder: FolderApi): Group | undefined {
    const el = (folder as any).element as HTMLElement | undefined;
    if (!el) return;
    for (const g of groups) {
        const gel = (g.folder as any).element as HTMLElement | undefined;
        if (gel && gel !== el && gel.contains(el)) return g;
    }
    return undefined;
}

export default debugUI;
