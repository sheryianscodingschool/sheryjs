import gsap from "gsap";
import { ImageEffectParams } from "../../types";
import { getAll } from "../../Utils";
import { ThreeHelper } from "../../helpers/ThreeHelper";
import { debugUI } from './helpers/debugUI';

import * as THREE from 'three';

import { loadTextureForElement } from './helpers/texture';
import { createUniforms } from './helpers/uniforms';
import { createMaterial, createMesh } from './helpers/mesh';
import { createSharedResizeObserver, createMutationObserver } from './helpers/observers';
import { TabApi } from "tweakpane";


interface Uniforms {
    [uniform: string]: { value: number | THREE.Texture | THREE.Vector2 | THREE.Color | boolean | string };
}

interface Item {
    el: Element;
    material: THREE.ShaderMaterial;
    uniforms: Uniforms;
    mesh?: THREE.Mesh | null;
    // All textures for this item (when multiple)
    textures?: THREE.Texture[];
    // Current texture index in the textures array
    index?: number;
    // Switch current texture: default next (dir=+1). Pass -1 to go back.
    switchTexture?: (dir?: number) => void;
}

export default class ImageEffect {

    private items: Item[] = [];
    private elToItem = new Map<Element, Item>();
    private sharedResizeObserver: ResizeObserver | null = null;
    private mutationObserver: MutationObserver | null = null;
    private sharedTextureLoader: THREE.TextureLoader | null = null;
    // no placeholders per user request

    private tabs?: TabApi | null;

    private maxAnisotropy: number = 1;

    private globalConfig: Uniforms = {}

    private debugConfig: Uniforms = {}

    constructor(private selector: string, private opts: ImageEffectParams, private three: ThreeHelper) {
        three.create();

        this.sharedTextureLoader = new THREE.TextureLoader();

        // Get max anisotropy
        this.maxAnisotropy = this.three?.renderer?.capabilities?.getMaxAnisotropy?.() || 1;

        // Start processing elements
        this.create();

        // Setup debug UI if requested
        if (this?.opts?.debug) this.tabs = debugUI(this.globalConfig, this.debugConfig);

        // Setup mutation observer
        this.mutationObserver = createMutationObserver((el: Element) => this.elToItem.has(el) && this.removeItem(el));

    }

    private async initElement(el: Element, geometry: THREE.PlaneGeometry) {

        // Create an empty uniforms object at the top and send it into the helper
        const uniforms: Uniforms = {};
        const { textures, switchTexture } = await loadTextureForElement(el, this.sharedTextureLoader, this.maxAnisotropy, this.three, { uniforms });

        if (!textures || !textures.length) return;

        // create uniforms and material 
        Object.assign(uniforms, createUniforms(this.opts, el));
        const extraDefines = (textures.length > 1) ? { USE_MULTIPLE_TEXTURES: '' } : undefined;
        const material = createMaterial(uniforms, extraDefines);

        const mesh = createMesh(geometry, material);
        this.three.scene.add(mesh, el);

        const item: Item = { el, material, uniforms, mesh, textures, index: 0 };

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

        // Attach switcher if provided; keep item.index/texture in sync on call site
        if (switchTexture) {
            item.switchTexture = (dir?: number) => {
                const idx = switchTexture(dir);
                item.index = idx;
            };
        }

        // Hide original element only after textures are ready and mesh is created
        material.opacity = 1;
        gsap.set(el, { opacity: 0 });
    }


    async create() {
        const elements = getAll(this.selector)

        const geometry = new THREE.PlaneGeometry(1, 1, 16, 16);

        // If IntersectionObserver is supported, lazily init when element is visible.
        if (typeof IntersectionObserver !== 'undefined') {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        observer.unobserve(entry.target);
                        this.initElement(entry.target as Element, geometry);
                    }
                });
            }, { root: null, threshold: 0.01 });

            [...elements].forEach(el => observer.observe(el));
        } else {
            // Fallback: init all immediately
            await Promise.all([...elements].map(el => this.initElement(el as Element, geometry)));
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
