// Wobble (v1 style 5): noise refraction that drifts with the pointer.
#include <snoise_3d>
uniform float uWobbleSpeed;
uniform float uWobbleAmount;

void effectModifier(inout vec2 uv, inout vec2 uvNext) {
    float t = uTime * uWobbleSpeed;
    vec2 m = (uMouse.xy - 0.5) * 2.0;
    vec2 base = (uv - 0.5) / 1.1 + 0.5;
    float n = snoise(vec3(base - m / 14.0 + 0.2 * t, 1.0)) * 0.08;
    vec2 off = refract(vec2(0.0), vec2(n) * effectAmount(), uWobbleAmount);
    uv = base + off;
    uvNext = (uvNext - 0.5) / 1.1 + 0.5 + off;
}
