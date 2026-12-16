import gsap from "gsap";
import { SlideTrigger, Uniforms } from "../../../types";
import { addBinding, createDebug, getTabs } from "../helpers/debugUI";

let firstGooeySetup = true;

interface SlideItem {
    textures?: unknown[];
    switchTexture?: (dir?: number) => number | void;
}

// Available easing options for the UI
const EASING_OPTIONS = [
    { text: 'expo.inOut', value: 'expo.inOut' },
    { text: 'expo.out', value: 'expo.out' },
    { text: 'expo.in', value: 'expo.in' },
    { text: 'power4.inOut', value: 'power4.inOut' },
    { text: 'power4.out', value: 'power4.out' },
    { text: 'power3.inOut', value: 'power3.inOut' },
    { text: 'power2.inOut', value: 'power2.inOut' },
    { text: 'elastic.out(1, 0.3)', value: 'elastic.out(1, 0.3)' },
    { text: 'back.out(1.7)', value: 'back.out(1.7)' },
    { text: 'bounce.out', value: 'bounce.out' },
    { text: 'sine.inOut', value: 'sine.inOut' },
    { text: 'linear', value: 'linear' },
];

const isDiv = (el: Element) => el.tagName.toLowerCase() === 'div';

/** Adds the multi-image (gooey / wipe) uniforms and debug controls to a `div` item. */
export default function gooey(el: Element, uniforms: Uniforms) {

    if (firstGooeySetup) {
        // Only exists when the debug panel is on
        const tab = getTabs()?.[2];
        const view = (tab as any)?.controller?.ic_?.view?.element as HTMLElement | undefined;
        if (view) view.style.display = isDiv(el) ? 'block' : 'none';
    }
    firstGooeySetup = false;

    if (!isDiv(el)) return;

    Object.assign(uniforms, {
        uGooeyEffect: { value: true },
        uGooeySpeed: { value: 0.2 },
        uGooeyBall: { value: 0.2 },
        uGooeyHeight: { value: 0.5 },
        uGooeyScale: { value: 10 },
        uGooeyNoiseThreshold: { value: 0.5 },
        uGooeyAntialias: { value: 0.002 },
        uInfiniteGooey: { value: true },
        uGooeyGrowSize: { value: 1.5 },
        uGooeyDurationOut: { value: 0.5 },
        uGooeyDurationIn: { value: 0.4 },
        uGooeyEaseOut: { value: 'expo.inOut' },
        uGooeyEaseIn: { value: 'expo.inOut' },
        uSlideProgress: { value: 0 },
        uSlideDuration: { value: 1.2 },
    });

    // Tab index 2 corresponds to 'Gooey'
    createDebug(2, (page) => {
        addBinding(page, uniforms, uniforms.uGooeyEffect!, { label: 'Gooey Effect' });
        addBinding(page, uniforms, uniforms.uInfiniteGooey!, { label: 'Slide On Trigger' });
        addBinding(page, uniforms, uniforms.uGooeySpeed!, { label: 'Gooey Speed', min: 0, max: 10, step: 0.001 });
        addBinding(page, uniforms, uniforms.uGooeyBall!, { label: 'Gooey Ball', min: 0, max: 2, step: 0.001 });
        addBinding(page, uniforms, uniforms.uGooeyHeight!, { label: 'Gooey Height', min: 0, max: 2, step: 0.001 });
        addBinding(page, uniforms, uniforms.uGooeyNoiseThreshold!, { step: 0.001, min: 0, max: 2, label: "Noise Threshold" });
        addBinding(page, uniforms, uniforms.uGooeyAntialias!, { step: 0.0001, min: 0, max: .1, label: "Antialias Threshold" });
        addBinding(page, uniforms, uniforms.uGooeyScale!, { step: 0.001, min: 0, max: 100, label: "Noise Scale" });
        addBinding(page, uniforms, uniforms.uGooeyGrowSize!, { label: 'Grow Size', min: 0, max: 3, step: 0.01 });
        addBinding(page, uniforms, uniforms.uGooeyDurationOut!, { label: 'Duration Out', min: 0.1, max: 3, step: 0.01 });
        addBinding(page, uniforms, uniforms.uGooeyDurationIn!, { label: 'Duration In', min: 0.1, max: 3, step: 0.01 });
        addBinding(page, uniforms, uniforms.uGooeyEaseOut!, { label: 'Ease Out', options: EASING_OPTIONS });
        addBinding(page, uniforms, uniforms.uGooeyEaseIn!, { label: 'Ease In', options: EASING_OPTIONS });
        addBinding(page, uniforms, uniforms.uSlideDuration!, { label: 'Wipe Duration', min: 0.1, max: 5, step: 0.01 });
    });
}

