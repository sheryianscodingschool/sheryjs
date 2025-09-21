uv = uv * 2. - 1.;
uv = uMasker ? mix(uv, uv / max(1., uMaskVal), uIntercept) : uv / max(1., uMaskVal);
uv = uv * .5 + .5;