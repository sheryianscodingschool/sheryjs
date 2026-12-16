import * as THREE from 'three';
import { ThreeHelper } from '../../../helpers/ThreeHelper';
import { Uniforms } from '../../../types';
import { getRect } from './rectCache';

export interface MouseReactiveItem {
    mesh?: THREE.Mesh | null;
    material: THREE.ShaderMaterial;
    uniforms: Uniforms;
    el?: Element;
}


function readPointer(three: ThreeHelper): { x: number; y: number; isDown: boolean } | null {
    const m = three.mouseState;
    const x = m.pointer.x;
    const y = m.pointer.y;
    const isDown = !!m.isDown;
    return Number.isFinite(x) && Number.isFinite(y) ? { x, y, isDown } : null;
}

export interface MouseInfo {
    x: number;
    y: number;
    isDown: boolean;
    intercept: number;
}


/**
 * Pointer position per image, in the image's UV space.
 *
 * Once an item has a mesh it is tracked by shader-mouse, which raycasts the
 * actual plane (so rotated, scaled or offset meshes stay exact) and keeps the
 * UV moving past the edges. Before that, and if tracking fails, the DOM rect
 * is used.
 */
export class MouseHelper {
    private uvMap = new WeakMap<MouseReactiveItem, { u: number; v: number }>()
    private hoverMap = new WeakMap<MouseReactiveItem, number>(); // 0 | 1
    constructor(private three: ThreeHelper) {}

    /** Start raycast tracking for the item's mesh. */
    track(item: MouseReactiveItem, mesh: THREE.Mesh) {
        if (item.mesh && item.mesh !== mesh) this.untrack(item);
        item.mesh = mesh;
        // No uniform written by shader-mouse itself: getInfo reads the state
        this.three.pointer.add(mesh, { uniform: '__sheryPointer' });
    }

    untrack(item: MouseReactiveItem) {
        if (item.mesh && this.three.isReady()) this.three.pointer.remove(item.mesh);
        item.mesh = null;
    }

    getInfo(item: MouseReactiveItem): MouseInfo {
        const state = item.mesh && this.three.isReady() ? this.three.pointer.getState(item.mesh) : null;
        if (state && item.mesh!.visible) {
            const pointer = readPointer(this.three);
            return { x: state.uv.x, y: state.uv.y, isDown: !!pointer?.isDown, intercept: state.isHover ? 1 : 0 };
        }
        return this.fromRect(item);
    }

    private fromRect(item: MouseReactiveItem): MouseInfo {
        const el = (item.el || (item.uniforms && (item.uniforms.__el as Element))) as HTMLElement | undefined;
        const pointer = readPointer(this.three);

        if (!el || !pointer) {
            const uv0 = this.uvMap.get(item) || { u: 0, v: 0 };
            return { x: uv0.u, y: uv0.v, isDown: !!(pointer && pointer.isDown), intercept: 0 };
        }

        const rect = getRect(el);

        // If rect is missing or degenerate, return cached values and clear hover.
        if (!rect || rect.width <= 0 || rect.height <= 0) {
            const uv0 = this.uvMap.get(item) || { u: 0, v: 0 };
            this.hoverMap.set(item, 0);
            return { x: uv0.u, y: uv0.v, isDown: !!pointer.isDown, intercept: 0 };
        }

        const px = pointer.x;
        const py = pointer.y;

        // Pointer is inside element bounds -> intercept = 1
        const inCore = px >= rect.left && px <= rect.right && py >= rect.top && py <= rect.bottom;
        const intercept = inCore ? 1 : 0;

        // Proximity: keep updating uv while pointer stays within a 2x centered box.
        // This avoids abrupt uv freeze when the pointer leaves by a few pixels.
        const halfW = rect.width * 0.5;
        const halfH = rect.height * 0.5;
        const cx = rect.left + halfW;
        const cy = rect.top + halfH;
        const expLeft = cx - halfW * 2; // equivalent to rect.left - halfW
        const expTop = cy - halfH * 2; // equivalent to rect.top - halfH
        const inExpanded = px >= expLeft && px <= expLeft + rect.width * 2 && py >= expTop && py <= expTop + rect.height * 2;

        // Reuse or create uv holder
        let uv = this.uvMap.get(item);
        if (!uv) {
            uv = { u: 0, v: 0 };
            this.uvMap.set(item, uv);
        }

        if (inExpanded) {
            // Compute local u/v without clamping (may be outside [0,1] by design)
            const u = (px - rect.left) / rect.width;
            const v = 1 - (py - rect.top) / rect.height; // invert Y (bottom=0 -> top=1)
            uv.u = u;
            uv.v = v;
        }

        this.hoverMap.set(item, intercept);
        return { x: uv.u, y: uv.v, isDown: !!pointer.isDown, intercept };
    }
}
