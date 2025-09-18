import * as THREE from 'three';
import { debugUI } from './debugUI';
import { Uniforms } from '../../../types';

export interface SelectableItem {
  el: Element;
  mesh?: THREE.Mesh | null;
  uniforms: Uniforms;
}

type ChangeCb = (item: SelectableItem | null) => void;

class SelectionManager {
  private map = new Map<Element, SelectableItem & { _onClick?: (e: Event) => void }>();
  private selected: SelectableItem | null = null;
  private outline: THREE.LineSegments | null = null;
  private visible = false;
  private subscribers: Set<ChangeCb> = new Set();

  constructor() {
    const tabs = debugUI();
    try {
      const pane: any = tabs?.pane;
      this.visible = !!pane?.expanded;
      if (pane?.on) {
        pane.on('fold', (ev: any) => {
          this.visible = !!ev?.expanded;
          this.syncVisibility();
        });
      }
    } catch { }
  }

  private createOutline(): THREE.LineSegments {
    const plane = new THREE.PlaneGeometry(1.02, 1.02, 1, 1);
    const edges = new THREE.EdgesGeometry(plane);
    const mat = new THREE.LineBasicMaterial({ color: 0x00d1ff, transparent: true, opacity: 1 });
    const lines = new THREE.LineSegments(edges, mat);
    lines.position.z += 0.001;
    return lines;
  }

  private attachTo(item: SelectableItem) {
    if (!this.outline) this.outline = this.createOutline();
    try {
      (this.outline.parent as any)?.remove(this.outline);
    } catch { }
    if (item.mesh) item.mesh.add(this.outline);
    this.syncVisibility();
  }

  private syncVisibility() {
    if (!this.outline) return;
    this.outline.visible = !!this.selected && !!this.visible;
  }

  register(item: SelectableItem) {
    if (this.map.has(item.el)) return;
    const onClick = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      this.select(item);
    };
    item.el.addEventListener('click', onClick);
    this.map.set(item.el, { ...item, _onClick: onClick });
    // If nothing selected yet, auto-select first registered
    if (!this.selected) this.select(item);
  }

  unregister(el: Element) {
    const it = this.map.get(el);
    if (!it) return;
    try { it._onClick && el.removeEventListener('click', it._onClick); } catch { }
    this.map.delete(el);
    if (this.selected && this.selected.el === el) this.select(null);
  }

  select(item: SelectableItem | null) {
    this.selected = item;
    if (item) this.attachTo(item);
    this.syncVisibility();
    this.subscribers.forEach(cb => {
      try { cb(this.selected); } catch { }
    });
  }

  onChange(cb: ChangeCb) {
    this.subscribers.add(cb);
    // Immediately notify with current state
    try { cb(this.selected); } catch { }
    return () => this.subscribers.delete(cb);
  }

  getSelected() { return this.selected; }
}

let singleton: SelectionManager | null = null;
export function getSelectionManager() {
  if (!singleton) singleton = new SelectionManager();
  return singleton;
}
