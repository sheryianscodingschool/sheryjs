import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createElem } from '../Utils';
import Scene from 'scene-bridge-3d';
import { ShaderMouse } from 'shader-mouse';
import { MouseState } from '../types';

export class ThreeHelper {
    private _renderer?: THREE.WebGLRenderer;
    private _camera?: THREE.PerspectiveCamera;
    private _raycaster?: THREE.Raycaster;
    private _scene?: Scene;
    private _pointer?: ShaderMouse;
    private _canvas?: HTMLCanvasElement;
    private _textureLoader?: THREE.TextureLoader;
    private _gltfLoader?: GLTFLoader;
    private _clock?: THREE.Clock;

    private width = window.innerWidth;
    private height = window.innerHeight;
    private containerId = '____canvas_container';
    private mouseVec = new THREE.Vector2();

    constructor(private mouse: MouseState) { }

    public create() {
        if (this._renderer) return;

        // Initialize renderer
        this._renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        // Clamp devicePixelRatio to avoid excessive GPU load on high-DPR displays
        this._renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        // Note: keep output encoding untouched to avoid type mismatches with @types/three
        this._renderer.setSize(this.width, this.height);
        this._renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this._renderer.toneMappingExposure = 1;
        this._renderer.outputColorSpace = THREE.SRGBColorSpace;

        // Initialize loaders
        this._textureLoader = new THREE.TextureLoader();
        // Default to anonymous CORS for textures loaded from remote origins.
        // Some environments expose setCrossOrigin; set both if available.
        // Try to set crossOrigin when supported; let failures surface
        (this._textureLoader ).setCrossOrigin?.('anonymous');
        (this._textureLoader ).crossOrigin = 'anonymous';
        this._gltfLoader = new GLTFLoader();
        // Initialize clock for delta-time
        this._clock = new THREE.Clock();

        // Attach to DOM
        const container = createElem(this.containerId, document.body);
        container.appendChild(this._renderer.domElement);
        this._canvas = this._renderer.domElement;

        // Set up camera
        this._camera = new THREE.PerspectiveCamera(1, this.width / this.height, 0.1, 1000);
        this._camera.position.z = 1;

        // Create scene and raycaster
        // Rects are measured against the canvas, so a scrolled or offset container still lines up
        this._scene = new Scene(this._camera, { container: this._canvas });
        // Pointer → mesh UV for every image plane; stepped by our own loop
        this._pointer = new ShaderMouse({ camera: this._camera, domElement: this._canvas, autoUpdate: false });
        this._raycaster = new THREE.Raycaster();
        this._raycaster.params.Mesh = { threshold: 0.001 };
    }

    public resize = () => {
        if (!this._renderer || !this._camera) return;

        const w = window.innerWidth;
        const h = window.innerHeight;
        if (w === this.width && h === this.height) return;

        this.width = w;
        this.height = h;

        this._renderer.setSize(w, h);
        this._camera.aspect = w / h;
        this._camera.updateProjectionMatrix();
    };


    public update = (dt?: number) => {
        if (!this._renderer || !this._scene || !this._camera || !this._raycaster) return;
        this.mouseVec.set(this.mouse.normalPointer.x, this.mouse.normalPointer.y);
        // Prefer Three.Clock delta if available to ensure consistent timing
        const delta = this._clock ? this._clock.getDelta() : dt;
        this.scene.update(delta);
        // After the scene has synced mesh transforms to the DOM, so the ray hits where the image is
        this._pointer?.update(delta);

        this._raycaster.setFromCamera(this.mouseVec, this._camera);

        this._renderer.render(this._scene, this._camera);
    };

    public add(obj: THREE.Object3D) {
        this._scene?.add(obj);
    }

    public remove(obj: THREE.Object3D) {
        this._scene?.remove(obj);
    }

    // Expose getters with error checks
    get scene(): Scene {
        if (!this._scene) throw new Error('Call create() before accessing scene');
        return this._scene;
    }

    /** Pointer tracking in mesh UV space (shader-mouse). */
    get pointer(): ShaderMouse {
        if (!this._pointer) throw new Error('Call create() before accessing pointer');
        return this._pointer;
    }

    get camera(): THREE.PerspectiveCamera {
        if (!this._camera) throw new Error('Call create() before accessing camera');
        return this._camera;
    }

    get renderer(): THREE.WebGLRenderer {
        if (!this._renderer) throw new Error('Call create() before accessing renderer');
        return this._renderer;
    }

    get raycaster(): THREE.Raycaster {
        if (!this._raycaster) throw new Error('Call create() before accessing raycaster');
        return this._raycaster;
    }

    get canvas(): HTMLCanvasElement {
        if (!this._canvas) throw new Error('Call create() before accessing canvas');
        return this._canvas;
    }

    get textureLoader(): THREE.TextureLoader {
        if (!this._textureLoader) throw new Error('Call create() before accessing textureLoader');
        return this._textureLoader;
    }

    get gltfLoader(): GLTFLoader {
        if (!this._gltfLoader) throw new Error('Call create() before accessing gltfLoader');
        return this._gltfLoader;
    }

    public get mouseState() {
        return this.mouse;
    }

    public isReady() {
        return !!this._renderer;
    }
}
