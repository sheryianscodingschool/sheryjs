Welcome! This repository contains Shery.js — a small library of web effects (many Three.js-based) with a focus on lazy-loading, shader includes, and an authoring/debug panel.

Keep this short and actionable. When in doubt follow the patterns below.

1) Big-picture architecture
- Entry point: `src/index.ts` re-exports `./lib/Shery` and `three`.
- Public API surface: `src/lib/Shery.ts` exposes functions like `imageEffect`, `mouseFollower`, `mouseEnlarger`, `imageMasker`, `makeMagnet`, `textAnimate`, `hoverWithMediaCircle`, and `solidViewer`.
- Two runtime tiers:
  - Lightweight DOM/GSAP effects (MouseFollower, MakeMagnet, TextAnimator, HoverWithMediaCircle) — loaded lazily via dynamic import and depend mainly on `gsap` + DOM.
  - Heavy Three.js-based effects (imageEffect and solidViewer) — live under `src/lib/effects/imageEffect/*` and depend on `three` and shader code. These initialize a shared `ThreeHelper` and manage many WebGL resources.
- Resource/flow notes:
  - Most effects are lazy-imported (see the `import('./effects/...')` calls in `Shery.ts`). Keep public APIs synchronous by queuing actions until the module finishes loading (see `_mfQueue` pattern for MouseFollower).
  - `ThreeHelper` is a shared renderer/scene/camera manager passed into the image effect instances; it owns mouse state and the render loop.

2) Build & developer commands (quick)
- Primary build: pnpm run build → `tsup` (configured in `tsup.config.ts`).
- Watch during development: pnpm run watch (tsup --watch).
- Type check: pnpm -s tsc -p tsconfig.json --noEmit (this repo provides a VS Code task labelled "Typecheck").
- Rollup is used only for building a UMD bundle from the `dist` artifacts (see `rollup.config.js`) — you usually don't need to run Rollup for local development.

3) Project-specific conventions & patterns
- Lazy-loading + queueing: Many public APIs push operations into a queue and call `ensureX()` which does a dynamic import and then drains the queue. Search for `_mfQueue`, `_mfLoading`, `ensureMouseFollower` in `src/lib/Shery.ts` to copy the pattern.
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
- Queue + lazy import pattern (from `Shery.ts`):
  const _mfQueue: Array<() => void> = [];
  function ensureMouseFollower() { /* dynamic import and drain queue */ }

- Disposing textures (from `ImageEffect.removeItem`):
  it.material.dispose && it.material.dispose();
  for (const t of it.textures) { t && t.dispose && t.dispose(); }

9) If you need to run tests or demo pages
- This repo doesn't include an automated test suite. The `test/` folder contains demo pages you can open in a browser. For local component testing run `pnpm run build` then inspect `dist/` or serve demo files from `test/public`.

10) Where to look for help in the repo
- For Three.js specifics inspect the `helpers/ThreeHelper.ts` and `effects/imageEffect/*` helpers.
- For shader feature code look under `effects/imageEffect/shaders/features/*`.

If anything here is unclear or you want a different focus (e.g., more CI steps, more examples for a11y or tests), tell me which sections to expand and I'll iterate.
