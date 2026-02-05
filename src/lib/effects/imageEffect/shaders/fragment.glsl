precision mediump float;
varying vec2 vUv;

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
#endif

uniform float uTime;

// Use three.js ShaderChunk includes to bring in feature code.
#include <scale_mode_vars>
#include <shape_modifier_vars>
#include <image_masker_vars>

#ifdef USE_GOOEY
#include <snoise_3d>
#include <gooey_effect_vars>
#endif

#import <effect>

void main() {
    vec2 uv = vUv;
    vec2 uvNext = vUv;
    
    #include <scale_mode_pre>
    #include <image_masker>

    effectModifier(uv, uvNext);

    vec4 color = texture2D(uTexture, uv);
    gl_FragColor = color;

    #include <scale_mode>
    #include <shape_modifier>
    
    #ifdef USE_GOOEY
    #include <gooey_effect>
    #endif
    

    // three.js tone mapping and color space correction
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}