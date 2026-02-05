precision mediump float;

varying vec2 vUv;
varying vec2 vUvNext;

#import <effect>

void main() {
    vUv = uv;
    vUvNext = uv;

    effectModifier(vUv, vUvNext);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}


