uv = uv * 2. - 1.;
uv = masker ? mix(uv, uv / max(1., maskVal), uIntercept) : uv / max(1., maskVal);
uv = uv * .5 + .5;