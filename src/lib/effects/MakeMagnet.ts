import gsap from "gsap";
import { getAll } from "../Utils";
import { MakeMagnetParams, MouseState } from "../types";

interface MagnetItem {
    el: HTMLElement;
    toX: (v: number) => void;
    toY: (v: number) => void;
    hovered: boolean;
}

export default class MakeMagnet {
    private items: MagnetItem[];
    private strength: number;

    constructor(selector: string = "img", opts: MakeMagnetParams = {}, private mouse: MouseState) {
        const duration = opts.duration ?? 1;
        const ease = opts.ease ?? "expo.out";
        this.strength = opts.strength ?? 2;

        this.items = ([...getAll(selector)] as HTMLElement[]).map((el) => {
            // The follower reads these attributes, so magnets work whether or
            // not the follower has finished loading.
            if (opts.scaleMouse !== undefined) {
                el.setAttribute("enlarged-follower", "true");
                el.setAttribute("enlarge-scale", `${opts.scaleMouse}`);
            }
            return {
                el,
                toX: gsap.quickTo(el, "x", { duration, ease }),
                toY: gsap.quickTo(el, "y", { duration, ease }),
                hovered: false,
            };
        });
    }

    public update = () => {
        const { x, y } = this.mouse.pointer;
        const target = this.mouse.elem;

        for (const it of this.items) {
            const hovered = target instanceof Node && it.el.contains(target);
            if (hovered) {
                const rect = it.el.getBoundingClientRect();
                const distance = this.strength * 10;
                // offset by the current translation so the hit area stays put
                const cx = x - rect.left + (gsap.getProperty(it.el, "x") as number);
                const cy = y - rect.top + (gsap.getProperty(it.el, "y") as number);
                it.toX(gsap.utils.mapRange(0, rect.width, -distance, distance, cx));
                it.toY(gsap.utils.mapRange(0, rect.height, -distance, distance, cy));
            } else if (it.hovered) {
                it.toX(0);
                it.toY(0);
            }
            it.hovered = hovered;
        }
    };

    public destroy(): void {
        for (const it of this.items) {
            gsap.killTweensOf(it.el);
            gsap.set(it.el, { x: 0, y: 0 });
            ["enlarged-follower", "enlarge-scale"].forEach((a) => it.el.removeAttribute(a));
        }
        this.items = [];
    }
}
