import gsap from "gsap";
import { Uniforms } from "../../../types";
import { addBinding, createDebug, getTabs } from "../helpers/debugUI";

let firstGooeySetup = true;

interface GooeyItem {
    textures?: any[];
    switchTexture?: (dir?: number) => number | void;
    index?: number;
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

export default function gooey(el: Element, uniforms: Uniforms) {

    if (firstGooeySetup) {
        const tab = getTabs()![2];
        const isDiv = el.tagName.toLowerCase() === 'div';
        tab.controller.itemController.view.element.style.display = isDiv ? 'block' : 'none';
    }
    firstGooeySetup = false;

    if (el.tagName.toLowerCase() !== 'div') return

    const originalGooeyBall = 0.2;

    Object.assign(uniforms, {
        uGooeyEffect: { value: true },
        uGooeySpeed: { value: 0.2 },
        uGooeyBall: { value: originalGooeyBall },
        uGooeyHeight: { value: 0.5 },
        uGooeyScale: { value: 10 },
        uGooeyNoiseThreshold: { value: 0.5 },
        uGooeyAntialias: { value: 0.002 },
        uInfiniteGooey: { value: false },
        uGooeyGrowSize: { value: 1.5 },
        uGooeyDurationOut: { value: 0.5 },
        uGooeyDurationIn: { value: 0.4 },
        uGooeyEaseOut: { value: 'expo.inOut' },
        uGooeyEaseIn: { value: 'expo.inOut' }
    });

    // Tab index 2 corresponds to 'Gooey'
    createDebug(2, (page) => {
        addBinding(page, uniforms, uniforms.uGooeyEffect!, { label: 'Gooey Effect' });
        addBinding(page, uniforms, uniforms.uInfiniteGooey!, { label: 'Infinite Gooey' });
        addBinding(page, uniforms, uniforms.uGooeySpeed!, { label: 'Gooey Speed', min: 0, max: 10, step: 0.001 });
        addBinding(page, uniforms, uniforms.uGooeyBall!, { label: 'Gooey Ball', min: 0, max: 2, step: 0.001 });
        addBinding(page, uniforms, uniforms.uGooeyHeight!, { label: 'Gooey Height', min: 0, max: 2, step: 0.001 });
        addBinding(page, uniforms, uniforms.uGooeyNoiseThreshold!, { step: 0.001, min: 0, max: 2, label: "Noise Threshold" });
        addBinding(page, uniforms, uniforms.uGooeyAntialias!, { step: 0.0001, min: 0, max: .1, label: "Antialias Threshold" });
        addBinding(page, uniforms, uniforms.uGooeyScale!, { step: 0.001, min: 0, max: 100, label: "Noise Scale" });
        // Infinite gooey animation controls
        addBinding(page, uniforms, uniforms.uGooeyGrowSize!, { label: 'Grow Size', min: 0, max: 3, step: 0.01 });
        addBinding(page, uniforms, uniforms.uGooeyDurationOut!, { label: 'Duration Out', min: 0.1, max: 3, step: 0.01 });
        addBinding(page, uniforms, uniforms.uGooeyDurationIn!, { label: 'Duration In', min: 0.1, max: 3, step: 0.01 });
        addBinding(page, uniforms, uniforms.uGooeyEaseOut!, { label: 'Ease Out', options: EASING_OPTIONS });
        addBinding(page, uniforms, uniforms.uGooeyEaseIn!, { label: 'Ease In', options: EASING_OPTIONS });
    });
}

/**
 * Setup infinite gooey click handler after textures are loaded
 */
export function setupInfiniteGooeyHandler(el: Element, uniforms: Uniforms, item: GooeyItem) {
    if (el.tagName.toLowerCase() !== 'div') return;
    if (!item?.switchTexture) return;

    const originalGooeyBall = uniforms.uGooeyBall?.value ?? 0.2;
    let isGooeyLerping = false;

    el.addEventListener("mousedown", (e) => {
        const mouseEvent = e as MouseEvent;
        if (
            mouseEvent.button === 0 &&
            !isGooeyLerping &&
            uniforms.uInfiniteGooey?.value &&
            uniforms.uGooeyEffect?.value &&
            item?.switchTexture
        ) {
            gsap.to(uniforms.uGooeyBall!, {
                value: uniforms.uGooeyGrowSize!.value,
                duration: uniforms.uGooeyDurationOut!.value,
                ease: uniforms.uGooeyEaseOut!.value,
                onStart: () => {
                    isGooeyLerping = true;
                },
                onComplete: () => {
                    // Switch to next texture
                    item.switchTexture!(1);
                    // Reset gooey ball
                    uniforms.uGooeyBall!.value = 0;
                    isGooeyLerping = false;
                    // Animate back to original size
                    gsap.to(uniforms.uGooeyBall!, {
                        value: originalGooeyBall,
                        ease: uniforms.uGooeyEaseIn!.value,
                        duration: uniforms.uGooeyDurationIn!.value,
                    });
                },
            });
        }
    });
}