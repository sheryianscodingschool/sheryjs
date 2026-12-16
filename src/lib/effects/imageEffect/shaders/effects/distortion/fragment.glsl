// Distortion (v1 style 2): layered wave field that bends the image and
// blends it with a colour or UV gradient using one of 50 blend modes.
#include <snoise_3d>
#define EFFECT_COLOR

uniform bool uDistortion;
uniform int uDistMode, uDistMouseMode, uDistModeA, uDistModeN, uDistBlender;
uniform float uDistResolution, uDistFrequency, uDistAngle, uDistSpeed, uDistWaveFactor;
uniform float uDistContrast, uDistPixelStrength, uDistQuality, uDistBrightness;
uniform float uDistColorExposer, uDistStrength, uDistExposer;
uniform vec3 uDistColor;

float distA;
vec2 distP;

mat2 distRotate(float r) { return mat2(cos(r), sin(r), -sin(r), cos(r)); }

vec3 distBlendMode(vec3 base, vec3 blend, int mode) {
    if(mode==1)
    return base+blend;// Add blending
    else if(mode==2)
    return base-blend;// Subtract blending
    else if(mode==3)
    return base*blend;// Multiply blending
    else if(mode==4)
    return base/blend;// Divide blending
    else if(mode==5)
    return 1.-(1.-base)*(1.-blend);// Screen blending
    else if(mode==6)
    return base+blend-2.*base*blend;// Overlay blending
    else if(mode==7)
    return base*blend+(1.-base)*(base+blend);// Soft Light blending
    else if(mode==8)
    return 2.*base*blend/(base+blend);// Hard Light blending
    else if(mode==9)
    return mix(base,blend,.5);// Normal blending
    else if(mode==10)
    return sqrt(base*blend);// Square Root blending
    else if(mode==11)
    return base*blend/(1.-(1.-base)*(1.-blend));// Color Dodge blending
    else if(mode==12)
    return 1.-(1.-base)/blend;// Color Burn blending
    else if(mode==13)
    return abs(base-blend);// Difference blending
    else if(mode==14)
    return base+blend-2.*min(base,blend);// Darken Only blending
    else if(mode==15)
    return base+blend-2.*max(base,blend);// Lighten Only blending
    else if(mode==16)
    return(base+blend)-1.;// Linear Light blending
    else if(mode==17)
    return min(base,blend);// Color (Hue) blending
    else if(mode==18)
    return max(base,blend);// Color (Saturation) blending
    else if(mode==19)
    return(base+blend)-vec3(1.);// Luminosity blending
    else if(mode==20)
    return mix(base,blend,.3);// Multiply (2x) blending
    else if(mode==21)
    return mix(base,blend,.15);// Multiply (4x) blending
    else if(mode==22)
    return mix(base,blend,.1);// Multiply (10x) blending
    else if(mode==23)
    return base/(1.-blend);// Divide (Reverse) blending
    else if(mode==24)
    return blend/(1.-base);// Divide (Forward) blending
    else if(mode==25)
    return 2.*base*blend-base-blend;// Subtract (Darker) blending
    else if(mode==26)
    return 1.-(1.-base)/blend-(1.-base);// Subtract (Lighter) blending
    else if(mode==27)
    return mix(base,blend,.7);// Exclusion blending
    else if(mode==28)
    return abs(base-blend)*2.-1.;// Pin Light blending
    else if(mode==29)
    return 1.-abs(1.-base-blend);// Hard Mix blending
    else if(mode==30)
    return base;// Default (No blending)
    else if(mode==31)
    return mix(base,2.*base*blend-base-blend,step(.5,blend));// Vivid Light blending
    else if(mode==32)
    return mix(base,1.-2.*(1.-base)*(1.-blend),step(.5,blend));// Linear Burn blending
    else if(mode==33)
    return mix(base,1.-2.*(1.-base)*(1.-blend),step(.5,base));// Linear Dodge blending
    else if(mode==34)
    return base*sign(blend-.5)+.5;// Overlay (Soft) blending
    else if(mode==35)
    return mix(base,.5-.5*cos(3.14159265359*blend),step(.5,blend));// Sine Wave blending
    else if(mode==36)
    return mix(base,pow(base,blend),step(.5,blend));// Power blending
    else if(mode==37)
    return mix(base,log(base+.03)/log(blend+.03),step(.5,blend));// Logarithm blending
    else if(mode==38)
    return mix(base,1.-abs(1.-base-blend),step(.5,blend));// Reflect blending
    else if(mode==39)
    return mix(base,abs(base-blend)/(1.-min(base,blend)),step(.5,blend));// Pinch blending
    else if(mode==40)
    return mix(base,1.-abs(1.-base-blend)/max(base,blend),step(.5,blend));// Swirl blending
    else if(mode==41)
    return mix(base,blend,step(.5,blend));// Linear Light (2x) blending
    else if(mode==42)
    return base+2.*blend-1.;// Linear Light (4x) blending
    else if(mode==43)
    return mix(base,base+2.*blend-1.,step(.5,blend));// Linear Light (6x) blending
    else if(mode==44)
    return 1.-abs(1.-base-blend)*2.;// Linear Light (8x) blending
    else if(mode==45)
    return mix(base,base*blend/(1.-blend),step(.5,blend));// Linear Light (10x) blending
    else if(mode==46)
    return base+blend-base*blend;// Vivid Light (2x) blending.addSlider
    else if(mode==47)
    return base+2.*blend-base*blend;// Vivid Light (4x) blending
    else if(mode==48)
    return mix(base,base+2.*blend-base*blend,step(.5,blend));// Vivid Light (6x) blending
    else if(mode==49)
    return 1.-abs(1.-base-blend)*2.*(1.-blend);// Vivid Light (8x) blending
    else if(mode==50)
    return mix(base,base*blend/(1.-blend),step(.5,blend));// Vivid Light (10x) blending
    else
    return base;// Default (No blending)
}

