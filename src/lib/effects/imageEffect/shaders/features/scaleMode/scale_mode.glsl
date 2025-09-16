// scale_mode.glsl

// Apply selected scale mapping
uv = applyScaleMode(vUv);

// If contain mode produced UVs outside the image, bail out early
#ifdef USE_SCALE_MODE_UNIFORM
	if (abs(uScaleMode - 2.0) < 0.5 && isOutsideUV(uv)) {
		gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
		return;
	}
#endif