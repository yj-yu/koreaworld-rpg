// Ageing of asphalt, lane paint and pavement near the viewer.
// node scripts/patches/road-age.mjs --write   (--check, the default, only verifies the installed shader)
// The approach (a photograph seen from above, laid over the fine grain so that a road never looks evenly grey)
// follows the ground of the public Bike NYC demo, https://bikenyc.netlify.app/. The code here is our own.
// Photographs: scripts/textures/build-road-age.mjs. Where repairs, cracks and paving types fall is an estimate.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// uTrace is only set while the desktop High, Ultra and Cinematic lighting pass draws the street, so phones and Low
// skip every extra read. Adding ?roadage=0 to the address leaves the map out on any device.
const path = new URL('../../public/data/streamer-shaders.json', import.meta.url);

const helpers = `/* road age */
uniform sampler2D tRoadAge;uniform float uRoadAge;
vec3 surfaceRead(sampler2D source,vec2 uv,vec2 dx,vec2 dy); // defined with the scans below
struct RoadAge {float tone;float seam;float fresh;float crack;float loss;};
// Coverage of a line w metres wide at distance d, seen through a pixel f metres wide.
float ageLine(float d,float w,float f){return (1.-S(.5*w,.5*w+f,abs(d)))*min(1.,w/f);}
// p is metres across and along the road. Repairs stay inside the lateral range x0 to x1.
// joint is the distance to the nearest seam between two paved lanes.
RoadAge roadAge(vec2 p,vec2 dx,vec2 dy,float x0,float x1,float joint,float lane,float dig){
  RoadAge r=RoadAge(1.,0.,0.,0.,0.);
  vec2 f=max(abs(dx)+abs(dy),vec2(.004));
  // Lay the photograph along the road, where its tyre arcs and long cracks belong.
  vec3 wide=surfaceRead(tRoadAge,p.yx/29.,dx.yx/29.,dy.yx/29.).rgb;
  float a=wide.r-.502,b=0.,damp=0.,coarse=max(f.x,f.y);
  // Beyond half a metre a pixel both of these have averaged out.
  if(coarse<.5){
    vec2 turn=vec2(1.,-1.)/11.3;
    float near=1.-S(.25,.5,coarse);
    b=near*(surfaceRead(tRoadAge,p*turn+.37,dx*turn,dy*turn).b-.502);
    // Damp and oil-soaked ground with a ragged edge.
    if(coarse<.45)damp=S(.10,.17,.502-surfaceRead(tRoadAge,p/17.3+.61,dx/17.3,dy/17.3).b+.25*b)*near;
  }
  // Each stretch was resurfaced in a different year.
  float part=floor(p.y/137.+.21),year=trH(vec2(mod(part,512.),floor(x1*7.)));
  r.tone=(1.+.50*a+.26*b)*mix(.86,1.17,year);
  r.tone*=1.-.17*damp;
  r.loss=b*1.5-a*1.1+year*.24;
  if(dig<.5||coarse>2.5)return r;
  float sy=(fract(p.y/137.+.21)-.5)*137.;
  r.seam=ageLine(68.5-abs(sy),.05,f.y);
  float width=x1-x0;
  for(int k=0;k<3;k++){
    float n=float(k),span=19.+n*13.,at=p.y/span+n*.37,id=floor(at);
    vec2 key=vec2(mod(id,509.)+n*37.,floor(x1*11.));
    if(trH(key+2.3)>.44-.02*n)continue;
    float h=trH(key+9.1),g=trH(key+17.7);
    // Two utility trenches along the road, one narrow cut across it.
    vec2 half2=k<2?vec2(.38+.48*g,span*(.12+.26*h)):vec2(min(width*.5,1.6+4.*h),.34+.4*g);
    vec2 c=vec2(k<2?mix(x0+1.,x1-1.,h):(g<.5?x0+half2.x:x1-half2.x),0.);
    if(width<half2.x*2.+.4&&k<2)continue;
    vec2 q=abs(vec2(p.x-c.x,(fract(at)-.5)*span))-half2+.035*b;
    vec2 in2=1.-S(-f*.5,f*.5,q);
    float inside=in2.x*in2.y;
    float rim=max(ageLine(q.x,.045,f.x)*step(q.y,.03),ageLine(q.y,.045,f.y)*step(q.x,.03));
    float shade=mix(.66,1.16,step(.66,trH(key+31.)));
    r.tone=mix(r.tone,shade*(1.+.35*a+.2*b),inside);
    r.fresh=max(r.fresh,inside);
    r.seam=max(r.seam*(1.-inside),rim);
  }
  if(coarse<.3){
    // Open cracks follow the seam between paved lanes, and wander inside some lanes.
    float run=floor(p.y/17.+lane*.31),pick=trH(vec2(mod(run,512.)+3.,lane+21.));
    float ends=S(0.,.12,fract(p.y/17.+lane*.31))*(1.-S(.86,1.,fract(p.y/17.+lane*.31)));
    vec2 uv=vec2(.128+clamp(joint,-.33,.33)/3.,p.y/3.);
    float m=0.;
    if(pick<.42&&abs(joint)<.33)m=surfaceRead(tRoadAge,uv,dx/3.,dy/3.).g;
    else if(pick>.78)m=.9*surfaceRead(tRoadAge,vec2(p.x,-p.y)/3.1+pick,dx/3.1,dy/3.1).g;
    r.crack=m*ends*(1.-r.fresh);
  }
  return r;
}
// Korean pavements: 200 x 100 mm blocks in herringbone, 300 mm squares, 600 x 300 mm stone.
// Returns brightness, and joint coverage in y.
vec2 paving(vec2 p,float kind,vec2 f){
  float far=S(.05,.21,max(f.x,f.y)),joint,tone;
  if(kind<.5){
    vec2 q=p*10.,c=floor(q),l=q-c;
    float k=mod(c.x-c.y,4.);
    vec2 size=vec2(2.,1.);
    if(k<1.5){l.x+=k;c.x-=k;}
    else{size=size.yx;if(k<2.5){l.y+=1.;c.y-=1.;}}
    vec2 d=min(l,size-l)*.1;
    joint=max(ageLine(d.x,.005,f.x),ageLine(d.y,.005,f.y));
    float h=trH(mod(c,512.)+3.);
    tone=h<.2?.76:h<.36?1.13:.96+.08*fract(h*9.);
  }else{
    vec2 size=kind<1.5?vec2(.3):vec2(.3,.6);
    vec2 q=p/size;
    if(kind>1.5)q.y+=.5*mod(floor(q.x),2.);
    vec2 c=floor(q),l=(q-c)*size,d=min(l,size-l);
    joint=max(ageLine(d.x,.006,f.x),ageLine(d.y,.006,f.y));
    float h=trH(mod(c,512.)+7.);
    tone=kind<1.5?.92+.16*h:(h<.13?.84:.95+.11*fract(h*7.));
  }
  return vec2(mix(tone,.99,far),joint);
}
// Pigment lost from a painted shape, 0 to .8. The photograph decides where the stone shows through.
float paintLoss(vec2 uv,vec2 dx,vec2 dy,float wear){
  vec3 z=surfaceRead(tRoadAge,uv+.37,dx,dy).rgb-.502,w=surfaceRead(tRoadAge,uv*2.6,dx*2.6,dy*2.6).rgb-.502;
  return clamp(wear+.68*S(.06,.27,z.b*.7-z.r*.5-w.r*.55+w.b*.5),0.,.8);
}
/* /road age */`;

