import gsap from "gsap";
import { getAll } from "../Utils";
import { MakeMagnetParams, MouseState } from "../types";

export default class MakeMagnet {
    private elements: HTMLElement[];
    private mouse: MouseState;
    private followerEl: HTMLElement | null;
    private scaleMouse: number;
    private duration: number;
    private ease: string;
    private strength: number;

    constructor(
        selector: string = "img",
        opts: MakeMagnetParams = {},
        mouse: MouseState,
        followerEl: HTMLElement | null
    ) {
        this.elements = [...getAll(selector)] as HTMLElement[];
        this.mouse = mouse;
        this.followerEl = followerEl;
        this.scaleMouse = opts.scaleMouse ?? 4;
        this.duration = opts.duration ?? 1;
        this.ease = opts.ease ?? "expo.out";
        this.strength = opts.strength ?? 2;
    }

    public update = (dt?: number) => {
    const { x, y } = this.mouse.pointer;
    const target = this.mouse.elem;

        for (const el of this.elements) {
            const isHovered = target === el;

            this.followerEl &&
                gsap.to(this.followerEl, {
                    scale: isHovered ? this.scaleMouse : 1,
                    ease: "power2",
                    duration: 0.5,
                });

            if (isHovered) {
                const rect = el.getBoundingClientRect();
                const distance = this.strength * 10;

                const dx = gsap.utils.mapRange(0, rect.width, -distance, distance, x - rect.left);
                const dy = gsap.utils.mapRange(0, rect.height, -distance, distance, y - rect.top);

                gsap.to(el, {
                    x: dx,
                    y: dy,
                    duration: this.duration,
                    ease: this.ease,
                });
            } else {
                gsap.to(el, {
                    x: 0,
                    y: 0,
                    duration: this.duration,
                    ease: this.ease,
                });
            }
        }
    };
}
