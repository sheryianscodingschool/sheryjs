import gsap from "gsap";
import { addClass, getAll } from "../Utils";
import { TextAnimateParams } from "../types";

export default class TextAnimator {
    private elements: Element[];
    private options: Required<TextAnimateParams>;
    private originals = new Map<Element, string>();

    constructor(selector: string, opts: TextAnimateParams = {}) {
        this.options = {
            style: opts.style ?? 1,
            y: opts.y ?? 10,
            delay: opts.delay ?? 1,
            duration: opts.duration ?? 2,
            ease: opts.ease ?? "expo.out",
        };

        this.elements = [...getAll(selector)];
        this.prepare();
        this.animate();
    }

    private prepare() {
        this.elements.forEach((elem) => {
            if (!elem.textContent) return;
            this.originals.set(elem, elem.innerHTML);
            elem.textContent = elem.textContent.trim().replace(/ /g, " "); // Unicode space
            addClass(elem, "sheryelem");

            const frag = document.createDocumentFragment();
            for (const char of elem.textContent) {
                const span = document.createElement("span");
                span.textContent = char;
                frag.appendChild(span);
            }
            elem.innerHTML = "";
            elem.appendChild(frag);
        });
    }

    private animate() {
        switch (this.options.style) {
            case 1:
                this.elements.forEach((elem) => {
                    gsap.from(elem.childNodes, {
                        y: this.options.y,
                        opacity: 0,
                        stagger: this.options.delay / 10,
                        duration: this.options.duration,
                        ease: this.options.ease,
                        overwrite: "auto"
                    });
                });
                break;

            case 2:
                this.elements.forEach((elem) => {
                    const children = Array.from(elem.childNodes) as HTMLElement[];
                    const mid = Math.floor(children.length / 2);

                    children.forEach((child, i) => {
                        const dist = i < mid ? i : children.length - 1 - i;
                        child.dataset.delay = dist.toString();
                    });

                    children.forEach((child) => {
                        gsap.from(child, {
                            y: this.options.y * 2,
                            opacity: 0,
                            delay: (parseInt(child.dataset.delay || "0") * this.options.delay) / 10,
                            duration: this.options.duration,
                            ease: this.options.ease,
                            overwrite: "auto"
                        });
                    });
                });
                break;

            default:
                console.warn("SheryJS: No such style available for textAnimate()");
        }
    }

    public destroy() {
        this.elements.forEach((elem) => {
            gsap.killTweensOf(elem.childNodes);
            const html = this.originals.get(elem);
            if (html !== undefined) elem.innerHTML = html;
            elem.classList.remove("sheryelem");
        });
        this.originals.clear();
    }
}
