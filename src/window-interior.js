// Shared by the landmark material and the generated street shaders.
// Window coordinates run from the lower left to the upper right. Slope
// points towards the eye in units of room widths and heights per depth.
// Use the existing glass/lighting masks at the caller, never light a new bay.
export const officeInterior = /* glsl */ `
float officeBox(vec2 p,vec2 halfSize,float aa){
  vec2 d=abs(p)-halfSize;
  return 1.-smoothstep(-aa,aa,max(d.x,d.y));
}
vec3 officeInterior(vec2 uv,vec2 slope,float seed,float aa){
  uv=clamp(uv,vec2(.001),vec2(.999));
  vec2 extent=(.5+sign(slope)*(uv-.5))/max(abs(slope),vec2(.001));
  float rear=.86+.45*seed;
  float depth=min(rear,min(extent.x,extent.y));
  vec2 hit=uv-slope*depth;
  float side=1.-smoothstep(.002,.018+aa,min(hit.x,1.-hit.x));
  float ceiling=smoothstep(.98-aa,1.,hit.y);
  float floorShade=smoothstep(0.,.08+aa,hit.y);
  float recess=smoothstep(0.,.29,depth);
  float edge=smoothstep(.0,.17,abs(depth-rear));
  vec3 wall=mix(vec3(.62,.78,.92),vec3(1.22,1.03,.77),seed);
  vec3 light=wall*(.32+.45*side+.72*ceiling)*(.42+.58*floorShade);
  light*=mix(.44,1.,recess)*(.8+.2*edge);
  // Recessed ceiling strips and a partition on the back wall.
  float strip=officeBox(vec2(hit.x-.5,fract(depth*2.7)-.5),vec2(.31,.078),aa*2.);
  light+=vec3(1.86,1.84,1.73)*strip*ceiling;
  float cabinet=officeBox(hit-vec2(.19+.62*seed,.34),vec2(.115,.34),aa);
  light*=1.-.56*cabinet;
  float joint=1.-smoothstep(.003,.009+aa,abs(fract(hit.x*4.)-.5));
  light*=1.-.21*joint*(1.-edge);
  // A separate plane for desks and monitors, occluded by the room sides.
  float plane=.24+.28*fract(seed*7.1);
  vec2 desk=uv-slope*plane;
  desk.x-=.29+.42*fract(seed*4.7);
  float table=officeBox(desk-vec2(0.,.239),vec2(.218,.013),aa);
  float legs=officeBox(vec2(abs(desk.x)-.18,desk.y-.12),vec2(.011,.12),aa);
  float panel=officeBox(desk-vec2(-.08,.15),vec2(.094,.082),aa);
  float displayX=desk.x+.16*(seed-.5);
  float screen=officeBox(vec2(displayX,desk.y-.339),vec2(.071,.058),aa);
  float stand=officeBox(vec2(displayX,desk.y-.27),vec2(.011,.031),aa);
  float visible=smoothstep(plane-aa,plane+aa,depth)*step(.36,seed);
  float furniture=max(max(table,legs),max(.74*panel,max(screen,stand)));
  return light*(1.-visible*.79*furniture);
}
`;
