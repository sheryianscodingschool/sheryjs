// Wind (v1 style 4): noise gusts sweep across the surface.
#include <snoise_3d>
uniform float uWindFrequency;
uniform float uWindAmplitude;
uniform float uWindSpeed;

void effectModifier(inout vec2 uv, inout vec2 uvNext, inout vec3 pos) {
    vec3 p = vec3(pos.x * uWindFrequency + uTime * uWindSpeed, pos.y, 0.0);
    pos.z += snoise(p) * (uWindAmplitude / 20.0) * effectAmount();
}
