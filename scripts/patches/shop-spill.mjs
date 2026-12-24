import { SHOP_EDGES } from '../../src/shop-spill.js';

// The same world-space projection and falloff on paving and ground.
// The colour is indirect light in the game's linear colour space, not an
// estimate of measured lux. The unmarked local street can run right up to
// the sill. Fade towards its middle and exclude marked lanes, curbs and paint.
// Only local street finishes receive this extra light. WORKER_TABLES[4]
// encodes class 3 as .156 (linear red) and classes 4 to 7 as .199 or more.
// Rain at night: a lit front is mirrored in the wet paving before it. The eye ray is reflected in the ground and met with the
// front plane inside the same loop (no second loop, no texture): t is the way to the plane, sh the height and sx the place along
// the front where the mirrored ray lands; the bay there gives the colour. Paving is rough, so the image is a soft smear that
// grows with the grazing angle (Schlick, water n = 1.333, base .02; the .035 and .6 weights, the 8 m reach and the soft
// 2.3 to 4.8 m top and the ends that blur with the length of the mirrored ray are estimates that stand for the roughness of the blocks).
// Each bay fades toward its edges so a lit bay beside a dark one has no ruled line: one soft column per window.
const common = `
uniform highp vec4 uShopEdge[${2*SHOP_EDGES}];
void shopContact(vec3 w,float weight,inout vec3 base,inout vec3 glow) {
  vec3 eye=w-cameraPosition;
  float r2=dot(eye,eye);
  if(weight<.002||uShopEdge[0].w<=0.||r2>=5776.)return;
  weight*=1.-smoothstep(3600.,5776.,r2);
float ao=0.,reach=uNight>.24?8.*uWet:0.,graze=1.-clamp(-eye.y*inversesqrt(r2),0.,1.);
vec3 spill=vec3(0.),wet=vec3(0.);
  for(int j=0;j<${SHOP_EDGES};j++){
    vec4 a=uShopEdge[j*2];
    if(a.w<=0.)break;
    vec2 q=w.xz-a.xy;
    float dy=abs(w.y-a.z);
if(dot(q,q)>(a.w+3.+reach)*(a.w+3.+reach)||dy>1.45)continue;
highp vec4 b=uShopEdge[j*2+1];
float d=dot(q,b.xy),s=dot(q,vec2(-b.y,b.x));
if(reach>.1&&d>.02&&d<1.+reach){
float t=d/max(.04,-dot(eye.xz,b.xy)),sh=dy-eye.y*t,sx=s+dot(eye.xz,vec2(-b.y,b.x))*t;
if(abs(sx)<a.w&&sh<4.8){
highp int code=int(b.w),n=code&15;
float bay=(sx+a.w)*(.5*float(n)/a.w);
int tone=(code>>(4+2*clamp(int(bay),0,n-1)))&3;
vec3 tint=tone==1?vec3(1.,.58,.27):tone==2?vec3(1.,.78,.54):vec3(.72,.84,1.);
float pane=(.15+.85*(1.-smoothstep(.12,.5,abs(fract(bay)-.5))))*smoothstep(.05,.7,sh)*(1.-smoothstep(2.3,4.8,sh))
*smoothstep(0.,1.+.3*abs(sx-s),a.w-abs(sx));
if(tone>0)wet=max(wet,tint*(b.z*pane*(1.-smoothstep(.5,1.45,dy))*(1.-smoothstep(.6,1.,d/(1.+reach)))));
}
}
    if(d<-.24||d>2.9||abs(s)>a.w+.8)continue;
    float f=b.z*(1.-smoothstep(.50,1.45,dy))*smoothstep(-.24,-.02,d);
    float e=max(0.,abs(s)-a.w);
    ao=max(ao,f*(1.-smoothstep(.015,.77,d+e)));
    if(uNight<=.24||abs(s)>=a.w)continue;
    highp int packedBay=int(b.w),n=packedBay&15;
    float bay=(s+a.w)*(.5*float(n)/a.w);
    int cell=clamp(int(bay),0,n-1);
    int tone=(packedBay>>(4+2*cell))&3;
    if(tone==0)continue;
    vec3 tint=tone==1?vec3(1.,.58,.27):tone==2?vec3(1.,.78,.54):vec3(.72,.84,1.);
    float lat=abs(bay-float(cell)-.5);
    float lens=1.-smoothstep(.36-.10*max(0.,d),.50,lat);
    float beam=(1.-smoothstep(.05,2.82,d))*smoothstep(.0,.19,d);
    if(uWet>.01&&d>.0){
      float t=d/max(.04,-dot(eye.xz,b.xy));
      float sh=-(eye.y*t)+w.y-a.z;
      float sx=bay+dot(eye.xz,vec2(-b.y,b.x))*t*(.5*float(n)/a.w);
      float mirror=(1.-smoothstep(.25,.55,abs(sx-float(cell)-.5)))*smoothstep(.1,.88,sh)*(1.-smoothstep(2.12,3.5,sh));
      beam*=1.+uWet*(1.88*mirror-.15);
    }
    spill=max(spill,tint*(f*lens*beam));
  }
  float shade=1.-.32*weight*ao;
  base*=shade;
glow=glow*shade+spill*(weight*smoothstep(.24,.88,uNight))*(.098+min(base*.96,vec3(.21)));
glow+=wet*(weight*uWet*smoothstep(.24,.88,uNight)*(.035+.6*graze*graze*graze*graze*graze));
}
`;

export function applyShopSpill(s) {
  const road = name => s.road.find(v=>v[0]===name);
  function inject(section, key, code) {
    const start = '\n/* shop spill */\n', end = '\n/* /shop spill */\n';
    const old = section[key], i = old.indexOf(start), j = old.indexOf(end);
    const part = start + code.trim().replace(/^ +/gm, '') + end;
    if (i < 0 && j < 0) section[key] = old + part;
    else if (i >= 0 && j > i) section[key] = old.slice(0, i) + part + old.slice(j + end.length);
    else throw Error('Incomplete shop spill shader');
  }
  inject(road('common'), 1, common);
  inject(s.terrain, 0, common);
  inject(road('emissivemap_fragment'), 1,
    `float shopPaving=isWalk;
    if(uNight>.24&&abs(rdDet)<.005&&vR01N.y>.95&&vColor.r>.17)shopPaving=smoothstep(.24,.55,uNight)*smoothstep(.045,.245,abs(vRdUv.x));
    if(shopPaving>.001)shopContact(vR01W,shopPaving*(1.-rdSn*.6),diffuseColor.rgb,totalEmissiveRadiance);`);
  inject(s.misc.gl, 1,
    'shopContact(vTrW,tU*(1.-wM)*(1.-gM)*smoothstep(.55,.91,tN.y)*(1.-trSn*.6),diffuseColor.rgb,totalEmissiveRadiance);');
  return s;
}