const once = (text, from, to) => {
  if (text.split(from).length !== 2) throw Error('road-age: anchor missing or repeated: ' + from.slice(0, 60));
  return text.replace(from, () => to);
};

export function install(road) {
  const part = Object.fromEntries(road), set = (key, text) => { road.find(([k]) => k === key)[1] = text; };
  if (part.common.includes('/* road age */')) {
    set('common', part.common.replace(/\/\* road age \*\/[\s\S]*?\/\* \/road age \*\//, () => helpers));
    return road;
  }
  set('common', once(part.common, '/* shop spill */', helpers + '\n/* shop spill */'));
  let c = part.color_fragment;
  // Pavement: metric Korean units in place of one enlarged photograph of pavers.
  const old = c.slice(c.indexOf('  // The green channel already has filtered joints'), c.indexOf('  vec3 wCol='));
  c = once(c, old, `  // Neighbourhoods renew their pavements together, so one kind covers a few blocks.
  float kind=floor(trH(floor(vR01W.xz/430.)+vec2(6.,2.))*2.999);
  vec2 slab=paving(vec2(cw,cl),kind,footprint);
  float block=slab.x*(1.-.46*slab.y);
  if(uRoadAge*uTrace>.5){
    vec2 at=vec2(cl,cw),ax2=uvDx.yx*.2,ay2=uvDy.yx*.2;
    vec3 dirt=surfaceRead(tRoadAge,at/7.3,ax2/7.3,ay2/7.3).rgb-.502;
    block*=1.+.62*dirt.r+.34*dirt.b;
  }
  // Trodden chewing gum, a hand's width to a metre apart.
  if(rdFw<.02){
    vec2 g=stPos*1.7,gi=mod(floor(g),1024.);
    float r=length(fract(g)-.2-.6*vec2(trH(gi+5.),trH(gi+13.)))/1.7;
    block*=1.-.42*step(.55,trH(gi+29.))*(1.-S(.011,.017+rdFw,r))*(1.-S(.008,.02,rdFw));
  }
`);
  c = once(c, 'stPaved=isWalk*stNear;', 'stPaved=isWalk*stNear;if(isWalk>.5)stGrain=0.;');
  c = once(c, '  if(cw<.92+ax){', '  walkHeight=-.11*slab.y;\n  if(cw<.92+ax){');
  // Kerb stones: street dirt climbs from the gutter, joints hold it, every metre is its own cut of granite.
  c = once(c, 'vec3 kerb=vec3(.41,.405,.38)*speck*(1.-.43*cut+.1*rim);', `vec3 kerb=vec3(.41,.405,.38)*speck*(1.-.6*cut+.1*rim);
    float soil=uRoadAge*uTrace>.5?surfaceRead(tRoadAge,vec2(cl,cw)/3.7,uvDx.yx/18.5,uvDy.yx/18.5).b-.502:0.;
    kerb*=(.80+.24*trH(vec2(mod(floor(cl),512.),9.)))*clamp(1.+1.1*soil,.55,1.15)*(1.-.28*(1.-S(.0,.09,cw)));`);
  c = once(c, '(.91+.20*rib)*(1.-.29*cut);', '(.91+.20*rib)*(1.-.42*cut)*(.76+.28*trH(vec2(mod(floor(cl/.3),512.),4.)))*clamp(1.+1.2*soil,.5,1.12);');
  // Derivatives are taken before any branch.
  c = once(c, 'float isWalk=step(.5,rdDet)', 'vec2 uvDx=dFdx(vRdUv)*5.,uvDy=dFdy(vRdUv)*5.;\nfloat isWalk=step(.5,rdDet)');
  // Carriageway.
  c = once(c, 'col*=(1.-.19*wt-.05*boxW)*(1.+stGrain*1.85)*(1.-stWear);', `
RoadAge age=RoadAge(1.,0.,0.,0.,0.);
if(uRoadAge*uTrace>.5){
    float jl=(laneF-floor(laneF+.5))*lw;
  age=roadAge(vec2(ac,al),uvDx,uvDy,-hw+.6,hw-.6,jl,floor(laneF+.5),1.-isExp);
  // Oil drips between the wheels, tyres scrub the stone pale either side.
  float oil=(1.-S(.05,.52,abs(laneU-.5)*lw))*inRoad*S(-1.,2.,jDist);
  col*=1.32*age.tone*(1.-.17*oil*(1.-.7*age.fresh))*(1.+.17*wt);
  col=mix(col,vec3(.021,.021,.022),.82*age.seam);
  col*=1.-.8*age.crack;
}
col*=(1.-.19*wt-.05*boxW)*(1.+stGrain*1.85*(1.-.45*age.fresh))*(1.-stWear);`);
  c = once(c, 'pAlpha=.90+.10*S(.25,.72,grit);', `pAlpha=.90+.10*S(.25,.72,grit);
if(uRoadAge*uTrace>.5){
  // Every dash has its own age. Paint goes first where tyres cross it and where the road was dug up.
  float own=trH(vec2(mod(floor(al/8.),512.),floor(laneF+.5)+40.));
  pAlpha*=1.-clamp(.06-1.1*stGrain+.24*own+.62*S(.05,.5,age.loss)*(.4+own)+.35*age.crack,0.,.8);
  pAlpha*=1.-.9*age.seam;
}`);
  // Crossings and stop lines.
  c = once(c, 'diffuseColor.rgb=vec3(.67,.66,.62)*wr;rdRough=.77+.05*(1.-wr);', `diffuseColor.rgb=vec3(.67,.66,.62)*wr;rdRough=.77+.05*(1.-wr);
if(uRoadAge*uTrace>.5){
  float tread=1.-S(.05,.52,abs(abs(fract(ac/3.2)-.5)*3.2-.75));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.102,.097),paintLoss(vec2(ac,al)/5.1,uvDx/5.1,uvDy/5.1,.07+.2*tread-1.1*stGrain));
}
`);
  // Stop lines, arrows and hatching laid as separate shapes.
  c = once(c, ':vColor.rgb;\nrdRough=.74;\n}\nelse if(abs(rdDet-8.)', `:vColor.rgb;
rdRough=.74;
if(uRoadAge*uTrace>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.102,.097),paintLoss(stPos/5.12,stDx/5.12,stDy/5.12,.10-1.1*stGrain));
}
else if(abs(rdDet-8.)`);
  // Bus lanes: the red coat goes where the wheels run.
  c = once(c, 'inBus*.44*busF);', 'inBus*.44*busF*(1.-clamp(.36*wt+.5*S(.05,.5,age.loss),0.,.55)*step(.5,uRoadAge*uTrace))*(1.-age.fresh));');
  // Alleys and paths.
  c = once(c, 'diffuseColor.rgb*=(1.+stGrain*1.85)*(1.-stWear);rdRough=.88', `if(uRoadAge*uTrace>.5&&rdDet>=-.005){
  vec2 rp=vRdUv*5.;
  RoadAge age=roadAge(rp,uvDx,uvDy,-1.7,1.7,rp.x,3.,step(rdDet,.005));
  diffuseColor.rgb*=age.tone;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026),.75*age.seam);
  diffuseColor.rgb*=1.-.72*age.crack;
}
diffuseColor.rgb*=(1.+stGrain*1.85)*(1.-stWear);rdRough=.88`);
  set('color_fragment', c);
  return road;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const source = readFileSync(path, 'utf8'), data = JSON.parse(source);
  const packed = JSON.stringify(Object.assign(data, { road: install(data.road), ui: data.ui.pbr.includes('road_age') ? data.ui : { ...data.ui, pbr: [...data.ui.pbr, 'road_age'] } }));
  if (process.argv.includes('--write')) writeFileSync(path, packed);
  else if (packed !== source) { console.error('road-age: shader is stale, run with --write'); process.exit(1); }
  console.log('[PASS] road age shader');
}
