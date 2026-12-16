import * as THREE from 'three';
import { Uniforms } from '../../../types';
import { MouseHelper, MouseInfo, MouseReactiveItem } from './mouseHelper';
import masker from '../features/masker';
import scaleMode from '../features/scaleMode';
import shapeModifier from '../features/shapeModifier';
import { ThreeHelper } from '../../../helpers/ThreeHelper';
import { addBinding, createDebug, setDebugElem } from './debugUI';
import gooey from '../features/gooey';

let initialSelectionAssigned = false;
const allUniformSets: Uniforms[] = [];

// Tunable constants kept outside the class so they are not reallocated
const INTERCEPT_LERP = 0.07;
const INTERCEPT_SNAP_EPS = 0.001;

class UniformsBuilder {
  private uniforms: Uniforms;
  private mouseHelper?: MouseHelper;
  private mouseItemRef?: MouseReactiveItem;

  constructor(el: Element, mouseHelper?: MouseHelper, three?: ThreeHelper) {
    // Base uniforms + element reference
    this.uniforms = this.createBaseUniforms();
    this.uniforms.__el = el;

    // Mouse reactive hook (optional)
    this.mouseHelper = mouseHelper;
    if (mouseHelper) this.mouseItemRef = { el, uniforms: this.uniforms, material: {} } as MouseReactiveItem;


    // Feature injections (mutate uniforms as needed)
    masker(el, this.uniforms);
    scaleMode(el, this.uniforms);
    shapeModifier(el, this.uniforms);
    gooey(el, this.uniforms);
    
    // Add effect uniform (will be overridden by config if present)
    Object.assign(this.uniforms, { 
        __uEffect: { value: 'default' } 
    });

    createDebug(0, (page) => {
      addBinding(page, this.uniforms, this.uniforms.uEffectHover, {
        label: 'Effect On',
        options: [{ text: 'Always', value: 0 }, { text: 'Mouse Enter', value: 1 }, { text: 'Mouse Leave', value: 2 }],
      });
      addBinding(page, this.uniforms, this.uniforms.uTimeSpeed, { label: 'Time Speed', min: 0, max: 5, step: 0.01 });
    });

    // Register for selection management
    allUniformSets.push(this.uniforms);

    // Click -> selection (cheap, reliable intent signal)
    el.addEventListener('click', this.onClick, { passive: true });
  }

  private createBaseUniforms(): Uniforms {
    const uniforms: Uniforms = {
      uTime: { value: 0 },
      uTimeSpeed: { value: 1 },
      uMouse: { value: new THREE.Vector3(-1, -1, 0) },
      uIntercept: { value: 0.0 },
      uIsSelected: { value: false },
      uResolution: { value: new THREE.Vector2(innerWidth, innerHeight) },
      uEffectHover: { value: 0 },
      uDepth: { value: 1 },
    };

    // First created instance becomes selected so there's always one
    if (!initialSelectionAssigned) {
      uniforms.uIsSelected.value = true;
      initialSelectionAssigned = true;
    }
    return uniforms;
  }

  update(dt?: number) {
    if (typeof dt === 'number' && this.uniforms.uTime && this.uniforms.uTimeSpeed) {
      this.uniforms.uTime.value += dt * this.uniforms.uTimeSpeed.value;
    }

    if (this.mouseHelper && this.mouseItemRef) {
      const info: MouseInfo = this.mouseHelper.getInfo(this.mouseItemRef);
      this.uniforms.uMouse.value.set(info.x, info.y, info.isDown ? 1 : 0);

      const next = THREE.MathUtils.lerp(this.uniforms.uIntercept.value, info.intercept, INTERCEPT_LERP);
      this.uniforms.uIntercept.value = Math.abs(next - info.intercept) < INTERCEPT_SNAP_EPS ? info.intercept : next;
    }
  }

  getUniforms(): Uniforms {
    return this.uniforms;
  }

  private onClick = (e: Event) => {
    e.stopPropagation();
    if (this.uniforms.uIsSelected?.value) return; // already selected
    this.clearOthersAndSelect();
    const tabs = setDebugElem();

    if (!tabs) return;
    const el = this.uniforms.__el;
    tabs[2].controller.itemController.view.element.style.display = !!el && el.tagName.toLowerCase() === 'div' ? 'block' : 'none';
    if(tabs[2].selected) tabs[1].selected = true; // force refresh of the tab to show correct fields
  };

  private clearOthersAndSelect() {
    for (const u of allUniformSets) {
      if (u !== this.uniforms && u.uIsSelected) u.uIsSelected.value = false;
    }
    if (this.uniforms.uIsSelected) this.uniforms.uIsSelected.value = true;
  }

  /** Hand the item's mesh to the pointer tracker (call again after swapping meshes). */
  public attachMesh(mesh: THREE.Mesh) {
    if (this.mouseHelper && this.mouseItemRef) this.mouseHelper.track(this.mouseItemRef, mesh);
  }

  public dispose() {
    if (this.mouseHelper && this.mouseItemRef) this.mouseHelper.untrack(this.mouseItemRef);
    const el = this.uniforms.__el as Element | undefined;
    if (el) {
      try { el.removeEventListener('click', this.onClick); } catch { /* noop */ }
    }
    const idx = allUniformSets.indexOf(this.uniforms);
    if (idx >= 0) allUniformSets.splice(idx, 1);
  }
}

export { UniformsBuilder };
