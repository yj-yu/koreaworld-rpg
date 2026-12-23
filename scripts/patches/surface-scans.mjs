// Shared by terrain, wall and road. Explicit, unwrapped gradients keep mip
// selection continuous at the 32 px guard bands and across material masks.
// The atlas is linear data. Rows are flipped by the Three.js image upload.
export const scans = `
uniform sampler2D tScanTint,tScanRelief;
uniform float uScans;
vec3 surfaceRead(sampler2D source,vec2 uv,vec2 dx,vec2 dy){
  return textureGrad(source,uv,dx,dy).rgb;
}
struct SurfaceSample {vec3 tint;vec2 slope;float rough;};
SurfaceSample readScan(vec2 tile,vec2 uv,vec2 dx,vec2 dy){
  vec2 p=tile*.5+.015625+fract(uv)*.46875;
  // At 32 texels per pixel the detail has already faded to its local mean.
  float lod=min(1.,.032/max(max(length(dx),length(dy)),.0001))*.46875;
  vec3 tint=surfaceRead(tScanTint,p,dx*lod,dy*lod);
  vec3 packedN=surfaceRead(tScanRelief,p,dx*lod,dy*lod)-.50196;
  return SurfaceSample(clamp(tint*1.99219,.16,2.),packedN.xy*1.38,packedN.z*.33333);
}
`;

// Approximate the height of a small feature relative to its neighbours by
// integrating the two opposing normal slopes on each axis. No displacement
// of the collision mesh. Use unwrapped derivatives for the displaced reads.
export const relief = `
vec2 reliefSlopes(vec2 p,vec2 dx,vec2 dy){
  return surfaceRead(tScanRelief,p,dx,dy).xy-.50196;
}
SurfaceSample groundScan(vec2 tile,vec2 uv,vec2 dx,vec2 dy,vec2 viewSlope,float scale){
  float stride=max(length(dx),length(dy));
  float nearField=1.-smoothstep(.003,.014,stride);
  float h=0.;
  if(nearField>.001){
    vec2 p=tile*.5+.015625+fract(uv)*.46875;
    // Sample within the wrapped 32 px guard band at all mip levels.
    vec2 a=vec2(3./2048.,0.);
    vec2 gx=dx*.46875, gy=dy*.46875;
    // Three reads around the point tell how hollow it is as well as four did.
    vec2 b=vec2(-.5,.8660254)*a.x;
    vec2 s0=reliefSlopes(p+a,gx,gy),s1=reliefSlopes(p+b,gx,gy),s2=reliefSlopes(p+vec2(b.x,-b.y),gx,gy);
    h=clamp((s0.x-.5*(s1.x+s2.x)+.8660254*(s1.y-s2.y))*1.8,-.76,.76)*nearField;
    // Bound the lateral offset even on the horizon.
    uv+=viewSlope*(scale*h/960.);
  }
  SurfaceSample s=readScan(tile,uv,dx,dy);
  float cavity=max(-h,0.);
  s.tint*=1.-.37*cavity+.086*max(h,0.);
  s.slope*=1.+.31*nearField;
  s.rough+=.075*cavity;
  return s;
}
vec2 groundView(vec3 toEye,vec3 surfaceNormal){
  vec3 v=normalize(toEye);
  float nv=clamp(dot(v,surfaceNormal),0.,1.);
  return (v-nv*surfaceNormal).xz/max(.42,nv);
}
`;
