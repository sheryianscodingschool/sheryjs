import * as THREE from "three";

import gsap from "gsap";

import {
  clamp,
  copyToClipboard,
  deepMerge,
  delta,
  dragElement,
  imageLoader,
  preloadedTextures,
  stringify,
} from "./utils";
import { DebugHelper } from "../../../helpers/DebugHelper";
import * as tweakpane from "tweakpane";

import * as EssentialsPlugin from "@tweakpane/plugin-essentials";
import * as ImagePlugin from "@kitschpatrol/tweakpane-image-plugin";
import * as TweakRotation from "@0b5vr/tweakpane-plugin-rotation";
import { obj } from "../../../types";

export function createPane(expanded = false): any {
  return new DebugHelper({ title: "Debug Panel", expanded });
}
export function set(
  button: HTMLButtonElement,
  status: number = 200,
  title: string = "Copied Successfully",
  point: string = "none",
  color: string = "rgb(102 196 61)"
) {
  const isSuccessful = status === 200 || status === -1;
  button.style.pointerEvents = point;
  button.parentElement &&
    (button.parentElement.style.backgroundColor = isSuccessful ? color : "red");
  button.textContent = isSuccessful ? title : "Failed To Copy";
  if (status != -1)
    setTimeout(
      () => set(button, -1, "Save To Clipboard", "initial", "#99aaff"),
      1500
    );
}

function getTranslate3d(el: HTMLElement) {
  var values = el.style.transform.split(/\w+\(|\);?/);
  if (!values[1] || !values[1].length) {
    return [];
  }
  values = values[1].split(/,\s?/g);

  return values.map((c) => parseFloat(c.replace("px", "")));
}

var isdebug: boolean[] = [];

