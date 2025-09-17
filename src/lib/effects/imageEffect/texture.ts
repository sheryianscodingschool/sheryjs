import * as THREE from 'three';
import { fetchAsBlobUrl, canReadVideoFrame, createPlaceholderDataTexture, isCrossOrigin, waitForVideoReady } from '../../Utils';
import { ThreeHelper } from '../../helpers/ThreeHelper';

export interface TextureLoadResult {
  texture: THREE.Texture;
  setupVideoTextureLater?: ((material: THREE.ShaderMaterial, uniforms: any) => Promise<void>) | null;
}

export async function loadTextureForElement(el: Element, src: string, sharedTextureLoader: THREE.TextureLoader | null, sharedPlaceholderTexture: THREE.Texture | null, maxAnisotropy: number, three: ThreeHelper): Promise<TextureLoadResult> {
  // start with placeholder
  let texture: THREE.Texture = new THREE.Texture(createPlaceholderDataTexture());
  texture.needsUpdate = true;

  const isVideoElement = (el instanceof HTMLVideoElement) || (el.tagName && el.tagName.toLowerCase() === 'video');

  let setupVideoTextureLater: ((material: THREE.ShaderMaterial, uniforms: any) => Promise<void>) | null = null;

  if (isVideoElement) {
    const videoEl = el as HTMLVideoElement;
  (videoEl as any).crossOrigin = 'anonymous'; videoEl.setAttribute && videoEl.setAttribute('crossorigin', 'anonymous');

    if (!videoEl.src && src) {
      try {
        const blobUrl = await fetchAsBlobUrl(src);
        videoEl.src = blobUrl || src;
  } catch (e) { videoEl.src = src; }
    }

    if (!videoEl.muted) videoEl.muted = true;
  videoEl.play().catch(() => {});

    const placeholder = createPlaceholderDataTexture();
    const tex = new THREE.Texture(placeholder);
    tex.needsUpdate = true;
    texture = tex;

    setupVideoTextureLater = async (material: THREE.ShaderMaterial, uniforms: any) => {
      await waitForVideoReady(videoEl, 4000);

      let readable = canReadVideoFrame(videoEl);
      if (!readable && src && isCrossOrigin(videoEl.currentSrc || videoEl.src)) {
  videoEl.pause();
  videoEl.src = ''; videoEl.load();
        try {
          const blobUrl = await fetchAsBlobUrl(src);
          videoEl.src = blobUrl || src;
          await waitForVideoReady(videoEl, 2000);
          try { await videoEl.play(); } catch (e) { console.warn('video play failed', e); }
          readable = canReadVideoFrame(videoEl);
  } catch (e) { console.warn('failed to switch video src via fetchAsBlobUrl', e); }
      }

      if (!readable && src) {
        try {
          const blobUrl = await fetchAsBlobUrl(src);
          if (blobUrl && blobUrl !== videoEl.src) {
            videoEl.src = blobUrl;
        try { await videoEl.play(); } catch (e) { console.warn('video play failed', e); }
            await new Promise(r => setTimeout(r, 50));
            readable = canReadVideoFrame(videoEl);
          }
  } catch (e) { console.warn('failed to upgrade video via blobUrl', e); }
      }

      if (!readable) {
        console.error('[ImageEffect] Video frames are tainted by cross-origin policy; keeping placeholder texture.');
        return;
      }

      const videoTex = new THREE.VideoTexture(videoEl);
      videoTex.generateMipmaps = false;
      videoTex.minFilter = THREE.LinearFilter;
      videoTex.magFilter = THREE.LinearFilter;
      videoTex.format = THREE.RGBAFormat;

      uniforms.uTexture.value = videoTex;

      const vw = Math.max(1, videoEl.videoWidth || 1);
      const vh = Math.max(1, videoEl.videoHeight || 1);
      if (uniforms.uTexAspect) uniforms.uTexAspect.value = vw / vh;

  try { three.renderer.initTexture(videoTex); } catch (e) { console.warn('initTexture failed', e); }
      material.needsUpdate = true;
    };

    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
  try { texture.anisotropy = three.renderer.capabilities.getMaxAnisotropy ? three.renderer.capabilities.getMaxAnisotropy() : maxAnisotropy; } catch (e) { texture.anisotropy = maxAnisotropy; }
    texture.needsUpdate = true;
  }

  if (!isVideoElement) {
    try {
      let loadUrl = src;
      try { const blobUrl = await fetchAsBlobUrl(src); if (blobUrl) loadUrl = blobUrl; } catch (_) {}

      if (sharedTextureLoader) {
        texture = await new Promise<THREE.Texture>((resolve, reject) => {
          sharedTextureLoader!.load(loadUrl, (tex) => resolve(tex), undefined, (err) => reject(err));
        });
      } else {
        const loader = new THREE.TextureLoader();
        texture = await new Promise<THREE.Texture>((resolve, reject) => {
          loader.load(loadUrl, (tex) => resolve(tex), undefined, (err) => reject(err));
        });
      }

      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.anisotropy = maxAnisotropy;
      texture.needsUpdate = true;
    } catch (_) {
      if (sharedPlaceholderTexture) texture = sharedPlaceholderTexture;
      else { const placeholder = createPlaceholderDataTexture(); const tex = new THREE.Texture(placeholder); tex.needsUpdate = true; texture = tex; }
    }
  }

  try { three.renderer.initTexture(texture); } catch (_) {}

  return { texture, setupVideoTextureLater };
}
