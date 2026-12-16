// Perlin (v1 style 6): breathing noise distortion.
#include <snoise_3d>
uniform float uPerlinDetail;
uniform float uPerlinDistortion;
uniform float uPerlinScale;
uniform float uPerlinSpeed;

void effectModifier(inout vec2 uv, inout vec2 uvNext) {
    float k = uPerlinScale * (uPerlinDetail / 100.0) * uPerlinSpeed;
    float x = (uv.x - 0.5) * k * sin(uTime);
    float y = (uv.y - 0.5) * k * cos(uTime);
    float d = snoise(vec3(x, y, 0.0)) * (uPerlinDistortion / 100.0) * effectAmount();
    uv += d;
    uvNext += d;
}
