// removed gsap usage for instant hide
import { ImageEffectParams } from "../../types";
import { getAll } from "../../Utils";
import { ThreeHelper } from "../../helpers/ThreeHelper";

import * as THREE from 'three';

import vertexShader from './shaders/vertex.glsl'
import fragmentShader from './shaders/fragment.glsl'
import scaleModeHelper from './features/scaleMode'
import { createTextureFromElement, createTexturesFromContainer, createTexturesFromContainerNonBlocking } from './helpers'


interface Uniforms {
    [uniform: string]: { value: number | THREE.Texture | THREE.Vector2 | THREE.Color | boolean | string };
}

interface Item {
    el: Element;
    material: THREE.ShaderMaterial;
    texture: THREE.Texture;
    uniforms: Uniforms;
}

export default class ImageEffect {

    // keep track of materials so we can update uniforms (mesh aspect) on resize
    private items: Item[] = [];

    constructor(private selector: string, private opts: ImageEffectParams, private three: ThreeHelper) {
        three.create()
        this.create()
        this.resize = this.resize.bind(this);
        window.addEventListener('resize', this.resize);
    }

    private async initElement(el: Element, geometry: THREE.PlaneGeometry) {
        // If this element is a container (e.g., <div>) with multiple media
        // children, create placeholder textures immediately and load actual
        // textures asynchronously so we don't block rendering.
        let textures: THREE.Texture[] = [];
        let texture: THREE.Texture;
        if ((el as HTMLElement).tagName && (el as HTMLElement).tagName.toLowerCase() === 'div') {
            textures = createTexturesFromContainerNonBlocking(el, this.three, (index: number, tex: THREE.Texture) => {
                // when a child texture loads, update uniforms on the material (if present)
                const it = this.items.find(i => i.el === el);
                if (!it) return;
                // if this index becomes the current, swap uTexture
                if (it.material.uniforms && it.material.uniforms.uTexture && index === 0) {
                    it.material.uniforms.uTexture.value = tex;
                    // If this loaded texture is a real texture (not placeholder), hide the source element now
                    try {
                        if (!(tex instanceof THREE.DataTexture)) {
                            (el as HTMLElement).style.opacity = '0';
                        }
                    } catch (e) { }
                }
                // update prev/next if multiple textures
                const len = textures.length;
                if (len > 1) {
                    (it.material.uniforms as any).uPrevTexture.value = textures[(0 - 1 + len) % len];
                    (it.material.uniforms as any).uNextTexture.value = textures[(0 + 1) % len];
                }
            });
            texture = textures[0];
        } else {
            texture = await createTextureFromElement(el, this.three);
        }
        const texImage: any = texture.image || {};
        const texAspect = texImage && texImage.width && texImage.height ? (texImage.width / texImage.height) : 1.0;

        const rect = (el as HTMLElement).getBoundingClientRect();
        const meshAspect = rect.width && rect.height ? rect.width / rect.height : 1.0;

        const optMode = (this.opts && (this.opts as any).scaleMode);
        const scaleModeNum = scaleModeHelper.resolve(optMode, el);
        const scaleUniforms = scaleModeHelper.createUniforms(scaleModeNum);

        const baseUniforms = {
            uTexture: { value: texture },
            uMeshAspect: { value: meshAspect },
            uTexAspect: { value: texAspect },
            uTime: { value: 0 },
            uTimeSpeed: { value: 1 }
        };

        const uniforms = {
            ...baseUniforms,
            ...scaleUniforms
        };

        const material = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            uniforms,
            defines: { USE_SCALE_MODE_UNIFORM: '' },
            opacity: 0,
            transparent: true
        })

        material.needsUpdate = true
        const img: any = texture.image;
        if (img) {
            const updateTexAspect = () => {
                // For videos the properties can be videoWidth/videoHeight
                const w = img.width || img.naturalWidth || img.videoWidth;
                const h = img.height || img.naturalHeight || img.videoHeight;
                if (w && h) {
                    const realAspect = w / h;
                    if (material.uniforms.uTexAspect) material.uniforms.uTexAspect.value = realAspect;
                }
            };

            updateTexAspect();

            // If this is an HTMLImageElement, hook its onload to update aspect
            if (img && typeof img.addEventListener === 'function') {
                const onLoadHandler = () => updateTexAspect();
                img.addEventListener('load', onLoadHandler);
            }
        }

        const mesh = new THREE.Mesh(geometry, material);
        this.three.scene.add(mesh, el);
        const item: Item = { el, material: material, texture, uniforms };

        // If we have multiple (placeholder) textures, expose prev/next uniforms
        if (textures.length > 1) {
            item.material.defines = { ...item.material.defines, USE_MULTIPLE_TEXTURES: '' };
            (item.material.uniforms as any).uPrevTexture = { value: textures[(0 - 1 + textures.length) % textures.length] };
            (item.material.uniforms as any).uNextTexture = { value: textures[(0 + 1) % textures.length] };
        }

        this.items.push(item);
        material.opacity = 1;

        // Hide original element only after a real texture is available.
        try {
            if (textures.length > 0) {
                // container: if first texture is already real (not placeholder), hide now
                if (!(texture instanceof THREE.DataTexture)) {
                    (el as HTMLElement).style.opacity = '0';
                }
                // otherwise we will hide in the non-blocking onLoad callback when index 0 loads
            } else {
                // single element case: hide immediately only if texture is not a placeholder
                if (!(texture instanceof THREE.DataTexture)) {
                    (el as HTMLElement).style.opacity = '0';
                }
            }
        } catch (e) { }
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

    public update = (dt?: number): void => {
        // Default to a reasonable fallback if dt isn't provided (assume ~60fps)
        const delta = typeof dt === 'number' && isFinite(dt) ? dt : (1 / 60);

        this.items.forEach((it) => {
            if (it.material.uniforms.uTime) it.material.uniforms.uTime.value += delta * it.material.uniforms.uTimeSpeed.value;
        });

    };
}