export async function modifiedMaterial({
  model,
  materialDebug,
  attributes,
  gui,
}: {
  gui?: obj;
  attributes: obj;
  model: THREE.Group;
  materialDebug: obj;
}) {
  const meshes: obj = {};
  const guiObj: obj = {};
  const mapObj: obj = {
    map: "",
    matcap: "",
    alphaMap: "",
    normalMap: "",
    roughnessMap: "",
    metalnessMap: "",
    bumpMap: "",
    aoMap: "",
    displacementMap: "",
    emissiveMap: "",
    specularColorMap: "",
    specularIntensityMap: "",
    lightMap: "",
    transmissionMap: "",
    clearcoatMap: "",
    clearcoatNormalMap: "",
    clearcoatRoughnessMap: "",
    sheenColorMap: "",
    sheenRoughnessMap: "",
    iridescenceMap: "",
    iridescenceThicknessMap: "",
    thicknessMap: "",
    anisotropyMap: "",
  };
  const config = materialDebug;

  const materials: obj = {};

  var debugObj = {
    dispersion: 0,
    anisotropy: 0,
    anisotropyRotation: 0,
    specularIntensity: 0,
    videoTexture: false,
    color: { isColor: true, r: 0, g: 0, b: 0 },
    specularColor: { isColor: true, r: 0, g: 0, b: 0 },
    transparent: false,
    side: 0,
    depthTest: true,
    depthWrite: true,
    alphaTest: 0,
    flatShading: false,
    visible: true,
    wireframe: false,
    opacity: 1.0,
    aoMapIntensity: 1,
    bumpScale: 1,
    displacementScale: 1,
    displacementBias: 0,
    roughness: 1,
    metalness: 0,
    emissive: { isColor: true, r: 0, g: 0, b: 0 },
    emissiveIsChanged: false,
    emissiveIntensity: 1,
    clearcoat: 0,
    clearcoatRoughness: 0,
    ior: 1.5,
    thickness: 0,
    transmission: 0,
    reflectivity: 0.5,
    lightMapIntensity: 1,
    iridescence: 0.0,
    iridescenceIOR: 1.3,
    sheenColor: { isColor: true, r: 0, g: 0, b: 0 },
    sheen: 0.0,
    sheenRoughness: 1.0,
  } as obj;

  model.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      meshes[child.name] = child;
      (child as THREE.Mesh).material = (child as any).material.clone()
      materials[child.name] = (child as THREE.Mesh).material;

      if (config[child.name]?.material)
        switchMaterial(child.name, config[child.name].material);

      deepMerge((child as THREE.Mesh).material, config[child.name]);

      if (config[child.name])
        copyMaps(config[child.name], (child as THREE.Mesh).material);
    }
  });

  var meshName = Object.values(meshes)[0].name;
  var currentMaterial: obj = meshes[meshName].material;

  config[meshName] = config[meshName] || {};

  deepMerge(debugObj, currentMaterial);

  if (gui) {
    gui
      .addBlade({
        view: "list",
        label: "Current Mesh",
        options: Object.keys(meshes).map((key) => ({
          text: key,
          value: key,
        })),
        value: meshName,
      })
      .on("change", ({ value }: { value: string }) => {
        meshName = value;
        config[value] = config[value] || {};
        if (meshes[value].material.type == matGui.value)
          updateMaterialVar(meshes[value].material);
        else matGui.value = meshes[value].material.type;
      });

    const matGui = gui
      .addBlade({
        view: "list",
        label: "Material",
        options: [
          { text: "Mesh Basic Material", value: "MeshBasicMaterial" },
          { text: "Mesh MatCap Material", value: "MeshMatcapMaterial" },
          { text: "Mesh Standard Material", value: "MeshStandardMaterial" },
          { text: "Mesh Physical Material", value: "MeshPhysicalMaterial" },
          { text: "Mesh Normal Material", value: "MeshNormalMaterial" },
        ],
        value: meshes[meshName].material.type,
      })
      .on("change", ({ value }: { value: string }) =>
        switchAnUpdateMaterial(meshName, value)
      );

    const tab = gui.addTab({
      pages: [{ title: "Material" }, { title: "Texture" }],
    });

    const mat = tab.pages[0];

    const commonFolder = mat.addFolder({
      title: "Basic Material Properties",
    });

    commonFolder
      .addBinding(debugObj, "color", {
        picker: "inline",
        color: { type: "float" },
        label: "Color",
      })
      .on("change", (data: obj) => {
        currentMaterial.color.set(data.value);
        config[meshName].color = debugObj.color;
      });

    commonFolder
      .addBinding(debugObj, "transparent", {
        label: "Transparent",
      })
      .on("change", (data: obj) => setProperty("transparent", data));

    commonFolder
      .addBinding(debugObj, "opacity", {
        label: "Opacity",
        step: 0.01,
        min: 0,
        max: 1,
      })
      .on("change", (data: obj) => setProperty("opacity", data));

    commonFolder
      .addBinding(debugObj, "depthTest", {
        label: "Depth Test",
      })
      .on("change", (data: obj) => setProperty("depthTest", data));

    commonFolder
      .addBinding(debugObj, "depthWrite", {
        label: "Depth Write",
      })
      .on("change", (data: obj) => setProperty("depthWrite", data));

    commonFolder
      .addBlade({
        view: "list",
        label: "Texture Side",
        options: [
          { text: "Front Side", value: THREE.FrontSide },
          { text: "Back Side", value: THREE.BackSide },
          { text: "Both Side", value: THREE.DoubleSide },
        ],
        value: THREE.FrontSide,
      })
      .on("change", (data: obj) => {
        debugObj.side = data.value;
        setProperty("side", data);
      });
    commonFolder
      .addBinding(debugObj, "alphaTest", {
        label: "Alpha Test",
        step: 0.01,
        min: 0,
        max: 1,
      })
      .on("change", (data: obj) => setProperty("alphaTest", data));

    commonFolder
      .addBinding(debugObj, "visible", {
        label: "Visible",
      })
      .on("change", (data: obj) => setProperty("visible", data));

    guiObj.wireframe = commonFolder
      .addBinding(debugObj, "wireframe", {
        label: "Wireframe",
        hidden: currentMaterial.type == "MeshMatcapMaterial",
      })
      .on("change", (data: obj) => setProperty("wireframe", data));

    guiObj.flat = commonFolder
      .addBinding(debugObj, "flatShading", {
        label: "Flat Shading",
        hidden: currentMaterial.type == "MeshBasicMaterial",
      })
      .on("change", (data: obj) => setProperty("flatShading", data));

    const standardFolder = mat.addFolder({
      title: "Standard Material Properties",
      expanded: false,
      hidden:
        currentMaterial.type != "MeshStandardMaterial" ||
        currentMaterial.type != "MeshPhysicalMaterial",
    });
    commonFolder;
    guiObj.std = standardFolder;

    standardFolder
      .addBinding(debugObj, "metalness", {
        label: "Metalness",
        step: 0.01,
        min: 0,
        max: 1,
      })
      .on("change", (data: obj) => setProperty("metalness", data));

    standardFolder
      .addBinding(debugObj, "roughness", {
        label: "Roughness",
        step: 0.01,
        min: 0,
        max: 1,
      })
      .on("change", (data: obj) => setProperty("roughness", data));

    const physicalFolder = mat.addFolder({
      title: "Physical Properties",
      expanded: false,
      hidden: currentMaterial.type != "MeshPhysicalMaterial",
    });

    guiObj.phy = physicalFolder;

    physicalFolder
      .addBinding(debugObj, "clearcoat", {
        label: "Clearcoat",
        step: 0.01,
        min: 0,
        max: 1,
      })
      .on("change", (data: obj) => setProperty("clearcoat", data));

    physicalFolder
      .addBinding(debugObj, "clearcoatRoughness", {
        label: "Clearcoat Roughness",
        step: 0.01,
        min: 0,
        max: 1,
      })
      .on("change", (data: obj) => setProperty("clearcoatRoughness", data));

    physicalFolder
      .addBinding(debugObj, "ior", {
        label: "IOR",
        step: 0.01,
        min: 0,
        max: 3,
      })
      .on("change", (data: obj) => setProperty("ior", data));

    physicalFolder
      .addBinding(debugObj, "reflectivity", {
        label: "Reflectivity",
        step: 0.01,
        min: 0,
        max: 1,
      })
      .on("change", (data: obj) => setProperty("reflectivity", data));

    physicalFolder
      .addBinding(debugObj, "thickness", {
        label: "Thickness",
        step: 0.01,
        min: 0,
        max: 5,
      })
      .on("change", (data: obj) => setProperty("thickness", data));

    physicalFolder
      .addBinding(debugObj, "transmission", {
        label: "Transmission",
        step: 0.01,
        min: 0,
        max: 1,
      })
      .on("change", (data: obj) => setProperty("transmission", data));

    physicalFolder
      .addBinding(debugObj, "dispersion", {
        label: "Dispersion",
        step: 0.01,
        min: 0,
        max: 1,
      })
      .on("change", (data: obj) => setProperty("dispersion", data));

    physicalFolder
      .addBinding(debugObj, "iridescence", {
        label: "Iridescence",
        step: 0.01,
        min: 0,
        max: 1,
      })
      .on("change", (data: obj) => setProperty("iridescence", data));

    physicalFolder
      .addBinding(debugObj, "iridescenceIOR", {
        label: "Iridescence IOR",
        step: 0.01,
        min: 0,
        max: 3,
      })
      .on("change", (data: obj) => setProperty("iridescenceIOR", data));

    physicalFolder
      .addBinding(debugObj, "specularIntensity", {
        label: "Specular Intensity",
        step: 0.01,
        min: 0,
        max: 1,
      })
      .on("change", (data: obj) => setProperty("specularIntensity", data));

    physicalFolder
      .addBinding(debugObj, "specularColor", {
        picker: "inline",
        color: { type: "float" },
        label: "Specular Color",
      })
      .on("change", (data: obj) => {
        currentMaterial.specularColor.set(data.value);
        config[meshName].specularColor = debugObj.specularColor;
      });

    const txt = tab.pages[1];
    guiObj.txt = txt;

    const baseMaps = txt.addFolder({
      title: "Basic Maps",
    });

    baseMaps
      .addBinding(mapObj, "map", { label: "Color Map" })
      .on("change", (data: obj) => setMap("map", data));

    guiObj.matcap = baseMaps
      .addBinding(mapObj, "matcap", {
        label: "Matcap Map",
        hidden: currentMaterial.type != "MeshMatcapMaterial",
      })
      .on("change", (data: obj) => setMap("matcap", data));

    baseMaps
      .addBinding(mapObj, "alphaMap", { label: "Alpha Map" })
      .on("change", (data: obj) => setMap("alphaMap", data));

    baseMaps
      .addBinding(mapObj, "normalMap", { label: "Normal Map" })
      .on("change", (data: obj) => setMap("normalMap", data));

    const standardMaps = txt.addFolder({
      expanded: false,
      hidden:
        currentMaterial.type != "MeshStandardMaterial" ||
        currentMaterial.type != "MeshPhysicalMaterial",
      title: "Standard Maps",
    });

    guiObj.sMap = standardMaps;

    standardMaps
      .addBinding(mapObj, "roughnessMap", { label: "Roughness Map" })
      .on("change", (data: obj) => setMap("roughnessMap", data));

    standardMaps
      .addBinding(mapObj, "metalnessMap", { label: "Metalness Map" })
      .on("change", (data: obj) => setMap("metalnessMap", data));

    const emissive = standardMaps.addFolder({
      expanded: false,
      title: "Emissive Map",
    });
    emissive
      .addBinding(mapObj, "emissiveMap", { label: "Emissive Map" })
      .on("change", (data: obj) => setMap("emissiveMap", data));

    emissive
      .addBinding(debugObj, "emissive", {
        picker: "inline",
        color: { type: "float" },
        label: "Emissive Color",
      })
      .on("change", (data: obj) => {
        currentMaterial.emissive.set(data.value);
        config[meshName].emissive = debugObj.emissive;
      });

    emissive
      .addBinding(debugObj, "emissiveIntensity", {
        label: "Emissive Intensity",
        step: 0.01,
      })
      .on("change", (data: obj) => setProperty("emissiveIntensity", data));

    const ao = standardMaps.addFolder({
      expanded: false,
      title: "Ao Map",
    });

    ao.addBinding(mapObj, "aoMap", { label: "Ao Map" }).on(
      "change",
      (data: obj) => setMap("aoMap", data)
    );

    ao.addBinding(debugObj, "aoMapIntensity", {
      label: "Ao Map Intensity",
      step: 0.01,
      min: 0,
      max: 1,
    }).on("change", (data: obj) => setProperty("aoMapIntensity", data));

    const dis = standardMaps.addFolder({
      expanded: false,
      title: "Displacement Map",
    });

    dis
      .addBinding(mapObj, "displacementMap", { label: "Displacement Map" })
      .on("change", (data: obj) => setMap("displacementMap", data));

    dis
      .addBinding(debugObj, "displacementScale", {
        label: "Displacement Scale",
        step: 0.01,
      })
      .on("change", (data: obj) => setProperty("displacementScale", data));

    dis
      .addBinding(debugObj, "displacementBias", {
        label: "Displacement Bias",
        step: 0.01,
      })
      .on("change", (data: obj) => setProperty("displacementBias", data));

    const bmp = standardMaps.addFolder({
      expanded: false,
      title: "Bump Map",
    });

    bmp
      .addBinding(mapObj, "bumpMap", { label: "Bump Map" })
      .on("change", (data: obj) => setMap("bumpMap", data));

    bmp
      .addBinding(debugObj, "bumpScale", {
        label: "Bump Scale",
        step: 0.01,
        min: 0,
        max: 1,
      })
      .on("change", (data: obj) => setProperty("bumpScale", data));

    const lt = standardMaps.addFolder({
      expanded: false,
      title: "Light Map",
    });

    lt.addBinding(mapObj, "lightMap", { label: "Light Map" }).on(
      "change",
      (data: obj) => setMap("lightMap", data)
    );

    dis
      .addBinding(debugObj, "lightMapIntensity", {
        label: "Light Map Intensity",
        step: 0.01,
      })
      .on("change", (data: obj) => setProperty("lightMapIntensity", data));

    const physicalOnlyMaps = txt.addFolder({
      expanded: false,
      hidden: currentMaterial.type != "MeshPhysicalMaterial",
      title: "Physical Material Maps",
    });

    guiObj.pMap = physicalOnlyMaps;

    physicalOnlyMaps
      .addBinding(mapObj, "transmissionMap", { label: "Transmission Map" })
      .on("change", (data: obj) => setMap("transmissionMap", data));

    physicalOnlyMaps
      .addBinding(mapObj, "thicknessMap", { label: "Thickness Map" })
      .on("change", (data: obj) => setMap("thicknessMap", data));

    const clearcoatMaps = physicalOnlyMaps.addFolder({
      expanded: false,
      title: "Clearcoat Maps",
    });
    clearcoatMaps
      .addBinding(mapObj, "clearcoatMap", { label: "Clearcoat Map" })
      .on("change", (data: obj) => setMap("clearcoatMap", data));
    clearcoatMaps
      .addBinding(mapObj, "clearcoatNormalMap", {
        label: "Clearcoat Normal Map",
      })
      .on("change", (data: obj) => setMap("clearcoatNormalMap", data));
    clearcoatMaps
      .addBinding(mapObj, "clearcoatRoughnessMap", {
        label: "Clearcoat Roughness Map",
      })
      .on("change", (data: obj) => setMap("clearcoatRoughnessMap", data));

    const sheenMaps = physicalOnlyMaps.addFolder({
      expanded: false,
      title: "Sheen Maps",
    });
    sheenMaps
      .addBinding(debugObj, "sheen", {
        label: "Sheen",
        step: 0.01,
        min: 0,
        max: 1,
      })
      .on("change", (data: obj) => setProperty("sheen", data));

    sheenMaps
      .addBinding(debugObj, "sheenRoughness", {
        label: "Sheen Roughness",
        step: 0.01,
        min: 0,
        max: 1,
      })
      .on("change", (data: obj) => setProperty("sheenRoughness", data));

    sheenMaps
      .addBinding(debugObj, "sheenColor", {
        picker: "inline",
        color: { type: "float" },
        view: "color",
        label: "Sheen Color",
      })
      .on("change", (data: obj) => {
        currentMaterial.sheenColor.set(data.value);
        config[meshName].sheenColor = debugObj.sheenColor;
      });
    sheenMaps
      .addBinding(mapObj, "sheenColorMap", { label: "Sheen Color Map" })
      .on("change", (data: obj) => setMap("sheenColorMap", data));
    sheenMaps
      .addBinding(mapObj, "sheenRoughnessMap", { label: "Sheen Roughness Map" })
      .on("change", (data: obj) => setMap("sheenRoughnessMap", data));

    const ans = physicalOnlyMaps.addFolder({
      expanded: false,
      title: "Anisotropy Maps",
    });

    ans
      .addBinding(debugObj, "anisotropy", {
        label: "Anisotropy",
      })
      .on("change", (data: obj) => setProperty("anisotropy", data));

    ans
      .addBinding(mapObj, "anisotropyMap", { label: "Anisotropy Map" })
      .on("change", (data: obj) => setMap("anisotropyMap", data));

    ans
      .addBinding(debugObj, "anisotropyRotation", {
        label: "Anisotropy Rotation",
      })
      .on("change", (data: obj) => setProperty("anisotropyRotation", data));

    const ir = physicalOnlyMaps.addFolder({
      expanded: false,
      title: "Iridescence Map",
    });

    ir.addBinding(mapObj, "iridescenceMap", { label: "Iridescence Map" }).on(
      "change",
      (data: obj) => setMap("iridescenceMap", data)
    );
    ir.addBinding(mapObj, "iridescenceThicknessMap", {
      label: "Iridescence Thickness Map",
    }).on("change", (data: obj) => setMap("iridescenceThicknessMap", data));

    const sp = physicalOnlyMaps.addFolder({
      expanded: false,
      title: "Specular Map",
    });

    sp.addBinding(mapObj, "specularColorMap", {
      label: "Specular Color Map",
    }).on("change", (data: obj) => setMap("specularColorMap", data));

    sp.addBinding(mapObj, "specularIntensityMap", {
      label: "Specular Intensity Map",
    }).on("change", (data: obj) => setMap("specularIntensityMap", data));

    updateMaterialVar(meshes[meshName].material);
  }

  function copyMaps(config: obj, material: obj) {
    Object.keys(config)
      .filter((key) => key.startsWith("holder_"))
      .forEach((key) => {
        const mapKey = key.slice("holder_".length);
        mapKey in material && setMap(mapKey, { value: config[key] }, material);
      });
  }

  function switchMaterial(meshName: string, value: string) {
    const mesh = meshes[meshName];
    const originalMaterial = materials[meshName];

    function copyMaterialProperties(
      original: THREE.Material,
      material: THREE.Material
    ) {
      for (const key of Object.keys(original))
        if (
          key in material &&
          key != "type" &&
          key != "defines" &&
          key != "isMeshStandardMaterial" &&
          key != "uuid"
        )
          (material as any)[key] = (original as any)[key];
    }

    function setMaterial(material: THREE.Material) {
      mesh.material = material;
      copyMaterialProperties(originalMaterial, material);
    }

    switch (value) {
      case "MeshBasicMaterial":
        const basicMaterial = new THREE.MeshBasicMaterial();
        setMaterial(basicMaterial);
        break;
      case "MeshMatcapMaterial":
        const matcapMaterial = new THREE.MeshMatcapMaterial();
        setMaterial(matcapMaterial);
        break;
      case "MeshStandardMaterial":
        const standardMaterial = new THREE.MeshStandardMaterial();
        setMaterial(standardMaterial);
        break;
      case "MeshPhysicalMaterial":
        const physicalMaterial = new THREE.MeshPhysicalMaterial();
        setMaterial(physicalMaterial);
        break;
      case "MeshNormalMaterial":
        mesh.material = new THREE.MeshNormalMaterial();
        break;
      default:
        mesh.material = originalMaterial;
        break;
    }
  }

  function switchAnUpdateMaterial(meshName: string, value: string) {
    switchMaterial(meshName, value);
    config[meshName].material = value;
    updateMaterialVar(meshes[meshName].material);
  }

  function updateMaterialVar(mat: THREE.Material) {
    currentMaterial = mat;
    deepMerge(debugObj, currentMaterial);
    guiObj.phy.hidden = true;
    guiObj.std.hidden = true;
    guiObj.wireframe.hidden = false;
    guiObj.flat.hidden = false;
    guiObj.txt.disabled = false;

    guiObj.matcap.hidden = true;
    guiObj.sMap.hidden = true;
    guiObj.pMap.hidden = true;

    switch (currentMaterial.type) {
      case "MeshBasicMaterial":
        guiObj.flat.hidden = true;
        break;
      case "MeshMatcapMaterial":
        guiObj.wireframe.hidden = true;
        guiObj.matcap.hidden = false;

        break;
      case "MeshStandardMaterial":
        guiObj.std.hidden = false;
        guiObj.sMap.hidden = false;

        break;
      case "MeshPhysicalMaterial":
        guiObj.phy.hidden = false;
        guiObj.std.hidden = false;
        guiObj.sMap.hidden = false;
        guiObj.pMap.hidden = false;
        break;
      case "MeshNormalMaterial":
        guiObj.txt.disabled = true;
        break;
    }

    gui?.refresh();
  }

  function setProperty(value: string, data: obj) {
    config[meshName][value] = currentMaterial[value] = data.value;
  }

  function setMap(value: string, data: obj, materialCurrent?: obj) {
    const isMapConfig = !materialCurrent;
    !materialCurrent && (materialCurrent = currentMaterial);

    if (data.value && data.value.length > 0) {
      if (Object.keys(preloadedTextures).includes(data.value)) {
        materialCurrent[value] = preloadedTextures[data.value];
        preloadedTextures[data.value].anisotropy = attributes.renderer.capabilities.getMaxAnisotropy();

        materialCurrent.needsUpdate = true;
      } else {
        imageLoader.load(data.value, function (texture) {
          materialCurrent[value] = texture;
          texture.minFilter = THREE.LinearMipmapLinearFilter;
          texture.magFilter = THREE.LinearFilter;

          texture.generateMipmaps = true;

          texture.colorSpace = THREE.SRGBColorSpace;

          texture.needsUpdate = true;
          materialCurrent.needsUpdate = true;
        });
      }
      if (isMapConfig) config[meshName]["holder_" + value] = data.value;
    } else {
      materialCurrent[value] = null;
      materialCurrent.needsUpdate = true;
      config[meshName][value] = null;
    }
  }

  return Object.entries(meshes).reduce((acc, [_, mesh]) => {
    acc[mesh.name] = mesh.material;
    return acc;
  }, {} as Record<string, string>);
}

