// Gooey effect - only apply when enabled
if (uGooeyEffect) {
    float gooeyAspect = safeMeshAspect();
    vec2 gooeyPosition = vec2(vUv.x, vUv.y / gooeyAspect);
    vec2 gooeyMouse = vec2(uMouse.x, uMouse.y / gooeyAspect);
    vec2 gooeyInterpolate = mix(vec2(0.0), vec2(uGooeyBall, uGooeyHeight), uIntercept);
    float gooeyNoise = (snoise(vec3(gooeyPosition * uGooeyScale, uTime * uGooeySpeed)) + 1.0) / 2.0;
    float gooeyVal = gooeyNoise * gooeyInterpolate.y;
    float gooeyU = 1.0 - smoothstep(gooeyInterpolate.x, 0.0, distance(gooeyMouse, gooeyPosition));
    float gooeyMouseMetaball = clamp(1.0 - gooeyU, 0.0, 1.0);
    gooeyVal += gooeyMouseMetaball;
    float gooeyAlpha = smoothstep(uGooeyNoiseThreshold - uGooeyAntialias, uGooeyNoiseThreshold, gooeyVal);
    #ifdef USE_MULTIPLE_TEXTURES
    // Compute UV for next texture with its own aspect ratio
    vec2 nextUv = applyScaleModeWithAspect(uvNext, uNextTexAspect);
    gl_FragColor = vec4(mix(gl_FragColor.rgb, texture2D(uNextTexture, nextUv).rgb, gooeyAlpha), gl_FragColor.a);
    #endif
}
