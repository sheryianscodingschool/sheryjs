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
    texture: THREE.Texture;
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

        // Unified loading: helper handles div children internally and returns array
        const { ready } = await loadTextureForElement(el, this.sharedTextureLoader, this.maxAnisotropy, this.three);
        const texArr = await (ready ? ready.catch(() => []) : Promise.resolve([])) as THREE.Texture[];

        if (!texArr.length) return;

        const texture = texArr[0];
        const img0: any = (texture as any).image || {};
        const texAspect = (img0.width && img0.height) ? (img0.width / img0.height) : ((img0.videoWidth && img0.videoHeight) ? (img0.videoWidth / img0.videoHeight) : 1);

        const elH = el as HTMLElement;
        let w = 0, h = 0;

        const rect = elH.getBoundingClientRect();
        w = rect.width || 0;
        h = rect.height || 0;

        const meshAspect = (w && h) ? (w / h) : 1.0;

        const uniforms = createUniforms(texture, meshAspect, texAspect, this.opts, el) as any;
        const textures = texArr;
        let index = 0; // start at first texture
        if (textures.length > 1) {
            const prev = textures[(index - 1 + textures.length) % textures.length]; // last when index=0
            const next = textures[(index + 1) % textures.length];
            uniforms.uPrevTexture = { value: prev };
            uniforms.uNextTexture = { value: next };
        }

        const material = texArr.length > 1 ? createMaterial(uniforms, { USE_MULTIPLE_TEXTURES: '' }) : createMaterial(uniforms);
        const mesh = createMesh(geometry, material);
        this.three.scene.add(mesh, el);

        const item: Item = { el, material, texture, uniforms, mesh } as Item;
        // attach textures and switching logic
        item.textures = textures;
        item.index = index;
        item.switchTexture = (dir: number = 1) => {
            if (!item.textures || item.textures.length === 0) return;
            const n = item.textures.length;
            item.index = ((item.index ?? 0) + dir) % n;
            if (item.index < 0) item.index += n;
            const cur = item.textures[item.index];
            const prev = item.textures[(item.index - 1 + n) % n];
            const next = item.textures[(item.index + 1) % n];

            // update uniforms
            item.uniforms.uTexture.value = cur;
            if (n > 1) {
                if (item.uniforms.uPrevTexture) item.uniforms.uPrevTexture.value = prev;
                else (item.uniforms as any).uPrevTexture = { value: prev };
                if (item.uniforms.uNextTexture) item.uniforms.uNextTexture.value = next;
                else (item.uniforms as any).uNextTexture = { value: next };
            }

            // update aspect for new current texture
            const img: any = (cur as any).image || {};
            const w0 = (img.width || img.videoWidth) || 1;
            const h0 = (img.height || img.videoHeight) || 1;
            if (item.uniforms.uTexAspect) item.uniforms.uTexAspect.value = Math.max(1, w0) / Math.max(1, h0);

            try { this.three.renderer.initTexture(cur as any); } catch { }
            item.material.needsUpdate = true;
            item.texture = cur;
        };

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

    // Remove a single element's item, unobserve and free resources
    public removeItem(el: Element) {
        const it = this.elToItem.get(el);
        if (!it) return;

        // unobserve element
        if (this.sharedResizeObserver) this.sharedResizeObserver.unobserve(el);

        // remove mesh from scene
        if (it.mesh) this.three.scene.remove(it.mesh);

        // dispose material and texture
        try {
            if (it.material) {
                it.material.dispose && it.material.dispose();
            }
            if (it.texture) {
                it.texture.dispose && it.texture.dispose();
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
