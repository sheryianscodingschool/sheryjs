precision mediump float;
varying vec2 vUv;
varying vec2 vUvNext;
varying float vElevation;

uniform sampler2D uTexture;
uniform float uTexAspect, uMeshAspect, uIntercept;

uniform vec3 uMouse; // x,y = local UV (0..1), z = isDown (0/1)

uniform bool uIsSelected;

float safeTexAspect() {
    return max(0.0001, uTexAspect);
}

float safeMeshAspect() {
    return max(0.0001, uMeshAspect);
}

#ifdef USE_MULTIPLE_TEXTURES
uniform sampler2D uPrevTexture;
uniform sampler2D uNextTexture;
uniform float uNextTexAspect;
uniform float uSlideProgress;
#endif

uniform float uTime;

#include <effect_common>

// Use three.js ShaderChunk includes to bring in feature code.
#include <scale_mode_vars>
#include <shape_modifier_vars>
#include <image_masker_vars>

#ifdef USE_MULTIPLE_TEXTURES
#include <snoise_3d>
#include <gooey_effect_vars>
#endif

// An effect defines effectModifier(inout vec2 uv, inout vec2 uvNext) to move UVs,
// and may also `#define EFFECT_COLOR` and define effectColor(inout vec4 color, vec2 uv)
// to change the sampled colour.
#import <effect>

void main() {
    vec2 uv = vUv;
    vec2 uvNext = vUvNext;

    #include <scale_mode_pre>
    #include <image_masker>

    effectModifier(uv, uvNext);

    vec4 color = texture2D(uTexture, uv);

    #ifdef EFFECT_COLOR
    effectColor(color, uv);
    #endif

    gl_FragColor = color;

    #include <scale_mode>
    #include <shape_modifier>

    #ifdef USE_MULTIPLE_TEXTURES
    #include <gooey_effect>
    #endif
}
