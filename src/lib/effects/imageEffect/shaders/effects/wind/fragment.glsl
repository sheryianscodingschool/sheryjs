// Wind colour depth: raised areas catch the light.
#define EFFECT_COLOR
uniform bool uWindColor;
uniform float uWindColorDepth;

void effectModifier(inout vec2 uv, inout vec2 uvNext) {}

void effectColor(inout vec4 color, vec2 uv) {
    if (uWindColor) color.rgb = mix(color.rgb, vec3(1.0), clamp(vElevation * uWindColorDepth * 5.0, 0.0, 1.0));
}
