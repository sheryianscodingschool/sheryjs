import gsap from "gsap";
import { CSSPlugin } from "gsap/CSSPlugin";

import {
    EffectHandle,
    FireworkTrailParams,
    FpsSettingParams,
    HoverWithMediaCircleParams,
    ImageEffectParams,
    ImageMaskerParams,
    MakeMagnetParams,
    MouseEnlargerParams,
    MouseFollowerParams,
    SolidViewerParams,
    TextAnimateParams,
} from "./types";
import { animate, resize } from "./Utils";
import MouseHelper from "./helpers/MouseHelper";
import { ThreeHelper } from "./helpers/ThreeHelper";

gsap.registerPlugin(CSSPlugin);

type Tick = (dt: number) => void;

//SECTION - Global kit
// Nothing touches the DOM until the first effect is created, so importing the
// library is safe during server-side rendering.

interface Kit {
    mouse: MouseHelper;
    three: ThreeHelper;
    updateItems: Set<Tick>;
    resizeItems: Set<() => void>;
}

let kit: Kit | null = null;

const fps = {
    interval: 0, // seconds between frames, 0 = uncapped
    acc: 0,
    graph: null as null | { begin(): void; end(): void },
};

function getKit(): Kit {
    if (kit) return kit;

    const mouse = new MouseHelper({ target: document.body });
    const three = new ThreeHelper(mouse.state);
    const updateItems = new Set<Tick>();
    const resizeItems = new Set<() => void>();

    kit = { mouse, three, updateItems, resizeItems };

    updateItems.add((dt) => mouse.update(dt));
    updateItems.add((dt) => three.update(dt));
    resizeItems.add(() => three.resize());

    resize(() => resizeItems.forEach((fn) => fn()));
    animate((dt) => {
        if (fps.interval > 0) {
            fps.acc += dt;
            if (fps.acc < fps.interval) return;
            dt = fps.acc - (fps.acc % fps.interval);
            fps.acc = fps.acc % fps.interval;
        }
        fps.graph?.begin();
        updateItems.forEach((fn) => fn(dt));
        fps.graph?.end();
    });

    return kit;
}

function logLoadError(name: string) {
    return (err: unknown) => {
        console.error(`[Shery] ${name} failed to load or start:`, err);
        return null;
    };
}

/**
 * Wraps a lazily loaded effect so every public function can return a handle
 * synchronously. `destroy()` works before or after the module has loaded.
 */
function lazyEffect<T>(
    name: string,
    start: (k: Kit) => Promise<{ instance: T; dispose: () => void }>
): EffectHandle<T> {
    let disposed = false;
    let dispose: (() => void) | null = null;

    const k = getKit();
    const ready = start(k)
        .then(({ instance, dispose: d }) => {
            dispose = d;
            if (disposed) d();
            return disposed ? null : instance;
        })
        .catch(logLoadError(name));

    return {
        ready,
        then: (onOk, onErr) => ready.then(onOk, onErr),
        destroy() {
            if (disposed) return;
            disposed = true;
            dispose?.();
        },
    };
}

/** Registers update/resize callbacks and returns a function that removes them. */
function track(k: Kit, update?: Tick, onResize?: () => void) {
    update && k.updateItems.add(update);
    onResize && k.resizeItems.add(onResize);
    return () => {
        update && k.updateItems.delete(update);
        onResize && k.resizeItems.delete(onResize);
    };
}

//!SECTION

//SECTION - Basic effects (DOM + GSAP)

let followerPromise: Promise<any> | null = null;

function loadFollower(k: Kit) {
    if (!followerPromise) {
        followerPromise = import("./effects/MouseFollower").then((m) => {
            const MouseFollower = m.default;
            const instance = new MouseFollower(k.mouse.state);
            track(k, instance.update);
            return instance;
        });
        followerPromise.catch(() => (followerPromise = null));
    }
    return followerPromise;
}

export function mouseFollower(opts: MouseFollowerParams = {}): EffectHandle {
    return lazyEffect("mouseFollower", async (k) => {
        const instance = await loadFollower(k);
        instance.create(opts);
        const offEnter = k.mouse.onEnter(instance.show);
        const offLeave = k.mouse.onLeave(instance.hide);
        return {
            instance,
            dispose: () => {
                offEnter();
                offLeave();
                instance.destroy();
            },
        };
    });
}

