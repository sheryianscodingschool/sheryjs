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
    x: number;
    y: number;
    isDown: boolean;
    elem: HTMLElement | Window | null;
    velocityX: number;
    velocityY: number;
}

export interface MouseHelperOptions {
    target?: HTMLElement | Window;
    throttle?: boolean;
    velocityDecay?: number;
}

export interface ImageEffectParams {
    style?: number;
    debug?: boolean;
    // scaleMode may be one of: 'stretch' | 'cover' | 'contain' or numeric 0,1,2
    scaleMode?: 'stretch' | 'cover' | 'contain' | 0 | 1 | 2;
    config?: obj;
}