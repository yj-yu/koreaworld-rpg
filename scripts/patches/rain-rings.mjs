// Unit cell contains one impact. Bound centre jitter and radius to keep
// the complete ring inside the cell. Input p uses metres and repeats at
// 1024 m so crossing an 8192 m terrain anchor does not restart the rain.
export const rings = `
vec2 rainSlope(vec2 p,float time,float foot){
  vec2 uv=p*2.;
  vec2 cell=mod(floor(uv),2048.);
  vec3 h=fract(cell.xyx*vec3(.1031,.103,.0973));
  h+=dot(h,h.yzx+33.33);
  h=fract((h.xxy+h.yzz)*h.zyx);
  vec2 q=fract(uv)-.5-(h.xy-.5)*.30;
  float r=length(q), age=fract(h.z+time*1.47);
  float fade=smoothstep(.0,.09,age)*(1.-smoothstep(.23,.93,age));
  float d=(r-.29*age)/(.022+foot);
  float pulse=d*(1.-smoothstep(.12,1.64,abs(d)))*fade;
  return (pulse/max(.001,r))*q*(1.-smoothstep(.255,.345,r));
}
`;
