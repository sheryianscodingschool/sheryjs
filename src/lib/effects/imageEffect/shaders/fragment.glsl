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
#endif

uniform float uTime;

// Use three.js ShaderChunk includes to bring in feature code.
#include <scale_mode_vars>
#include <shape_modifier_vars>
#include <image_masker_vars>

void rippleEffect(inout vec2 uv) {
    // Example effect: simple mouse ripple
    vec2 mouseUV = uMouse.xy;
    float isDown = uMouse.z;

    vec2 diff = uv - mouseUV;
    float dist = length(diff);
    float ripple = sin(10.0 * dist - uTime * 5.0);
    float effect = 0.03 * ripple / (1.0 + 10.0 * dist * dist);

    vec2 rippleEffect = normalize(diff) * effect;
    uv += rippleEffect;

    // uv = mix(uv, uv + rippleEffect, clamp(uIntercept, 0.0, 1.0));
}


void main() {
    vec2 uv = vUv;
    #include <scale_mode_pre>
    #include <image_masker>

    rippleEffect(uv);

    vec4 color = texture2D(uTexture, uv);
    gl_FragColor = color;

    #include <scale_mode>
    #include <shape_modifier>

    // three.js tone mapping and color space correction
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}