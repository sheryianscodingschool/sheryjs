import gsap from "gsap";
import { MouseEnlargerParams, MouseFollowerParams, MouseState } from "../types";
import { addClass, createElem, getAll, removeClass, toCssEase } from "../Utils";

const ENLARGE_ATTRS = ["enlarged-follower", "enlarge-scale", "enlarge-ease", "enlarge-duration"];

export default class MouseFollower {
    public follower: HTMLElement | null = null;
    private mouse: MouseState;
    private opts: MouseFollowerParams = {};
    private setPos: (x: number, y: number) => void = () => { };
    private setOpacity: (v: number) => void = () => { };
    private setSkew: ((v: number) => void) | null = null;
    private lastScale = -1;
    private lastX = 0;

    constructor(mouse: MouseState) {
        this.mouse = mouse;
    }

    create(opts: MouseFollowerParams = {}): void {
        if (this.follower) return;
        this.opts = opts;

        this.follower = createElem("____mousefollower", document.body) as HTMLElement;
        const width = opts.width ?? 15;
        const height = opts.height ?? width;

        const style: Record<string, string> = {
            "--width": `${width}px`,
            "--height": `${height}px`,
            "--duration": `${opts.duration ?? 1}s`,
            "--ease": toCssEase(opts.ease),
        };
        // CSS default is `exclusion` for the dot and `normal` with an image
        if (opts.blendMode) style["--mix-blend-mode"] = opts.blendMode;
        gsap.set(this.follower, style);

        if (opts.img) {
            const img = createElem("____mousefollowerIMG", this.follower, "img") as HTMLImageElement;
            img.src = opts.img;
            this.follower.classList.add("withimg");
        }

        const pX = gsap.quickSetter(this.follower, "--left", "px");
        const pY = gsap.quickSetter(this.follower, "--top", "px");
        this.setPos = (x: number, y: number) => (pX(x), pY(y));
        this.setOpacity = gsap.quickSetter(this.follower, "opacity") as (v: number) => void;

        if (opts.skew) {
            const toWidth = gsap.quickTo(this.follower, "width", { duration: 0.4, ease: "power3.out" });
            this.setSkew = (w: number) => toWidth(w);
        }

        gsap.set(this.follower, { xPercent: -50, yPercent: -50, scale: 1 });
    }

    bigCircle(element: Element): void {
        element.setAttribute("mask-follower", "true");
    }

    private onMove(): void {
        if (!this.follower) return;

        const { x, y } = this.mouse.pointer;
        const elem = this.mouse.elem;
        this.setPos(x, y);

        if (this.setSkew) {
            const width = this.opts.width ?? 15;
            const dx = Math.abs(x - this.lastX);
            this.setSkew(gsap.utils.clamp(width, width * 2.5, width + dx));
            this.lastX = x;
        }

        const host = elem instanceof HTMLElement ? elem.closest("[mask-follower],[hoverMediaFollower],[enlarged-follower]") : null;
        const isMask = !!host?.hasAttribute("mask-follower");
        const isHover = !!host?.hasAttribute("hoverMediaFollower");
        const isEnlarged = !!host?.hasAttribute("enlarged-follower");

        const scale = isMask || isHover ? 0 : isEnlarged ? parseFloat(host!.getAttribute("enlarge-scale") ?? "1") : 1;
        this.setOpacity(isMask || isHover ? 0 : 1);

        // Only start a tween when the target scale changes, not every frame
        if (scale === this.lastScale) return;
        this.lastScale = scale;
        gsap.to(this.follower, {
            scale,
            ease: host?.getAttribute("enlarge-ease") ?? "power2",
            duration: parseFloat(host?.getAttribute("enlarge-duration") ?? "0.5"),
            overwrite: "auto",
        });
    }

    /** Marks elements so the follower scales over them. Returns the marked elements. */
    enlarge(selector: string, opts?: MouseEnlargerParams): Element[] {
        const elems = [...getAll(selector)];
        elems.forEach((elem) => {
            elem.setAttribute("enlarged-follower", "true");
            elem.setAttribute("enlarge-scale", `${opts?.scale ?? 1}`);
            elem.setAttribute("enlarge-ease", opts?.ease ?? "power2");
            elem.setAttribute("enlarge-duration", `${opts?.duration ?? 0.5}`);
        });
        return elems;
    }

    unenlarge(elems: Element[]): void {
        elems.forEach((elem) => ENLARGE_ATTRS.forEach((a) => elem.removeAttribute(a)));
        this.lastScale = -1;
    }

    show = () => {
        if (this.follower) removeClass(this.follower, "hidden");
    };

    hide = () => {
        if (this.follower) addClass(this.follower, "hidden");
    };

    update = () => {
        this.onMove();
    };

    destroy(): void {
        if (!this.follower) return;
        gsap.killTweensOf(this.follower);
        this.follower.remove();
        this.follower = null;
        this.setSkew = null;
        this.lastScale = -1;
    }
}
