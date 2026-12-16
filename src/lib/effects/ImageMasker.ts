import { ImageMaskerParams, MouseState } from "../types";
import { createElem, getAll, hasClass, toCssEase } from "../Utils";
import gsap from "gsap";

interface MaskedItem {
    elem: HTMLElement;
    mask: HTMLElement;
    parent: HTMLElement;
    next: Node | null;
    circle?: HTMLElement;
    updateSize?: () => void;
    updatePos?: () => void;
}

export default class ImageMasker {
    private items: MaskedItem[] = [];

    constructor(
        selector: string,
        private opts: ImageMaskerParams = {},
        private mouse: MouseState,
    ) {
        getAll(selector).forEach((el) => this.process(el as HTMLElement));
    }

    private process(elem: HTMLElement): void {
        if (hasClass(elem, "____mousefollowerIMG") || !elem.parentElement) return;

        const parent = elem.parentElement;
        const next = elem.nextSibling;
        const mask = document.createElement("div");
        mask.className = "____sheryMask";
        parent.insertBefore(mask, elem);
        gsap.set(mask, {
            "--scale": this.opts.scale ?? 1.1,
            "--ease": toCssEase(this.opts.ease),
            "--duration": `${this.opts.duration ?? 0.6}s`,
        });
        mask.appendChild(elem);

        const item: MaskedItem = { elem, mask, parent, next };

        if (this.opts.mouseFollower) {
            // Hides the global follower over this element (no follower instance needed)
            elem.setAttribute("mask-follower", "true");
            const circle = createElem("____followerCircle", mask, "div") as HTMLDivElement;
            circle.textContent = this.opts.text ?? "View More";
            let rect = elem.getBoundingClientRect();

            const setLeft = gsap.quickSetter(circle, "--left", "px");
            const setTop = gsap.quickSetter(circle, "--top", "px");
            const setWidth = gsap.quickSetter(circle, "width", "px");
            const setHeight = gsap.quickSetter(circle, "height", "px");

            item.circle = circle;
            item.updateSize = () => {
                rect = elem.getBoundingClientRect();
                const size = gsap.utils.clamp(50, 70, rect.width * 0.3);
                setWidth(size);
                setHeight(size);
            };
            item.updatePos = () => {
                const { x, y } = this.mouse.pointer;
                rect = elem.getBoundingClientRect();
                setLeft(x - rect.left);
                setTop(y - rect.top);
            };
            item.updateSize();
            item.updatePos();
        }

        this.items.push(item);
    }

    public resize = (): void => {
        this.items.forEach((it) => it.updateSize?.());
    };

    public update = (): void => {
        this.items.forEach((it) => it.updatePos?.());
    };

    /** Puts every element back where it was and removes the masks. */
    public destroy(): void {
        for (const it of this.items) {
            it.elem.removeAttribute("mask-follower");
            it.parent.insertBefore(it.elem, it.next && it.next.parentNode === it.parent ? it.next : it.mask);
            it.mask.remove();
        }
        this.items = [];
    }
}
