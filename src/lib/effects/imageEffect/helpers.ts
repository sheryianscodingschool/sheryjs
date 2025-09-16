import * as THREE from 'three';

export const makePlaceholder = (): THREE.Texture => {
    const tex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat);
    tex.needsUpdate = true;
    return tex as THREE.Texture;
}

export const testMediaForCors = async (media: HTMLImageElement | HTMLVideoElement): Promise<boolean> => {
    // Use a tiny shared canvas to minimize cost when testing CORS. Drawing a
    // downscaled 2x2 test is sufficient for detecting tainting.
    return new Promise<boolean>((resolve) => {
        try {
            const w = 2;
            const h = 2;
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx!.drawImage(media as any, 0, 0, w, h);
            try {
                ctx!.getImageData(0, 0, 1, 1);
                resolve(true);
            } catch (err) {
                resolve(false);
            }
        } catch (err) {
            resolve(false);
        }
    });
}

export const createTextureFromElement = async (el: Element, three: any): Promise<THREE.Texture> => {
    // Simple cache to avoid recreating textures for the same element/src
    const cacheKey = (el as any).src || (el as HTMLImageElement).currentSrc || (el as HTMLImageElement).getAttribute?.('src') || '';
    (createTextureFromElement as any)._cache = (createTextureFromElement as any)._cache || new Map<string, Promise<THREE.Texture> | THREE.Texture>();
    const cache = (createTextureFromElement as any)._cache as Map<string, Promise<THREE.Texture> | THREE.Texture>;
    if (cacheKey && cache.has(cacheKey)) {
        const cached = cache.get(cacheKey)!;
        if (cached instanceof Promise) return await cached as THREE.Texture;
        return cached as THREE.Texture;
    }
    // three is the ThreeHelper instance; it exposes textureLoader and renderer
    if ((el as HTMLVideoElement).tagName && (el as HTMLVideoElement).tagName.toLowerCase() === 'video') {
        const videoEl = el as HTMLVideoElement;
        try { videoEl.crossOrigin = 'anonymous'; } catch (e) { }
        const srcAttr = videoEl.getAttribute('src') || videoEl.querySelector('source')?.getAttribute('src') || undefined;
        if (srcAttr) { try { videoEl.src = srcAttr; videoEl.load(); } catch (e) { } }
        await new Promise<void>((resolve) => {
            if (videoEl.readyState >= 2) return resolve();
            const onLoaded = () => { videoEl.removeEventListener('loadeddata', onLoaded); resolve(); };
            videoEl.addEventListener('loadeddata', onLoaded);
            setTimeout(() => resolve(), 1500);
        });
        const ok = await testMediaForCors(videoEl);
        if (!ok) {
            console.warn('[ImageEffect] Video is cross-origin and not CORS-enabled — using placeholder texture.');
            const ph = makePlaceholder();
            if (cacheKey) cache.set(cacheKey, ph);
            return ph;
        }
        try { videoEl.play().catch(() => {}); } catch (e) {}
    const texture = new THREE.VideoTexture(videoEl);
        texture.generateMipmaps = false;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.needsUpdate = true;
    if (cacheKey) cache.set(cacheKey, texture);
        return texture as THREE.Texture;
    }

    if ((el as HTMLImageElement).tagName && (el as HTMLImageElement).tagName.toLowerCase() === 'img') {
        const imgEl = el as HTMLImageElement;
        try { imgEl.crossOrigin = 'anonymous'; } catch (e) { }
        const srcAttr = imgEl.getAttribute('src');
        if (srcAttr) { try { imgEl.src = srcAttr; } catch (e) { } }
        await new Promise<void>((resolve) => {
            if (imgEl.complete && imgEl.naturalWidth) return resolve();
            const onLoad = () => { imgEl.removeEventListener('load', onLoad); resolve(); };
            imgEl.addEventListener('load', onLoad);
            setTimeout(() => resolve(), 1500);
        });
        const ok = await testMediaForCors(imgEl);
        if (!ok) {
            console.warn('[ImageEffect] Image is cross-origin and not CORS-enabled — using placeholder texture.');
            const ph = makePlaceholder();
            if (cacheKey) cache.set(cacheKey, ph);
            return ph;
        }
        const texture = new THREE.Texture(imgEl);
        texture.needsUpdate = true;
        texture.generateMipmaps = true;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.anisotropy = three.renderer.capabilities.getMaxAnisotropy ? three.renderer.capabilities.getMaxAnisotropy() : 1;
        try { three.renderer.initTexture(texture); } catch (e) { }
        if (cacheKey) cache.set(cacheKey, texture);
        return texture as THREE.Texture;
    }

    const src = el.getAttribute('src') ?? '';
    if (!src) return makePlaceholder();
    try {
        const loadPromise = three.textureLoader.loadAsync(src).then((tex: THREE.Texture) => {
            tex.generateMipmaps = true;
            tex.minFilter = THREE.LinearMipmapLinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.anisotropy = three.renderer.capabilities.getMaxAnisotropy ? three.renderer.capabilities.getMaxAnisotropy() : 1;
            tex.needsUpdate = true;
            try { three.renderer.initTexture(tex); } catch (e) { }
            return tex as THREE.Texture;
        });
        if (cacheKey) cache.set(cacheKey, loadPromise);
        const tex = await loadPromise;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = three.renderer.capabilities.getMaxAnisotropy ? three.renderer.capabilities.getMaxAnisotropy() : 1;
        tex.needsUpdate = true;
        try { three.renderer.initTexture(tex); } catch (e) { }
        return tex as THREE.Texture;
    } catch (e) {
        console.warn('[ImageEffect] textureLoader failed to load src, falling back to placeholder', e);
        const ph = makePlaceholder();
        if (cacheKey) cache.set(cacheKey, ph);
        return ph;
    }
}

export const createTexturesFromContainer = async (container: Element, three: any): Promise<THREE.Texture[]> => {
    const textures: THREE.Texture[] = [];
    // iterate children and create textures for imgs/videos (and elements with src)
    const children = Array.from((container as HTMLElement).querySelectorAll('img, video, [src]')) as Element[];
    for (const child of children) {
        try {
            const tex = await createTextureFromElement(child, three as any);
            textures.push(tex);
        } catch (e) {
            console.warn('[ImageEffect] failed to create texture for child', child, e);
        }
    }
    return textures;
}

// Create textures for a container without waiting for all to finish.
// Returns an array of placeholder textures immediately and invokes onLoad(index, tex)
// as each child texture finishes loading so callers can swap them in.
export const createTexturesFromContainerNonBlocking = (container: Element, three: any, onLoad?: (index: number, tex: THREE.Texture) => void): THREE.Texture[] => {
    const placeholders: THREE.Texture[] = [];
    const children = Array.from((container as HTMLElement).querySelectorAll('img, video, [src]')) as Element[];

    // Concurrency limiter
    const maxConcurrent = 3;
    let running = 0;
    const queue: Array<() => Promise<void>> = [];

    const schedule = (fn: () => Promise<void>) => {
        if (running < maxConcurrent) {
            running++;
            fn().finally(() => { running--; if (queue.length) schedule(queue.shift()!); });
        } else {
            queue.push(fn);
        }
    };

    children.forEach((child, i) => {
        const p = makePlaceholder();
        placeholders.push(p);

        schedule(async () => {
            try {
                const tex = await createTextureFromElement(child, three as any);
                placeholders[i] = tex;
                if (typeof onLoad === 'function') onLoad(i, tex);
            } catch (err) {
                console.warn('[ImageEffect] failed to create texture for child (non-blocking)', child, err);
            }
        });
    });

    return placeholders;
}
