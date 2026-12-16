// Liquid (v1 style 1): slow flowing noise refraction.
#include <snoise_3d>
uniform float uLiquidSpeed;
uniform float uLiquidWobble;

vec2 liquidOffset() {
    vec3 v = vec3(vUv.x + uTime * uLiquidSpeed / 10.0, vUv.y, uTime);
    vec2 surface = vec2(snoise(v) * 0.08, snoise(v) * 0.01) * effectAmount();
    return refract(vec2(0.0), surface, uLiquidWobble);
}

void effectModifier(inout vec2 uv, inout vec2 uvNext) {
    vec2 off = liquidOffset();
    // zoom in slightly so the displaced edges stay inside the image
    uv = (uv - 0.5) / 1.1 + 0.5 + off;
    uvNext = (uvNext - 0.5) / 1.1 + 0.5 + off;
}
