// Wave (v1 style 3): two crossing sine waves lift the surface.
uniform float uWaveFrequencyX;
uniform float uWaveFrequencyY;
uniform float uWaveAmplitude;
uniform float uWaveSpeed;

void effectModifier(inout vec2 uv, inout vec2 uvNext, inout vec3 pos) {
    float t = uTime * uWaveSpeed;
    float e = sin(pos.x * uWaveFrequencyX - t) + sin(pos.y * uWaveFrequencyY - t);
    pos.z += e * uWaveAmplitude * effectAmount();
}
