import * as THREE from "three";
import { extendMaterial, extendShadows, type ShaderOptions } from "shader3";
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
    private extended = new Set<THREE.Material & { uniforms: Record<string, THREE.IUniform> }>();
    private clock = new THREE.Clock();

    constructor(selector: string, opts: SolidViewerParams = {}) {
        this.ready = solidViewer(selector, opts, this.loops, this.cleanups).then((attr) => {
            if (!attr) throw new Error(`solidViewer: no element matches "${selector}"`);
            Object.assign(this, attr);
            return this;
        });
    }

    public update = () => {
        if (this.destroyed) return;
        const dt = this.clock.getDelta();
        // Extended materials with a uTime uniform are advanced for you
        this.extended.forEach((m) => { if (m.uniforms.uTime) m.uniforms.uTime.value += dt; });
        this.loops.forEach((fn) => fn());
    };

    /**
     * Adds custom GLSL to the materials of loaded models (shader3's extendMaterial),
     * keeping three's lighting, shadows and fog. `target` is a node name inside the
     * models (e.g. "Sphere"), a model index, or an Object3D. Shadows follow the new
     * shape. A `uTime` uniform, if given, is advanced every frame.
     *
     * Vertex main() edits `s3_position` / `s3_normal`; fragment main() edits
     * `gl_FragColor` (stage 'end') or `diffuseColor` (stage 'diffuse').
     *
     * Returns the extended materials.
     */
    public extend(target: string | number | THREE.Object3D, options: ShaderOptions) {
        const roots: THREE.Object3D[] =
            typeof target === "number" ? [this.models[target]].filter(Boolean)
            : typeof target === "string" ? this.models.flatMap((m) => { const out: THREE.Object3D[] = []; m.traverse((o) => o.name === target && out.push(o)); return out; })
            : [target];
        const done: THREE.Material[] = [];
        roots.forEach((root) => root.traverse((o) => {
            const mesh = o as THREE.Mesh;
            if (!mesh.isMesh) return;
            (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((mat) => {
                const ext = extendMaterial(mat, options);
                this.extended.add(ext as any);
                done.push(ext);
            });
            if (mesh.castShadow && !Array.isArray(mesh.material)) extendShadows(mesh);
        }));
        if (!done.length) console.warn(`[Shery] solidViewer.extend: nothing matches ${String(target)}`);
        return done;
    }

    // The viewer listens for window resize itself
    public resize = () => { };

    public destroy() {
        this.destroyed = true;
        this.loops.length = 0;
        this.cleanups.forEach((fn) => { try { fn(); } catch { /* already gone */ } });
        this.cleanups = [];
    }
}
