const cache = new WeakMap<Element, DOMRect>();
const rectEpoch = new WeakMap<Element, number>();
let observer: ResizeObserver | null = null;
let layoutEpoch = 0; // increments on layout-affecting events

export function bumpLayoutEpoch() { layoutEpoch++; }

function ensureObserver() {
  if (observer || typeof ResizeObserver === 'undefined') return;
  try {
    observer = new ResizeObserver((entries) => {
      for (const e of entries) {
        try {
          const el = e.target as Element;
          // Resize implies both size + potentially position shift; refresh immediately
          const rect = el.getBoundingClientRect();
          cache.set(el, rect);
          rectEpoch.set(el, layoutEpoch);
        } catch { /* ignore */ }
      }
    });
  } catch { observer = null; }
}

/**
 * getRect(el, force?)
 *  - Returns a cached DOMRect, re-measuring only when:
 *      * first access
 *      * force === true
 *      * global layoutEpoch advanced since last measurement for this element
 */
export function getRect(el: Element, force: boolean = false): DOMRect | null {
  const existing = cache.get(el);
  const lastEpoch = rectEpoch.get(el);

  if (!existing || force || lastEpoch !== layoutEpoch) {
    ensureObserver();
    let rect: DOMRect | null = null;
    try { rect = el.getBoundingClientRect(); } catch { rect = null; }
    if (!rect) return existing || null; // fall back to previous if measurement fails
    cache.set(el, rect);
    rectEpoch.set(el, layoutEpoch);
    try { observer?.observe(el); } catch { /* ignore */ }
    return rect;
  }
  return existing;
}

export function unobserveRect(el: Element) {
  try { observer?.unobserve(el); } catch { /* ignore */ }
  // keep cache entries; they are light and allow quick reuse
}

export function disconnectRectObserver() {
  try { observer?.disconnect(); } catch { /* ignore */ }
  observer = null;
}

// Expose read-only accessor for diagnostics (not used in hot paths)
export function __getLayoutEpoch() { return layoutEpoch; }