export function mouseEnlarger(selector: string, opts?: MouseEnlargerParams): EffectHandle {
    return lazyEffect("mouseEnlarger", async (k) => {
        const instance = await loadFollower(k);
        const elems = instance.enlarge(selector, opts);
        return { instance, dispose: () => instance.unenlarge(elems) };
    });
}

export function imageMasker(selector: string = "img", opts: ImageMaskerParams = {}): EffectHandle {
    return lazyEffect("imageMasker", async (k) => {
        const { default: ImageMasker } = await import("./effects/ImageMasker");
        const instance = new ImageMasker(selector, opts, k.mouse.state);
        const untrack = track(k, instance.update, instance.resize);
        return { instance, dispose: () => (untrack(), instance.destroy()) };
    });
}

export function makeMagnet(selector: string = "img", opts: MakeMagnetParams = {}): EffectHandle {
    return lazyEffect("makeMagnet", async (k) => {
        const { default: MakeMagnet } = await import("./effects/MakeMagnet");
        const instance = new MakeMagnet(selector, opts, k.mouse.state);
        const untrack = track(k, instance.update);
        return { instance, dispose: () => (untrack(), instance.destroy()) };
    });
}

export function textAnimate(selector: string, opts: TextAnimateParams = {}): EffectHandle {
    return lazyEffect("textAnimate", async () => {
        const { default: TextAnimator } = await import("./effects/TextAnimator");
        const instance = new TextAnimator(selector, opts);
        return { instance, dispose: () => instance.destroy() };
    });
}

export function hoverWithMediaCircle(selector: string, opts: HoverWithMediaCircleParams = {}): EffectHandle {
    return lazyEffect("hoverWithMediaCircle", async (k) => {
        const { default: HoverWithMediaCircle } = await import("./effects/HoverWithMediaCircle");
        const instance = new HoverWithMediaCircle(selector, opts, k.mouse.state);
        const untrack = track(k, instance.update);
        return { instance, dispose: () => (untrack(), instance.destroy()) };
    });
}

//!SECTION

//SECTION - Advanced effects (Three.js)

export function imageEffect(selector: string = "img", opts: ImageEffectParams = {}): EffectHandle {
    return lazyEffect("imageEffect", async (k) => {
        const { default: ImageEffect } = await import("./effects/imageEffect/ImageEffect");
        const instance = new ImageEffect(selector, opts, k.three);
        const untrack = track(k, instance.update, instance.resize);
        await instance.ready;
        return { instance, dispose: () => (untrack(), instance.destroy()) };
    });
}

export function fireworkTrail(opts: FireworkTrailParams = {}): EffectHandle {
    return lazyEffect("fireworkTrail", async (k) => {
        const { default: FireworkTrail } = await import("./effects/FireworkTrail");
        const instance = new FireworkTrail(opts, k.mouse.state);
        const untrack = track(k, instance.update, instance.resize);
        return { instance, dispose: () => (untrack(), instance.destroy()) };
    });
}

export function solidViewer(selector: string = "solid-view", opts: SolidViewerParams = {}): EffectHandle {
    return lazyEffect("solidViewer", async (k) => {
        const { default: SolidViewer } = await import("./effects/solidViewer/SolidViewer");
        const instance = new SolidViewer(selector, opts);
        const untrack = track(k, instance.update, instance.resize);
        await instance.ready;
        return { instance, dispose: () => (untrack(), instance.destroy()) };
    });
}

//!SECTION

//SECTION - Global settings

/**
 * Cap the shared animation loop to `targetFps` and optionally show an FPS graph.
 * Pass `targetFps: 0` to remove the cap.
 */
export function fpsSetting(opts: FpsSettingParams = {}) {
    const target = opts.targetFps ?? 60;
    fps.interval = target > 0 ? 1 / target : 0;
    fps.acc = 0;
    if (opts.graph && !fps.graph) {
        import("./helpers/FpsGraph")
            .then(({ createFpsGraph }) => (fps.graph = createFpsGraph()))
            .catch(logLoadError("fpsSetting graph"));
    }
    getKit();
}

//!SECTION
