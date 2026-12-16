precision mediump float;

varying vec2 vUv;
varying vec2 vUvNext;
uniform float uTexAspect, uMeshAspect, uIntercept, uTime;
uniform vec3 uMouse; // x,y = local UV (0..1), z = isDown (0/1)
uniform bool uIsSelected;

#import <effect>

void main() {
    vUv = uv;
    vUvNext = uv;
    vec3 pos = position;      

    effectModifier(vUv, vUvNext, pos);    

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}




