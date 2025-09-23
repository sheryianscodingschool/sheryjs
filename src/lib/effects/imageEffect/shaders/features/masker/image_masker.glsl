uv = uv * 2. - 1.;
uv = uMasker == 0 ? uv / max(1., uMaskVal) : mix(uv, uv / max(1., uMaskVal), uMasker == 2 ? 1.0 - uIntercept : uIntercept);
uv = uv * .5 + .5;