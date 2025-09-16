import resolve from '@rollup/plugin-node-resolve'
import { terser } from 'rollup-plugin-terser'

export default {
    input: 'dist/index.mjs',
    output: {
        file: 'dist/Shery.js',
        format: 'umd',
        name: 'Shery',
        globals: {
            three: 'THREE',
            gsap: 'gsap',
            sceneBridge3d: 'Scene',
            tweakpane: 'tweakpane',
            "@0b5vr/tweakpane-plugin-rotation": "TweakRotation",
            "@kitschpatrol/tweakpane-image-plugin": "ImagePlugin",
            "@tweakpane/plugin-essentials": "EssentialsPlugin"
        }
    },
    external: [
        'gsap',
        'three',
        'tweakpane',
        'scene-bridge-3d',
        '@0b5vr/tweakpane-plugin-rotation',
        '@kitschpatrol/tweakpane-image-plugin',
        '@tweakpane/plugin-essentials'
    ],
    plugins: [resolve(), terser()]
}