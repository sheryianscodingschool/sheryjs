// Flag: waves travel from the pinned left edge to the free right edge.
uniform float uFlagAmplitude;
uniform float uFlagFrequency;
uniform float uFlagSpeed;

void effectModifier(inout vec2 uv, inout vec2 uvNext, inout vec3 pos) {
    float wave = sin(uv.x * uFlagFrequency * 3.14159 - uTime * uFlagSpeed);
    float free = uv.x; // 0 at the pole, 1 at the free edge
    float amount = uFlagAmplitude * free * effectAmount();
    pos.y += wave * amount * 0.15;
    pos.z += wave * amount;
}
