import gsap from "gsap";
import { MouseConfigOptions, MouseEnlargerParams, MouseFollowerParams, MouseState } from "../types";
import { addClass, createElem, getAll, removeClass } from "../Utils";


export default class MouseFollower {
    public follower: HTMLElement | null = null;
    private mouse: MouseState;
    private config: MouseConfigOptions = {};
    private setPos: (x: number, y: number) => void = () => { }
    private setScale: (scale: number) => void = () => { };
    private setOpacity: Function = () => { };

    constructor(mouse: MouseState) {
        this.mouse = mouse;
    }

    create(opts: MouseFollowerParams = {}): void {
        if (this.follower) return;

        Object.assign(this.config, opts);

        this.follower = createElem("____mousefollower", document.body) as HTMLElement;

        gsap.set(this.follower, {
            '--width': opts.width ?? 15,
            '--height': opts.height ?? opts.width ?? 15,
            '--mixBlendMode': opts.blendMode ?? 'normal',
            '--duration': `${opts.duration ?? 1}s`,
            '--ease': opts.ease ?? "cubic-bezier(0.19, 1, 0.22, 1)",
        });

        if (opts.img) {
            const img = createElem("____mousefollowerIMG", this.follower, "img") as HTMLImageElement;
            img.src = opts.img;
            this.follower.classList.add("withimg");
        }

        const pX = gsap.quickSetter(this.follower, "--left", "px")
        const pY = gsap.quickSetter(this.follower, "--top", "px")
        this.setPos = (x: number, y: number) => (pX(x), pY(y))

        this.setOpacity = gsap.quickSetter(this.follower, "opacity")

        const sX = gsap.quickTo(this.follower, "scaleX", { duration: 0.3, ease: "power2.out" })
        const sY = gsap.quickTo(this.follower, "scaleY", { duration: 0.3, ease: "power2.out" })
        this.setScale = (scale: number) => (sX(scale), sY(scale))


    }

    bigCircle(element: Element): void {
        element.setAttribute("mask-follower", "true");
    }

    onMove(): void {
        if (!this.follower || !this.setPos) return;

    const { x, y } = this.mouse.pointer;
    const elem = this.mouse.elem;

    this.setPos(x, y);

    if (!(elem instanceof HTMLElement)) return;

        const isMask = elem.hasAttribute("mask-follower");
        const isHover = elem.hasAttribute("hoverMediaFollower");
        const isEnlarged = elem.hasAttribute("enlarged-follower");


        const scale = isMask || isHover ? 0 : isEnlarged ? parseFloat(elem.getAttribute("enlarge-scale") ?? "1") : 1;
        const ease = elem.getAttribute("enlarge-ease") ?? "power2";
        const duration = parseFloat(elem.getAttribute("enlarge-duration") ?? "0.5");

        this.setOpacity(isMask || isHover ? 0 : 1);

        gsap.to(this.follower, {
            xPercent: -50,
            yPercent: -50,
            scale,
            ease,
            duration,
            overwrite: true
        });
    }

    enlarge(selector: string, opts?: MouseEnlargerParams): void {
        getAll(selector).forEach(elem => {
            elem.setAttribute("enlarged-follower", "true");
            elem.setAttribute("enlarge-scale", `${opts?.scale ?? 1}`);
            elem.setAttribute("enlarge-ease", opts?.ease ?? "power2");
            elem.setAttribute("enlarge-duration", `${opts?.duration ?? 0.5}`);
        });
    }

    show = () => {
        if (this.follower) removeClass(this.follower, "hidden");
    }

    hide = () => {
        if (this.follower) addClass(this.follower, "hidden");
    }

    update = () => {
        this.onMove();
    }
}