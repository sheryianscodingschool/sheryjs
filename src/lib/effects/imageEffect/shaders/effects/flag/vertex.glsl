// Flag vertex effect - displaces vertex positions to simulate a waving flag
uniform float uFlagAmplitude;
uniform float uFlagFrequency;
uniform float uFlagSpeed;

void effectModifier(inout vec2 uv, inout vec2 uvNext, inout vec3 pos) {
    float wave = sin(uv.x * uFlagFrequency * 3.14159 + uTime * uFlagSpeed);
    float amplitudeFactor = uv.x * uv.x; 
    float disp = wave * uFlagAmplitude * amplitudeFactor;
    vec3 offset = vec3(0.0, sin(uTime*u), 0.0);    
    pos += offset;
}



