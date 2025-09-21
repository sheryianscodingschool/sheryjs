import { ImageMaskerParams, MouseState } from "../types";
import { createElem, getAll, hasClass } from "../Utils";
import gsap from "gsap";

export const resizeItems: Array<(dt?: number) => void> = [];
export const updateItems: Array<(dt?: number) => void> = [];


export interface MouseFollower {
    bigCircle: (element: HTMLElement) => void;
}

export default class ImageMasker {
    private opts: ImageMaskerParams;
    private mouse: MouseState;
    private follower: MouseFollower;

    private resizeCallbacks: Array<(dt?: number) => void> = [];
    private updateCallbacks: Array<(dt?: number) => void> = [];

    constructor(
        selector: string,
        opts: ImageMaskerParams = {},
        mouse: MouseState,
        follower: MouseFollower
    ) {
        this.opts = opts;
        this.mouse = mouse;
        this.follower = follower;

        getAll(selector).forEach((el) => this.process(el as HTMLElement));
    }

    private process(elem: HTMLElement): void {
        if (hasClass(elem, "____mousefollowerIMG")) return;

        const parent = elem.parentElement!;
        const mask = createElem("____sheryMask", parent) as HTMLElement;
        gsap.set(mask, {
            "--scale": this.opts.scale ?? "1.1",
            "--ease": this.opts.ease ?? "cubic-bezier(0.19, 1, 0.22, 1)",
            "--duration": (this.opts.duration ?? "0.6") + "s",
        });

        mask.appendChild(elem);
        
        if (this.opts.mouseFollower) {
            this.follower.bigCircle(elem);
            const circle = createElem("____followerCircle", mask, "div") as HTMLDivElement;
            let rect = elem.getBoundingClientRect();

            const setLeft = gsap.quickSetter(circle, "--left", "px");
            const setTop = gsap.quickSetter(circle, "--top", "px");
            const setWidth = gsap.quickSetter(circle, "width", "px");
            const setHeight = gsap.quickSetter(circle, "height", "px");

            const updateSize = (): void => {
                rect = elem.getBoundingClientRect();
                const size = gsap.utils.clamp(50, 70, rect.width * 0.3);
                setWidth(size);
                setHeight(size);
                circle.textContent = this.opts.text ?? "View More";
            };

            const updatePos = (): void => {
                const { x, y } = this.mouse.pointer;
                const dx = x - rect.left;
                const dy = y - rect.top;
                setLeft(dx);
                setTop(dy);
            };

            this.resizeCallbacks.push(updateSize);
            this.updateCallbacks.push(updatePos);

            updateSize();
            updatePos();
        }
    }

    public resize = (dt?: number): void => {
        this.resizeCallbacks.forEach(fn => fn(dt));
    };

    public update = (dt?: number): void => {
        this.updateCallbacks.forEach(fn => fn(dt));
    };
}
