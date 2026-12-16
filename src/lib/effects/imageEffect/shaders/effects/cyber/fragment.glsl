#define EFFECT_COLOR
uniform vec3 uCyberColor;
uniform bool uCyberInvert;
uniform int uCyberBlender; // 0 = colour, 1 = UV gradient
varying float vCyber;

void effectModifier(inout vec2 uv, inout vec2 uvNext) {}

void effectColor(inout vec4 color, vec2 uv) {
    vec3 col = uCyberBlender == 1
        ? vec3(uv - 0.5, distance(sin(uTime / 10.0), cos(uTime / 10.0)))
        : uCyberColor;
    color.rgb = uCyberInvert ? mix(color.rgb, col, vCyber) : mix(col, color.rgb, vCyber);
}
