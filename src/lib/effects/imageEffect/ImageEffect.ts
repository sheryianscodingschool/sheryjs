import gsap from "gsap";
import * as THREE from 'three';

import { ImageEffectParams, obj, Uniforms } from "../../types";
import { getAll } from "../../Utils";
import { ThreeHelper } from "../../helpers/ThreeHelper";

import { loadTextureForElement } from './helpers/texture';
import { createMesh, createMaterial, getGeometry } from './helpers/mesh';
import { createSharedResizeObserver, createMutationObserver } from './helpers/observers';
import { configureDebug, applyInitialElementConfig, setDebugElem } from './helpers/debugUI';
import { MouseHelper } from './helpers/mouseHelper';
import { bumpLayoutEpoch } from './helpers/rectCache';
import { UniformsBuilder } from './helpers/uniforms';
import { resolveEffectName } from './helpers/effectRegistry';
import { setupSlideHandler } from './features/gooey';
import effectSelector from './features/effectSelector';

interface Item {
    el: Element;
    material: THREE.ShaderMaterial;
    uniforms: Uniforms;
    uniformsBuilder: UniformsBuilder;
    mesh?: THREE.Mesh | null;
    textures?: THREE.Texture[];
    index?: number;
    switchTexture?: (dir?: number) => void;
    effect?: string;
    setEffect?: (effect: string) => void;
    cleanup?: () => void;
}

const SCALE_MODES: Record<string, number> = { stretch: 0, cover: 1, contain: 2 };
const HOVER_MODES: Record<string, number> = { always: 0, enter: 1, leave: 2 };

export default class ImageEffect {

    /** Resolves once the preset (if any) is loaded and elements are being observed. */
    public ready: Promise<void>;

    private items: Item[] = [];
    private elToItem = new Map<Element, Item>();
    private sharedResizeObserver: ResizeObserver | null = null;
    private mutationObserver: MutationObserver | null = null;
    private intersectionObserver: IntersectionObserver | null = null;
    private sharedTextureLoader = new THREE.TextureLoader();
    private config: obj = {};
    private destroyed = false;

    private maxAnisotropy: number = 1;
    private static keyCounter = 0;
    public mouseHelper: MouseHelper;

    constructor(private selector: string, private opts: ImageEffectParams, private three: ThreeHelper) {
        three.create();

        this.mouseHelper = new MouseHelper(this.three);
        this.maxAnisotropy = this.three?.renderer?.capabilities?.getMaxAnisotropy?.() || 1;

        // Configure debug globally for features (so they don't need to accept debug param each time)
        configureDebug(!!this.opts?.debug, this.three);

        this.mutationObserver = createMutationObserver((el: Element) => {
            bumpLayoutEpoch();
            if (this.elToItem.has(el)) this.removeItem(el);
        });

        window.addEventListener('resize', bumpLayoutEpoch, { passive: true });
        window.addEventListener('scroll', bumpLayoutEpoch, { passive: true, capture: true });

        this.ready = this.loadConfig().then(() => this.create());
    }

    private async loadConfig() {
        if (this.opts.preset) {
            try {
                const res = await fetch(this.opts.preset);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                Object.assign(this.config, await res.json());
            } catch (err) {
                console.error(`[Shery] imageEffect: could not load preset "${this.opts.preset}"`, err);
            }
        }
        // inline config wins over the preset
        if (this.opts.config) Object.assign(this.config, this.opts.config);
    }

    /** Config block for an element: its own `data-key`, else the `*` block. */
    private configFor(el: HTMLElement): Record<string, any> | undefined {
        return this.config[el.dataset?.key || ''] ?? this.config['*'];
    }

    /** Applies the typed options (scaleMode, hover, gooey, shapeModifier) on top of the defaults. */
    private applyOptions(uniforms: Uniforms) {
        const o = this.opts;
        const set = (name: string, value: any) => {
            if (value !== undefined && uniforms[name]) uniforms[name].value = value;
        };

        if (o.scaleMode !== undefined) set('uScaleMode', typeof o.scaleMode === 'string' ? SCALE_MODES[o.scaleMode] : o.scaleMode);
        if (o.hover !== undefined) set('uEffectHover', HOVER_MODES[o.hover] ?? 0);
        if (o.gooey !== undefined) set('uGooeyEffect', o.gooey);

        const s = o.shapeModifier;
        if (s) {
            set('uShapeRadius', s.shapeRadius);
            set('uShapeEdgeSoftness', s.shapeEdgeSoftness);
            set('uIgnoreShapeAspect', s.ignoreShapeAspect);
            set('uSquareShape', s.squareShape);
            if (s.shapePosition) uniforms.uShapePosition?.value.set(...s.shapePosition);
            if (s.shapeScale) uniforms.uShapeScale?.value.set(...s.shapeScale);
        }
    }

