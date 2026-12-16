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

/**
 * Try to fetch a resource via CORS and return a blob URL if successful.
 * Useful as a fallback when assigning cross-origin video URLs to a <video>
 * element so the resource is loaded via fetch (respecting CORS) and then
 * turned into a blob:// URL usable by the video element without tainting.
 *
 * Returns the original url if fetching fails or if CORS isn't allowed.
 */
export async function fetchAsBlobUrl(url: string): Promise<string> {
    try {
        const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
        if (!res.ok) return url;
        const ct = res.headers.get('content-type') || '';
        if (!ct.startsWith('video/') && !ct.startsWith('audio/') && !ct.startsWith('image/')) {
            // Not a media type we expect; return original
            return url;
        }
        const blob = await res.blob();
        return URL.createObjectURL(blob);
    } catch (e) {
        return url;
    }
}

/**
 * Draw a single frame of the provided video element into an offscreen canvas
 * and try to read pixel data to detect whether the video is cross-origin tainted.
 * Returns true if pixel read succeeds (i.e. safe to upload to WebGL), false otherwise.
 */
export function canReadVideoFrame(video: HTMLVideoElement): boolean {
    try {
        const w = Math.max(1, video.videoWidth || 1);
        const h = Math.max(1, video.videoHeight || 1);
        const canvas = document.createElement('canvas');
        canvas.width = Math.min(8, w);
        canvas.height = Math.min(8, h);
        const ctx = canvas.getContext('2d');
        if (!ctx) return false;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        // Try to read a single pixel
        ctx.getImageData(0, 0, 1, 1);
        return true;
    } catch (e) {
        return false;
    }
}

/** Create a tiny transparent DataTexture for safe fallback in WebGL. */
export function createPlaceholderDataTexture(): HTMLImageElement {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    const ctx = c.getContext('2d');
    if (ctx) {
        ctx.clearRect(0, 0, 1, 1);
    }
    const img = new Image();
    img.src = c.toDataURL();
    return img;
}

/** Return true if a URL is cross-origin relative to window.location. */
export function isCrossOrigin(url: string): boolean {
    try {
        const u = new URL(url, location.href);
        return u.origin !== location.origin;
    } catch (_) {
        return false;
    }
}

/**
 * Wait until the video has at least current data (readyState >= 2),
 * or until a timeout elapses. Resolves either way.
 */
export function waitForVideoReady(video: HTMLVideoElement, timeoutMs = 4000): Promise<void> {
    return new Promise((resolve) => {
        if (video.readyState >= 2 /* HAVE_CURRENT_DATA */) return resolve();
        let done = false;
        const finish = () => { if (!done) { done = true; cleanup(); resolve(); } };
        const onCanPlay = () => finish();
        const onLoadedData = () => finish();
        const onTimeUpdate = () => { if (video.readyState >= 2) finish(); };
        const cleanup = () => {
            video.removeEventListener('canplay', onCanPlay);
            video.removeEventListener('loadeddata', onLoadedData);
            video.removeEventListener('timeupdate', onTimeUpdate);
        };
        video.addEventListener('canplay', onCanPlay, { once: true });
        video.addEventListener('loadeddata', onLoadedData, { once: true });
        video.addEventListener('timeupdate', onTimeUpdate);
        setTimeout(finish, timeoutMs);
    });
}

export const copyToClipboard = (content: string) => {
    if (window.isSecureContext && navigator.clipboard) {
        return navigator.clipboard.writeText(content);
    } else {
        return unsecuredCopyToClipboard(content);
    }
};

const unsecuredCopyToClipboard = (text: string) => {
    return new Promise((resolve, reject) => {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            const success = document.execCommand("copy");
            document.body.removeChild(textArea);

            if (success) resolve("done");
            else reject(new Error("Failed to copy to clipboard"));
        } catch (err) {
            console.error("Unable to copy to clipboard", err);
            reject(err);
        }
    });
};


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

export function resolveElement(el: Elem): HTMLElement | null {
    return typeof el === 'string' ? document.querySelector(el) : (el as HTMLElement | null);
}

// GSAP ease names mapped to CSS cubic-bezier curves so options accept either form.
const CSS_EASES: Record<string, string> = {
    'none': 'linear',
    'linear': 'linear',
    'power1.in': 'cubic-bezier(0.55, 0.085, 0.68, 0.53)',
    'power1.out': 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
    'power1.inout': 'cubic-bezier(0.455, 0.03, 0.515, 0.955)',
    'power2.in': 'cubic-bezier(0.55, 0.055, 0.675, 0.19)',
    'power2.out': 'cubic-bezier(0.215, 0.61, 0.355, 1)',
    'power2.inout': 'cubic-bezier(0.645, 0.045, 0.355, 1)',
    'power3.in': 'cubic-bezier(0.895, 0.03, 0.685, 0.22)',
    'power3.out': 'cubic-bezier(0.165, 0.84, 0.44, 1)',
    'power3.inout': 'cubic-bezier(0.77, 0, 0.175, 1)',
    'power4.in': 'cubic-bezier(0.755, 0.05, 0.855, 0.06)',
    'power4.out': 'cubic-bezier(0.23, 1, 0.32, 1)',
    'power4.inout': 'cubic-bezier(0.86, 0, 0.07, 1)',
    'expo.in': 'cubic-bezier(0.95, 0.05, 0.795, 0.035)',
    'expo.out': 'cubic-bezier(0.19, 1, 0.22, 1)',
    'expo.inout': 'cubic-bezier(1, 0, 0, 1)',
    'sine.in': 'cubic-bezier(0.47, 0, 0.745, 0.715)',
    'sine.out': 'cubic-bezier(0.39, 0.575, 0.565, 1)',
    'sine.inout': 'cubic-bezier(0.445, 0.05, 0.55, 0.95)',
    'circ.in': 'cubic-bezier(0.6, 0.04, 0.98, 0.335)',
    'circ.out': 'cubic-bezier(0.075, 0.82, 0.165, 1)',
    'circ.inout': 'cubic-bezier(0.785, 0.135, 0.15, 0.86)',
    'back.in': 'cubic-bezier(0.6, -0.28, 0.735, 0.045)',
    'back.out': 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
    'back.inout': 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
};

/** Accepts a GSAP ease name (`expo.out`, `power2`) or any CSS timing function. */
export function toCssEase(ease: string | undefined, fallback = CSS_EASES['expo.out']): string {
    if (!ease) return fallback;
    const key = ease.trim().toLowerCase();
    if (CSS_EASES[key]) return CSS_EASES[key];
    // bare GSAP family ("power2", "expo") defaults to .out like GSAP does
    if (CSS_EASES[`${key}.out`]) return CSS_EASES[`${key}.out`];
    // strip GSAP parameters such as back.out(1.7)
    const base = key.replace(/\(.*\)$/, '');
    if (CSS_EASES[base]) return CSS_EASES[base];
    return ease; // assume a valid CSS timing function
}
