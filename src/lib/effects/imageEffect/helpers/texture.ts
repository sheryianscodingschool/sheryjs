import * as THREE from 'three';
import { fetchAsBlobUrl, canReadVideoFrame, isCrossOrigin, waitForVideoReady } from '../../../Utils';
import { ThreeHelper } from '../../../helpers/ThreeHelper';


type UniformValue<T> = { value: T };
type UniformMap = Record<string, UniformValue<any>> & {
  uTexture?: UniformValue<THREE.Texture | null>;
  uPrevTexture?: UniformValue<THREE.Texture | null>;
  uNextTexture?: UniformValue<THREE.Texture | null>;
  uTexAspect?: UniformValue<number>;
  uNextTexAspect?: UniformValue<number>;
  uMeshAspect?: UniformValue<number>;
};

interface LoadTextureOptions {
  uniforms?: UniformMap;
  targetItem?: {
    index?: number;
    textures?: THREE.Texture[];
    switchTexture?: (dir?: number) => void;
  };
}

const isVideoElement = (el: Element): el is HTMLVideoElement =>
  el instanceof HTMLVideoElement || el.tagName.toLowerCase() === 'video';

const isDivElement = (el: Element): el is HTMLDivElement =>
  el instanceof HTMLDivElement || el.tagName.toLowerCase() === 'div';

const normalizeIndex = (index: number, length: number) => (length ? ((index % length) + length) % length : 0);

function getTextureAspect(texture: THREE.Texture): number {
  const img: any = (texture).image || {};
  const w = (img.width || img.videoWidth) || 1;
  const h = (img.height || img.videoHeight) || 1;
  return Math.max(1, w) / Math.max(1, h);
}

function initTextureSafe(three: ThreeHelper, texture: THREE.Texture) {
  try { three.renderer.initTexture(texture); } catch { /* no-op */ }
}

export async function loadTextureForElement(
  element: Element,
  sharedTextureLoader: THREE.TextureLoader | null,
  maxAnisotropy: number,
  threeHelper: ThreeHelper,
  options?: LoadTextureOptions
): Promise<THREE.Texture[]> {

  const targets: Element[] = isDivElement(element) ? Array.from(element.querySelectorAll('img,video')) : [element];

  if (!targets.length) return [];

  const loader = sharedTextureLoader ?? new THREE.TextureLoader();

  const loadWith = (ldr: THREE.TextureLoader, url: string) => new Promise<THREE.Texture>((resolve, reject) => {
    ldr.load(url, tex => resolve(tex), undefined, err => reject(err));
  });

  const loadVideoTexture = async (videoEl: HTMLVideoElement): Promise<THREE.Texture> => {
    videoEl.crossOrigin = 'anonymous';
    videoEl.setAttribute('crossorigin', 'anonymous');
    if (!videoEl.muted) videoEl.muted = true;
    videoEl.play()?.catch(() => { });

    const src = videoEl.currentSrc || videoEl.src || (videoEl.getAttribute('src') || '');

    await waitForVideoReady(videoEl, 4000);
    let readable = canReadVideoFrame(videoEl);

    if (!readable && src && isCrossOrigin(videoEl.currentSrc || videoEl.src)) {
      const blobUrl = await fetchAsBlobUrl(src).catch(() => null);
      if (blobUrl) {
        videoEl.src = blobUrl;
        await waitForVideoReady(videoEl, 2000).catch(() => { });
        await videoEl.play().catch(() => { });
        readable = canReadVideoFrame(videoEl);
      }
    }

    if (!readable) {
      console.error('[ImageEffect] Video frames are tainted by cross-origin policy; skipping this video texture.');
      return new THREE.Texture();
    }

    const videoTexture = new THREE.VideoTexture(videoEl);
    videoTexture.generateMipmaps = false;
    videoTexture.minFilter = THREE.LinearFilter;
    videoTexture.magFilter = THREE.LinearFilter;
    videoTexture.format = THREE.RGBAFormat;
    initTextureSafe(threeHelper, videoTexture);
    return videoTexture;
  };

  const loadImageTexture = async (imgEl: HTMLImageElement): Promise<THREE.Texture> => {
    let url = (imgEl.getAttribute('src') || (imgEl).src || '').trim();
    const blobUrl = url ? await fetchAsBlobUrl(url).catch(() => null) : null;
    if (blobUrl) url = blobUrl;
    const texture = await loadWith(loader, url);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = maxAnisotropy;
    texture.needsUpdate = true;
    initTextureSafe(threeHelper, texture);
    return texture;
  };

  const processTarget = async (target: Element): Promise<THREE.Texture> =>
    isVideoElement(target) ? loadVideoTexture(target) : loadImageTexture(target as HTMLImageElement);

  const textures = await Promise.all(targets.map(processTarget));

  const applyTextureTriplet = (
    uniforms: UniformMap,
    list: THREE.Texture[],
    index: number,
    three: ThreeHelper
  ) => {
    if (!list.length) return { index: 0 };
    const n = list.length;
    const i = normalizeIndex(index, n);
    const cur = list[i];
    const prev = list[normalizeIndex(i - 1, n)];
    const next = list[normalizeIndex(i + 1, n)];

    if (!uniforms.uTexture) uniforms.uTexture = { value: cur };
    else uniforms.uTexture.value = cur;

    if (n > 1) {
      uniforms.uPrevTexture = uniforms.uPrevTexture ? { value: prev } : { value: prev };
      uniforms.uNextTexture = uniforms.uNextTexture ? { value: next } : { value: next };
      // Set aspect ratios for prev/next textures (used by gooey scale mode)
      if (!uniforms.uNextTexAspect) uniforms.uNextTexAspect = { value: getTextureAspect(next) };
      else uniforms.uNextTexAspect.value = getTextureAspect(next);
    }

    if (uniforms.uTexAspect) uniforms.uTexAspect.value = getTextureAspect(cur);

    initTextureSafe(three, cur);
    if (n > 1) {
      initTextureSafe(three, prev);
      initTextureSafe(three, next);
    }

    return { index: i };
  };

  const uniforms: UniformMap = (options && (options.uniforms)) || {};
  if (!uniforms.uTexture) uniforms.uTexture = { value: textures[0] || null };
  if (!uniforms.uTexAspect) uniforms.uTexAspect = { value: 1 };
  if (!uniforms.uMeshAspect) uniforms.uMeshAspect = { value: 1 };

  const rect = (element as Element).getBoundingClientRect();
  const meshAspect = (rect.width && rect.height) ? (rect.width / rect.height) : 1.0;
  uniforms.uMeshAspect.value = meshAspect;

  let index = options?.targetItem?.index ?? 0;
  if (textures.length) {
    index = applyTextureTriplet(uniforms, textures, index, threeHelper).index;
  }

  const total = textures.length;
  const switchTexture = (dir: number = 1) => {
    index = normalizeIndex(index + dir, total);
    index = applyTextureTriplet(uniforms, textures, index, threeHelper).index;
    if (options?.targetItem) options.targetItem.index = index;
    return index;
  };

  // If a targetItem is provided, populate it directly
  if (options?.targetItem) {
    options.targetItem.textures = textures;
    options.targetItem.switchTexture = switchTexture;
    options.targetItem.index = index;
  }

  return textures;
}
