import * as EssentialsPlugin from "@tweakpane/plugin-essentials";
import * as ImagePlugin from "@kitschpatrol/tweakpane-image-plugin";
import * as TweakRotation from "@0b5vr/tweakpane-plugin-rotation";
import { Pane } from "tweakpane";
import * as tweakpane from "tweakpane";
import { copyToClipboard } from '../Utils';

/**
 * Make an element draggable by a handle.
 * Simple, zero-dependency implementation used by the debug pane.
 */
function dragElement(el: HTMLElement, handle: HTMLElement) {
    let isDown = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    handle.style.cursor = "move";

    function onPointerDown(e: PointerEvent) {
        isDown = true;
        startX = e.clientX;
        startY = e.clientY;
        const rect = el.getBoundingClientRect();
        origLeft = rect.left;
        origTop = rect.top;
        (e.target as Element).setPointerCapture?.(e.pointerId);
        window.addEventListener("pointermove", onPointerMove);
        window.addEventListener("pointerup", onPointerUp, { once: true });
    }

    function onPointerMove(e: PointerEvent) {
        if (!isDown) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        el.style.left = origLeft + dx + "px";
        el.style.top = origTop + dy + "px";
    }

    function onPointerUp(e: PointerEvent) {
        isDown = false;
        try {
            (e.target as Element).releasePointerCapture?.(e.pointerId);
        } catch { }
        window.removeEventListener("pointermove", onPointerMove);
    }

    handle.addEventListener("pointerdown", onPointerDown);
}

export interface DebugHelperOptions {
    expanded?: boolean;
    title?: string;
    width?: number;
    top?: number;
}

export class DebugHelper extends Pane {
    private menu?: HTMLElement;
    private dragger?: HTMLElement;
    private left = false;

    constructor(opts: DebugHelperOptions = {}) {
        const { expanded = false, title = "Debug Panel", width = 350, top = 30 } = opts;
        super({ title, expanded });

    // Register plugins if present
    this.registerPlugin(EssentialsPlugin);
    this.registerPlugin(ImagePlugin);
    this.registerPlugin(TweakRotation);

        this.menu = (this as any).containerElem_ as HTMLElement | undefined;
        if (this.menu) {
            this.menu.style.width = `${width}px`;
            this.menu.style.position = "fixed";
            this.menu.style.left = innerWidth - (width + 50) + "px";
            this.menu.style.top = `${top}px`;

            this.dragger = document.createElement("button");
            this.dragger.classList.add("dragger");
            this.dragger.addEventListener("dblclick", () => this.togglePosition());

            this.menu.appendChild(this.dragger);
            dragElement(this.menu, this.dragger);
        }
    }

    togglePosition() {
        if (!this.menu) return;
        const currentLeft = parseFloat(this.menu.style.left || "0") || 0;
        const rightPos = innerWidth - (parseFloat(this.menu.style.width || "350") + 50);
        this.menu.style.left = this.left ? `${rightPos}px` : `20px`;
        this.left = !this.left;
    }

    dispose() {
        super.dispose();
        if (this.dragger && this.menu) {
            this.menu.removeChild(this.dragger);
            this.dragger = undefined;
        }
    }

    /**
     * Add a "Save To Clipboard" button that serializes `configObj` as JSON
     * and copies it to the clipboard. Provides simple button feedback.
     */
    addSaveToClipboard(configObj: any) {
        try {
            const btn = (this as any).addButton({ title: 'Save To Clipboard' });
            const setBtnState = (button: HTMLButtonElement, ms = 400) => {
                const prev = button.textContent || '';
                button.textContent = 'Copied!';
                setTimeout(() => { button.textContent = prev; }, ms);
            };

            btn.on('click', (e: any) => {
                const button = e && e.native && e.native.target ? e.native.target as HTMLButtonElement : null;
                const json = JSON.stringify(configObj, null, 2);
                copyToClipboard(json).then(() => {
                    if (button) setBtnState(button, 1000);
                }, () => {
                    if (button) setBtnState(button, 800);
                });
            });
        } catch (_) { }
    }

    /**
     * Attach shape-related controls into a provided pane/folder and keep the
     * provided configObj in sync with changes. `shapeTarget` is expected to be
     * a Tweakpane FolderApi or Page-like object supporting `addBinding`.
     */
    attachShapeControls(shapeTarget: any, uniforms: any, configObj: any) {
        const shape = shapeTarget;

        const zoom = shape.addFolder({ title: 'Zoom Effect', expanded: false });
        zoom.addBinding(uniforms.masker, 'value', { label: 'Hover Zoom' });
        zoom.addBinding(uniforms.maskVal, 'value', { label: 'Level', step: 0.01, min: 1 });

        const ssa = shape.addBinding(uniforms.squareShape, 'value', { label: 'Square Shape' }).on('change', (x: any) => { if ((shape as any).isa) (shape as any).isa.hidden = x.value; });
        const isa = shape.addBinding(uniforms.ignoreShapeAspect, 'value', { label: 'Ignore Shape Aspect' }).on('change', (x: any) => { if (ssa) (ssa as any).hidden = !x.value; });

        shape.addBinding(uniforms.shapeRadius, 'value', { label: 'Radius', step: 0.001, min: 0, max: 1 }).on('change', (x: any) => { if (configObj) configObj.shapeRadius = x.value; });
        shape.addBinding(uniforms.shapeEdgeSoftness, 'value', { label: 'Smoothness', step: 0.001, min: 0, max: 5 }).on('change', (x: any) => { if (configObj) configObj.shapeEdgeSoftness = x.value; });

        shape.addBinding(uniforms.shapePosition, 'value', {
            label: 'Position', step: 0.001,
            x: { inverted: true, min: -1, max: 1, step: 0.01 },
            y: { inverted: true, min: -1, max: 1, step: 0.01 }
        }).on('change', (x: any) => { if (configObj) configObj.shapePosition = x.value; });

        shape.addBinding(uniforms.shapeScale, 'value', {
            label: 'Scale',
            x: { inverted: true, min: 0, step: 0.001 },
            y: { inverted: true, min: 0, max: 1, step: 0.001 }
        }).on('change', (x: any) => { if (configObj) configObj.shapeScale = x.value; });

        shape.addBinding(uniforms, 'shapeScaleAll', { label: 'Scale XY', step: 0.01 }).on('change', (x: any) => {
            if (uniforms && uniforms.shapeScaleAll && uniforms.shapeScaleAll.value && typeof uniforms.shapeScaleAll.value.set === 'function') {
                uniforms.shapeScaleAll.value.set(x.value, x.value);
            }
            if (configObj) configObj.shapeScaleAll = x.value;
        });
    }
}

export type TweakpaneNamespace = typeof tweakpane;
export type TweakPaneClass = Pane;
