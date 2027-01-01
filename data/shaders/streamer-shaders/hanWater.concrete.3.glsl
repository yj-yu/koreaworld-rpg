
{
  // Steel members in the open: ribs, trusses, cables, railings.
  vec3 p=vCast;
  vec2 at=vec2(p.x+p.z,p.y);
  float px=max(.001,length(fwidth(p))), close=1.-smoothstep(.05,.4,px), mid=1.-smoothstep(.3,1.6,px);
  float fade=castNoise(at*vec2(.23,.31)), streak=castNoise(at*vec2(3.1,.42)), grain=castNoise(at*9.);
  float grime=castNoise(p.xz*.9+p.y*.37);
  diffuseColor.rgb*=.86+.22*(fade-.5)-mid*.22*smoothstep(.5,.9,streak)+close*.07*(grain-.5);
  float rust=mid*smoothstep(.77,.93,.5*grime+.3*streak+.28*fade);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.066,.028),.55*rust);
  castRough=mix(.42+.2*fade,.88,rust);
  totalEmissiveRadiance*=diffuseColor.rgb*2.;
}