void distField() {
    vec2 resolution = vec2(uDistResolution * 20.0);
    float brightness = clamp(uDistBrightness, -1.0, 25.0);
    float frequency = clamp(uDistFrequency, -999.0, 999.0);
    float contrast = clamp(uDistContrast, -50.0, 50.0);
    float pixelStrength = clamp(uDistPixelStrength, -20.0, 999.0);
    float strength = clamp(uDistStrength, -100.0, 100.0);
    vec2 mouse = (uMouse.xy - 0.5) * 300.0;

    vec2 uv = 0.5 * (gl_FragCoord.xy - 0.5 * resolution) / resolution.y;
    if (uDistMouseMode != 0) uv = mix(uv, uv + mouse / 300.0, uIntercept);
    distP = uv;

    vec2 n = vec2(0.0), q = vec2(0.0);
    vec2 p = uv + brightness / 10.0;
    float a = -(contrast / 100.0);
    mat2 rot = distRotate(radians(uDistAngle));

    for (float i = 1.0; i <= 10.0; i++) {
        if (i > uDistQuality) break;
        n *= rot;
        vec2 base = p * frequency + uTime * uDistSpeed + sin(uTime) * 0.0018 * i;
        if (uDistMouseMode == 0) q = base - pixelStrength * n;
        else if (uDistMouseMode == 1) q = base + mouse - pixelStrength * n;
        else if (uDistMouseMode == 2) q = base - pixelStrength + mouse * n;
        else q = base + mouse - pixelStrength + mouse * n;

        if (uDistModeA == 0) a += dot(sin(q) / frequency, vec2(strength));
        else if (uDistModeA == 1) a += dot(cos(q) / frequency, vec2(strength));
        else if (uDistModeA == 2) a += dot(tan(q) / frequency, vec2(strength));
        else a += dot(atan(q) / frequency, vec2(strength));

        if (uDistModeN == 0) n -= sin(q);
        else if (uDistModeN == 1) n -= cos(q);
        else if (uDistModeN == 2) n -= tan(q);
        else n -= atan(q);

        if (uDistMouseMode != 0) n = mix(n + mouse, n, uIntercept);
        frequency *= uDistWaveFactor;
    }
    distA = a;
}

void effectModifier(inout vec2 uv, inout vec2 uvNext) {
    distField();
    if (uDistortion) {
        vec2 off = vec2(distA + uDistContrast / 100.0) * effectAmount();
        uv += off;
        uvNext += off;
    }
}

void effectColor(inout vec4 color, vec2 uv) {
    float d = dot(distP, distP);
    float colorExposer = clamp(uDistColorExposer, -5.0, 5.0);
    vec3 col = (uDistColor * 4.5) * (distA + colorExposer) + (uDistExposer * 100.0) * distA + distA + d;
    vec3 blend = uDistBlender == 1 ? vec3(distP, distance(sin(uTime / 10.0), cos(uTime / 10.0))) : col;
    vec3 finalColor = distBlendMode(color.rgb, blend, uDistMode);
    finalColor = mix(finalColor * uDistBrightness, mix(max(finalColor, vec3(1.0)), finalColor, uDistContrast), 0.5);
    color.rgb = mix(color.rgb, clamp(finalColor, 0.0, 1.0), effectAmount());
}
