// Cyber cube (v1 style 7): a grid of tiles pulses up from the surface.
uniform float uCyberPattern;
uniform float uCyberDensity;
uniform float uCyberScale;
uniform float uCyberClustering;
uniform float uCyberGapping;
uniform float uCyberSmoothness;
uniform float uCyberStyling;
uniform float uCyberBump;
uniform bool uCyberShowBump;
uniform bool uCyberShowColor;
varying float vCyber;

void effectModifier(inout vec2 uv, inout vec2 uvNext, inout vec3 pos) {
    float aspect = max(uMeshAspect, 0.0001);
    vec2 scaledSize = vec2(1.0 - uCyberScale, (1.0 - uCyberScale) / aspect);
    vec2 offset = vec2(uCyberScale / 2.0, (uCyberScale / 2.0) / aspect);
    vec2 suv = uv * scaledSize + offset;

    vec2 tile = fract(suv);
    float tileDist = min(min(tile.x, 1.0 - tile.x), min(tile.y, 1.0 - tile.y));
    float squareDist = length(floor(suv));

    float edge = sin(uTime - squareDist * uCyberPattern);
    edge = fract(edge * edge);
    float value = mix(tileDist, 1.0 - tileDist, step(uCyberDensity, edge));
    edge = pow(abs(1.0 - edge), uCyberClustering) * uCyberGapping;
    value = smoothstep(edge - uCyberSmoothness, edge, uCyberStyling * value);

    float lift = (1.0 - value) * effectAmount();
    if (uCyberShowBump) pos.z += lift * uCyberBump;
    vCyber = uCyberShowColor ? 1.0 - lift : 1.0;
}
