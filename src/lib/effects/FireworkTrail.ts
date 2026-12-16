import * as THREE from "three";
import gsap from "gsap";
import { FireworkTrailParams, MouseState } from "../types";
import { createElem } from "../Utils";

const DEFAULT_TEXTURES = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `https://ik.imagekit.io/technoaayush/particles/${i}.jpg`);

const vertexShader = /* glsl */ `
uniform float uSize;
uniform float uProgress;
uniform vec2 uResolution;
attribute float aSize;
attribute float aTimeMultiplier;
varying float vProgress;

float remap(float v, float a, float b, float c, float d) {
    return clamp(c + (v - a) * (d - c) / (b - a), 0.0, 1.0);
}

void main() {
    vProgress = uProgress * aTimeMultiplier;
    vec3 p = position;
    // burst out fast, then fall
    p *= 1.0 - pow(1.0 - remap(vProgress, 0.0, 0.1, 0.0, 1.0), 3.0);
    p.y -= (1.0 - pow(1.0 - remap(vProgress, 0.1, 1.0, 0.0, 1.0), 3.0)) * 0.2;
    vec4 view = viewMatrix * modelMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;

    float grow = min(remap(vProgress, 0.0, 0.125, 0.0, 1.0), remap(vProgress, 0.125, 1.0, 1.0, 0.0));
    float twinkle = 1.0 - sin(vProgress * 30.0) * 0.5 + 0.5 * remap(vProgress, 0.2, 0.8, 0.0, 1.0);
    gl_PointSize = uSize * uResolution.y * aSize * grow * twinkle / -view.z;
}`;

const fragmentShader = /* glsl */ `
uniform vec3 uColor;
uniform sampler2D uTexture;
varying float vProgress;

void main() {
    float alpha = mix(texture2D(uTexture, gl_PointCoord).r, 0.0, vProgress);
    gl_FragColor = vec4(uColor, alpha);
}`;

const rand = ([min, max]: [number, number]) => min + Math.random() * (max - min);

export default class FireworkTrail {
    private scene = new THREE.Scene();
    private camera: THREE.PerspectiveCamera;
    private renderer: THREE.WebGLRenderer;
    private container: HTMLElement;
    private textures: THREE.Texture[];
    private resolution = new THREE.Vector2();
    private raycaster = new THREE.Raycaster();
    private ndc = new THREE.Vector2();
    private lastSpawn = { x: -1e4, y: -1e4 };
    private live = new Set<THREE.Points>();
    private opts: Required<FireworkTrailParams>;

    constructor(opts: FireworkTrailParams = {}, private mouse: MouseState) {
        this.opts = {
            textureUrls: opts.textureUrls ?? DEFAULT_TEXTURES,
            particles: opts.particles ?? [15, 25],
            size: opts.size ?? [0.1, 0.15],
            radius: opts.radius ?? [0.2, 0.3],
            click: opts.click ?? true,
            mousemove: opts.mousemove ?? true,
        };

        this.camera = new THREE.PerspectiveCamera(25, innerWidth / innerHeight, 0.1, 50);
        this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "low-power" });
        this.renderer.setPixelRatio(1);
        this.container = createElem("____canvas_container ____fireworkTrail", document.body);
        this.container.appendChild(this.renderer.domElement);

        const loader = new THREE.TextureLoader();
        this.textures = this.opts.textureUrls.map((url) => loader.load(url));

        this.resize();
        window.addEventListener("pointermove", this.onMove, { passive: true });
        if (this.opts.click) window.addEventListener("click", this.onClick);
    }

    private onMove = (e: PointerEvent) => {
        if (!this.opts.mousemove) return;
        // spawn by distance travelled, not per event, so fast mice don't flood the GPU
        const dx = e.clientX - this.lastSpawn.x, dy = e.clientY - this.lastSpawn.y;
        if (dx * dx + dy * dy < 40 * 40) return;
        this.lastSpawn = { x: e.clientX, y: e.clientY };
        this.spawn(e.clientX, e.clientY);
    };

    private onClick = (e: MouseEvent) => this.spawn(e.clientX, e.clientY);

    private spawn(x: number, y: number) {
        this.ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
        this.raycaster.setFromCamera(this.ndc, this.camera);
        const position = this.raycaster.ray.at(10, new THREE.Vector3());

        const count = Math.round(rand(this.opts.particles));
        const radius = rand(this.opts.radius as [number, number]);
        const positions = new Float32Array(count * 3);
        const sizes = new Float32Array(count);
        const times = new Float32Array(count);
        const v = new THREE.Vector3();
        for (let i = 0; i < count; i++) {
            v.setFromSpherical(new THREE.Spherical(radius * 0.75 + Math.random() * 0.25, Math.acos(1 - 2 * Math.random()), Math.PI * 2 * Math.random()));
            positions.set([v.x, v.y, v.z], i * 3);
            sizes[i] = Math.random();
            times[i] = 1 + Math.random();
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1));
        geometry.setAttribute("aTimeMultiplier", new THREE.Float32BufferAttribute(times, 1));

        const material = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: {
                uColor: { value: new THREE.Color().setHSL(Math.random(), 1, 0.7) },
                uSize: { value: rand(this.opts.size) },
                uTexture: { value: this.textures[Math.floor(Math.random() * this.textures.length)] },
                uResolution: { value: this.resolution },
                uProgress: { value: 0 },
            },
        });

        const points = new THREE.Points(geometry, material);
        points.position.copy(position);
        this.scene.add(points);
        this.live.add(points);

        gsap.to(material.uniforms.uProgress, {
            value: 1,
            duration: 3,
            ease: "linear",
            onComplete: () => this.removePoints(points),
        });
    }

    private removePoints(points: THREE.Points) {
        this.scene.remove(points);
        points.geometry.dispose();
        (points.material as THREE.Material).dispose();
        this.live.delete(points);
    }

    public resize = () => {
        this.resolution.set(innerWidth, innerHeight);
        this.camera.aspect = innerWidth / innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(innerWidth, innerHeight);
    };

    private dirty = false;

    public update = () => {
        if (this.live.size) {
            this.renderer.render(this.scene, this.camera);
            this.dirty = true;
        } else if (this.dirty) {
            this.renderer.clear();
            this.dirty = false;
        }
    };

    public destroy() {
        window.removeEventListener("pointermove", this.onMove);
        window.removeEventListener("click", this.onClick);
        for (const p of [...this.live]) {
            gsap.killTweensOf((p.material as THREE.ShaderMaterial).uniforms.uProgress);
            this.removePoints(p);
        }
        this.textures.forEach((t) => t.dispose());
        this.renderer.dispose();
        this.container.remove();
    }
}
