// Ripple: rings spreading out from the pointer.
uniform float uRippleStrength;
uniform float uRippleFrequency;
uniform float uRippleSpeed;

void rippleEffect(inout vec2 uv) {
    vec2 diff = vUv - uMouse.xy;
    float dist = length(diff);
    float ripple = sin(uRippleFrequency * dist - uTime * uRippleSpeed);
    float strength = uRippleStrength * ripple / (1.0 + 10.0 * dist * dist);
    uv += normalize(diff + 1e-5) * strength * effectAmount();
}

void effectModifier(inout vec2 uv, inout vec2 uvNext) {
    rippleEffect(uv);
    rippleEffect(uvNext);
}
