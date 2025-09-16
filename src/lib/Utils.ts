export function imageToB64(imageElement: CanvasImageSource): string {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return '';
    const { width, height } = imageElement as HTMLImageElement | HTMLVideoElement;
    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(imageElement, 0, 0, width, height);
    return canvas.toDataURL();
}

let isMobileTabletCache: boolean | null = null;

export const isMobileOrTablet = (): boolean => {
    if (isMobileTabletCache !== null) return isMobileTabletCache;

    const ua = navigator.userAgent || navigator.vendor || (window as any).opera;
    const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    isMobileTabletCache = /Mobi|Android|iPhone|iPod|Windows Phone|BlackBerry|IEMobile|Opera Mini|Tablet|PlayBook|Silk/i.test(ua) || isIPadOS;
    return isMobileTabletCache;
};

export const splitNumber = (num: number): [number, number] => [Math.trunc(num), num % 1];

export function createElem(
    className: string,
    parent: string | HTMLElement,
    type: keyof HTMLElementTagNameMap = 'div'
): HTMLElement {
    const el = document.createElement(type);
    el.className = className;
    resolveElement(parent)?.appendChild(el);
    return el;
}

export const get = <T extends Element = Element>(selector: string, from: ParentNode = document): T | null =>
    from.querySelector(selector);

export const getAll = <T extends Element = Element>(selector: string, from: ParentNode = document): NodeListOf<T> =>
    from.querySelectorAll(selector);

export const onClick = (
    element: string | HTMLElement,
    callback: (e: MouseEvent) => void,
    opts?: boolean | AddEventListenerOptions
): void => {
    resolveElement(element)?.addEventListener('click', callback, opts);
};

export function createVideoElem(className?: string, src?: string, parent?: Element): HTMLVideoElement {
    const video = document.createElement('video');
    Object.assign(video, {
        crossOrigin: 'anonymous',
        loop: true,
        muted: true,
        playsInline: true,
    });
    if (className) video.className = className;
    if (src) {
        video.src = src;
        video.play().catch(() => { }); // Prevent unhandled promise
    }
    parent?.appendChild(video);
    return video;
}

export const onHover = (
    element: string | HTMLElement,
    onEnter?: (e: Event) => void,
    onLeave?: (e: Event) => void
): void => {
    const el = resolveElement(element);
    if (!el) return;
    onEnter && el.addEventListener('mouseenter', onEnter);
    onLeave && el.addEventListener('mouseleave', onLeave);
};

export const resize = (callback: () => void): void => {
    const handler = () => callback();
    window.addEventListener('resize', handler);
    requestAnimationFrame(handler);
};

export const animate = (callback: (dt: number) => void): void => {
    // Provide delta-time in seconds to the callback for frame-rate independent updates
    let last = performance.now();
    const loop = (time: number) => {
        const dt = Math.max(0, time - last) / 1000; // seconds
        last = time;
        callback(dt);
        requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
};

type Elem = string | HTMLElement | Element;

function withClassList(elem: Elem, fn: (list: DOMTokenList) => void): void {
    const el = resolveElement(elem);
    if (el) fn(el.classList);
}

export const addClass = (elem: Elem, ...classes: string[]): void =>
    withClassList(elem, cls => cls.add(...classes));

export const removeClass = (elem: Elem, ...classes: string[]): void =>
    withClassList(elem, cls => cls.remove(...classes));

export const toggleClass = (elem: Elem, className: string, force?: boolean): void =>
    withClassList(elem, cls => cls.toggle(className, force));

export const hasClass = (elem: Elem, className: string): boolean =>
    !!resolveElement(elem)?.classList.contains(className);

export const debounce = <T extends unknown[]>(
    func: (...args: T) => void,
    delay: number
): ((...args: T) => void) => {
    let timerId: number | undefined;
    return (...args: T) => {
        if (timerId !== undefined) clearTimeout(timerId);
        timerId = window.setTimeout(() => func(...args), delay);
    };
};

function resolveElement(el: Elem): HTMLElement | null {
    return typeof el === 'string' ? document.querySelector(el) : (el as HTMLElement | null);
}
