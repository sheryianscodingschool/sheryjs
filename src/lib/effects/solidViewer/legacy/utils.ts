import gsap from "gsap";
import * as THREE from "three";
import { obj } from "../../../types";


export type tuple = [number, number, number]

export const createCanvasContainer = (): HTMLDivElement => {
  let container = document.querySelector("._canvas_container") as HTMLDivElement;
  if (!container) {
    container = document.createElement("div");
    container.classList.add("_canvas_container");
    document.body.appendChild(container);
  }
  return container;
};

export const copyToClipboard = (content: string) => {
  if (window.isSecureContext && navigator.clipboard) {
    return navigator.clipboard.writeText(content);
  } else {
    return unsecuredCopyToClipboard(content);
  }
};

export function createCollection(gui: obj, hidden = false) {
  const folder = gui.addFolder({ title: "", hidden });
  folder.controller.view.buttonElement.remove();
  folder.controller.view.element.querySelector("div").remove();
  folder.controller.view.element.style.margin = 0;
  folder.controller.view.containerElement.style.padding = 0;
  return folder;
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
) {
  let timeout: ReturnType<typeof setTimeout>;

  return function (this: ThisParameterType<T>, ...args: Parameters<T>) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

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

export function expand(
  model: {
    traverse: (arg0: (child: any) => void) => void;
    children: {
      position: {
        x: gsap.TweenValue | undefined;
        y: gsap.TweenValue | undefined;
        z: gsap.TweenValue | undefined;
      };
    }[];
  },
  key: any,
  {
    adjust = true,
    ease = "expo.inOut",
    x = false,
    y = false,
    z = false,
    delay = 0,
    duration = 1,
  }: any
) {
  model.traverse((child) => {
    if (child.name.includes(key)) {
      const i = Number(child.name.replace(/[^0-9,-]/g, ""));

      if (adjust) {
        gsap.to(model.children[0].position, {
          x: x ? (i * x) / 2 : model.children[0].position.x,
          y: y ? (i * y) / 2 : model.children[0].position.y,
          z: z ? (i * z) / 2 : model.children[0].position.z,
          duration,
          ease,
          delay,
        });
      }

      gsap.to(child.position, {
        x: x ? -i * x : child.position.x,
        y: y ? -i * y : child.position.y,
        z: z ? -i * z : child.position.z,
        duration,
        ease,
        delay,
      });
    }
  });
}

export const waitUntil = async (condition: () => any, checkInterval = 100) => {
  while (!condition()) {
    await new Promise((resolve) => setTimeout(resolve, checkInterval));
  }
};

export const nameFromUrl = (url: string) => url
  .split("/")
  .pop()
  ?.split(".")
  .slice(0, -1)
  .join(".") || url

export let preloadedTextures: obj;

export const preloadTextures = async () => {
  preloadedTextures = {};
  const element = document.querySelector("textures");
  element && element.querySelectorAll("img, video").forEach((child) => {
    (child as obj).crossOrigin = 'anonymous';
    let texture: THREE.Texture | null = null;
    if (child instanceof HTMLImageElement) {
      if (child.dataset.aspect) {
        const aspectRatio = child.dataset.aspect.split("/").map(Number);
        const newAspect = aspectRatio[0] / aspectRatio[1];
        texture = createCroppedTexture(child, newAspect);
      } else texture = new THREE.Texture(child);
    } else if (child instanceof HTMLVideoElement) {
      child.play();
      texture = new THREE.VideoTexture(child);
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
    }

    if (texture) {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;

      if (child.id) preloadedTextures[child.id] = texture;
      else preloadedTextures[nameFromUrl((child as obj).src)] = texture;
    }
  });

  return preloadedTextures;
};

export function createCroppedTexture(
  source: HTMLImageElement,
  newAspect: number
): THREE.Texture | null {
  const imgWidth = source.width;
  const imgHeight = source.height;
  let newWidth, newHeight;
  let xOffset = 0;
  let yOffset = 0;

  if (imgWidth / imgHeight > newAspect) {
    newWidth = imgHeight * newAspect;
    newHeight = imgHeight;
    xOffset = (imgWidth - newWidth) / 2;
  } else {
    newWidth = imgWidth;
    newHeight = imgWidth / newAspect;
    yOffset = (imgHeight - newHeight) / 2;
  }

  const canvas = document.createElement("canvas");
  canvas.width = newWidth;
  canvas.height = newHeight;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    console.error("Failed to get canvas context");
    return null;
  }

  ctx.drawImage(
    source,
    xOffset,
    yOffset,
    newWidth,
    newHeight,
    0,
    0,
    newWidth,
    newHeight
  );

  const texture = new THREE.Texture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function deepClone<T>(source: T): T {
  if (source === null || typeof source !== 'object') return source;
  if (source instanceof Date) return new Date(source.getTime()) as any;
  if (Array.isArray(source)) return source.map(item => deepClone(item)) as any;
  const copy = {} as { [key: string]: any };
  Object.keys(source).forEach(key => copy[key] = deepClone((source as { [key: string]: any })[key]));
  return copy as T;
}


export function deepMerge(target: obj, source: obj): obj {
  if (
    typeof target !== "object" ||
    typeof source !== "object" ||
    target === null ||
    source === null
  ) {
    return source;
  }

  for (const key of Object.keys(source)) {
    if (source[key] instanceof Object && key in target) {
      if (!(target[key] instanceof Object)) {
        target[key] = {};
      }
      deepMerge(target[key], source[key]);
    } else {
      if (key != 'rotationD')
        target[key] = source[key];
    }
  }
  return target;
}

export const delta = (ogUniforms: obj, uniforms: obj): obj => {
  const configObj: obj = {};
  Object.keys(ogUniforms).forEach((key) => {
    if (JSON.stringify(ogUniforms[key]) != JSON.stringify(uniforms[key]))
      configObj[key] = uniforms[key];
  });
  return configObj;
};

export function unit(
  px: number,
  camera: {
    fov: number;
    position: { distanceTo: (arg0: THREE.Vector3) => any };
  }
) {
  const verticalFOV = (camera.fov * Math.PI) / 180;
  const distance = camera.position.distanceTo(new THREE.Vector3(0, 0, 0));
  const size = 2 * Math.tan(verticalFOV / 2) * distance;
  const percentageOfViewportHeight = px / window.innerHeight;
  return size * percentageOfViewportHeight;
}

export function px(
  threeJsUnits: number,
  camera: {
    fov: number;
    position: { distanceTo: (arg0: THREE.Vector3) => any };
  }
) {
  const verticalFOV = (camera.fov * Math.PI) / 180;
  const distance = camera.position.distanceTo(new THREE.Vector3(0, 0, 0));
  const size = 2 * Math.tan(verticalFOV / 2) * distance;
  const percentageOfViewportHeight = threeJsUnits / size;
  return percentageOfViewportHeight * window.innerHeight;
}

export function rayCheck(
  object: THREE.Object3D<THREE.Object3DEventMap>,
  camera: THREE.Camera,
  event: {
    touches: {
      [x: string]: number;
      clientY: number;
    }[];
    clientX: number;
    clientY: number;
  }
) {
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();

  if (event.touches) {
    mouse.x = (event.touches[0].clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.touches[0].clientY / window.innerHeight) * 2 + 1;
  } else {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  }

  raycaster.setFromCamera(mouse, camera);

  return raycaster.intersectObject(object).length > 0;
}

export function stringify(obj: any) {
  let cache: any[] | null = [];
  const str = JSON.stringify(obj, (_, value) => {
    if (typeof value === "object" && value !== null) {
      if (cache && cache.includes(value)) return;
      if (cache) cache.push(value);
    }
    return value;
  });
  cache = null;
  return str;
}

export function dragElement(
  element: {
    id: string;
    style: { top: string; left: string };
    offsetTop: number;
    offsetLeft: number;
  },
  trigger: any
) {
  let pos1 = 0,
    pos2 = 0,
    pos3 = 0,
    pos4 = 0;
  const header = document.getElementById(element.id + "header");

  if (header) {
    header.onmousedown = dragMouseDown;
  } else {
    trigger.onmousedown = dragMouseDown;
  }

  function dragMouseDown(e: {
    preventDefault: () => void;
    clientX: number;
    clientY: number;
  }) {
    e.preventDefault();
    pos3 = e.clientX;
    pos4 = e.clientY;
    document.onmouseup = closeDragElement;
    document.onmousemove = elementDrag;
  }

  function elementDrag(e: {
    preventDefault: () => void;
    clientX: number;
    clientY: number;
  }) {
    e.preventDefault();
    pos1 = pos3 - e.clientX;
    pos2 = pos4 - e.clientY;
    pos3 = e.clientX;
    pos4 = e.clientY;
    element.style.top = element.offsetTop - pos2 + "px";
    element.style.left = element.offsetLeft - pos1 + "px";
  }

  function closeDragElement() {
    document.onmouseup = null;
    document.onmousemove = null;
  }
}

export function B64ToTexture(b64: string) {
  const tex = imageLoader.load(b64);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function imageToB64(imageElement: CanvasImageSource) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = (imageElement as HTMLImageElement).width;
  canvas.height = (imageElement as HTMLImageElement).height;
  ctx?.drawImage(imageElement, 0, 0);
  return canvas.toDataURL();
}

export const imageLoader = new THREE.TextureLoader();

export const lerp = THREE.MathUtils.lerp;
export const degToRad = THREE.MathUtils.degToRad;
export const clamp = THREE.MathUtils.clamp;
export const damp = THREE.MathUtils.damp;
export const radToDeg = THREE.MathUtils.radToDeg;
export const seededRandom = THREE.MathUtils.seededRandom;
export const randInt = THREE.MathUtils.randInt;
export const randFloat = THREE.MathUtils.randFloat;
export const randFloatSpread = THREE.MathUtils.randFloatSpread;
export const normalize = THREE.MathUtils.normalize;
