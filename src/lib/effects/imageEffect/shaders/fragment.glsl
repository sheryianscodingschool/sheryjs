precision mediump float;
varying vec2 vUv;

// Main texture for the current item. For simple images this is enough.
uniform sampler2D uTexture;

#ifdef USE_MULTIPLE_TEXTURES
uniform sampler2D uPrevTexture;
uniform sampler2D uNextTexture;
#endif

uniform float uTime;

// Use three.js ShaderChunk includes to bring in feature code.
#include <scale_mode_vars>

void main() {
    vec2 uv = vUv;

    #include <scale_mode>
    vec4 color = texture2D(uTexture, uv);
    // Add a red border of 0.02 width
    float borderWidth = 0.02;
    float edgeX = step(borderWidth, vUv.x) * step(vUv.x, 1.0 - borderWidth);
    float edgeY = step(borderWidth, vUv.y) * step(vUv.y, 1.0 - borderWidth);
    float isBorder = 1.0 - (edgeX * edgeY);
    vec4 borderColor = vec4(1.0, 0.0, 0.0, color.a); // Red border
    gl_FragColor = mix(borderColor, color, edgeX * edgeY);

}