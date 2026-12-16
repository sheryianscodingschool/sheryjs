// Ripple effect uniforms
uniform float uRippleStrength;
uniform float uRippleFrequency;
uniform float uRippleSpeed;

void rippleEffect(inout vec2 uv) {
    vec2 mouseUV = uMouse.xy;
    
    vec2 diff = vUv - mouseUV;
    float dist = length(diff);
    float ripple = sin(uRippleFrequency * dist - uTime * uRippleSpeed);
    float effect = uRippleStrength * ripple / (1.0 + 10.0 * dist * dist);

    vec2 rippleOffset = normalize(diff) * effect;
    uv += rippleOffset;
}

void effectModifier(inout vec2 uv, inout vec2 uvNext) {
    rippleEffect(uv);
    rippleEffect(uvNext);
}