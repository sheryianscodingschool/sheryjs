import * as THREE from 'three';
import { fetchAsBlobUrl, canReadVideoFrame, isCrossOrigin, waitForVideoReady } from '../../../Utils';
import { ThreeHelper } from '../../../helpers/ThreeHelper';

export interface TextureLoadResult {
  // Immediate textures if available (may be empty if we defer to 'ready')
  textures: THREE.Texture[];
  // Resolves to an array of final textures (VideoTexture or loaded image textures) when ready
  ready?: Promise<THREE.Texture[]>;
}

export async function loadTextureForElement(el: Element, sharedTextureLoader: THREE.TextureLoader | null, maxAnisotropy: number, three: ThreeHelper): Promise<TextureLoadResult> {
  // Collect targets: if element is a DIV, take its child media; otherwise use the element itself.
  const isDivElement = (el.tagName && el.tagName.toLowerCase() === 'div');
  const targets: Element[] = isDivElement
    ? Array.from(el.querySelectorAll('img,video'))
    : [el];

  // If nothing to process, return empty set
  if (!targets.length) return { textures: [], ready: Promise.resolve([]) };

  // Loader helper
  const loadWith = (loader: THREE.TextureLoader, url: string) => new Promise<THREE.Texture>((resolve, reject) => {
    loader.load(url, (tex) => resolve(tex), undefined, (err) => reject(err));
  });

  const loader = sharedTextureLoader || new THREE.TextureLoader();

  // helper to process a single target element (img or video)
  const processTarget = async (target: Element): Promise<THREE.Texture> => {
    const isVideo = target instanceof HTMLVideoElement || (target.tagName && target.tagName.toLowerCase() === 'video');
    if (isVideo) {
      const videoEl = target as HTMLVideoElement;
      videoEl.crossOrigin = 'anonymous';
      videoEl.setAttribute('crossorigin', 'anonymous');
      if (!videoEl.muted) videoEl.muted = true;
      videoEl.play()?.catch(() => {});

      const src = videoEl.currentSrc || videoEl.src || (videoEl.getAttribute('src') || '');

      await waitForVideoReady(videoEl, 4000);
      let readable = canReadVideoFrame(videoEl);
      if (!readable && src && isCrossOrigin(videoEl.currentSrc || videoEl.src)) {
        const blobUrl = await fetchAsBlobUrl(src).catch(() => null);
        if (blobUrl) {
          videoEl.src = blobUrl;
          await waitForVideoReady(videoEl, 2000).catch(() => {});
          await videoEl.play().catch(() => {});
          readable = canReadVideoFrame(videoEl);
        }
      }
      if (!readable) {
        console.error('[ImageEffect] Video frames are tainted by cross-origin policy; skipping this video texture.');
        return new THREE.Texture();
      }
      const videoTex = new THREE.VideoTexture(videoEl);
      videoTex.generateMipmaps = false;
      videoTex.minFilter = THREE.LinearFilter;
      videoTex.magFilter = THREE.LinearFilter;
      videoTex.format = THREE.RGBAFormat;
      try { three.renderer.initTexture(videoTex); } catch { }
      return videoTex;
    }

    // image element path
    const imgEl = target as HTMLImageElement;
    let url = (imgEl.getAttribute('src') || (imgEl as any).src || '').trim();
    const blobUrl = url ? await fetchAsBlobUrl(url).catch(() => null) : null;
    if (blobUrl) url = blobUrl;
    const tex = await loadWith(loader, url);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    try { three.renderer.initTexture(tex); } catch { }
    return tex;
  };

  // Start all loads in parallel and return a ready promise resolving to all final textures
  const ready = Promise.all(targets.map(processTarget));
  return { textures: [], ready };
}
