Welcome! This repository contains Shery.js — a small library of web effects (many Three.js-based) with a focus on lazy-loading, shader includes, and an authoring/debug panel.

Keep this short and actionable. When in doubt follow the patterns below.

1) Big-picture architecture
- Entry point: `src/index.ts` re-exports `./lib/Shery`, `./lib/math`, `registerEffect`, `three` and `shader3`, and builds the default `Shery` object.
- Public API surface: `src/lib/Shery.ts` exposes functions like `imageEffect`, `mouseFollower`, `mouseEnlarger`, `imageMasker`, `makeMagnet`, `textAnimate`, `hoverWithMediaCircle`, and `solidViewer`.
- Two runtime tiers:
  - Lightweight DOM/GSAP effects (MouseFollower, MakeMagnet, TextAnimator, HoverWithMediaCircle) — loaded lazily via dynamic import and depend mainly on `gsap` + DOM.
  - Heavy Three.js-based effects (imageEffect and solidViewer) — live under `src/lib/effects/imageEffect/*` and depend on `three` and shader code. These initialize a shared `ThreeHelper` and manage many WebGL resources.
- Resource/flow notes:
  - Most effects are lazy-imported (see the `import('./effects/...')` calls in `Shery.ts`). Every public function returns an `EffectHandle` right away through `lazyEffect(name, start)` in `Shery.ts`: `ready` resolves once the module has loaded, the handle is awaitable, and `destroy()` works before or after loading.
  - `ThreeHelper` is a shared renderer/scene/camera manager passed into the image effect instances; it owns the renderer, a scene-bridge-3d `Scene` (meshes follow DOM elements) and a shader-mouse `ShaderMouse` (pointer UV per mesh). The shared kit is created lazily by `getKit()`.

2) Build & developer commands (quick)
- Primary build: pnpm run build → `tsup` (configured in `tsup.config.ts`).
- Watch during development: pnpm run watch (tsup --watch).
- Type check: pnpm -s tsc -p tsconfig.json --noEmit (this repo provides a VS Code task labelled "Typecheck").
- `tsup.config.ts` builds the npm package (ESM + CJS with code splitting) and the CDN global `dist/Shery.js` (IIFE, everything bundled). `rollup.config.js` is no longer used.
- Demo: `sh demo/build.sh` copies the CDN build into `demo/`; serve that folder to see every feature.

3) Project-specific conventions & patterns
- Lazy-loading: wrap new effects in `lazyEffect()` in `src/lib/Shery.ts`; return `{ instance, dispose }` from the start function and register per-frame work with `track(k, update, resize)`.
- Image effects: add new ones to `helpers/effectRegistry.ts` (fragment `effectModifier(inout vec2 uv, inout vec2 uvNext)`, vertex `effectModifier(..., inout vec3 pos)`).
- Animation loop / resize: Global loop is driven by `animate()` and `resize()` from `src/lib/Utils.ts`. New render/update callbacks should register with `updateItems`/`resizeItems` in `Shery.ts` or use the `ThreeHelper`'s lifecycle.
- Shader include resolver: `tsup.config.ts` contains a custom esbuild plugin (glslIncludePlugin) that resolves `#include <...>` in glsl files against `src/lib/effects/imageEffect/shaders/features/*` and relative includes. When editing GLSL, prefer using `#include <featureName>` and add files under `shaders/features/*`.
- GLSL loader: `.glsl` files are treated as text by esbuild and then minified by `esbuild-plugin-glsl`. Expect nested includes to be inlined at build time.
- Debug / presets: Some effects accept a `config` object (or `preset: './presets/foo.json'`). Debug UIs live under `src/lib/effects/imageEffect/helpers/debugUI.ts`. The repo uses `tweakpane` for runtime tweaks.
- Textures & cross-origin media: Helpers like `fetchAsBlobUrl`, `canReadVideoFrame`, and `createPlaceholderDataTexture` in `Utils.ts` are used to handle CORS-tainted video/image URLs — reuse these utilities when adding new media loading logic.

4) Resource lifecycle & performance
- ImageEffect manages per-element shader materials, textures, and a `ResizeObserver` + `MutationObserver`. Follow the `removeItem` and `destroy` patterns to properly dispose THREE resources (call `material.dispose()` and `texture.dispose()` where appropriate).
- For large lists of elements rely on IntersectionObserver lazy initialization (see `ImageEffect.create()`), otherwise you may create many GPU resources at once.

5) Key files to inspect for patterns & examples
- `src/lib/Shery.ts` — public API, lazy loading, global update/resize lists.
- `src/lib/effects/imageEffect/ImageEffect.ts` — the main complex effect. Shows how to init elements, create uniforms/materials/meshes, attach observers, and clean up.
- `src/lib/effects/imageEffect/helpers/*` — texture, uniforms, mesh helpers and debug UI. These contain canonical code for WebGL resource handling.
- `src/lib/Utils.ts` — DOM helpers, animation loop, media helpers (CORS/fallback), and small utilities used across the codebase.
- `tsup.config.ts` — build config and the custom GLSL include plugin; important for understanding shader resolution.

6) When changing behavior, prefer small, verifiable edits
- Add unit-style smoke checks manually: after changing code run `pnpm -s tsc -p tsconfig.json --noEmit` to ensure type-safety and `pnpm run build` for a full bundling run.
- If you change shader includes, run a full `pnpm run build` because the esbuild plugin resolves includes at build time.

7) Common pitfalls
- Forgetting to dispose WebGL resources causes memory leaks: always mirror creation with disposal (see `removeItem` and `destroy` in `ImageEffect.ts`).
- Cross-origin video textures can taint canvases — use `fetchAsBlobUrl` and `waitForVideoReady` from `Utils.ts`.
- Changing `tsup.config.ts`'s glsl plugin or loader requires a rebuild; runtime dev server won't hot-reload shader include graph reliably.

8) Examples (copyable snippets)
- Lazy effect pattern (from `Shery.ts`):
  export function textAnimate(selector, opts = {}) {
    return lazyEffect("textAnimate", async () => {
      const { default: TextAnimator } = await import("./effects/TextAnimator");
      const instance = new TextAnimator(selector, opts);
      return { instance, dispose: () => instance.destroy() };
    });
  }

- Disposing textures (from `ImageEffect.removeItem`):
  it.material.dispose && it.material.dispose();
  for (const t of it.textures) { t && t.dispose && t.dispose(); }

9) If you need to run tests or demo pages
- This repo doesn't include an automated test suite. Run `pnpm run build && sh demo/build.sh`, then serve `demo/` and check the browser console.

10) Where to look for help in the repo
- For Three.js specifics inspect the `helpers/ThreeHelper.ts` and `effects/imageEffect/*` helpers.
- For shader feature code look under `effects/imageEffect/shaders/features/*`.

If anything here is unclear or you want a different focus (e.g., more CI steps, more examples for a11y or tests), tell me which sections to expand and I'll iterate.