    private async initElement(el: HTMLElement) {
        if (this.destroyed || this.elToItem.has(el)) return;

        const uniforms: Uniforms = {};
        const uniformsBuilder = new UniformsBuilder(el, this.mouseHelper);
        const item: Item = { el, uniforms, uniformsBuilder, material: {} as THREE.ShaderMaterial };

        const textures = await loadTextureForElement(
            el,
            this.sharedTextureLoader,
            this.maxAnisotropy,
            this.three,
            { uniforms, targetItem: item }
        );

        if (this.destroyed || !textures || !textures.length) {
            uniformsBuilder.dispose();
            return;
        }
        item.textures = textures;

        Object.assign(uniforms, uniformsBuilder.getUniforms());
        this.applyOptions(uniforms);

        // The element's config may pick its own effect; it decides which uniforms exist
        const cfg = this.configFor(el);
        const effect = resolveEffectName(cfg?.__uEffect?.value ?? this.opts.style);
        uniforms.__uEffect.value = effect;
        item.effect = effect;

        // Adds the effect's uniforms and its debug controls
        effectSelector(uniforms, effect, (next) => item.setEffect?.(next));

        // All uniforms exist now, so every config value can land
        cfg && applyInitialElementConfig(uniforms, cfg);

        const mesh = createMesh(textures, uniforms, effect);
        // autoHide: meshes of off-screen, zero-size or detached elements are not drawn
        this.three.scene.add(mesh, el, { autoHide: true });
        item.mesh = mesh;
        uniformsBuilder.attachMesh(mesh);
        if (this.opts.debug) setDebugElem();
        item.material = mesh.material as THREE.ShaderMaterial;

        item.setEffect = (next: string) => {
            if (item.effect === next || !item.mesh) return;
            item.material?.dispose?.();
            const material = createMaterial({ textures: item.textures || [], uniforms: item.uniforms, effect: next });
            material.opacity = 1;
            item.mesh.material = material;
            item.mesh.geometry = getGeometry(next);
            item.material = material;
            item.effect = next;
        };

        const offSlides = setupSlideHandler(el, uniforms, item, this.opts.slideTrigger ?? 'click');
        item.cleanup = () => {
            offSlides();
            uniformsBuilder.dispose();
        };

        if (!this.sharedResizeObserver) {
            this.sharedResizeObserver = createSharedResizeObserver((target: Element, w: number, h: number) => {
                const it = this.elToItem.get(target);
                if (!it) return;
                const aspect = (w && h) ? (w / h) : 1.0;
                const u = it.uniforms.uMeshAspect;
                if (u && typeof u.value === 'number' && Math.abs(u.value - aspect) > 1e-6) u.value = aspect;
            });
        }
        this.sharedResizeObserver?.observe(el);
        this.elToItem.set(el, item);
        this.items.push(item);

        try {
            this.opts.setUniforms?.(uniforms, el);
        } catch (err) {
            console.error('[Shery] imageEffect: setUniforms callback threw', err);
        }

        // Hide the original element only once the mesh can take its place
        mesh.material.opacity = 1;
        gsap.set(el, { opacity: 0 });
    }

    private safeInit(el: HTMLElement) {
        this.initElement(el).catch((err) => {
            console.error('[Shery] imageEffect: could not set up element', el, err);
        });
    }

    private create() {
        if (this.destroyed) return;
        const elements = [...getAll<HTMLElement>(this.selector)];

        elements.forEach((h) => {
            h.classList.add('____sheryImageEffectItem');
            h.draggable = false;
            if (!h.dataset.key) h.dataset.key = `SJS-IEK-${++ImageEffect.keyCounter}`;
        });

        // Lazily init when an element first comes near the viewport
        if (typeof IntersectionObserver !== 'undefined') {
            this.intersectionObserver = new IntersectionObserver((entries, observer) => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    observer.unobserve(entry.target);
                    this.safeInit(entry.target as HTMLElement);
                });
            }, { root: null, rootMargin: '200px', threshold: 0.01 });
            elements.forEach(el => this.intersectionObserver!.observe(el));
        } else {
            elements.forEach(el => this.safeInit(el));
        }
    }

    public resize = (): void => {
        this.items.forEach((it) => {
            if (it.uniforms.uResolution) it.uniforms.uResolution.value.set(innerWidth, innerHeight);
        });
    };

    public update = (dt?: number): void => {
        const delta = typeof dt === 'number' && isFinite(dt) ? dt : (1 / 60);
        this.items.forEach((it) => it.uniformsBuilder.update(delta));
    };

    /** Removes one element's mesh and frees its GPU resources. */
    public removeItem(el: Element) {
        const it = this.elToItem.get(el);
        if (!it) return;

        this.sharedResizeObserver?.unobserve(el);
        if (it.mesh) this.three.scene.remove(it.mesh);
        it.cleanup?.();

        try {
            it.material?.dispose?.();
            it.textures?.forEach((t) => t?.dispose?.());
        } catch (_) { }

        gsap.set(el, { opacity: 1 });
        (el as HTMLElement).classList?.remove('____sheryImageEffectItem');

        this.elToItem.delete(el);
        const idx = this.items.indexOf(it);
        if (idx >= 0) this.items.splice(idx, 1);
    }

    /** Disconnects observers and removes every element's mesh. */
    public destroy() {
        this.destroyed = true;
        window.removeEventListener('resize', bumpLayoutEpoch);
        window.removeEventListener('scroll', bumpLayoutEpoch, true);
        this.sharedResizeObserver?.disconnect();
        this.mutationObserver?.disconnect();
        this.intersectionObserver?.disconnect();
        for (const it of [...this.items]) this.removeItem(it.el);
    }
}
