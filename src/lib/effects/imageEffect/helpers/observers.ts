export function createSharedResizeObserver(onEntry: (target: Element, width: number, height: number) => void) {
  if (typeof ResizeObserver === 'undefined') return null;
  try {
    return new ResizeObserver((entries: ResizeObserverEntry[]) => {
      for (const entry of entries) {
        const target = entry.target as Element;
        try {
          const cr = (entry ).contentRect as DOMRectReadOnly | undefined;
          const w = cr ? cr.width : (target as HTMLElement).getBoundingClientRect().width;
          const h = cr ? cr.height : (target as HTMLElement).getBoundingClientRect().height;
          onEntry(target, w, h);
        } catch (_) {}
      }
    });
  } catch (_) { return null; }
}

export function createMutationObserver(onRemoved: (el: Element) => void) {
  if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return null;
  try {
    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.removedNodes.forEach((node) => {
          // Moved rather than removed (e.g. wrapped by imageMasker): keep it
          if (!(node instanceof Element) || node.isConnected) return;
          onRemoved(node as Element);
          node.querySelectorAll && node.querySelectorAll('*').forEach((desc: Element) => onRemoved(desc));
        });
      }
    });
    if (document.body) mo.observe(document.body, { childList: true, subtree: true });
    return mo;
  } catch (_) { return null; }
}
