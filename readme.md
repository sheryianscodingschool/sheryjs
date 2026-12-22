# Shery.js

![Shery.js banner](https://cdn.jsdelivr.net/gh/sheryianscodingschool/sheryjs@main/media/banner.png)

[![npm version](https://img.shields.io/npm/v/sheryjs)](https://www.npmjs.com/package/sheryjs)
[![npm downloads](https://img.shields.io/npm/dm/sheryjs)](https://www.npmjs.com/package/sheryjs)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](licence.md)

Shery.js adds mouse, text and 3D image effects to your website, each with a single function call. The 3D effects use Three.js and the others use GSAP.

**[Try the Shery.js 2 demo](https://aayushchouhan-projects.vercel.app/p/sheryjs2/index.html)** | **[See the current version](https://sheryjs.vercel.app)**

> Shery.js 2 is a preview of the next version and is not on npm yet. This page documents the current npm version, so some effects in the Shery.js 2 demo are not available in it.

## Table of Contents

- [Quick Start](#quick-start)
- [Installation](#installation)
- [Cool Effects](#cool-effects)
- [3D Image Effects](#3d-image-effects)
- [Multiple Image Scroll Effect](#multiple-image-scroll-effect)
- [Dynamic Gooey Effect](#dynamic-gooey-effect)
- [Dynamic Zoom Effect](#dynamic-zoom-effect)
- [Shape Controls](#shape-controls)
- [Debug Usage](#debug-usage)
- [Callback Usage](#callback-usage)
- [Examples](#examples)
- [Creators](#creators)
- [Contributing](#contributing)
- [License](#license)

## Quick Start

Save this as `index.html`, put an image named `image.jpg` next to it, and open the page through a local server such as VS Code Live Server. The 3D effects cannot load images from a page opened directly as a file.

```html
<!DOCTYPE html>
<html>
  <head>
    <link rel="stylesheet" href="https://unpkg.com/sheryjs/dist/Shery.css" />
  </head>
  <body>
    <img class="img" src="image.jpg" width="600" />

    <!-- GSAP: needed for all effects -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js"></script>
    <!-- Three.js: needed for 3D effects -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/0.155.0/three.min.js"></script>
    <!-- ControlKit: needed for the debug panel -->
    <script src="https://cdn.jsdelivr.net/gh/automat/controlkit.js@master/bin/controlKit.min.js"></script>
    <script src="https://unpkg.com/sheryjs/dist/Shery.js"></script>

    <script>
      Shery.mouseFollower();
      Shery.imageEffect(".img", { style: 3 });
    </script>
  </body>
</html>
```

## Installation

### CDN

Add the CSS and script tags from the [Quick Start](#quick-start). You can also load Shery.js from jsDelivr:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/sheryjs/dist/Shery.css" />
<script src="https://cdn.jsdelivr.net/npm/sheryjs/dist/Shery.js"></script>
```

If you use GSAP ScrollTrigger for your own scroll effects, add it too:

```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/ScrollTrigger.min.js"></script>
```

### npm

```bash
npm install sheryjs
```

```javascript
import Shery from "sheryjs";

Shery.mouseFollower();
```

Your bundler must be able to load `.css` and `.glsl` files. See the [webpack example](/examples/nodeExample/) for a working setup.

## Cool Effects

These effects use GSAP and CSS. All options are optional unless noted.

### Mouse Follower

A circle that smoothly follows the mouse.

```javascript
Shery.mouseFollower({
  skew: true,
  ease: "cubic-bezier(0.23, 1, 0.320, 1)",
  duration: 1,
});
```

### Image Masker

Zooms an image inside its frame on hover.

```javascript
Shery.imageMasker(".mask-target", {
  mouseFollower: true,
  text: "Shery",
  ease: "cubic-bezier(0.23, 1, 0.320, 1)",
  duration: 1,
});
```

### Make Magnet

Pulls an element towards the cursor.

```javascript
Shery.makeMagnet(".magnet-target", {
  ease: "cubic-bezier(0.23, 1, 0.320, 1)",
  duration: 1,
});
```

### Text Animate

Animates text letter by letter. `style` can be `1` or `2`.

```javascript
Shery.textAnimate(".text-target", {
  style: 1,
  y: 10,
  delay: 0.1,
  duration: 2,
  ease: "cubic-bezier(0.23, 1, 0.320, 1)",
  multiplier: 0.1,
});
```

### Hover With Media Circle

Shows an image or video in a circle that follows the cursor over an element. You must pass either `images` or `videos`.

```javascript
Shery.hoverWithMediaCircle(".hover-target", {
  images: ["image1.jpg", "image2.jpg", "image3.jpg"],
  // videos: ["video1.mp4", "video2.mp4"],
});
```

## 3D Image Effects

These effects use Three.js. Give your image a class, then choose an effect with `style`:

```html
<img class="img" src="image.jpg" />
```

```javascript
Shery.imageEffect(".img", {
  style: 2, // Choose an effect from the table
  debug: true, // Open the debug panel
});
```

| `style` | Effect | Preview |
| --- | --- | --- |
| `1` or `5` | **Simple Liquid Distortion**: a liquid-like distortion, in two variants | ![Simple liquid distortion effect](https://cdn.jsdelivr.net/gh/sheryianscodingschool/sheryjs@main/media/effect1.gif) |
| `2` | **Dynamic Distortion**: a more advanced, reactive distortion | ![Dynamic distortion effect](https://cdn.jsdelivr.net/gh/sheryianscodingschool/sheryjs@main/media/effect2.gif) |
| `3` | **3D Wave/Wobble**: ripples like waves or wobbles like gelatin | ![3D wave and wobble effect](https://cdn.jsdelivr.net/gh/sheryianscodingschool/sheryjs@main/media/effect3.gif) |
| `4` | **3D Wind**: sways as if moved by wind | ![3D wind effect](https://cdn.jsdelivr.net/gh/sheryianscodingschool/sheryjs@main/media/effect4.gif) |
| `6` | **Perlin Noise**: many kinds of noise effects | ![Perlin noise effect](https://cdn.jsdelivr.net/gh/sheryianscodingschool/sheryjs@main/media/effect6.gif) |
| `7` | **Cyber Squares**: retro square patterns | ![Cyber squares effect](https://cdn.jsdelivr.net/gh/sheryianscodingschool/sheryjs@main/media/effect7.gif) |

## Multiple Image Scroll Effect

![Multiple image scroll effect](https://cdn.jsdelivr.net/gh/sheryianscodingschool/sheryjs@main/media/multi.gif)

Every 3D effect can scroll through several images. Put the images in a `div` and target the `div`:

```html
<div class="images">
  <img src="image1.jpg" />
  <img src="image2.jpg" />
  <img src="image3.jpg" />
</div>
```

```javascript
Shery.imageEffect(".images", {
  style: 3,
  // Optional. These do not apply when you use slideStyle.
  scrollSnapping: true,
  scrollSpeed: 6,
  touchSpeed: 6,
  damping: 7,
});
```

### Custom Scroll Trigger Callback

Use `slideStyle` to control the slides yourself, for example with GSAP ScrollTrigger. Call `setScroll` with a number from `0` (the first image) to the index of the last image:

```javascript
Shery.imageEffect(".images", {
  style: 5,
  slideStyle: (setScroll) => {
    window.addEventListener("scroll", () => {
      setScroll(window.scrollY / innerHeight);
    });
  },
});
```

## Dynamic Gooey Effect

![Gooey effect](https://cdn.jsdelivr.net/gh/sheryianscodingschool/sheryjs@main/media/gooey.gif)

Add `gooey: true` to any 3D effect to reveal a second image under the mouse:

```html
<div class="images">
  <img src="front-image.jpg" />
  <img src="gooey-image.jpg" />
</div>
```

```javascript
Shery.imageEffect(".images", {
  style: 6,
  debug: true,
  gooey: true,
});
```

## Dynamic Zoom Effect

![Zoom effect](https://cdn.jsdelivr.net/gh/sheryianscodingschool/sheryjs@main/media/zoomer.gif)

Works with any 3D effect. Set `debug: true`, then tick `image zoomer` in the debug panel.

## Shape Controls

![Shape controls](https://cdn.jsdelivr.net/gh/sheryianscodingschool/sheryjs@main/media/shape-controls.gif)

Round the corners, soften the edges or clip the shape of any 3D effect. Set `debug: true`, then open `Shape Control` in the debug panel.

## Debug Usage

![Debug panel](https://cdn.jsdelivr.net/gh/sheryianscodingschool/sheryjs@main/media/debug.png)

Set `debug: true` to change a 3D effect live in the browser. To keep your changes, click **SAVE TO CLIPBOARD** and paste the result into `config`. Remove `debug` before you publish your site.

```javascript
Shery.imageEffect(".img", {
  style: 3,
  config: {
    uFrequencyX: { value: 100, range: [0, 100] },
    uFrequencyY: { value: 44.86, range: [0, 100] },
    uFrequencyZ: { value: 100, range: [0, 100] },
  },
});
```

### Preset Usage

You can also save the copied config as a `.json` file, then reuse or share it as a preset:

```javascript
Shery.imageEffect(".img", {
  style: 2,
  preset: "./presets/wigglewobble.json",
});
```

## Callback Usage

Use `setUniforms` to change or animate the values from the debug panel in your own code. Log `uniforms` to see every name.

```javascript
Shery.imageEffect(".img", {
  style: 2,
  setUniforms: (uniforms) => {
    uniforms.maskVal.value = 3;
  },
});
```

Use `setAttribute` to reach the Three.js objects behind the effect:

```javascript
Shery.imageEffect(".img", {
  style: 2,
  setAttribute: ({ geometry, scene, camera, renderer, uniforms, meshes }) => {
    // uniforms and meshes are arrays, with one item for each matching element
    uniforms[0].maskVal.value = 3;
  },
});
```

## Examples

- [Shery.js 2 demo](https://aayushchouhan-projects.vercel.app/p/sheryjs2/index.html) (preview of the next version)
- [Current version demo](https://sheryjs.vercel.app)
- [Example code](/examples/) for each 3D effect and for webpack

## Creators

- **Harsh Vandana Sharma**, founder of Sheryians Coding School: [GitHub](https://github.com/asynchronousJavascriptor), [LinkedIn](https://www.linkedin.com/in/harsh-sharma-924629147/)
- **Aayush Chouhan**, developer: [GitHub](https://github.com/aayushchouhan24), [LinkedIn](https://www.linkedin.com/in/aayushchouhan24/)

## Contributing

Bug reports, ideas and code are welcome. Read the [contribution guidelines](contribution.md) first.

## License

Shery.js is released under the [MIT License](licence.md). You can use it in personal and commercial projects.
