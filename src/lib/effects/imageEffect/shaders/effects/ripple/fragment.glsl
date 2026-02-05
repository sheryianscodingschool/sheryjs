void rippleEffect(inout vec2 uv) {
    // Example effect: simple mouse ripple
    vec2 mouseUV = uMouse.xy;
    float isDown = uMouse.z;

    vec2 diff = vUv - mouseUV;
    float dist = length(diff);
    float ripple = sin(10.0 * dist - uTime * 5.0);
    float effect = 0.03 * ripple / (1.0 + 10.0 * dist * dist);

    vec2 rippleEffect = normalize(diff) * effect;
    uv += rippleEffect;

    // uv = mix(uv, uv + rippleEffect, clamp(uIntercept, 0.0, 1.0));
}


void effectModifier(inout vec2 uv, inout vec2 uvNext) {
    rippleEffect(uv);
    rippleEffect(uvNext);
}