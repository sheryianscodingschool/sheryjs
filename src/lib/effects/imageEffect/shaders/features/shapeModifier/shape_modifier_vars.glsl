// shape_modifier_vars.glsl

uniform float uShapeRadius;
uniform float uShapeEdgeSoftness;
uniform vec2 uShapePosition;
uniform vec2 uShapeScale;
uniform bool uIgnoreShapeAspect;
uniform bool uSquareShape;

// compute alpha for a rounded box shape and return multiplier [0..1]
void computeShapeMask(vec2 uv) {
    float aspect = safeMeshAspect();
    float shapeRadius = (uShapeRadius / (aspect < 1.0 ? 1.0 : aspect)) * uShapeScale.x;
    vec2 shapeScale = uShapeScale / 2.0;
    vec2 shapePosition = uShapePosition * 0.67;
    shapeRadius = shapeRadius / (uSquareShape ? 2.0 * aspect : 2.0);
    float asc = uIgnoreShapeAspect ? aspect : 1.0;
    // map uv to expected coord space (adapted from user snippet)
    float distance = length(max(abs(vec2(uv.x, uv.y / asc) - vec2(shapePosition.x, shapePosition.y / asc) * 1.5 - vec2(.5, .5 / asc)) - vec2(shapeScale.x / (uSquareShape ? aspect : 1.0), shapeScale.y / asc) + shapeRadius, 0.0)) - shapeRadius;
    float smoothedAlpha = 1.0 - smoothstep(0.0, uShapeEdgeSoftness / 10.0, distance);
    gl_FragColor = vec4(gl_FragColor.xyz, smoothedAlpha);
}
