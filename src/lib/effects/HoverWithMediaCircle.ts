import gsap from "gsap";

import { getAll, createElem, createVideoElem, addClass } from "../Utils";
import { HoverWithMediaCircleParams, MouseState } from "../types";

export default class HoverWithMediaCircle {
    public update: (dt?: number) => void;

    private mediaContainer: HTMLElement;
    private mediaElem: HTMLImageElement | HTMLVideoElement;
    private targets: HTMLElement[];
    private setLeft: Function;
    private setTop: Function;
    private setScale: Function;
    private mouse: MouseState;
    private cleanups: Array<() => void> = [];

    constructor(
        selector: string,
        opts: HoverWithMediaCircleParams,
        mouse: MouseState
    ) {
        this.mouse = mouse;
        this.targets = Array.from(getAll(selector)) as HTMLElement[];

        this.mediaContainer = createElem("____mousefollowerMedia", document.body);

        if (opts.images) {
            this.mediaElem = createElem("____mousefollowerMediaIMG", this.mediaContainer, "img") as HTMLImageElement;
            opts.images.forEach((src) => (new Image().src = src));
        } else if (opts.videos) {
            this.mediaElem = createVideoElem("____mousefollowerMediaVIDEO", undefined, this.mediaContainer) as HTMLVideoElement;
            (this.mediaElem as HTMLVideoElement).preload = "auto";
            opts.videos.forEach((src) => {
                const vid = document.createElement("video");
                vid.preload = "auto";
                vid.src = src;
            });
        } else {
            throw new Error("HoverWithMediaCircle requires images or videos.");
        }

        gsap.set(this.mediaContainer, {
            width: opts.size ?? 100,
            height: opts.size ?? 100,
            scale: 0,
            xPercent: -50,
            yPercent: -50,
        });

        this.setLeft = gsap.quickSetter(this.mediaContainer, "--left", "px");
        this.setTop = gsap.quickSetter(this.mediaContainer, "--top", "px");

        const sX = gsap.quickTo(this.mediaContainer, "scaleX", { duration: 0.3, ease: "power2.out" })
        const sY = gsap.quickTo(this.mediaContainer, "scaleY", { duration: 0.3, ease: "power2.out" })

        this.setScale = (scale: number) => {
            sX(scale);
            sY(scale);
        }

        const sources = opts.images ?? opts.videos!;
        this.targets.forEach((el, idx) => {
            const src = sources[idx % sources.length];
            const enter = () => this.onEnter(src);
            el.setAttribute("hoverMediaFollower", 'true');
            el.addEventListener("pointerenter", enter);
            el.addEventListener("pointerleave", this.onLeave);
            addClass(el, "____removeChildPointerEvents");
            this.cleanups.push(() => {
                el.removeEventListener("pointerenter", enter);
                el.removeEventListener("pointerleave", this.onLeave);
                el.removeAttribute("hoverMediaFollower");
                el.classList.remove("____removeChildPointerEvents");
            });
        });

        this.update = (dt?: number) => {
            this.setLeft(this.mouse.pointer.x);
            this.setTop(this.mouse.pointer.y);
        };
    }

    private onEnter = (src: string) => {
        if (this.mediaElem.getAttribute("src") !== src) this.mediaElem.src = src;
        this.setScale(1);
    };

    private onLeave = () => this.setScale(0);

    public destroy() {
        this.cleanups.forEach((fn) => fn());
        this.cleanups = [];
        gsap.killTweensOf(this.mediaContainer);
        this.mediaContainer.remove();
    }
}
