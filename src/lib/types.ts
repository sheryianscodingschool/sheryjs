import type * as THREE from "three";

export interface obj {
    [key: string]: any;
}

/**
 * Returned by every effect function. It is also awaitable:
 * `const viewer = await solidViewer(...)` gives the same value as `.ready`.
 */
export interface EffectHandle<T = unknown> extends PromiseLike<T | null> {
    /** Resolves with the effect instance once its module has loaded (null if it failed or was destroyed first). */
    ready: Promise<T | null>;
    /** Removes the effect, its listeners and any GPU resources it owns. */
    destroy(): void;
}

export interface MouseFollowerParams {
    img?: string;
    /** Stretch the follower in the direction of travel. */
    skew?: boolean;
    /** GSAP ease name (`expo.out`) or CSS timing function (`cubic-bezier(...)`). */
    ease?: string;
    duration?: number;
    width?: number;
    height?: number;
    blendMode?: string;
}

export interface MouseConfigOptions {
    duration?: number;
    ease?: string;
    width?: number;
    height?: number;
    blendMode?: string;
}

export interface MouseEnlargerParams {
    scale?: number;
    ease?: string;
    duration?: number;
}

export interface ImageMaskerParams {
    mouseFollower?: boolean;
    text?: string;
    scale?: number;
    /** GSAP ease name or CSS timing function. */
    ease?: string;
    duration?: number;
}

export interface MakeMagnetParams {
    /** Follower scale while hovering. Omit to leave the follower alone. */
    scaleMouse?: number;
    duration?: number;
    ease?: string;
    strength?: number;
}

export interface TextAnimateParams {
    style?: 1 | 2;
    y?: number;
    delay?: number;
    duration?: number;
    ease?: string;
}

export interface HoverWithMediaCircleParams {
    images?: string[];
    videos?: string[];
    size?: number;
}

export interface FpsSettingParams {
    /** Frames per second for the shared loop. 0 removes the cap. Default 60. */
    targetFps?: number;
    /** Show a small FPS graph. */
    graph?: boolean;
}

export interface FireworkTrailParams {
    textureUrls?: string[];
    /** [min, max] particles per burst. */
    particles?: [number, number];
    /** [min, max] particle size. */
    size?: [number, number];
    /** [min, max] burst radius. */
    radius?: [number, number];
    click?: boolean;
    mousemove?: boolean;
}

export interface SolidViewerParams {
    scale?: number;
    lerp?: number;
    debug?: boolean;
    orbitControl?: boolean;
    postprocessing?: boolean;
    config?: obj;
    /**
     * Models to load, one per `<solid-view>` in order, instead of their `data-source`
     * attributes. A string is a URL; an ArrayBuffer is a .glb file's bytes.
     */
    models?: (string | ArrayBuffer)[];
    /** Folder with draco_decoder.js, for Draco-compressed models. Defaults to Google's CDN. */
    dracoDecoderPath?: string;
    /** Called once models are loaded with the viewer's scene, camera, renderer and models. */
    setAttribute?: (attr: SolidAttributes) => void;
}

export interface SolidAttributes {
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    models: THREE.Group[];
    mixers: (THREE.AnimationMixer | null)[];
    animations: THREE.AnimationClip[][];
    group: THREE.Group;
}

export interface MouseState {
    pointer: { x: number; y: number };
    normalPointer: { x: number; y: number }; // -1 to 1
    isDown: boolean;
    elem: HTMLElement | Window | null;
    velocity: { x: number; y: number };
}

export interface MouseHelperOptions {
    target?: HTMLElement | Window;
    throttle?: boolean;
    velocityDecay?: number;
}

export type SlideTrigger = 'click' | 'wheel' | 'both' | 'none';

export interface ImageEffectParams {
    /**
     * Effect name from the registry (`liquid`, `distortion`, `wave`, `wind`,
     * `wobble`, `perlin`, `cyber`, `ripple`, `flag`, `default`) or a v1 style
     * number 1-7.
     */
    style?: string | number;
    debug?: boolean;
    scaleMode?: 'stretch' | 'cover' | 'contain' | 0 | 1 | 2;
    /** Effect strength follows the mouse: always on, on hover, or off on hover. */
    hover?: 'always' | 'enter' | 'leave';
    /** Gooey transition between images of a multi-image `div`. Default true. */
    gooey?: boolean;
    /** What advances a multi-image `div` to the next image. Default 'click'. */
    slideTrigger?: SlideTrigger;
    /** Optional shape modifier configuration for image masking. */
    shapeModifier?: {
        shapeRadius?: number;
        shapeEdgeSoftness?: number;
        shapePosition?: [number, number];
        shapeScale?: [number, number];
        ignoreShapeAspect?: boolean;
        squareShape?: boolean;
    };
    /** Config exported with the debug panel's "Copy Config" button. */
    config?: obj;
    /** URL of a JSON config exported with "Copy Config". */
    preset?: string;
    /** Called for each element once its uniforms exist, to set or animate them. */
    setUniforms?: (uniforms: Uniforms, el: Element) => void;
}

export interface Uniforms {
    __el?: Element;
    [uniform: string]: any
}

export interface DebugConfig {
    base?: Uniforms;
    enabled?: boolean; // whether debug UI should be shown/registered by features
}
