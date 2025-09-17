import gsap from "gsap";
import { ImageEffectParams } from "../../types";
import { getAll } from "../../Utils";
import { ThreeHelper } from "../../helpers/ThreeHelper";
import { DebugHelper } from "../../helpers/DebugHelper";

import * as THREE from 'three';

import { createPlaceholderDataTexture } from '../../Utils';
import { loadTextureForElement } from './helpers/texture';
import { createMergedUniforms } from './helpers/uniforms';
import { createMaterial, createMesh } from './helpers/mesh';
import { createSharedResizeObserver, createMutationObserver } from './helpers/observers';


interface Uniforms {
    [uniform: string]: { value: number | THREE.Texture | THREE.Vector2 | THREE.Color | boolean | string };
}

interface Item {
    el: Element;
    material: THREE.ShaderMaterial;
    texture: THREE.Texture;
    uniforms: Uniforms;
    observer?: ResizeObserver | null;
    mesh?: THREE.Mesh | null;
}

export default class ImageEffect {

    private items: Item[] = [];
    private elToItem = new Map<Element, Item>();
    private sharedResizeObserver: ResizeObserver | null = null;
    private mutationObserver: MutationObserver | null = null;
    private sharedTextureLoader: THREE.TextureLoader | null = null;
    private sharedPlaceholderTexture: THREE.Texture | null = null;
    private debug?: DebugHelper | null = null;
    private maxAnisotropy: number = 1;

    constructor(private selector: string, private opts: ImageEffectParams, private three: ThreeHelper) {
        three.create()
        // prepare shared loader and placeholder
        try {
            this.sharedTextureLoader = new THREE.TextureLoader();
        } catch (_) { this.sharedTextureLoader = null; }
        try {
            this.sharedPlaceholderTexture = new THREE.Texture(createPlaceholderDataTexture());
            this.sharedPlaceholderTexture.needsUpdate = true;
        } catch (_) { this.sharedPlaceholderTexture = null; }
        try { this.maxAnisotropy = this.three.renderer.capabilities.getMaxAnisotropy ? this.three.renderer.capabilities.getMaxAnisotropy() : 1; } catch (_) { this.maxAnisotropy = 1; }
        // lazy-init: create materials/meshes only when element is visible
        this.create()

        // Debug pane (optional)
        try {
            if (this.opts && (this.opts as any).debug) {
                this.debug = new DebugHelper({ expanded: true });
                this.debug.addTab({
                    pages: [
                        { title: "Controls" },
                        { title: "Shape" },
                        { title: "Gooey" }
                    ]
                });
            }
        } catch (_) { this.debug = null; }
        // bind resize so consumers can call or window can trigger
        this.resize = this.resize.bind(this);
        window.addEventListener('resize', this.resize);
        // Setup mutation observer to detect removed elements and cleanup
        try {
            this.mutationObserver = createMutationObserver((el: Element) => {
                if (this.elToItem.has(el)) this.removeItem(el);
            });
        } catch (_) { this.mutationObserver = null; }
    }

    // Initialize a single element: load texture, create material and mesh
    private async initElement(el: Element, geometry: THREE.PlaneGeometry) {
        const src = el.getAttribute('src') ?? 'https://images.unsplash.com/photo-1756990683708-afd38ed20f1f?w=700&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxmZWF0dXJlZC1waG90b3MtZmVlZHwzNHx8fGVufDB8fHx8fA%3D%3D';

        // Delegate texture loading (images + videos) to helper
        const { texture, setupVideoTextureLater } = await loadTextureForElement(el, src, this.sharedTextureLoader, this.sharedPlaceholderTexture, this.maxAnisotropy, this.three);

        const texImage: any = texture.image || {};
        const texAspect = texImage && texImage.width && texImage.height ? (texImage.width / texImage.height) : 1.0;

        const rect = (el as HTMLElement).getBoundingClientRect();
        const meshAspect = rect.width && rect.height ? rect.width / rect.height : 1.0;

        // Build uniforms (scaleMode + shape + base)
        const uniforms = createMergedUniforms(texture, meshAspect, texAspect, this.opts, el) as any;

        // Create material and mesh using helpers
        const material = createMaterial(uniforms);
        const mesh = createMesh(geometry, material);
        this.three.scene.add(mesh, el);

        // Keep item and register resize observer
        const item: Item = { el, material: material, texture, uniforms, observer: null, mesh } as Item;

        if (!this.sharedResizeObserver) {
            this.sharedResizeObserver = createSharedResizeObserver((target: Element, w: number, h: number) => {
                const it = this.elToItem.get(target);
                if (!it) return;
                try {
                    const newMeshAspect = (w && h) ? (w / h) : 1.0;
                    const u = it.material.uniforms.uMeshAspect;
                    if (u && typeof u.value === 'number' && Math.abs(u.value - newMeshAspect) > 1e-6) {
                        u.value = newMeshAspect;
                    }
                } catch (_) { }
            });
        }

        if (this.sharedResizeObserver) {
            try {
                this.sharedResizeObserver.observe(el as Element);
                this.elToItem.set(el, item);
            } catch (_) { }
        }

        this.items.push(item);

        // If video upgrade exists, run it
        if (setupVideoTextureLater) {
            setupVideoTextureLater(material, uniforms).catch(() => { });
        }

        // keep same fade-in behavior
        material.opacity = 1;
        gsap.to(el, { opacity: 0 });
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
        // Update mesh aspect uniform for each tracked item so shader can do 'cover' sampling
        this.items.forEach((it) => {
            const rect = (it.el as HTMLElement).getBoundingClientRect();
            const meshAspect = rect.width && rect.height ? rect.width / rect.height : 1.0;
            if (it.material.uniforms.uMeshAspect) it.material.uniforms.uMeshAspect.value = meshAspect;
        });
    };

    // Remove a single element's item, unobserve and free resources
    public removeItem(el: Element) {
        const it = this.elToItem.get(el);
        if (!it) return;

        // unobserve element
        try { this.sharedResizeObserver && this.sharedResizeObserver.unobserve(el); } catch (_) { }

        // remove mesh from scene
        try {
            if (it.mesh) this.three.scene.remove(it.mesh);
        } catch (_) { }

        // dispose material and texture
        try {
            if (it.material) {
                it.material.dispose && it.material.dispose();
            }
            if (it.texture) {
                try { it.texture.dispose && it.texture.dispose(); } catch (_) { }
            }
        } catch (_) { }

        // remove from collections
        this.elToItem.delete(el);
        const idx = this.items.indexOf(it);
        if (idx >= 0) this.items.splice(idx, 1);
    }

    // Destroy the ImageEffect instance: disconnect observers and cleanup all items
    public destroy() {
        try { this.sharedResizeObserver && this.sharedResizeObserver.disconnect(); } catch (_) { }
        try { this.mutationObserver && this.mutationObserver.disconnect(); } catch (_) { }
        // cleanup items
        for (const it of [...this.items]) {
            try { if (it.el) this.removeItem(it.el); } catch (_) { }
        }
        // dispose debug helper if created
        try { this.debug && this.debug.dispose(); } catch (_) { }
        this.debug = null;
        // remove global listeners
        try { window.removeEventListener('resize', this.resize); } catch (_) { }
    }

    public update = (dt?: number): void => {
        // Default to a reasonable fallback if dt isn't provided (assume ~60fps)
        const delta = typeof dt === 'number' && isFinite(dt) ? dt : (1 / 60);

        this.items.forEach((it) => {
            if (it.material.uniforms.uTime) it.material.uniforms.uTime.value += delta * it.material.uniforms.uTimeSpeed.value;
        });

    };
}
