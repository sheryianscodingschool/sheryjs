import { SolidAttributes, SolidViewerParams } from "../../types";
import { solidViewer } from "./legacy/solidViewer";

/**
 * GLTF model viewer rendered into the area of a DOM element.
 * Wraps the v1 implementation so it runs on SJ2's shared animation loop.
 */
export default class SolidViewer {
    public ready: Promise<SolidViewer>;
    // Filled in once models load (same fields v1's solidViewer resolved with)
    public scene?: SolidAttributes['scene'];
    public camera?: SolidAttributes['camera'];
    public renderer?: SolidAttributes['renderer'];
    public models: SolidAttributes['models'] = [];
    public mixers: SolidAttributes['mixers'] = [];
    public animations: SolidAttributes['animations'] = [];
    public group?: SolidAttributes['group'];
    private loops: Array<() => void> = [];
    private cleanups: Array<() => void> = [];
    private destroyed = false;

    constructor(selector: string, opts: SolidViewerParams = {}) {
        this.ready = solidViewer(selector, opts, this.loops, this.cleanups).then((attr) => {
            if (!attr) throw new Error(`solidViewer: no element matches "${selector}"`);
            Object.assign(this, attr);
            return this;
        });
    }

    public update = () => {
        if (!this.destroyed) this.loops.forEach((fn) => fn());
    };

    // The viewer listens for window resize itself
    public resize = () => { };

    public destroy() {
        this.destroyed = true;
        this.loops.length = 0;
        this.cleanups.forEach((fn) => { try { fn(); } catch { /* already gone */ } });
        this.cleanups = [];
    }
}
