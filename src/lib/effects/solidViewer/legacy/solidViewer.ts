// Ported from sheryjs v1 (src/lib/effects.ts) with minimal changes: the renderer,
// composer and animation loop are now per viewer instead of module globals.
import * as THREE from "three";
import { GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { AfterimagePass } from "three/examples/jsm/postprocessing/AfterimagePass.js";
import { RenderPixelatedPass } from "three/examples/jsm/postprocessing/RenderPixelatedPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { FXAAShader } from "three/examples/jsm/shaders/FXAAShader.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import gsap from "gsap";
import {
  waitUntil, copyToClipboard, stringify, degToRad, deepMerge, debounce, radToDeg,
  createCollection, preloadTextures, preloadedTextures, nameFromUrl, tuple, deepClone,
  createCanvasContainer, unit,
} from "./utils";
import { modifiedMaterial, set, createPane } from "./materials";
import { obj, SolidViewerParams } from "../../../types";

export async function solidViewer(selector = "solid-view", opts: SolidViewerParams, animationLoops: (() => void)[] = [], cleanups: (() => void)[] = []) {
  // Per viewer (v1 shared these across every solidViewer call)
  let sRenderer!: THREE.WebGLRenderer, debug: boolean = false, composer!: EffectComposer;
  if (!preloadedTextures) await preloadTextures();

  const el = document.querySelector(selector);
  if (!el) return;

  const elements =
    el.nodeName.toLowerCase() == "solid-group" ? Array.from(el.children) : [el];

  var tab: any,
    controls: OrbitControls,
    gui: obj,
    tabUI: obj,
    materialTabs: obj[] = [],
    solidTabs: obj[] = [];

  const globalDebug = {
    solid: [] as obj[],
    orbitSetting: {} as obj,
    materials: [] as obj[],
    postprocessing: <obj>{},
  } as obj;

  const postProcessingSettings = {
    bloom: {
      enabled: false,
      threshold: 0,
      strength: 1,
      radius: 0,
    },
    afterimage: {
      enabled: false,
      strength: 0.8,
    },

    pixel: {
      enabled: false,
      size: 6,
      normalEdge: 0.3,
      depthEdge: 0.4,
    },

    fxaa: {
      enabled: false,
    }
  };
  const passes: obj = {};

  const debugSettings = {
    ambientLight: "#404040",
    ambientIntensity: 0.5,
    objectsDistance: {
      value: 4,
      range: [0, 20],
    },
    animations: <obj>{},
    cameraLook: new THREE.Vector3(),
    cameraPositionXY: new THREE.Vector2(),
    cameraPositionZ: 5,
    cameraRotation: new THREE.Vector3(),
    cameraZoom: 1,
    toneMappingExposure: 1,
    cameraFov: 25,
    lightIntensity: 1,
    lightColor: "#ffffff",
    lightDecay: 2,
    lightDistance: 0.0,
    scene_texture:
      "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/quattro_canti_1k.hdr",
    scene_background: false,
    scene_environment: true,
    orbitSetting: <obj>{
      maxAzimuthAngle: 999999,
      minAzimuthAngle: -999999,
      maxPolarAngle: 180,
      minPolarAngle: 0,
      isXAngle: false,
      maxDistance: 10000,
      autoReset: false,
      autoResetEase: 'elastic.out(1,1)',
      autoResetZoom: .01
    },

    solid: elements.map(() => {
      globalDebug.solid.push({});
      globalDebug.materials.push({});
      return {} as obj
    }),
  };

  //set Config

  const cloned = deepClone(opts?.config ?? {});
  opts?.config &&
    deepMerge(debugSettings, cloned) &&
    deepMerge(globalDebug, opts?.config) &&
    deepMerge(postProcessingSettings, opts?.config?.postprocessing)

  const clock = new THREE.Clock();

  const scene = new THREE.Scene();
  scene.visible = false;

  const collection = new THREE.Group();

  scene.add(collection);

  const camera = new THREE.PerspectiveCamera(
    debugSettings.cameraFov,
    el.clientWidth / el.clientHeight,
    0.1,
    1000
  );

  camera.position.set(
    debugSettings.cameraPositionXY.x,
    -debugSettings.cameraPositionXY.y,
    debugSettings.cameraPositionZ
  );
  camera.zoom = debugSettings.cameraZoom;
  camera.rotation.set(
    degToRad(debugSettings.cameraRotation.x),
    degToRad(debugSettings.cameraRotation.y),
    degToRad(debugSettings.cameraRotation.z)
  );
  camera.updateProjectionMatrix();

  if (!sRenderer) {
    sRenderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      precision: "highp",
      logarithmicDepthBuffer: true,
    });

    sRenderer.outputColorSpace = THREE.SRGBColorSpace;
    sRenderer.toneMapping = globalDebug.toneMapping || THREE.NoToneMapping;
    sRenderer.toneMappingExposure = globalDebug.toneMappingExposure || 1;

    const rendererContainer = createCanvasContainer()
    cleanups.push(() => { sRenderer?.dispose(); rendererContainer.remove(); });
    rendererContainer.appendChild(sRenderer.domElement);
    sRenderer.setSize(window.innerWidth, window.innerHeight);

    if (opts?.postprocessing) {
      composer = new EffectComposer(sRenderer);
      const renderPass = new RenderPass(scene, camera);
      composer.addPass(renderPass);

      if (postProcessingSettings.bloom.enabled || opts?.debug) {
        passes.bloom = new UnrealBloomPass(
          new THREE.Vector2(window.innerWidth, window.innerHeight),
          postProcessingSettings.bloom.strength,
          postProcessingSettings.bloom.radius,
          postProcessingSettings.bloom.threshold
        );
        passes.bloom.enabled = postProcessingSettings.bloom.enabled;
        composer.addPass(passes.bloom);
      }

      if (postProcessingSettings.afterimage.enabled || opts?.debug) {
        passes.afterimage = new AfterimagePass();
        passes.afterimage.enabled = postProcessingSettings.afterimage.enabled;
        passes.afterimage.uniforms["damp"].value = 0.6;
        composer.addPass(passes.afterimage);
      }

      if (postProcessingSettings.pixel.enabled || opts?.debug) {
        passes.pixel = new RenderPixelatedPass(postProcessingSettings.pixel.size, scene, camera);

        passes.pixel.normalEdgeStrength = postProcessingSettings.pixel.normalEdge;
        passes.pixel.depthEdgeStrength = postProcessingSettings.pixel.depthEdge;
        passes.pixel.enabled = postProcessingSettings.pixel.enabled;

        composer.addPass(passes.pixel);
      }



      if (postProcessingSettings.fxaa.enabled || opts?.debug) {
        passes.fxaa = new ShaderPass(FXAAShader);
        passes.fxaa.material.uniforms['resolution'].value.set(1 / window.innerWidth, 1 / window.innerHeight);
        passes.fxaa.enabled = postProcessingSettings.fxaa.enabled;
        composer.addPass(passes.fxaa);
      }
    }
  }

  if (opts?.orbitControl) orbitControls()

  function orbitControls() {
    controls = new OrbitControls(camera, el as any);
    cleanups.push(() => controls.dispose());
    controls.target.set(0, 0, 0);

    const initial = {
      cameraPosition: camera.position.clone(),
      target: controls.target.clone(),
      minDistance: controls.minDistance,
      maxDistance: controls.maxDistance
    };

    let animationTween: any = { pos: null, tar: null }

    function resetCameraRubberBand() {
      controls.minDistance = initial.cameraPosition.z - debugSettings.orbitSetting.autoResetZoom
      controls.maxDistance = initial.cameraPosition.z + debugSettings.orbitSetting.autoResetZoom

      animationTween.tar = gsap.fromTo(controls.target,
        {
          x: controls.target.x,
          y: controls.target.y,
          z: controls.target.z
        },
        {
          x: initial.target.x * 1.05,
          y: initial.target.y * 1.05,
          z: initial.target.z * 1.05,
          duration: 1.5,
          ease: debugSettings.orbitSetting.autoResetEase,
          onUpdate: () => { controls.update() },
        }
      );
      animationTween.pos = gsap.fromTo(camera.position,
        {
          x: camera.position.x,
          y: camera.position.y,
          z: camera.position.z
        },
        {
          x: initial.cameraPosition.x * 1.05,
          y: initial.cameraPosition.y * 1.05,
          z: initial.cameraPosition.z * 1.05,
          duration: 1.5,
          ease: debugSettings.orbitSetting.autoResetEase,
          onUpdate: () => {
            controls.update();
          },
          onComplete: () => {
            controls.minDistance = initial.minDistance
            controls.maxDistance = initial.maxDistance
          },
        }
      );

    }

    function handelEnd() {
      if (debugSettings.orbitSetting?.autoReset) resetCameraRubberBand()
    }
    function handelStart() {
      if (debugSettings.orbitSetting?.autoReset) {
        animationTween.tar?.kill()
        animationTween.pos?.kill()
      }
    }

    controls.addEventListener('start', handelStart);
    controls.addEventListener('end', handelEnd);

    if (opts?.config) {
      Object.assign(controls as obj, opts?.config?.orbitSetting);

      if (opts?.config && opts?.config.orbitSetting) {
        debugSettings.orbitSetting.maxPolarAngle = radToDeg(
          opts?.config.orbitSetting?.maxPolarAngle || 180
        );
        debugSettings.orbitSetting.minPolarAngle = radToDeg(
          opts?.config.orbitSetting?.minPolarAngle || 0
        );
        debugSettings.orbitSetting.maxAzimuthAngle = radToDeg(
          opts?.config.orbitSetting?.maxAzimuthAngle || 999999
        );
        debugSettings.orbitSetting.minAzimuthAngle = radToDeg(
          opts?.config.orbitSetting?.minAzimuthAngle || -999999
        );
      }
    }

  }



  const attributes: obj = {
    scene,
    camera,
    renderer: sRenderer,
    mixers: [],
    elem: el,
    models: [],
    group: collection,
    animations: [],
    materials: [],
    loaded: 0,
  };

  const ambientLight = new THREE.AmbientLight(
    debugSettings.ambientLight,
    debugSettings.ambientIntensity
  );
  scene.add(ambientLight);

  await setEnv();

  async function loadModels(sources: (string | ArrayBuffer)[]) {
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderConfig({ type: "js" });
    draco.setDecoderPath(opts?.dracoDecoderPath ?? "https://www.gstatic.com/draco/v1/decoders/");
    loader.setDRACOLoader(draco);
    // An ArrayBuffer (a .glb read by the page) is parsed in place, with no request
    const loadPromises = sources.map((source) =>
      typeof source === "string" ? loader.loadAsync(source) : loader.parseAsync(source, "")
    );
    const results = await Promise.all(loadPromises);
    return results.map((gltf, i) => {
      const src = sources[i];
      const label = typeof src === "string" ? nameFromUrl(src) : elements[i]?.id || `model-${i}`;
      (gltf as any).name = `${i < 10 ? "0" + i : i} - (${label})`;
      return gltf;
    });
  }

  const models = await loadModels(
    elements.map((elem, i) => opts?.models?.[i] ?? elem.getAttribute("data-source") ?? "")
  );

  models.forEach((model, i) => initModel(model, i));

  const fit = () => {
    sRenderer.setSize(innerWidth, innerHeight);
    sRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    camera.aspect = el.clientWidth / el.clientHeight;
    camera.updateProjectionMatrix();

    if (opts?.postprocessing) {
      composer.setSize(window.innerWidth, window.innerHeight);

      if (passes.fxaaPass) {
        passes.fxaaPass.material.uniforms['resolution'].value.set(1 / window.innerWidth, 1 / window.innerHeight);
      }

      Object.values(passes).forEach((pass: any) => {
        pass?.setSize(window.innerWidth, window.innerHeight);
      });
    }
  };

  const onResize = debounce(fit, 200);
  window.addEventListener("resize", onResize);
  cleanups.push(() => window.removeEventListener("resize", onResize));

  fit();

  const animationLoop = () => {
    renderScene();
    const delta = clock.getDelta();
    attributes.mixers.map((mixer: any) => mixer !== null && mixer.update(delta));
    controls && controls.update();
  };

  animationLoops.push(animationLoop);

  async function initModel(gltf: GLTF, index: number) {

    const group = new THREE.Group();
    group.add(gltf.scene)
    collection.add(group);

    if (gltf.animations) {
      attributes.animations[index] = gltf.animations;
      attributes.animations[index].map(
        (clip: any) =>
        (debugSettings.animations[clip.name] = {
          isOn: false,
          speed: 1,
        })
      );
      attributes.mixers[index] = new THREE.AnimationMixer(gltf.scene);
    } else {
      attributes.mixers[index] = null;
    }

    // Adjust the model size
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const size = new THREE.Vector3();
    box.getSize(size);

    const maxDim = Math.max(size.x, size.y, size.z);

    const defaultScale = 1 / maxDim;
    const scale = opts?.scale
      ? Array.isArray(opts?.scale)
        ? [
          opts?.scale[0] / maxDim,
          opts?.scale[1] / maxDim,
          opts?.scale[2] / maxDim,
        ]
        : [opts?.scale / maxDim, opts?.scale / maxDim, opts?.scale / maxDim]
      : [defaultScale, defaultScale, defaultScale];

    gltf.scene.scale.set(...(scale as tuple));

    debugSettings.solid[index].__DEFAULT__ &&
      setModelConfigVars(debugSettings.solid[index].__DEFAULT__, group)

    gltf.scene.children.forEach((child) => child.traverse((node) => (node.isObject3D) && setModelConfigVars(debugSettings.solid[index][node.name], node)));

    waitUntil(() => tabUI || !opts?.debug).then(async () => {
      const config: any = {
        materialDebug: globalDebug.materials[index],
        model: gltf.scene,
        attributes,
      };

      if (opts?.debug) {
        materialTabs.push(createCollection(tabUI, index != 0));
        config.gui = materialTabs[index];
      }

      modifiedMaterial(config).then((matC) => {
        attributes.materials[index] = matC;

        attributes.loaded = index;

        if (index === elements.length - 1) scene.visible = true;
      });
    });

    attributes.models[index] = group;

    return group;
  }

  function setModelConfigVars(debug: obj, model: obj) {
    if (debug) {
      if (debug.rotation)
        debug.rotation = debug.rotation.map(degToRad) as any;
      debug.position && model.position.set(...debug.position)
      debug.rotation && model.rotation.set(...debug.rotation)
      debug.scale && model.scale.set(...debug.scale)
      debug.scale = debug.scale || [model.scale.x, model.scale.y, model.scale.z]
      debug.scaleMultiplier && model.scale.multiplyScalar(debug.scaleMultiplier);
    }
  }

  async function createDebug() {
    debug = true;
    const pane = createPane();

    pane
      .addButton({ title: "Save To Clipboard" })
      .on("click", (e: any) => {
        const button = e.native.target;
        copyToClipboard(stringify(globalDebug)).then(set(button) as any, () =>
          set(button, 400)
        );
      });

    elements.length > 1 &&
      (pane as any)
        .addBlade({
          view: "list",
          label: "Current Model",
          options: attributes.models.map((model: any, i: number) => {
            model.name = elements[i]?.id ? elements[i]?.id : model.name;
            return {
              text: model.name,
              value: i,
            };
          }),
          value: 0,
        })
        .on("change", (data: obj) => {
          materialTabs.map((tab, i) => {
            tab.hidden = i != data.value;
          });
          solidTabs.map((tab, i) => {
            tab.hidden = i != data.value;
          });
        });

    const pages = [{ title: "Scene" }, { title: "Material" }];
    opts?.orbitControl && pages.push({ title: "Orbit Control" });

    tab = pane.addTab({ pages });

    tabUI = tab.pages[1];

    gui = tab.pages[0];

    if (opts?.orbitControl) {
      const orbitTab = tab.pages[pages.length - 1];

      orbitTab
        .addBinding(controls, "enablePan", {
          label: "Enable Pan",
        })
        .on("change", (data: obj) => {
          globalDebug.orbitSetting.enablePan = data.value;
        });

      const aro = orbitTab.addFolder({
        title: "Auto Rotate",
        expanded: false,
      });

      aro
        .addBinding(controls, "autoRotate", {
          label: "Auto rotate",
        })
        .on("change", (data: obj) => {
          globalDebug.orbitSetting.autoRotate = data.value;
        });

      aro
        .addBinding(controls, "autoRotateSpeed", {
          label: "Auto rotate speed",
        })
        .on("change", (data: obj) => {
          globalDebug.orbitSetting.autoRotateSpeed = data.value;
        });

      aro
        .addBinding(debugSettings.orbitSetting, "maxPolarAngle", {
          label: "Max Y Rotate",
        })
        .on("change", (data: obj) => {
          controls && (controls.maxPolarAngle = degToRad(data.value));
          globalDebug.orbitSetting.maxPolarAngle = degToRad(data.value);
        });

      aro
        .addBinding(debugSettings.orbitSetting, "minPolarAngle", {
          label: "Min Y Rotate",
        })
        .on("change", (data: obj) => {
          if (!globalDebug.orbitSetting.isXAngle)
            globalDebug.orbitSetting.isXAngle = true;

          controls && (controls.minPolarAngle = degToRad(data.value));
          globalDebug.orbitSetting.minPolarAngle = degToRad(data.value);
        });

      aro
        .addBinding(debugSettings.orbitSetting, "maxAzimuthAngle", {
          label: "Max X Rotate",
        })
        .on("change", (data: obj) => {
          if (!globalDebug.orbitSetting.isXAngle)
            globalDebug.orbitSetting.isXAngle = true;
          controls && (controls.maxAzimuthAngle = degToRad(data.value));
          globalDebug.orbitSetting.maxAzimuthAngle = degToRad(data.value);
        });

      aro
        .addBinding(debugSettings.orbitSetting, "minAzimuthAngle", {
          label: "Min X Rotate",
        })
        .on("change", (data: obj) => {
          controls && (controls.minAzimuthAngle = degToRad(data.value));
          globalDebug.orbitSetting.minAzimuthAngle = degToRad(data.value);
        });

      const ar = orbitTab.addFolder({
        title: "Auto Reset After Change",
        expanded: false,
      });

      ar
        .addBinding(debugSettings.orbitSetting, "autoReset", {
          label: "Auto Reset",
        })
        .on("change", (data: obj) => {
          globalDebug.orbitSetting.autoReset = data.value;
        });

      ar
        .addBinding(debugSettings.orbitSetting, "autoResetEase", {
          label: "Auto Reset Easing",
        })
        .on("change", (data: obj) => {
          globalDebug.orbitSetting.autoResetEase = data.value;
        });

      ar
        .addBinding(debugSettings.orbitSetting, "autoResetZoom", {
          label: "Auto Reset Zoom Factor",
        })
        .on("change", (data: obj) => {
          globalDebug.orbitSetting.autoResetZoom = data.value;
        });

      const dm = orbitTab.addFolder({
        title: "Damping",
        expanded: false,
      });

      dm
        .addBinding(controls, "enableDamping", {
          label: "Damping",
        })
        .on("change", (data: obj) => {
          globalDebug.orbitSetting.enableDamping = data.value;
        });
      dm
        .addBinding(controls, "dampingFactor", {
          label: "Damping Factor",
        })
        .on("change", (data: obj) => {
          globalDebug.orbitSetting.dampingFactor = data.value;
        });

      const zm = orbitTab.addFolder({
        title: "Zoom",
        expanded: false,
      });

      zm
        .addBinding(controls, "enableZoom", {
          label: "Zoom",
        })
        .on("change", (data: obj) => {
          globalDebug.orbitSetting.enableZoom = data.value;
        });

      zm
        .addBinding(debugSettings.orbitSetting, "maxDistance", {
          label: "Max Zoom",
        })
        .on("change", (data: obj) => {
          controls && (controls.maxDistance = data.value);
          globalDebug.orbitSetting.maxDistance = data.value;
        });

      zm
        .addBinding(controls, "minDistance", {
          label: "Min Zoom",
        })
        .on("change", (data: obj) => {
          globalDebug.orbitSetting.minDistance = data.value;
        });


    }

    gui
      .addBinding(debugSettings, "scene_texture", { label: "Environment Map" })
      .on("change", setEnv);
    gui
      .addBinding(debugSettings, "scene_environment", {
        label: "Environment Light",
      })
      .on("change", setEnv);
    gui
      .addBinding(debugSettings, "scene_background", {
        label: "Environment Background",
      })
      .on("change", setEnv);
    gui
      .addBinding(debugSettings, "ambientLight", { label: "Ambient Light" })
      .on("change", () => {
        ambientLight.color.set(debugSettings.ambientLight);
        globalDebug.ambientLight = debugSettings.ambientLight;
      });
    gui
      .addBinding(debugSettings, "ambientIntensity", {
        label: "Ambient Intensity",
        min: 0,
        max: 100,
        step: 0.01,
      })
      .on("change", () => {
        ambientLight.intensity = debugSettings.ambientIntensity;
        globalDebug.ambientIntensity = debugSettings.ambientIntensity;
      });

    if (opts?.postprocessing) {
      const updatePostSettings = (
        effect: string,
        property: string,
        data: obj
      ) => {
        passes[effect][property] = data.value;
        globalDebug.postprocessing[effect] = {
          ...globalDebug.postprocessing[effect],
          [property]: data.value,
        };
      };

      const ren = gui.addFolder({
        title: "Renderer",
        expanded: false,
      });

      ren
        .addBlade({
          view: "list",
          label: "Tone Mapping",

          options: [
            { text: "NoToneMapping", value: THREE.NoToneMapping },
            { text: "LinearToneMapping", value: THREE.LinearToneMapping },
            { text: "ReinhardToneMapping", value: THREE.ReinhardToneMapping },
            { text: "CineonToneMapping", value: THREE.CineonToneMapping },
            { text: "ACESFilmicToneMapping", value: THREE.ACESFilmicToneMapping, },
            { text: "AgXToneMapping", value: THREE.AgXToneMapping },
            { text: "NeutralToneMapping", value: THREE.NeutralToneMapping },
            { text: "CustomToneMapping", value: THREE.CustomToneMapping },
          ],
          value: THREE.NoToneMapping,
        })
        .on("change", (data: obj) => {
          sRenderer.toneMapping = data.value;
          globalDebug.toneMapping = data.value;
        });

      ren.addBinding(debugSettings, "toneMappingExposure", {
        label: "Tone Exposure",
        step: 0.01,
      })
        .on("change", (data: obj) => {
          sRenderer.toneMappingExposure = data.value;
          globalDebug.toneMappingExposure = data.value;
        });

      const pos = gui.addFolder({
        title: "Post Processing",
        expanded: false,
      });

      pos
        .addBinding(postProcessingSettings.fxaa, "enabled", {
          label: "FXAA",
        })
        .on("change", (data: obj) =>
          updatePostSettings("fxaa", "enabled", data)
        );


      const bloom = pos.addFolder({
        title: "Bloom",
        expanded: false,
      });

      bloom
        .addBinding(postProcessingSettings.bloom, "enabled", {
          label: "Enabled",
        })
        .on("change", (data: obj) =>
          updatePostSettings("bloom", "enabled", data)
        );

      bloom
        .addBinding(postProcessingSettings.bloom, "strength", {
          label: "Strength",
          step: 0.01,
        })
        .on("change", (data: obj) =>
          updatePostSettings("bloom", "strength", data)
        );

      bloom
        .addBinding(postProcessingSettings.bloom, "threshold", {
          label: "Threshold",
          step: 0.01,
        })
        .on("change", (data: obj) =>
          updatePostSettings("bloom", "threshold", data)
        );

      bloom
        .addBinding(postProcessingSettings.bloom, "radius", {
          label: "Radius",
          step: 0.01,
        })
        .on("change", (data: obj) =>
          updatePostSettings("bloom", "radius", data)
        );

      const afterimage = pos.addFolder({
        title: "After Image",
        expanded: false,
      });

      afterimage
        .addBinding(postProcessingSettings.afterimage, "enabled", {
          label: "Enabled",
        })
        .on("change", (data: obj) =>
          updatePostSettings("afterimage", "enabled", data)
        );

      afterimage
        .addBinding(postProcessingSettings.afterimage, "strength", {
          label: "Strength",
          step: 0.001,
        })
        .on("change", (data: obj) => {
          passes.afterimage.uniforms["damp"].value = data.value;
          updatePostSettings("afterimage", "strength", data);
        });

      const pixel = pos.addFolder({
        title: "pixel",
        expanded: false,
      });

      pixel
        .addBinding(postProcessingSettings.pixel, "enabled", {
          label: "Enabled",
        })
        .on("change", (data: obj) =>
          updatePostSettings("pixel", "enabled", data)
        );

      pixel
        .addBinding(postProcessingSettings.pixel, "size", {
          label: "Pixel Size",
          min: 1,
          step: 1,
        })
        .on("change", (data: obj) => {
          passes.pixel?.setPixelSize(data.value)
          updatePostSettings("pixel", "strength", data)
        }
        );

      pixel
        .addBinding(postProcessingSettings.pixel, "depthEdge", {
          label: "Threshold",
          step: 0.01,
        })
        .on("change", (data: obj) =>
          updatePostSettings("pixel", "threshold", data)
        );

      pixel
        .addBinding(postProcessingSettings.pixel, "normalEdge", {
          label: "Threshold",
          step: 0.01,
        })
        .on("change", (data: obj) =>
          updatePostSettings("pixel", "threshold", data)
        );

    }

    const cam = gui.addFolder({
      title: "Camera",
      expanded: false,
    });

    const camOpts = cam.addTab({
      pages: [
        { title: "General" },
        { title: "Position" },
        { title: "Rotation" },
      ],
    });

    camOpts.pages[0]
      .addBinding(debugSettings, "cameraFov", { label: "Camera Fov" })
      .on("change", () => {
        camera.fov = debugSettings.cameraFov;
        camera.updateProjectionMatrix();
        globalDebug.cameraFov = debugSettings.cameraFov;
      });

    camOpts.pages[0]
      .addBinding(debugSettings, "cameraZoom", {
        label: "Camera Zoom",
        min: 0.01,
        max: 100,
        step: 0.001,
      })
      .on("change", () => {
        camera.zoom = debugSettings.cameraZoom;
        camera.updateProjectionMatrix();
        globalDebug.cameraZoom = debugSettings.cameraZoom;
      });

    camOpts.pages[1]
      .addBinding(debugSettings, "cameraPositionZ", {
        label: "Camera Pos Z",
        min: -100,
        max: 100,
        step: 0.001,
      })
      .on("change", () => {
        camera.position.z = debugSettings.cameraPositionZ;
        globalDebug.cameraPositionZ = debugSettings.cameraPositionZ;
      });

    camOpts.pages[1]
      .addBinding(debugSettings, "cameraPositionXY", {
        picker: "inline",
        label: "Camera Position",
        expanded: true,
        step: 0.01,
      })
      .on("change", () => {
        camera.position.x = debugSettings.cameraPositionXY.x;
        camera.position.y = -debugSettings.cameraPositionXY.y;
        globalDebug.cameraPositionXY = debugSettings.cameraPositionXY;
      });

    camOpts.pages[2]
      .addBinding(debugSettings, "cameraRotation", {
        picker: "inline",
        view: "rotation",
        label: "Camera Rotation",
        rotationMode: "euler",
        expanded: true,
        order: "XYZ",
        unit: "deg",
        step: 0.01,
      })
      .on("change", () => {
        camera.rotation.set(
          degToRad(debugSettings.cameraRotation.x),
          degToRad(debugSettings.cameraRotation.y),
          degToRad(debugSettings.cameraRotation.z)
        );
        globalDebug.cameraRotation = debugSettings.cameraRotation;
      });

    elements.map((_, i) => createSolidDebug(gui, i));
  }


  const updateSolidArr = (arr: any, type: string, data: obj, i: number, key: string) => {
    if (arr) {
      if (!arr[key]) arr[key] = {}
      if (arr[key][type] && i != 4) arr[key][type][i] = data.value
      else {
        if (i === 4) {
          arr[key][type] = Object.values(data.value)
        } else arr[key][type] = [0, 0, 0], arr[key][type][i] = data.value;
      }
    }
  }

  function createSolidDebug(gui: obj, i: number) {
    const debug = globalDebug.solid[i]
    let solid = debugSettings.solid[i]
    let model = attributes.models[i]

    const nodes: obj = { __DEFAULT__: model };
    const nodesTabs: obj = {};
    model.children[0].children.forEach((child: any) => child.traverse((node: any) => (node.isObject3D) && (nodes[node.name] = node)));

    const solidPanel = gui.addFolder({
      title: "3D Model",
      expanded: false,
      hidden: i != 0,
    });

    solidTabs.push(solidPanel);

    solidPanel
      .addBlade({
        view: "list",
        label: "Current Node",
        options: Object.keys(nodes).map((key) => ({
          text: key,
          value: key,
        })),
        value: '__DEFAULT__',
      })
      .on("change", async ({ value }: { value: string }) => {
        Object.entries(nodesTabs).forEach(([key, tab]) => {
          tab.hidden = key != value;
        });
      });

    Object.entries(nodes).forEach(([key, value]) => {
      solid = solid || {}
      solid[key] = solid[key] || {}
      solid[key].position = ['x', 'y', 'z'].map((x: string) => value.position[x])
      solid[key].rotation = ['x', 'y', 'z'].map((x: string) => radToDeg(value.rotation[x]))
      solid[key].rotationD = (new THREE.Vector3()).set(...['x', 'y', 'z'].map((x: string) => radToDeg(value.rotation[x])) as tuple)
      solid[key].scale = solid[key].scale || ['x', 'y', 'z'].map((x: string) => value.scale[x])
      solid[key].scaleMultiplier = solid[key].scaleMultiplier || value.scaleMultiplier || 1
      createSolidNodesDebug(solidPanel, debug, solid[key], value, key)
    });

    const animations = attributes.animations[i]
    if (animations && animations.length > 0) {
      const animationPanel = solidPanel.addFolder({ title: "Animations", expanded: false, });
      animations.map((animation: any) => {
        if (attributes.mixers[i] !== null) {
          let clip = animation;
          const action = attributes.mixers[i]?.clipAction(clip)!;
          action.timeScale = 10;

          const clipPanel = animationPanel.addFolder({
            title: clip.name,
            expanded: false,
          });

          clipPanel
            .addBinding(debugSettings.animations[clip.name], "isOn", {
              label: "Active",
            })
            .on("change", (data: obj) => {
              if (data.value) action.play();
              else action.stop();
              globalDebug.animations = debugSettings.animations;
            });

          clipPanel
            .addBinding(debugSettings.animations[clip.name], "speed", {
              step: 1,
            })
            .on("change", () => {
              action.timeScale = debugSettings.animations[clip.name].speed;
              globalDebug.animations = debugSettings.animations;
            });
        }
      })
    }

    function createSolidNodesDebug(gui: obj, debug: obj, solid: obj, model: obj, key: string) {
      const solidOpts = gui.addTab({
        hidden: key != '__DEFAULT__',
        pages: [{ title: "Position" }, { title: "Rotation" }, { title: "Scale" }],
      });

      nodesTabs[key] = solidOpts

      solidOpts.pages[0]
        .addBinding(solid.position, 0, {
          step: .001,
          label: "X Axis",
        })
        .on("change", (data: obj) => {
          model.position.x = data.value;
          updateSolidArr(debug, 'position', data, 0, key)
        });

      solidOpts.pages[0]
        .addBinding(solid.position, 1, {
          step: .001,
          label: "Y Axis",
        })
        .on("change", (data: obj) => {
          model.position.y = data.value;
          updateSolidArr(debug, 'position', data, 1, key)
        });

      solidOpts.pages[0]
        .addBinding(solid.position, 2, {
          step: .001,
          label: "Z Axis",
        })
        .on("change", (data: obj) => {
          model.position.z = data.value;
          updateSolidArr(debug, 'position', data, 2, key)
        });

      solidOpts.pages[1]
        .addBinding(solid, "rotationD", {
          picker: "inline",
          view: "rotation",
          rotationMode: "euler",
          label: "Model Rotation",
          expanded: true,
          order: "XYZ",
          unit: "deg",
          step: .001,
        })
        .on("change", (data: obj) => {
          updateSolidArr(debug, 'rotation', data, 4, key);
          ['x', 'y', 'z'].forEach(axis => data.value[axis] = degToRad(data.value[axis]));
          model.rotation.set(...(Object.values(data.value) as tuple));
        });

      solidOpts.pages[2]
        .addBinding(solid.scale, 0, {
          step: .001,
          label: "Scale X",
        })
        .on("change", (data: obj) => {
          model.scale.x = data.value * solid.scaleMultiplier;
          updateSolidArr(debug, 'scale', data, 0, key)
        });
      solidOpts.pages[2]
        .addBinding(solid.scale, 1, {
          step: .001,
          label: "Scale Y",
        })
        .on("change", (data: obj) => {
          model.scale.y = data.value * solid.scaleMultiplier;
          updateSolidArr(debug, 'scale', data, 1, key)
        });
      solidOpts.pages[2]
        .addBinding(solid.scale, 2, {
          step: .001,
          label: "Scale Z",
        })
        .on("change", (data: obj) => {
          model.scale.z = data.value * solid.scaleMultiplier;
          updateSolidArr(debug, 'scale', data, 2, key)
        });

      solidOpts.pages[2]
        .addBinding(solid, "scaleMultiplier", {
          step: .001,
          label: "Scale Multiplier",
        })
        .on("change", (data: obj) => {
          model.scale.set(solid.scale[0] * data.value, solid.scale[1] * data.value, solid.scale[2] * data.value);
          if (!debug[key]) debug[key] = {}
          debug[key].scaleMultiplier = data.value;
        });

      return solidOpts

    }
  }




  async function setup() {
    await waitUntil(checkEmpty);
    await waitUntil(() => attributes.mixers[elements.length - 1] !== undefined);
    opts?.debug && !debug && createDebug();
    await waitUntil(() => attributes.materials[elements.length - 1] !== undefined);
    if (opts?.setAttribute && typeof opts?.setAttribute === "function") opts?.setAttribute(attributes as any);
    return attributes;
  }

  async function checkEmpty() {
    return (attributes.models.length = elements.length);
  }

  async function setEnv(x?: { target: number } | undefined) {
    if (debugSettings.scene_texture.length > 0) {
      new RGBELoader().load(debugSettings.scene_texture, (texture) => {
        texture.mapping = THREE.EquirectangularReflectionMapping;

        scene.environment = debugSettings.scene_environment ? texture : null;
        scene.background = debugSettings.scene_background ? texture : null;

        if (x && x.target) {
          globalDebug.scene_texture = debugSettings.scene_texture;
          globalDebug.scene_background = debugSettings.scene_background;
          globalDebug.scene_environment = debugSettings.scene_environment;
        }

        clock.start();
      });
    }
  }

  function getViewportAndScissor() {
    const rect = el?.getBoundingClientRect()!;
    const viewportX = rect.left / window.innerWidth;
    const viewportY = (window.innerHeight - rect.bottom) / window.innerHeight; // Invert Y-axis for correct rendering
    const viewportWidth = rect.width / window.innerWidth;
    const viewportHeight = rect.height / window.innerHeight;
    return { viewportX, viewportY, viewportWidth, viewportHeight };
  }

  async function renderScene() {
    const { viewportX, viewportY, viewportWidth, viewportHeight } =
      getViewportAndScissor();
    sRenderer.setViewport(
      viewportX * window.innerWidth,
      viewportY * window.innerHeight,
      viewportWidth * window.innerWidth,
      viewportHeight * window.innerHeight
    );
    sRenderer.setScissor(
      viewportX * window.innerWidth,
      viewportY * window.innerHeight,
      viewportWidth * window.innerWidth,
      viewportHeight * window.innerHeight
    );
    sRenderer.setScissorTest(true);
    sRenderer.clear();

    if (opts?.postprocessing) {
      composer.render();
    } else {
      sRenderer.render(scene, camera);
    }
  }

  return new Promise((resolve, reject) => {
    setup().then(resolve).catch(reject);
  });
} //!SECTION

