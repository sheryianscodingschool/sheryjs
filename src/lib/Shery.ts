import gsap from "gsap";

import { HoverWithMediaCircleParams, ImageEffectParams, ImageMaskerParams, MakeMagnetParams, MouseEnlargerParams, MouseFollowerParams, TextAnimateParams } from "./types";
import { animate, getAll, resize } from "./Utils";
import MouseHelper from "./helpers/MouseHelper";

import { CSSPlugin } from "gsap/CSSPlugin";
import { ThreeHelper } from "./helpers/ThreeHelper";

// Non-blocking lazy-loading helpers.
// We queue actions until the module is loaded so public APIs remain synchronous.
gsap.registerPlugin(CSSPlugin);

//SECTION - Global Kit

const updateItems: ((dt?: number) => void)[] = [];
const resizeItems: (() => void)[] = [];

const mouse = new MouseHelper({ target: document.body });
updateItems.push((dt?: number) => mouse.update(dt));

//!SECTION 


//SECTION - Basic Effects (HTML CSS JS and GSAP)

// MouseFollower lazy loader
let _mfInstance: any = null;
let _mfLoading: Promise<any> | null = null;
const _mfQueue: Array<() => void> = [];
function ensureMouseFollower() {
    if (_mfInstance) return Promise.resolve(_mfInstance);
    if (!_mfLoading) {
        _mfLoading = import('./effects/MouseFollower').then((m) => {
            const MouseFollower = m.default ?? m;
            _mfInstance = new MouseFollower(mouse.state);
            updateItems.push((dt?: number) => _mfInstance.update(dt));
            // run queued actions
            _mfQueue.splice(0).forEach((fn) => fn());
            return _mfInstance;
        }).catch(() => { _mfLoading = null; });
    }
    return _mfLoading!;
}

export function mouseFollower(opts: MouseFollowerParams = {}) {
    if (_mfInstance) {
        _mfInstance.create(opts);
        mouse.onEnter(_mfInstance.show);
        mouse.onLeave(_mfInstance.hide);
        return;
    }
    // queue the action and start loading
    _mfQueue.push(() => {
        _mfInstance.create(opts);
        mouse.onEnter(_mfInstance.show);
        mouse.onLeave(_mfInstance.hide);
    });
    ensureMouseFollower();
}

export function mouseEnlarger(element: string, opts?: MouseEnlargerParams) {
    // ensure mouse follower is ready then call enlarge
    if (_mfInstance) {
        _mfInstance.enlarge(element, opts);
    } else {
        _mfQueue.push(() => _mfInstance.enlarge(element, opts));
        ensureMouseFollower();
    }
}

// ImageMasker lazy loader
function imageMasker(element?: string, opts?: ImageMaskerParams) {
        import('./effects/ImageMasker').then((m) => {
            const ImageMasker = m.default ?? m;
            const masker = new ImageMasker(element ?? 'img', opts, mouse.state, _mfInstance);
            resizeItems.push(masker.resize);
            updateItems.push((dt?: number) => masker.update(dt));
        }).catch(() => {});
}

// MakeMagnet lazy loader
function makeMagnet(selector: string = 'img', opts: MakeMagnetParams = {}) {
        import('./effects/MakeMagnet').then((m) => {
            const MakeMagnet = m.default ?? m;
            const magnet = new MakeMagnet(selector, opts, mouse.state, _mfInstance && _mfInstance.follower);
            updateItems.push((dt?: number) => magnet.update(dt));
        }).catch(() => {});
}

// TextAnimator lazy loader
function textAnimate(element: string, opts: TextAnimateParams = {}) {
        import('./effects/TextAnimator').then((m) => {
            const TextAnimator = m.default ?? m;
            new TextAnimator(element, opts);
        }).catch(() => {});
}

// HoverWithMediaCircle lazy loader
function hoverWithMediaCircle(selector: string, opts?: HoverWithMediaCircleParams) {
        import('./effects/HoverWithMediaCircle').then((m) => {
            const HoverWithMediaCircle = m.default ?? m;
            const hoverMedia = new HoverWithMediaCircle(selector, opts ?? {}, mouse.state);
            updateItems.push((dt?: number) => hoverMedia.update(dt));
        }).catch(() => {});
}

//!SECTION


//SECTION - Advanced Effects (Three JS and GSAP)

const three = new ThreeHelper(mouse.state);
            updateItems.push((dt?: number) => three.update(dt));
resizeItems.push(() => three.resize());


export function imageEffect(selector?: string, opts?: ImageEffectParams) {
    import('./effects/imageEffect/ImageEffect').then((m) => {
        const ImageEffect = m.default ?? m;
        const effect = new ImageEffect(selector ?? 'img', opts = { style: 1 }, three);
    updateItems.push((dt?: number) => effect.update(dt));
        resizeItems.push(() => effect.resize());
    }).catch(() => {
        // ignore import errors in lightweight builds
    });
}

//!SECTION

//POINT - Global Resize Listeners
resize(() => {
    resizeItems.forEach((item) => item());
})


//POINT - Global Animation Loop
animate((dt: number) => {
    updateItems.forEach((item) => item(dt));
})