class ScrollPos {
  dampen: number;
  speed: number;
  touchSpeed: number;
  scrollPos: number;
  acceleration: number;
  maxAcceleration: number;
  maxSpeed: number;
  velocity: number;
  velocityThreshold: number;
  snapToTarget: boolean;
  mouseDown: boolean;
  lastDelta: number;
  Delta: number | undefined;
  constructor() {
    this.acceleration = 0;
    this.maxAcceleration = 5;
    this.maxSpeed = 20;
    this.velocity = 0;
    this.dampen = 0.97;
    this.speed = 8;
    this.touchSpeed = 8;
    this.scrollPos = 0;
    this.velocityThreshold = 1;
    this.snapToTarget = false;
    this.mouseDown = false;
    this.lastDelta = 0;

    document.addEventListener("touchstart", (e) => e, {
      passive: false,
    });

    window.addEventListener("touchend", () => (this.Delta = 0));

    window.addEventListener("touchmove", (e) => {
      // e.preventDefault();
      let delta = this.lastDelta - e.targetTouches[0].clientY;
      this.accelerate(Math.sign(delta) * this.touchSpeed);
      this.lastDelta = e.targetTouches[0].clientY;
    });

    window.addEventListener("wheel", (e) => {
      this.accelerate(Math.sign(e.deltaY) * this.speed);
    });

    window.addEventListener("mousemove", (e) => {
      if (this.mouseDown) {
        let delta = this.lastDelta - e.clientY;
        this.accelerate(Math.sign(delta) * this.touchSpeed * 0.4);
        this.lastDelta = e.clientY;
      }
    });

    window.addEventListener("mouseup", () => {
      this.lastDelta = 0;
      this.mouseDown = false;
    });
  }
  accelerate(amount: number) {
    if (this.acceleration < this.maxAcceleration) {
      this.acceleration += amount;
    }
  }
  update() {
    this.velocity += this.acceleration;
    if (Math.abs(this.velocity) > this.velocityThreshold) {
      this.velocity *= this.dampen;
      this.scrollPos += this.velocity;
      this.scrollPos = this.scrollPos >= 0 ? this.scrollPos : 0; // added by ankur
    } else {
      this.velocity = 0;
    }
    if (Math.abs(this.velocity) > this.maxSpeed) {
      this.velocity = Math.sign(this.velocity) * this.maxSpeed;
    }
    this.acceleration = 0;
  }
  snap(
    snapTarget: number,
    dampenThreshold = 100,
    velocityThresholdOffset = 1.5
  ) {
    if (Math.abs(snapTarget - this.scrollPos) < dampenThreshold) {
      this.velocity *= this.dampen;
    }
    if (
      Math.abs(this.velocity) <
      this.velocityThreshold + velocityThresholdOffset
    ) {
      this.scrollPos += (snapTarget - this.scrollPos) * 0.1;
    }
  }
  project(steps: number = 1) {
    if (steps === 1) return this.scrollPos + this.velocity * this.dampen;
    var scrollPos = this.scrollPos;
    var velocity = this.velocity;

    for (var i = 0; i < steps; i++) {
      velocity *= this.dampen;
      scrollPos += velocity;
    }
    return scrollPos;
  }
}