/**
 * Wires the slide triggers (click, wheel, swipe) for a multi-image `div`.
 * With gooey on, the metaball grows to fill the element; with it off, a wavy
 * wipe runs. Returns a cleanup function.
 */
export function setupSlideHandler(el: Element, uniforms: Uniforms, item: SlideItem, trigger: SlideTrigger = 'click'): () => void {
    if (!isDiv(el) || !item?.switchTexture || (item.textures?.length ?? 0) < 2 || trigger === 'none') return () => { };

    const originalBall = uniforms.uGooeyBall?.value ?? 0.2;
    let busy = false;

    const slide = (dir: number) => {
        if (busy || !uniforms.uInfiniteGooey?.value || !item.switchTexture) return;
        busy = true;

        if (uniforms.uGooeyEffect?.value) {
            uniforms.uSlideProgress.value = 1;
            gsap.to(uniforms.uGooeyBall!, {
                value: uniforms.uGooeyGrowSize!.value,
                duration: uniforms.uGooeyDurationOut!.value,
                ease: uniforms.uGooeyEaseOut!.value,
                onComplete: () => {
                    item.switchTexture!(dir);
                    uniforms.uGooeyBall!.value = 0;
                    uniforms.uSlideProgress.value = 0;
                    busy = false;
                    gsap.to(uniforms.uGooeyBall!, {
                        value: originalBall,
                        ease: uniforms.uGooeyEaseIn!.value,
                        duration: uniforms.uGooeyDurationIn!.value,
                    });
                },
            });
        } else {
            gsap.fromTo(uniforms.uSlideProgress, { value: 0 }, {
                value: 1,
                duration: uniforms.uSlideDuration?.value ?? 1.2,
                ease: 'power2.inOut',
                onComplete: () => {
                    item.switchTexture!(dir);
                    uniforms.uSlideProgress.value = 0;
                    busy = false;
                },
            });
        }
    };

    const offs: Array<() => void> = [];
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) => {
        el.addEventListener(type, fn as EventListener, opts);
        offs.push(() => el.removeEventListener(type, fn as EventListener, opts));
    };

    if (trigger === 'click' || trigger === 'both') {
        on('mousedown', (e) => { if (e.button === 0) slide(1); });
    }

    if (trigger === 'wheel' || trigger === 'both') {
        let acc = 0;
        let resetTimer = 0;
        on('wheel', (e) => {
            acc += e.deltaY;
            clearTimeout(resetTimer);
            resetTimer = window.setTimeout(() => (acc = 0), 200);
            if (Math.abs(acc) > 60) {
                slide(acc > 0 ? 1 : -1);
                acc = 0;
            }
        }, { passive: true });

        let startX = 0, startY = 0;
        on('touchstart', (e) => { startX = e.touches[0].clientX; startY = e.touches[0].clientY; }, { passive: true });
        on('touchend', (e) => {
            const t = e.changedTouches[0];
            const dx = t.clientX - startX, dy = t.clientY - startY;
            const d = Math.abs(dx) > Math.abs(dy) ? -dx : -dy;
            if (Math.abs(d) > 40) slide(d > 0 ? 1 : -1);
        }, { passive: true });
    }

    return () => {
        offs.forEach((off) => off());
        gsap.killTweensOf([uniforms.uGooeyBall, uniforms.uSlideProgress]);
    };
}
