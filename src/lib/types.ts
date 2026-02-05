import { THREE } from "..";

export interface obj {
    [key: string]: any;
}

export interface MouseFollowerParams {
    img?: string;
    skew?: boolean;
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
    ease?: string;
    duration?: number;
}
export interface MakeMagnetParams {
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

export interface ImageEffectParams {
    style?: string;
    debug?: boolean;
    scaleMode?: 'stretch' | 'cover' | 'contain' | 0 | 1 | 2;
    // optional shape modifier configuration for image masking
    shapeModifier?: {
        shapeRadius?: number;
        shapeEdgeSoftness?: number;
        shapePosition?: [number, number];
        shapeScale?: [number, number];
        ignoreShapeAspect?: boolean;
        squareShape?: boolean;
    };
    config?: obj;
}

export interface Uniforms {
    __el?: Element;
    [uniform: string]: any
}

export interface DebugConfig {
    base?: Uniforms;
    enabled?: boolean; // whether debug UI should be shown/registered by features
}