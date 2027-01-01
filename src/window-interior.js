// Shared by the landmark material and the generated street shaders.
// Window coordinates run from the lower left to the upper right. Slope
// points towards the eye in units of room widths and heights per depth.
// Use the existing glass/lighting masks at the caller, never light a new bay.
export const officeBox = /* glsl */ `
float officeBox(vec2 p,vec2 halfSize,float aa){
  vec2 d=abs(p)-halfSize;
  return 1.-smoothstep(-aa,aa,max(d.x,d.y));
}
`;
export const officeInterior = officeBox + /* glsl */ `vec3 officeInterior(vec2 uv,vec2 slope,float seed,float aa){
#ifdef ROOM_LAYER
  vec4 furniture=furnishedRoom(vViewPosition);
  if(furniture.a>=.999) return furniture.rgb;
#endif
  uv=clamp(uv,vec2(.001),vec2(.999));
  vec2 extent=(.5+sign(slope)*(uv-.5))/max(abs(slope),vec2(.001));
  // One layout per room. Keep variation independent of the colour of its lamps.
  vec3 plan=fract((seed+.137)*vec3(17.13,31.71,7.43));
  float rear=.86+.45*plan.z;
  float depth=min(rear,min(extent.x,extent.y));
  vec2 hit=uv-slope*depth;
  float side=1.-smoothstep(.002,.018+aa,min(hit.x,1.-hit.x));
  float ceiling=smoothstep(.98-aa,1.,hit.y);
  float back=1.-smoothstep(.0,.028+aa,rear-depth);
  float floorShade=smoothstep(0.,.14+aa,hit.y);
  float recess=smoothstep(0.,.29,depth);
  vec3 wall=mix(vec3(.65,.81,.96),vec3(1.22,1.03,.78),seed);
  // Wall wash beneath the luminaires, with darker corners and skirting.
  float wash=1.-abs(hit.x-plan.y);
  vec3 light=wall*(.27+.23*hit.y+.25*side+.38*ceiling)*(.39+.61*floorShade);
  light*=mix(.42,1.,recess)*(.64+.36*wash+.23*hit.y*wash);
  light*=1.-.27*(1.-back)*(1.-smoothstep(.0,.15,rear-depth));
  float detail=1.-smoothstep(.012,.044,aa);
  // Long strip lights or paired recessed panels, set into a ceiling grid.
  float panels=step(.47,plan.z);
  vec2 tile=vec2(abs(hit.x-.5)-.23*panels,fract(depth*(2.+panels))-.5);
  float strip=officeBox(tile,vec2(.32-.22*panels,.06+.09*panels),aa*2.);
  float joint=min(abs(fract(hit.x*6.)-.5),.5-abs(tile.y));
  light*=1.-.18*ceiling*detail*(1.-smoothstep(.002,.024+aa*4.,joint));
  light+=vec3(1.68,1.65,1.54)*strip*ceiling*(.48+.52*detail);
  // Rear storage wall or a glazed door. Never project it onto the ceiling.
  vec2 unit=hit-vec2(.24+.52*plan.y,0.);
  float shelves=step(.48,plan.y);
  float cabinet=officeBox(unit-vec2(0.,.36),vec2(.105+.115*shelves,.36),aa);
  float inset=officeBox(unit-vec2(0.,.47),vec2(.078+.12*shelves,.19),aa);
  float shelf=smoothstep(.06,.14+aa*6.,fract(unit.y*8.));
  light*=1.-back*cabinet*(.64-inset*mix(.41,.23*shelf*detail,shelves));
  // Keep large tables and chairs legible as the monitor details drop out.
  if(plan.x>.18){
    float meeting=step(.74,plan.x);
    float plane=.24+.24*plan.z;
    float width=.21+.15*meeting;
    vec2 desk=uv-slope*plane-vec2(.5+(.5-plan.y)*(.46-.29*meeting),0.);
    float table=officeBox(desk-vec2(0.,.239),vec2(width,.014),aa);
    float legs=officeBox(vec2(abs(desk.x)-width+.032,desk.y-.12),vec2(.011,.12),aa);
    float visible=smoothstep(plane-aa,plane+aa,depth);
    light*=1.-visible*max(.74*table,.83*legs);
    // A swivel chair sits in front of the desk, on a separate depth plane.
    vec2 seat=desk+slope*.095;
    seat.x=mix(seat.x+.056,abs(seat.x)-.181,meeting);
    float chair=officeBox(seat-vec2(0.,.215),vec2(.061,.108),aa);
    float base=officeBox(seat-vec2(0.,.062),vec2(.012,.061),aa);
    light*=1.-smoothstep(plane-.095-aa,plane-.095+aa,depth)*max(.71*chair,.83*base);
    if(meeting<.5){
      float screenX=mix(desk.x-.069,abs(desk.x)-.087,step(.51,plan.x));
      float screen=officeBox(vec2(screenX,desk.y-.35),vec2(.076,.062),aa);
      float stand=officeBox(vec2(screenX,desk.y-.27),vec2(.011,.032),aa);
      light*=1.-visible*.86*max(screen,stand);
    }
  }
#ifdef ROOM_LAYER
  light=mix(light,furniture.rgb,furniture.a);
#endif
  return light;
}
`;

// Shared by the street windows and the landmark glazing. The additional
// pass runs only for a perspective view at cinematic quality.
export const roomLayer = { uRooms: { value: null }, uRoomScale: { value: [0, 0, 0, 0] } };
export function useRooms(shader, renderer) {
  if (!renderer?.isWebGLRenderer && !renderer?.isWebGPURenderer) return;
  Object.assign(shader.uniforms, roomLayer);
  shader.fragmentShader = /* glsl */ `#define ROOM_LAYER
uniform sampler2D uRooms;
uniform vec4 uRoomScale;
// The alpha channel holds the view depth of the opening, not of the
// furniture. Reject an unrelated room visible along the same camera ray.
vec4 furnishedRoom(vec3 view){
  float z=1./gl_FragCoord.w;
  if(uRoomScale.x<=0. || z>=38.) return vec4(0.);
  vec4 room=textureLod(uRooms,gl_FragCoord.xy*uRoomScale.xy+uRoomScale.zw,0.);
  float match=1.-smoothstep(.14,.29,abs(room.a*48.-1.-z));
  return vec4(room.rgb*2.,match*(1.-smoothstep(26.,34.,length(view))));
}
` + shader.fragmentShader;
}
