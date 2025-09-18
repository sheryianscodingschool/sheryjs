import gsap from "gsap";
import { DebugConfig, ImageEffectParams, Uniforms } from "../../types";
import { getAll } from "../../Utils";
import { ThreeHelper } from "../../helpers/ThreeHelper";

import * as THREE from 'three';

import { loadTextureForElement } from './helpers/texture';
import { createUniforms } from './helpers/uniforms';
import { createMaterial, createMesh } from './helpers/mesh';
import { createSharedResizeObserver, createMutationObserver } from './helpers/observers';
import { getSelectionManager } from './helpers/selection';
import { setInitialDebugConfig, refreshDebugForElement } from './helpers/debugUI';

interface Item {
    el: Element;
    material: THREE.ShaderMaterial;
    uniforms: Uniforms;
    mesh?: THREE.Mesh | null;
    textures?: THREE.Texture[];
    index?: number;
    switchTexture?: (dir?: number) => void;
}

export default class ImageEffect {

    private items: Item[] = [];
    private elToItem = new Map<Element, Item>();
    private sharedResizeObserver: ResizeObserver | null = null;
    private mutationObserver: MutationObserver | null = null;
    private sharedTextureLoader: THREE.TextureLoader | null = null;

    private maxAnisotropy: number = 1;
    // counter for generating stable data-key values for elements
    private keyCounter: number = 0;

    constructor(private selector: string, private opts: ImageEffectParams, private three: ThreeHelper) {
        three.create();

        this.sharedTextureLoader = new THREE.TextureLoader();

        // Get max anisotropy
        this.maxAnisotropy = this.three?.renderer?.capabilities?.getMaxAnisotropy?.() || 1;

    // register initial debug config (if user passed opts.config)
    try { setInitialDebugConfig(this.opts?.config as any); } catch {}

    // Start processing elements
    this.create();

        // Initialize selection overlay manager (kept outside of ImageEffect debug logic)
        if (this?.opts?.debug) getSelectionManager();

        // Setup mutation observer
        this.mutationObserver = createMutationObserver((el: Element) => this.elToItem.has(el) && this.removeItem(el));

    }

    private async initElement(el: HTMLElement, geometry: THREE.PlaneGeometry) {

        // Create item and uniforms first; populate textures/switcher inside helper
        const uniforms: Uniforms = {};
        const item: Item = { el, uniforms, material: {} as THREE.ShaderMaterial };
        const textures = await loadTextureForElement(
            el,
            this.sharedTextureLoader,
            this.maxAnisotropy,
            this.three,
            {
                uniforms,
                targetItem: item
            }
        );

        if (!textures || !textures.length) return;

        // create uniforms and material 
        Object.assign(uniforms, createUniforms(el, this?.opts?.debug));

        // Apply any initial debug config for this element (if present)
        try {
            const key = (el as HTMLElement).dataset?.key;
            if (key && this.opts?.config && (this.opts.config as any)[key]) {
                const cfg = (this.opts.config as any)[key];
                for (const u in cfg) {
                    if (uniforms[u] && typeof (cfg[u]) === 'object' && 'value' in cfg[u]) {
                        try { uniforms[u].value = cfg[u].value; } catch { }
                    }
                }
            }
        } catch {}
        // refresh debug pane controls for this element so they reflect applied values
    try { if (this.opts?.debug) refreshDebugForElement(el); } catch {}
        const extraDefines = (textures.length > 1) ? { USE_MULTIPLE_TEXTURES: '' } : undefined;
        const material = createMaterial(uniforms, extraDefines);

        const mesh = createMesh(geometry, material);
        this.three.scene.add(mesh, el);

        Object.assign(item, { material, mesh });

        // Register for click-to-select & outline if debug is enabled
        if (this?.opts?.debug) {
            getSelectionManager().register({ el, mesh, uniforms })
        }

        // Wire resize observer lazily
        if (!this.sharedResizeObserver) {
            this.sharedResizeObserver = createSharedResizeObserver((target: Element, w: number, h: number) => {
                const it = this.elToItem.get(target);
                if (!it) return;
                const newMeshAspect = (w && h) ? (w / h) : 1.0;
                const u = it.material.uniforms.uMeshAspect;
                if (u && typeof u.value === 'number' && Math.abs(u.value - newMeshAspect) > 1e-6) u.value = newMeshAspect;
            });
        }

        if (this.sharedResizeObserver) {
            this.sharedResizeObserver.observe(el as Element);
            this.elToItem.set(el, item);
        }

        this.items.push(item);

        // Hide original element only after textures are ready and mesh is created
        material.opacity = 1;
        gsap.set(el, { opacity: 0 });
    }


    async create() {
        const elements: NodeListOf<Element> = getAll(this.selector);

        [...elements].forEach((el: Element) => {
            const h = el as HTMLElement;
            if (!h.dataset.key) h.dataset.key = `shery-img-${++this.keyCounter}`;
        });

        const geometry = new THREE.PlaneGeometry(1, 1, 16, 16);

        // If IntersectionObserver is supported, lazily init when element is visible.
        if (typeof IntersectionObserver !== 'undefined') {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        observer.unobserve(entry.target);
                        this.initElement(entry.target as HTMLElement, geometry);
                    }
                });
            }, { root: null, threshold: 0.01 });

            [...elements].forEach(el => observer.observe(el));
        } else {
            // Fallback: init all immediately
            await Promise.all([...elements].map(el => this.initElement(el as HTMLElement, geometry)));
        }

    }

    public resize = (): void => {
        // No-op: sizing is handled by shared ResizeObserver which updates per-item uniforms
        // kept for API compatibility (called by consumers on window resize if desired)
    };

    public update = (dt?: number): void => {
        // Default to a reasonable fallback if dt isn't provided (assume ~60fps)
        const delta = typeof dt === 'number' && isFinite(dt) ? dt : (1 / 60);

        this.items.forEach((it) => {
            if (it.material.uniforms.uTime) it.material.uniforms.uTime.value += delta * it.material.uniforms.uTimeSpeed.value;
        });

    };

    // Note: no global switch methods; switching is available per-item via item.switchTexture

    // Remove a single element's item, unobserve and free resources
    public removeItem(el: Element) {
        const it = this.elToItem.get(el);
        if (!it) return;

        // unobserve element
        if (this.sharedResizeObserver) this.sharedResizeObserver.unobserve(el);

        // remove mesh from scene
        if (it.mesh) this.three.scene.remove(it.mesh);

        // unregister selection
        try { if (this?.opts?.debug) getSelectionManager().unregister(el); } catch { }

        // dispose material and textures
        try {
            if (it.material) {
                it.material.dispose && it.material.dispose();
            }
            if (it.textures && it.textures.length) {
                for (const t of it.textures) {
                    t && t.dispose && t.dispose();
                }
            }
        } catch (_) { }

        // remove from collections
        this.elToItem.delete(el);
        const idx = this.items.indexOf(it);
        if (idx >= 0) this.items.splice(idx, 1);
    }

    // Destroy the ImageEffect instance: disconnect observers and cleanup all items
    public destroy() {
        if (this.sharedResizeObserver) this.sharedResizeObserver.disconnect();
        if (this.mutationObserver) this.mutationObserver.disconnect();
        // cleanup items
        for (const it of [...this.items]) {
            if (it.el) this.removeItem(it.el);
        }
    }

}
