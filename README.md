# Shery.js - Add Life to Your Web Experience

![Shery.js Logo](https://cdn.jsdelivr.net/gh/aayushchouhan24/sheryjs@main/media/banner.png)

Shery.js is a powerful and intuitive library that brings modern interactive experiences to your web projects. With its simple API and seamless integration, Shery.js provides a wide range of effects, animations, and utilities, perfect for adding dynamic interactions like mouse followers, image masking, and much more. Whether you're looking to enhance user engagement or create sophisticated 3D web environments, Shery.js is your go-to solution.

## Installation

With Bundler

```bash
npm install sheryjs
```

```javascript
import Shery from "sheryjs";
```

With CDN

```html
<link rel="stylesheet" href="https://unpkg.com/sheryjs/dist/Shery.css" />
```

###### Required Libraries

```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js"></script>

<!-- Tweakpane is needed for Debug Panel -->
<script src="https://cdn.jsdelivr.net/gh/sheryianscodingschool/tweakpane@main/tweakpane.js"></script>
```

###### Shery JS

```html
<script src="https://unpkg.com/sheryjs/dist/Shery.js"></script>
```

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

Harsh Bhaiya description dengea

#### [![Usage](https://img.shields.io/badge/Click%20to%20view%20demo-Usage-green?style=for-the-badge&logo=github)](https://sheryjs.vercel.app/mousefollower/)

```javascript
const param = {
  key: value,
};
Shery.imageEffect(".images", param);
```

#### Options

| Key            | Type       | Default Value | All Values               | Description                                                                                                                                                                                                         |
| -------------- | ---------- | ------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `style`        | `number`   | `1`           | 1 to 7                   | Different type of image effect styles                                                                                                                                                                               |
| `debug`        | `boolean`  | `false`       | true,false               | Enable debug panel                                                                                                                                                                                                  |
| `gooey`        | `boolean`  | `false`       | true,false               | Enable gooey effect; the gooey effect requires a div with 2 or more images                                                                                                                                          |
| `config`       | `object`   | -             | debug object             | Config object from debug panel                                                                                                                                                                                      |
| `preset`       | `string`   | -             | path to preset json file | Config in a json file for more info see <a style =" color:#008CFF;  padding: 2px ; " href="#preset-usage" >this.</a>                                                                                                |
| `slideStyle`   | `function` | -             | function                 | A callback function to make custom scroll behavior for image effect scroll for more info see <a style =" color:#008CFF;  padding: 2px ; " href="#custom-scroll-trigger-callback" >this.</a>                         |
| `setUniforms`  | `function` | -             | function                 | Modify uniform values (values you edit via debug panel) dynamical from js or animate them via gsap; etc for more info see <a style =" color:#008CFF;  padding: 2px ; " href="#callback-usage" >this.</a>            |
| `setAttribute` | `function` | -             | function                 | Modify attribute values (object like camera ,meshes ,etc from 3js) dynamical from js or animate them via gsap; etc for more info see <a style =" color:#008CFF;  padding: 2px ; " href="#callback-usage" >this.</a> |

### Three Dimensional (3D) Experience1

Harsh Bhaiya description dengea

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
Shery.solidViewer("#group", param);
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
