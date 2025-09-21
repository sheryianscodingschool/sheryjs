import gsap from "gsap";
import { ImageEffectParams, Uniforms } from "../../types";
import { getAll } from "../../Utils";
import { ThreeHelper } from "../../helpers/ThreeHelper";

import * as THREE from 'three';

import { loadTextureForElement } from './helpers/texture';
import { createMesh } from './helpers/mesh';
import { createSharedResizeObserver, createMutationObserver } from './helpers/observers';
import { configureDebug } from './helpers/debugUI';
import { MouseHelper } from './helpers/mouseHelper';
import { bumpLayoutEpoch } from './helpers/rectCache';
import { UniformsBuilder } from './helpers/uniforms';

interface Item {
    el: Element;
    material: THREE.ShaderMaterial;
    uniforms: Uniforms;
    uniformsBuilder: UniformsBuilder;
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
    private keyCounter: number = 0;
    // helper that computes mouse/intercept state for items
    public mouseHelper: MouseHelper;

    constructor(private selector: string, private opts: ImageEffectParams, private three: ThreeHelper) {
        three.create();

        // initialize mouse helper
        this.mouseHelper = new MouseHelper(this.three);

        this.sharedTextureLoader = new THREE.TextureLoader();

        // Get max anisotropy
        this.maxAnisotropy = this.three?.renderer?.capabilities?.getMaxAnisotropy?.() || 1;


        // Configure debug globally for features (so they don't need to accept debug param each time)
        try { configureDebug(!!this.opts?.debug); } catch { }

        // Start processing elements
        this.create();

    // Selection manager removed; rely on uIsSelected uniform + debug folder visibility loop.

        // Setup mutation observer
        this.mutationObserver = createMutationObserver((el: Element) => {
            // Any structural DOM mutation near our elements can alter layout positions
            bumpLayoutEpoch();
            if (this.elToItem.has(el)) this.removeItem(el);
        });

        // Global layout-affecting events
        window.addEventListener('resize', bumpLayoutEpoch, { passive: true });
        window.addEventListener('scroll', bumpLayoutEpoch, { passive: true, capture: true });

    }

    private async initElement(el: HTMLElement, geometry: THREE.PlaneGeometry) {

        // Create item and uniforms first; populate textures/switcher inside helper
        const uniforms: Uniforms = {};
        const uniformsBuilder = new UniformsBuilder(el, this.mouseHelper);

        const item: Item = { el, uniforms, uniformsBuilder, material: {} as THREE.ShaderMaterial };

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

        Object.assign(uniforms, uniformsBuilder.getUniforms());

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
        } catch { }

    // No per-element debug refresh needed; bindings update directly on change.

        const mesh = createMesh(geometry, textures, uniforms);
        this.three.scene.add(mesh, el);

        Object.assign(item, { mesh });

        // Selection registration removed; selection now driven by uIsSelected uniform externally.

        // Wire resize observer lazily
        if (!this.sharedResizeObserver) {
            this.sharedResizeObserver = createSharedResizeObserver((target: Element, w: number, h: number) => {
                const it = this.elToItem.get(target);
                if (!it) return;
                const newMeshAspect = (w && h) ? (w / h) : 1.0;
                const u = it.uniforms.uMeshAspect;
                if (u && typeof u.value === 'number' && Math.abs(u.value - newMeshAspect) > 1e-6) u.value = newMeshAspect;
            });
        }

        if (this.sharedResizeObserver) {
            this.sharedResizeObserver.observe(el as Element);
            this.elToItem.set(el, item);
        }

        this.items.push(item);

        // Hide original element only after textures are ready and mesh is created
        mesh.material.opacity = 1;
        gsap.set(el, { opacity: 0 });
    }


    async create() {
        const elements: NodeListOf<Element> = getAll(this.selector);

        [...elements].forEach((el: Element) => {
            const h = el as HTMLElement;
            h.classList.add('____sheryImageEffectItem');
            h.draggable = false;
            if (!h.dataset.key) h.dataset.key = `SJS-IEK-${++this.keyCounter}`;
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
        this.items.forEach((it) => {
            if (it.material && it.uniforms.uResolution) {
                it.uniforms.uResolution.value.x = innerWidth;
                it.uniforms.uResolution.value.y = innerHeight;
            }
        });
    };

    public update = (dt?: number): void => {
        // Default to a reasonable fallback if dt isn't provided (assume ~60fps)
        const delta = typeof dt === 'number' && isFinite(dt) ? dt : (1 / 60);

        this.items.forEach((it) => {
            it.uniformsBuilder.update(delta);
        });

        // Mouse helper now used on-demand inside UniformsBuilder; no per-frame batch update needed.
    };


    // Remove a single element's item, unobserve and free resources
    public removeItem(el: Element) {
        const it = this.elToItem.get(el);
        if (!it) return;

        // unobserve element
        if (this.sharedResizeObserver) this.sharedResizeObserver.unobserve(el);

        // remove mesh from scene
        if (it.mesh) this.three.scene.remove(it.mesh);

    // Selection manager removed – no unregister necessary.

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
        // Remove global listeners
        window.removeEventListener('resize', bumpLayoutEpoch);
        window.removeEventListener('scroll', bumpLayoutEpoch, true as any);
        if (this.sharedResizeObserver) this.sharedResizeObserver.disconnect();
        if (this.mutationObserver) this.mutationObserver.disconnect();
        // cleanup items
        for (const it of [...this.items]) {
            if (it.el) this.removeItem(it.el);
        }
    }

}
