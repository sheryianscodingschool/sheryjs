precision mediump float;
varying vec2 vUv;

// Main texture for the current item. For simple images this is enough.
uniform sampler2D uTexture;
uniform float uTexAspect;
uniform float uMeshAspect;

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

void tempEffect(inout vec2 uv) {
    float wave = sin(uv.y * 2.0 + uTime * 2.0) * 0.03;
    uv = uv + vec2(wave, 0.0);
}

void main() {
    vec2 uv = vUv;
    #include <scale_mode pre>

    tempEffect(uv );

    vec4 color = texture2D(uTexture, uv);
    gl_FragColor = color*.4;

    #include <scale_mode>
    #include <shape_modifier>
}