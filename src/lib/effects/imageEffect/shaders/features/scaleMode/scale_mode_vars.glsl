// scale_mode_vars.glsl

uniform float uTexAspect;
uniform float uMeshAspect;
uniform float uScaleMode; // 0=stretch, 1=cover, 2=contain

// default: 1.0 (safe fallback)
float safeTexAspect() {
    return max(0.0001, uTexAspect);
}

float safeMeshAspect() {
    return max(0.0001, uMeshAspect);
}

// computeCoverUV: background-size: cover
vec2 computeCoverUV(vec2 uv) {
    float texA = safeTexAspect();
    float meshA = safeMeshAspect();

    vec2 outUV = uv;
    if(texA > meshA) {
        // texture wider than mesh -> fit height, crop horizontally
        float scale = meshA / texA; // < 1
        outUV.x = (uv.x - 0.5) * scale + 0.5;
    } else {
        // texture taller than mesh -> fit width, crop vertically
        float scale = texA / meshA; // < 1
        outUV.y = (uv.y - 0.5) * scale + 0.5;
    }
    return outUV;
}

// computeContainUV: background-size: contain
vec2 computeContainUV(vec2 uv) {
    float texA = safeTexAspect();
    float meshA = safeMeshAspect();

    vec2 outUV = uv;
    if(texA > meshA) {
        // texture wider than mesh -> fit width, add vertical letterbox (scale y > 1)
        float scale = texA / meshA; // > 1
        outUV.y = (uv.y - 0.5) * scale + 0.5;
    } else {
        // texture taller than mesh -> fit height, add horizontal letterbox (scale x > 1)
        float scale = meshA / texA; // > 1
        outUV.x = (uv.x - 0.5) * scale + 0.5;
    }
    return outUV;
}

vec2 computeStretchUV(vec2 uv) { return uv; }

// Dispatcher: returns mapped UV according to uScaleMode
vec2 applyScaleMode(vec2 uv) {
    float mode = 1.0;
#ifdef USE_SCALE_MODE_UNIFORM
    mode = uScaleMode;
#endif
    if (abs(mode - 0.0) < 0.5) return computeStretchUV(uv);
    else if (abs(mode - 2.0) < 0.5) return computeContainUV(uv);
    else return computeCoverUV(uv);
}

// Returns true if uv is outside the [0,1] range
bool isOutsideUV(vec2 uv) {
    return (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0);
}

