# Shery.js - Add Life to Your Web Experience

![Shery.js Logo](https://cdn.jsdelivr.net/gh/aayushchouhan24/sheryjs@main/media/banner.png)

Shery.js is a powerful and intuitive library that brings modern interactive experiences to your web projects. With its simple API and seamless integration, Shery.js provides a wide range of effects, animations, and utilities, perfect for adding dynamic interactions like mouse followers, image masking, and much more. Whether you're looking to enhance user engagement or create sophisticated 3D web environments, Shery.js is your go-to solution.

## What's new in 2.0

Shery.js 2 is a rewrite in TypeScript. Every v1 feature is still here, and the API is the same where it can be.

- **Nothing to load first.** GSAP, Tweakpane and the CSS are bundled. One `<script>` tag or one `import` is enough.
- **Named image effects.** `style: "liquid"` instead of `style: 1`. The v1 numbers 1 to 7 still work. Two new effects: `ripple` and `flag`. Add your own with `Shery.registerEffect()`.
- **Every effect can be removed.** Each function returns a handle with `.destroy()`, and the handle can be awaited: `const viewer = await Shery.solidViewer(...)`.
- **Lazy loading.** Each effect's code loads the first time you call it, and image planes are only created when they come near the screen.
- **Exact pointer tracking.** Image effects raycast the pointer onto each plane ([shader-mouse](../../shader-mouse)), and planes follow their elements through [scene-bridge-3d](../../scene-bridge-3d).
- **Custom shaders on 3D models.** `viewer.extend("MeshName", { vertexShader, fragmentShader })` adds GLSL to a loaded model without losing its lighting, built on [shader3](../../shader3). shader3 is also exported as `Shery.shader3`.
- **Live demo of every feature:** open `demo/index.html` after `pnpm run build && sh demo/build.sh`.

## Installation

With a bundler

```bash
npm install sheryjs
```

```javascript
import Shery from "sheryjs";
// or only what you use
import { imageEffect, mouseFollower } from "sheryjs";
```

With a CDN

```html
<script src="https://unpkg.com/sheryjs/dist/Shery.js"></script>
```

That's all: the CDN build already includes GSAP, Tweakpane (for the debug panel) and the styles.

## Migrating from v1

| v1 | v2 |
| --- | --- |
| `Shery.css` link, GSAP and Tweakpane script tags | Not needed. Remove them, or keep them: nothing breaks. |
| `style: 1` to `7` | Still works. Names are clearer: 1 `liquid`, 2 `distortion`, 3 `wave`, 4 `wind`, 5 `wobble`, 6 `perlin`, 7 `cyber`. |
| `slideStyle` callback for multi-image elements | `slideTrigger: "click" \| "wheel" \| "both" \| "none"`. Swipe works on touch. |
| No way to undo an effect | `const fx = Shery.imageEffect(...); fx.destroy();` |
| `solidViewer` returned a promise of attributes | It returns a handle. `await` it to get the same fields (`scene`, `camera`, `models`, `group`...). |
| Body background could hide image effects | Still true: image effects draw on a canvas behind the page. Put your page background on `html`, not on `body` or a full-page wrapper. |
| `makeMagnet` always enlarged the follower | Only when you pass `scaleMouse`. |
| `mouseFollower({ blendMode })` was ignored | It now sets the blend mode. The default is `exclusion`. |

### Mouse Follower

Mouse Follower allows you to easily create custom mouse follower animations that track and interact with the user’s cursor in a smooth, customizable way.

```javascript
const param = {
  key: value,
};
Shery.mouseFollower(param);
```

#### Options

| Key         | Type     | **Default**                        | Options                       | **Description**                                                  |
| ----------- | -------- | ---------------------------------- | ----------------------------- | ---------------------------------------------------------------- |
| `img`       | `string` | `undefined`                        | image url                     | Image for Mouse follower                                         |
| `ease`      | `string` | `'cubic-bezier(0.19, 1, 0.22, 1)'` | any type of css easing        | Ease mouse follower movements                                    |
| `duration`  | `number` | `1`                                | 0 to Infinity                 | Mouse follower delay duration                                    |
| `width`     | `number` | `15`                               | 0 to Infinity                 | Mouse follower width                                             |
| `height`    | `number` | `15`                               | 0 to Infinity                 | Mouse follower height                                            |
| `blendMode` | `string` | `exclusion/normal`                 | css mix-blend-mode properties | Mix-blend-mode for mouse follower. Its normal for img by default |

### Mouse Enlarger

Harsh Bhaiya description dengea

#### [![Usage](https://img.shields.io/badge/Click%20to%20view%20demo-Usage-green?style=for-the-badge&logo=github)](https://sheryjs.vercel.app/mouseenlarger/)

```javascript
const param = {
  key: value,
};
Shery.mouseEnlarger(".element", param);
```

#### Options

| Key        | Type     | Default Value | All Values              | Description         |
| ---------- | -------- | ------------- | ----------------------- | ------------------- |
| `ease`     | `string` | `'power2'`    | Any type of gsap easing | Easing of Effect    |
| `duration` | `number` | `1`           | 0 to Infinity           | Effect duration     |
| `scale`    | `number` | `1`           | 0 to Infinity           | Mouse Follower Size |

### Image Masker

Harsh Bhaiya description dengea

#### [![Usage](https://img.shields.io/badge/Click%20to%20view%20demo-Usage-green?style=for-the-badge&logo=github)](https://sheryjs.vercel.app/imagemasker/)

```javascript
const param = {
  key: value,
};
Shery.imageMasker(".element", param);
```

#### Options

| Key             | Type      | Default Value                      | All Values             | Description                          |
| --------------- | --------- | ---------------------------------- | ---------------------- | ------------------------------------ |
| `mouseFollower` | `boolean` | `false`                            | true, false            | Enable mouse follower inside element |
| `text`          | `string`  | `'View More'`                      | Any                    | Text on mouse follower               |
| `ease`          | `string`  | `'cubic-bezier(0.19, 1, 0.22, 1)'` | any type of css easing | Easing of Effect                     |
| `duration`      | `number`  | `1`                                | 0 to Infinity          | Effect duration                      |
| `scale`         | `number`  | `1.05 or 1.025`                    | 0 to Infinity          | Zoom Strength                        |

### Make Magnet

Harsh Bhaiya description dengea

#### [![Usage](https://img.shields.io/badge/Click%20to%20view%20demo-Usage-green?style=for-the-badge&logo=github)](https://sheryjs.vercel.app/makemagnet/)

```javascript
const param = {
  key: value,
};
Shery.makeMagnet(".element", param);
```

#### Options

| Key          | Type     | Default Value | All Values              | Description            |
| ------------ | -------- | ------------- | ----------------------- | ---------------------- |
| `ease`       | `string` | `'expo.out'`  | Any type of gsap easing | Easing of Effect       |
| `duration`   | `number` | `1`           | 0 to Infinity           | Effect Duration        |
| `scaleMouse` | `number` | `4`           | 0 to Infinity           | Mouse Follower Size    |
| `strength`   | `number` | `2`           | 0 to Infinity           | Magnet Effect Strength |

### Text Animate

Harsh Bhaiya description dengea

#### [![Usage](https://img.shields.io/badge/Click%20to%20view%20demo-Usage-green?style=for-the-badge&logo=github)](https://sheryjs.vercel.app/textanimate/)

```javascript
const param = {
  key: value,
};
Shery.textAnimate(".element", param);
```

#### Options

| Key        | Type     | Default Value | All Values         | Description                                           |
| ---------- | -------- | ------------- | ------------------ | ----------------------------------------------------- |
| `style`    | `number` | `1`           | 1,2                | Text animation style                                  |
| `y`        | `number` | `10`          | 0 to Infinity      | Effect y axis value                                   |
| `delay`    | `number` | `1`           | 0 to Infinity      | Effect delay use negative delay for reverse animation |
| `duration` | `number` | `2`           | 0 to Infinity      | Effect duration                                       |
| `ease`     | `string` | `'expo.out'`  | Any type of easing | Easing of Effect                                      |

### Hover With Media Circle

Harsh Bhaiya description dengea

#### [![Usage](https://img.shields.io/badge/Click%20to%20view%20demo-Usage-green?style=for-the-badge&logo=github)](https://sheryjs.vercel.app/hoverwithmediacircle/)

```javascript
const param = {
  key: value,
};
Shery.hoverWithMediaCircle(".element", param);
```

#### Options

| Key      | Type     | All Values           | Description        | Note                        |
| -------- | -------- | -------------------- | ------------------ | --------------------------- |
| `images` | `array`  | Array of image links | Images for Effect  | **Required** only ↓ **one** |
| `videos` | `array`  | Array of video links | Video for Effect   | **Required** ↑ only **one** |
| `size`   | `string` | `"100px"`            | Size of the circle |                             |

### Fps Setting

Harsh Bhaiya description dengea

#### [![Usage](https://img.shields.io/badge/Click%20to%20view%20demo-Usage-green?style=for-the-badge&logo=github)](https://sheryjs.vercel.app/fpssetting/)

```javascript
const param = {
  key: value,
};
Shery.fpsSetting(param);
```

#### Options

| Key         | Type      | Default Value | All Values    | Description    |
| ----------- | --------- | ------------- | ------------- | -------------- |
| `graph`     | `boolean` | `false`       | true or false | Show Fps Graph |
| `targetFps` | `number`  | `60`          | 1 to Infinity | Fps limit      |

### Firework Trail

Firework Trail allows you to create stunning firework trail animations that follow the user's cursor or any other element.

#### [![Usage](https://img.shields.io/badge/Click%20to%20view%20demo-Usage-green?style=for-the-badge&logo=github)](https://sheryjs.vercel.app/fireworktrail/)

```javascript
const param = {
  key: value,
};
Shery.fireworkTrail(param);
```

#### Options

| Key         | Type      | Default Value | Possible Values                 | Description                                      |
| ----------- | --------- | ------------- | ------------------------------- | ------------------------------------------------ |
| `particles` | `array`   | `[15, 25]`    | Array of 2 non-negative numbers | Specifies the range for the number of particles  |
| `size`      | `array`   | `[0.1, 0.15]` | Array of 2 non-negative numbers | Specifies the range for the size of particles    |
| `radius`    | `array`   | `[0.2, 0.3]`  | Array of 2 non-negative numbers | Specifies the range for the radius of the effect |
| `click`     | `boolean` | `true`        | true or false                   | Enables effect on click                          |
| `mousemove` | `boolean` | `true`        | true or false                   | Enables effect on mouse move                     |

### Image Effect

Turns images (or elements holding several images) into WebGL planes with a shader effect. The plane follows the element's size and position, and the effect reacts to the pointer.

```javascript
Shery.imageEffect(".images", { style: "liquid" });

// Several images in one element become a slider
Shery.imageEffect(".slider", { gooey: true, slideTrigger: "both" });
```

#### Options

| Key | Type | Default | Values | Description |
| --- | --- | --- | --- | --- |
| `style` | `string` or `number` | `"default"` | `default`, `liquid`, `distortion`, `wave`, `wind`, `wobble`, `perlin`, `cyber`, `ripple`, `flag`, or 1 to 7 | The effect. Names added with `registerEffect` work too. |
| `hover` | `string` | `"always"` | `always`, `enter`, `leave` | Effect strength follows the pointer: always on, only while hovering, or off while hovering. |
| `gooey` | `boolean` | `false` | | Gooey reveal of the next image under the pointer. Needs an element with 2 or more images. |
| `slideTrigger` | `string` | `"both"` | `click`, `wheel`, `both`, `none` | How a multi-image element changes slides. Touch swipe is included. |
| `scaleMode` | `string` | `"cover"` | `cover`, `contain`, `stretch` | How the image fills its plane. |
| `shapeModifier` | `object` | | `shapeRadius`, `shapeEdgeSoftness`, `shapePosition`, `shapeScale`... | Rounded or custom shape mask. |
| `debug` | `boolean` | `false` | | Show the Tweakpane debug panel. |
| `config` | `object` | | | Values copied from the debug panel. Use `data-key` on elements to give each one its own config. |
| `preset` | `string` | | URL of a JSON file | Same as `config`, loaded from a file. See [preset usage](#preset-usage). |
| `setUniforms` | `function` | | `(uniforms, el) => {}` | Change or animate uniforms from JS. See [callback usage](#callback-usage). |

#### Custom effects

```javascript
Shery.registerEffect("myEffect", {
  fragment: `void effectModifier(inout vec2 uv, inout vec2 uvNext) { uv.x += sin(uv.y * 20.0 + uTime) * 0.01 * effectAmount(); }`,
});
Shery.imageEffect("img", { style: "myEffect" });
```

### Three Dimensional (3D) Experience

Loads glTF models from `<solid-view>` tags and renders them in a full-window canvas behind the page, with optional orbit controls, post-processing and a debug panel.

#### [![Usage](https://img.shields.io/badge/Click%20to%20view%20demo-Usage-green?style=for-the-badge&logo=github)](https://sheryjs.vercel.app/mousefollower/)

```html
<!-- For Single model -->
<solid-view id="model" data-source="./model.glb"></solid-view>

<!-- For Multiple model -->
<!-- Note for multiple model there is no option for material debug -->
<solid-group id="group">
  <solid-view id="first" data-source="./model.glb"></solid-view>
  <solid-view id="second" data-source="./model2.glb"></solid-view>
</solid-group>

<!-- For Preloading Textures (Recommended) -->
<!-- use id as name in debug paned to use  preloaded texture-->
<textures>
  <!-- Image Textures  -->
  <!-- source-aspect attribute is optional -->
  <img source-aspect="16/9" id="name" src="url" />
  <!--  It is used for changing aspect ratio of image texture -->

  <!-- Video Textures  -->
  <video
    id="name"
    playsinline
    webkit-playsinline
    muted
    loop
    autoplay
    src="url"
  ></video>
</textures>
```

```css
/* Must give height and width */

#model {
  height: 100px;
  width: 100px;
}
#group {
  height: 100px;
  width: 100px;
}
```

```javascript
const param = {
  key: value,
};

// For Single model
Shery.solidViewer("#model", param);

// For Multiple model
const viewer = await Shery.solidViewer("#group", param);

// Add GLSL to a loaded model (shader3). Lighting and shadows keep working,
// and a uTime uniform is advanced for you.
viewer.extend("Sphere", {
  uniforms: { uTime: 0 },
  vertexShader: [Shery.shader3.math, Shery.shader3.simplex].join("\n") + `
    uniform float uTime;
    void main() { s3_position += s3_normal * simplex(s3_position * 2.0 + uTime) * 0.05; }`,
});

viewer.destroy(); // removes the canvas, listeners and GPU resources
```

#### Options

| Key              | Type                | Default Value | All Values      | Description                                                                                                                                                                                                         |
| ---------------- | ------------------- | ------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `debug`          | `boolean`           | `false`       | true,false      | Enable debug panel                                                                                                                                                                                                  |
| `orbitControl`   | `boolean`           | `false`       | true,false      | Enable orbitControls panel                                                                                                                                                                                          |
| `postprocessing` | `boolean`           | `false`       | true,false      | Enable postprocessing panel                                                                                                                                                                                         |
| `scale`          | `array` or `number` | `1`           | [-,-,-], Any No | Model scale on load                                                                                                                                                                                                 |
| `lerp`           | `number`            | -             | x <= 0          | Lerp factor of model on scroll                                                                                                                                                                                      |
| `config`         | `object`            | .             | Config object   | Config object from debug panel                                                                                                                                                                                      |
| `setAttribute`   | `function`          | -             | function        | Modify attribute values (object like camera ,meshes ,etc from 3js) dynamical from js or animate them via gsap; etc for more info see <a style =" color:#008CFF;  padding: 2px ; " href="#callback-usage" >this.</a> |
| `dracoDecoderPath` | `string`          | Google CDN    | folder URL      | Where to load the Draco decoder from, for compressed models. Point it at a copy of `three/examples/jsm/libs/draco/` to avoid the CDN. |

### Custom Scroll Trigger Callback

To implement the GSAP ScrollTrigger or any other scroll library, as well as vanilla JavaScript and to achieve them full potential of Multiple Image Scroll Effect, you can define your custom scroll behavior using the callback parameter `slideStyle` within the **Multiple Image Scroll Effect**.

#### [![Usage](https://img.shields.io/badge/Click%20to%20view%20demo-Usage-green?style=for-the-badge&logo=github)](https://sheryjs.vercel.app/mousefollower/)

To define your specific scroll behavior, utilize the `slideStyle` callback in the following manner: `slideStyle: (setScroll) => {}`. This empowers you to establish your own scrolling conditions using the `setScroll()` function within the callback. To successfully implement this approach, adhere to the following steps:

1. Enable the `slideStyle` option for your chosen visual style effect.
2. Invoke the callback, passing in the `setScroll` parameter.
3. Within the callback function, you can dynamically update the scroll position, ranging from 0 to the position of the last image.
4. Employ a scroll event listener within this context to keep track of changes in the scrolling behavior. You can select any suitable method, such as GSAP or other libraries.
5. Inside the event listener, utilize the `setScroll` function and provide the parameter `window.scrollY / innerHeight` to obtain the current scroll position relative to the window height. You can customize this calculation as needed, possibly integrating the progress from GSAP or similar methods.
6. By following these steps, you will successfully implement your own personalized scroll-triggering mechanism.

######Here is the code snippet demonstrating this process:

```html
<div class="images">
  <img src="image1" />
  <img src="image2" />
  <img src="image3" />
</div>
```

```javascript
const param = {
  style: 1,
  slideStyle: (setScroll) => {
    window.addEventListener("scroll", () => {
      setScroll(window.scrollY / innerHeight); //Updating the scroll
    });
  },
};
Shery.imageEffect(".images", param);
```

By adhering to these instructions, you can create and control your unique scroll-triggered effects in the **Multiple Image Scroll Effect** using the specified callback mechanism.

### Preset Usage

Create your own preset or use someone elses with the help of preset option `{preset:'./presets/wigglewobble.json'}` you can create your own preset with the help of debug panel like :-

1. Enable [debug panel](#debug-usage) for your chosen style effect.
2. Do your customization's in debug panel.
3. Now click on **SAVE TO CLIPBOARD** button in debug panel.
4. Now create an new **_.json_** file.
5. Paste the copied config there.
6. And you created a new preset you can use it later or share it and help community.

```javascript
const param = {
  style: 1,
  preset: "./presets/wigglewobble.json",
};
Shery.imageEffect("img", param);
```

### Callback Usage

Create your own animation or condition for change values of `uniforms`, `meshes`, `position`, `etc` where uniform are variable which you change from debug panel you can use this by option `setUniforms: (uniforms) => {}` you can console log the uniforms to get list of uniforms and for other attributes and solidViewer you can use option `setAttribute: (attributes) => {}` the variable attributes is an object which contains :-

```js

 imageEffect Attributes {
    geometry: {},    // Geometry of effect
    scene: {},       // 3js Scene
    camera: {},,     // 3js Camera
    renderer: {},,   // WebGL Renderer
    uniforms: [],    // Array of uniforms of all elements of given class
    meshes: []       // Array of meshes of all elements of given class
 }

 solidViewer Attributes {
    camera:{},      // 3js Camera
    scene:{},       // 3js Scene
    renderer:{},    // WebGL Renderer
    elem:,        // HTML Element
    material:,  // Material updating callback functions
    models:,       // 3d models
 }
```

#### [![Usage](https://img.shields.io/badge/Click%20to%20view%20demo-Usage-green?style=for-the-badge&logo=github)](https://sheryjs.vercel.app/mousefollower/)

```javascript
const param = {
  setAttribute: (attributes) => {
    console.log(attributes);
  },
};

async function setup() {
  const attributes = await Shery.solidViewer("solid-view", param);
  //OR
  console.log(attributes);
}
setup();
```

#### [![Usage](https://img.shields.io/badge/Click%20to%20view%20demo-Usage-green?style=for-the-badge&logo=github)](https://sheryjs.vercel.app/mousefollower/)

```javascript
const param = {
  style: 1,
  setUniforms: (uniforms) => {
    uniforms.maskVal.value = 3; // Syntax -> uniforms.uniform_name.value = your value
  },
  setAttribute: (attributes) => {
    meshes[0].position.x = 3;
  },
};
Shery.imageEffect("img", param);
```

## Meet the Visionaries Behind Shery.js 🌟

In the heart of the dynamic world of web development, the creators of Shery.js are making waves with their unique visions and unwavering determination.

### 🚀 Harsh Vandana Sharma - [@asynchronousJavascriptor](https://github.com/asynchronousJavascriptor)

![Harsh Sharma](https://ik.imagekit.io/technoaayush/Const/harsh.jpg)

A Tech Enthusiast and full-time learner, Harsh Sharma is not just a developer but a trailblazer with a mission. Hailing from the city of Bhopal, he's the visionary behind the awe-inspiring startup, **Sheryians Coding School**. With Sheryians, Harsh is defying conventions and making the impossible possible. He's on a quest to empower non-graduates to achieve their dreams by helping them secure tech jobs in the most remarkable way.

[![Instagram](https://img.shields.io/badge/Instagram-%23E4405F.svg?style=for-the-badge&logo=Instagram&logoColor=white)](https://www.instagram.com/iamharshvandanasharma/) [![LinkedIn](https://img.shields.io/badge/linkedin-%230077B5.svg?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/harsh-sharma-924629147/) [![GitHub](https://img.shields.io/badge/github-%23121011.svg?style=for-the-badge&logo=github&logoColor=white)](https://github.com/asynchronousJavascriptor)

### 🎮 Aayush Chouhan - [@aayushchouhan24](https://github.com/aayushchouhan24)

![Aayush Chouhan](https://gravatar.com/userimage/226260988/f5429ad9b09c533449dab984eb05cdbf.jpeg?size=1024)

Aayush Chouhan, a tech lover and gaming enthusiast, embarked on a journey through cyberspace. From freelancing to diving into web and Android development, he honed his skills in programming languages. Joining Sheryians, he embraced Three.js, immersing himself in the captivating realm of 3D graphics, marking an exciting milestone in his career.

[![Instagram](https://img.shields.io/badge/Instagram-%23E4405F.svg?style=for-the-badge&logo=Instagram&logoColor=white)](https://www.instagram.com/aayushchouhan_24/) [![LinkedIn](https://img.shields.io/badge/linkedin-%230077B5.svg?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/aayushchouhan24/) [![GitHub](https://img.shields.io/badge/github-%23121011.svg?style=for-the-badge&logo=github&logoColor=white)](https://github.com/aayushchouhan24)

## Contributing

We welcome contributions from the community to enhance and expand [Shery.js](https://github.com/your-repo-link). If you encounter bugs, have feature suggestions, or want to contribute code, please check out our [contribution guidelines](contribution.md) for more information.

## License

Shery.js is released under the [MIT License](license.md). Feel free to use it in both personal and commercial projects.
