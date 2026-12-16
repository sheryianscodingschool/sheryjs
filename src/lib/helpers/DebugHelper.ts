import * as EssentialsPlugin from "@tweakpane/plugin-essentials";
import * as ImagePlugin from "@kitschpatrol/tweakpane-image-plugin";
import * as TweakRotation from "@0b5vr/tweakpane-plugin-rotation";
import { Pane } from "tweakpane";
import * as tweakpane from "tweakpane";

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
            this.menu.style.left = innerWidth - (width + 50) + "px";
            this.menu.style.top = `${top}px`;
            // Long panels scroll inside themselves instead of running off screen
            this.menu.style.maxHeight = `calc(100vh - ${top + 20}px)`;
            this.menu.style.overflowY = "auto";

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
}

export type TweakpaneNamespace = typeof tweakpane;
export type TweakPaneClass = Pane;
