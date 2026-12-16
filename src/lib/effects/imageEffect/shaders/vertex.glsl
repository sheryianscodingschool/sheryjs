precision mediump float;

varying vec2 vUv;
varying vec2 vUvNext;
// Height of the surface after the vertex effect, in units of the element's height.
varying float vElevation;

uniform float uTexAspect, uMeshAspect, uIntercept, uTime;
uniform vec3 uMouse; // x,y = local UV (0..1), z = isDown (0/1)
uniform bool uIsSelected;
// How much elevation pushes vertices toward the viewer (fake perspective).
uniform float uDepth;

#include <effect_common>

#import <effect>

void main() {
    vUv = uv;
    vUvNext = uv;
    vec3 pos = position;

    effectModifier(vUv, vUvNext, pos);

    // The plane is flat in world space (scene-bridge-3d sets scale.z to 0) and the
    // camera is nearly orthographic, so real depth would be invisible. Turn the
    // effect's elevation into a perspective-like scale around the element centre.
    vElevation = pos.z;
    pos.xy *= 1.0 + pos.z * uDepth;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos.xy, 0.0, 1.0);
}
