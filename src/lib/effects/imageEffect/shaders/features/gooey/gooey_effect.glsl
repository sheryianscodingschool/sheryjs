// Multi-image transitions. Only compiled when the element has several images.
{
    vec2 nextUv = applyScaleModeWithAspect(uvNext, uNextTexAspect);
    vec3 nextColor = texture2D(uNextTexture, nextUv).rgb;
    float aspect = safeMeshAspect();
    vec2 pos = vec2(vUv.x, vUv.y / aspect);

    if (uGooeyEffect) {
        // Noise metaball around the pointer reveals the next image; growing
        // uGooeyBall past the element's size completes the slide.
        vec2 gooeyMouse = vec2(uMouse.x, uMouse.y / aspect);
        vec2 gooeyInterpolate = mix(vec2(0.0), vec2(uGooeyBall, uGooeyHeight), max(uIntercept, uSlideProgress));
        float gooeyNoise = (snoise(vec3(pos * uGooeyScale, uTime * uGooeySpeed)) + 1.0) / 2.0;
        float gooeyVal = gooeyNoise * gooeyInterpolate.y;
        float gooeyU = 1.0 - smoothstep(gooeyInterpolate.x, 0.0, distance(gooeyMouse, pos));
        gooeyVal += clamp(1.0 - gooeyU, 0.0, 1.0);
        float gooeyAlpha = smoothstep(uGooeyNoiseThreshold - uGooeyAntialias, uGooeyNoiseThreshold, gooeyVal);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, nextColor, gooeyAlpha);
    } else if (uSlideProgress > 0.0) {
        // Wavy wipe from bottom to top (v1 multi-image style)
        float wave = snoise(vec3(pos * 3.0, uTime * 0.3)) * 0.08;
        float edge = uSlideProgress * 1.2 - 0.1;
        float t = smoothstep(edge + 0.02, edge - 0.02, vUv.y + wave);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, nextColor, t);
    }
}
