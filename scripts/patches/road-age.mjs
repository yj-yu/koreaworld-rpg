// Ageing of asphalt, lane paint, pavement and paved forecourts near the viewer.
// node scripts/patches/road-age.mjs --write   (--check, the default, only verifies the installed shader)
// The approach (a photograph seen from above, laid over the fine grain so that a road never looks evenly grey)
// follows the ground of the public Bike NYC demo, https://bikenyc.netlify.app/. The code here is our own.
// Photographs: scripts/textures/build-road-age.mjs. Where repairs, cracks and paving types fall is an estimate.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { LETTERS } from '../../public/structs/bus-words.js';

// Every device draws the same road from one or two reads a pixel. uTrace is only set while the desktop High, Ultra and
// Cinematic lighting pass draws the street, and buys further reads for detail within a few metres of the camera.
// Adding ?roadage=0 to the address leaves the map out on any device.
const path = new URL('../../public/data/streamer-shaders.json', import.meta.url);

const cover = `// Coverage of a line w metres wide at distance d, seen through a pixel f metres wide.
float ageLine(float d,float w,float f){return (1.-S(.5*w,.5*w+f,abs(d)))*min(1.,w/f);}
`;
const blocks = `// Korean pavements: 200 x 100 mm blocks in herringbone, 300 mm squares, 600 x 300 mm stone.
// Returns brightness, and joint coverage in y.
// Seen along the street the joints that run with it stay drawn for 15 to 20 m, because a pixel there is narrow across them: each direction
// is filtered with its own pixel size, and the tone of single blocks fades only once a pixel is wider than a block. The dark line is the
// joint with the chamfered edges on both sides, 7 mm (brick) to 10 mm (block and stone): an estimate by eye (추정), as is the pixel share .75.
vec2 pavers(vec2 p,float kind,vec2 f,out vec4 profile){
  vec2 edge,side;
  float batch;
  float joint,tone,lot=1.;
  vec2 size=vec2(.15),g=.75*f;
  if(kind<.5){
    vec2 q=p*10.,c=floor(q),l=q-c;
    float k=mod(c.x-c.y,4.);
    vec2 span=vec2(2.,1.);
    if(k<1.5){l.x+=k;c.x-=k;}
    else{span=span.yx;if(k<2.5){l.y+=1.;c.y-=1.;}}
    vec2 d=min(l,span-l)*.1;
    side=sign(2.*l-span);
    joint=max(ageLine(d.x,.007,g.x),ageLine(d.y,.007,g.y));
    edge=d;
    float h=trH(mod(c,512.)+3.);
    batch=h;
    tone=h<.2?.76:h<.36?1.13:.96+.08*fract(h*9.);
  }else{
    size=kind<1.5?vec2(.3):vec2(.3,.6);
    vec2 q=p/size;
    if(kind>1.5)q.y+=.5*mod(floor(q.x),2.);
    vec2 c=floor(q),l=(q-c)*size,d=min(l,size-l);
    side=sign(2.*l-size);
    joint=max(ageLine(d.x,.010,g.x),ageLine(d.y,.010,g.y));
    edge=d;
    float h=trH(mod(c,512.)+7.);
    batch=h;
    tone=kind<1.5?.92+.16*h:(h<.13?.84:.95+.11*fract(h*7.));
    // Some joints are packed with dirt and others washed out. One stone in thirty is new, one in forty has lost a corner.
    float other=trH(mod(c,512.)+71.);
    joint*=mix(.35,1.3,trN(p*.9+31.));
    if(other<.033)tone*=1.17;
    else if(other<.058)joint=max(joint,.75*(1.-S(.045,.05+max(f.x,f.y),length(d)+.05*(trN(p*31.)-.5)))*step(l.x,.5*size.x)*step(.5*size.y,l.y));
    // Blocks come by the pallet and pallets differ a little in colour: the laid area changes tone in zones of some metres, longer along the
    // street, with edges that follow the blocks. Seen from far these zones remain when single blocks no longer show. 12 % range is an estimate (추정).
    lot=.94+.12*trN(mod(c,512.)*size*vec2(.31,.11)+kind*17.);
  }
  // At eye level, broad chamfers roll down to the narrow joint. Fade
  // across each edge separately when looking along a row at a low angle.
  profile=vec4(0.);
  if(uTrace>.5&&min(f.x,f.y)<.023){
    vec2 visible=1.-smoothstep(vec2(.004),vec2(.023),f);
    float w=kind<.5?.009:.014;
    vec2 lip=1.-smoothstep(vec2(.002),w+.5*g,edge);
    vec2 fall=side*visible*lip*(1.-lip);
    lip*=visible;
    profile=vec4(max(lip.x,lip.y),(batch-.5)*(1.-S(.012,.044,max(f.x,f.y))),fall);
  }
  vec2 n=f/size;
  return vec2(mix(tone,.99,S(.35,1.5,max(n.x,n.y)))*lot,joint);
}
vec2 pavers(vec2 p,float kind,vec2 f){
  vec4 ignored;
  return pavers(p,kind,f,ignored);
}
`;

const real = x => String(x).replace(/^(-?)0\./, '$1.').replace(/^(-?\d+)$/, '$1.');
const vec = (...p) => `vec2(${p.map(real)})`;
const strokes = ({ bars = [], legs = [], rings = [] }) => [
  ...bars.map(([x, y, w, h]) => `busBar(p,${vec(x, y)},${vec(w, h)},f)`),
  ...legs.map(([a, b, c, d]) => `busLeg(p,${vec(a, b)},${vec(c, d)},f)`),
  ...rings.map(([x, y, w, h]) => `busRing(p,${vec(x, y)},${vec(w, h)},f)`)
].map(s => `m=max(m,${s});`).join('');
const busWord = `float busWord(vec2 p,float n,vec2 f){
  float m=0.;
${LETTERS.map((letter, n) => `  ${n ? 'else ' : ''}${n < 3 ? `if(n<${n}.5)` : ''}{${strokes(letter)}}`).join('\n')}
  return m;
}
`;

const helpers = `/* road age */
uniform sampler2D tRoadAge;uniform float uRoadAge;
vec3 surfaceRead(sampler2D source,vec2 uv,vec2 dx,vec2 dy); // defined with the scans below
struct RoadAge {float tone;float seam;float crack;float loss;};
${cover}// p is metres across and along the road. Stains stay inside the lateral range x0 to x1.
// joint is the distance to the nearest seam between two paved lanes.
RoadAge roadAge(vec2 p,vec2 dx,vec2 dy,float x0,float x1,float joint,float lane,float dig){
  RoadAge r=RoadAge(1.,0.,0.,0.);
  vec2 f=max(abs(dx)+abs(dy),vec2(.004));
  // Lay the photograph along the road, where its tyre arcs and long cracks belong.
  // Broad tones follow the ground, not the strip, so two roads that overlap at a junction agree.
  vec3 wide=surfaceRead(tRoadAge,vR01L.xz/32.,dFdx(vR01L.xz)/32.,dFdy(vR01L.xz)/32.).rgb;
  float a=wide.r-.502,b=wide.b-.502,damp=0.,coarse=max(f.x,f.y);
  // Beyond half a metre a pixel both of these have averaged out.
  if(coarse>=.5)b=0.;
  else if(uTrace<.5)b*=1.-S(.25,.5,coarse);
  else{
    vec2 turn=vec2(1.,-1.)/11.3;
    float near=1.-S(.25,.5,coarse);
    b=near*(surfaceRead(tRoadAge,p*turn+.37,dx*turn,dy*turn).b-.502);
    // Damp and oil-soaked ground with a ragged edge.
    damp=S(.10,.17,.35*b-wide.b+.502)*near;
  }
  // Something was spilled or a pipe leaked: a few metres of dark ground with a torn outline.
  if(coarse<1.){
    float id=floor(p.y/21.+x1),near=1.-S(.5,1.,coarse);
    vec2 key=vec2(mod(id,509.),floor(x1*5.));
    if(trH(key+41.)<.42){
      vec2 q=vec2(p.x-mix(x0+1.,x1-1.,trH(key+43.)),(fract(p.y/21.+x1)-.5)*21.-6.*(trH(key+47.)-.5));
      float d=length(q/(vec2(.9,1.4)+vec2(1.1,2.2)*trH(key+53.)))+1.9*a+.9*b;
      damp=max(damp,near*(1.-S(.94,1.+.6*coarse,d))*(1.15+.8*S(.8,.95,d)));
    }
  }
  // Stretches differ in age. They fade into each other over tens of metres, so no edge shows.
  float year=trN(r03(vR01L.xz,.011,1024.));
  r.tone=(1.+.40*a+.20*b)*mix(.86,1.17,year);
  r.tone*=1.-.17*damp;
  r.loss=b*1.5-a*1.1+year*.24;
  // A few strong shapes: oil dropped by a waiting car, dried to a dark patch with a crisp torn edge.
  if(coarse<.5){
    float bed=(p.x-x0)/3.3,mark=floor(bed),at=p.y/9.5+trH(vec2(mark,83.)),id=floor(at);
    vec2 key=vec2(mod(id,509.),mark+floor(x1*5.));
    float pick=trH(key+89.);
    if(pick<.24){
      vec2 q=vec2((fract(bed)-.5)*3.3-.7*(trH(key+97.)-.5),(fract(at)-.5)*9.5-3.5*(trH(key+101.)-.5));
      float torn=1.5*a+1.2*b+.42*(trN(p*2.6)-.5)+.22*(trN(p*9.)-.5)*(1.-S(.05,.15,coarse));
      float d=length(q/(vec2(.28,.42)+vec2(1.3,2.9)*pick))+torn;
      // Taper off before the edge of the cell, or the stain would end in a straight line.
      d+=2.*S(.9,1.6,abs(fract(bed)-.5)*3.3)+2.*S(3.2,4.6,abs(fract(at)-.5)*9.5);
      float inside=(1.-S(.96-.5*coarse,1.+coarse,d))*(1.-S(.3,.5,coarse));
      // Darkest in a rim where the edge dried last.
      r.tone*=1.-inside*(.22+.14*S(.72,.97,d));
      r.loss+=.08*inside;
    }
  }
  // Tyres polish two dark tracks into each lane, deeper where traffic brakes and gone where a stretch is young.
  // Tunnel floors include a shoulder beyond the painted edge. Repeating
  // the lane frame there would add another pair of wheel tracks each time.
  if(coarse<1.2&&p.x>=x0&&p.x<=x1){
    float track=(1.-S(.12,.46,abs(abs(joint)-.82)))*(.55+.9*trN(vec2(p.y*.055,lane*7.+step(0.,joint)*3.)))*(1.-.6*S(.04,.2,coarse))*(1.-S(.6,1.2,coarse));
    r.tone*=1.-(.22+.12*a)*track;
  }
  if(dig<.5||coarse>2.5)return r;
  if(coarse<.3){
    // Open cracks follow the seam between paved lanes, and wander inside some lanes.
    float at=p.y/11.+lane*.31,run=floor(at),pick=trH(vec2(mod(run,512.)+3.,lane+21.));
    float ends=S(0.,.16,fract(at))*(1.-S(.6+.3*pick,.7+.3*pick,fract(at)));
    // Most lanes have no crack here, and one along a seam strays from it by .17 m at most.
    if(pick<.36?abs(joint)>.51:pick<=.78)return r;
    // Poured tar runs thick and thin and has worn through in places.
    float pour=trN(p*1.7)*.7+trN(p*5.3)*.3;
    // Off the seam by up to a hand, the way old joints break up.
    float stray=joint+.16*(trN(vec2(p.y*.31,lane*5.))-.5)+.13*(trN(vec2(p.y*1.9,lane*9.))-.5)+.05*(trN(vec2(p.y*7.,lane*3.))-.5);
    vec2 uv=vec2(.128+clamp(stray,-.33,.33)/3.,p.y/3.);
    float m=0.;
    if(pick<.36&&abs(stray)<.33){
      m=surfaceRead(tRoadAge,uv,dx/3.,dy/3.).g;
      // Crews pour tar over the worst third of a run.
      float third=fract(at)*3.,sealed=step(.66,trH(vec2(mod(run,512.)+9.,floor(third)+lane*3.)));
      sealed*=S(0.,.08,.5-abs(fract(third)-.5));
      r.seam=max(r.seam,sealed*ends*ageLine(stray+.02*b,.07+.05*pour,f.x)*S(.2,.45,pour));
      m*=1.-sealed;
    }
    else if(pick>.78)m=.9*surfaceRead(tRoadAge,vec2(p.x,-p.y)/3.1+pick,dx/3.1,dy/3.1).g;
    r.crack=m*ends*S(.25,.5,pour+.12);
  }
  return r;
}
${blocks}// Pigment lost from a painted shape, 0 to .8. The photograph decides where the stone shows through.
float paintLoss(vec2 uv,vec2 dx,vec2 dy,float wear){
  // Broad wear decides where the film is thin. There it breaks into specks the size of the stones, not into blots.
  vec3 z=surfaceRead(tRoadAge,uv+.37,dx,dy).rgb-.502,w=z;
  if(uTrace>.5)w=surfaceRead(tRoadAge,uv*vec2(11.,9.),dx*vec2(11.,9.),dy*vec2(11.,9.)).rgb-.502;
  float thin=z.b*.8-z.r*.6,speck=w.b*.9-w.r*.7;
  return clamp(wear+.1*S(-.15,.3,thin)+.66*S(.05,.34,thin*.9+speck),0.,.8);
}
// Tyres rub a crossing thin in two tracks per lane. The film goes from the tops of the stones first, so it
// breaks into fine specks and streaks along the road, with few whole chips.
float zebraLoss(vec2 uv,vec2 dx,vec2 dy,float tread,float grain){
  float rough=max(0.,.08-.9*grain);
  vec3 z=surfaceRead(tRoadAge,uv+.37,dx,dy).rgb-.502,w=z;
  if(uTrace>.5){
    vec2 k=vec2(3.1,.55);
    w=surfaceRead(tRoadAge,uv*k+.11,dx*k,dy*k).rgb-.502;
    k=vec2(13.,7.);
    vec3 f=surfaceRead(tRoadAge,uv*k,dx*k,dy*k).rgb-.502;
    grain=.75*grain+.5*f.b-.4*f.r;
  }
  float thin=.17+.38*tread+.9*z.b+.8*w.b-.6*w.r;
  return clamp(rough+.85*S(.26,1.,thin+1.9*grain)+.10*S(-.2,.3,z.b-w.r)+.3*S(.2,.36,z.b*.7-w.r*.6),0.,.86);
}
// The words 버스전용, one syllable under the other, as strokes of road paint. p is metres from the middle of a
// 1.5 x 2.1 m letter as the driver sees it, n counts letters from the top, f is the size of a pixel in metres.
float busBar(vec2 p,vec2 c,vec2 h,vec2 f){vec2 k=1.-S(-.5*f,.5*f,abs(p-c)-h);return k.x*k.y;}
float busLeg(vec2 p,vec2 a,vec2 b,vec2 f){
  float t=clamp((a.y-p.y)/(a.y-b.y),0.,1.),w=.10;
  return (1.-S(w-.5*f.x,w+.5*f.x,abs(p.x-mix(a.x,b.x,t))))*busBar(p,.5*(a+b),vec2(9.,.5*(a.y-b.y)),f);
}
float busRing(vec2 p,vec2 c,vec2 r,vec2 f){
  vec2 q=(p-c)/r;float l=length(q),a=max(f.x,f.y);
  return ageLine((l-1.)*mix(r.y,r.x,abs(q.x)/max(l,.01)),.2,a);
}
${busWord}/* /road age */`;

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
  vec4 profile;
  vec2 slab=pavers(vec2(cw,cl),kind,footprint,profile);
  float block=slab.x*(1.-.56*slab.y);
  // Lighter worn edges give way to dirt at the bottom of the groove.
  float bevel=profile.x;
  block*=(1.+bevel*(.46-.63*slab.y))*(1.+.27*profile.y);
  if(uRoadAge>.5){
    vec2 at=vec2(cl,cw),ax2=uvDx.yx*.2,ay2=uvDy.yx*.2;
    vec3 dirt=surfaceRead(tRoadAge,at/7.3,ax2/7.3,ay2/7.3).rgb-.502;
    block*=1.+.62*dirt.r+.34*dirt.b;
    // Spilled drinks and leaking bin bags: a torn dark patch every few metres, running off toward the kerb.
    float spill=floor(cl/3.3),lot=trH(vec2(mod(spill,512.),floor(kind)+61.));
    if(lot<.4&&rdFw<.25){
      vec2 q=vec2((fract(cl/3.3)-.5)*3.3-1.2*(trH(vec2(mod(spill,512.),67.))-.5),cw-.8-2.6*trH(vec2(mod(spill,512.),71.)));
      q.x*=q.y<0.?2.1:1.;
      q.y*=q.y<0.?.42:1.;
      float d=length(q)/(.3+1.2*lot)+1.7*dirt.r+1.1*dirt.b;
      block*=1.-.42*(1.-S(.72,1.08,d))*(1.-S(.12,.25,rdFw))*(.8+.5*S(.6,.9,d));
    }
    // Soot gathers along the kerb. One slab in fourteen has cracked under a delivery van.
    block*=1.-.24*(1.-S(.2,.75,cw+1.4*dirt.b));
    if(kind>.5&&uTrace>.5&&rdFw<.05){
      float broken=step(.93,trH(mod(floor(vec2(cw,cl)/(kind>1.5?vec2(.3,.6):vec2(.3))),512.)+37.));
      block*=1.-.7*broken*surfaceRead(tRoadAge,vec2(cw,cl)/2.9,uvDx/14.5,uvDy/14.5).g;
    }
  }
  // Trodden chewing gum, a hand's width to a metre apart.
  if(rdFw<.03){
    vec2 g=stPos*2.3,gi=mod(floor(g),1024.);
    float r=length(fract(g)-.2-.6*vec2(trH(gi+5.),trH(gi+13.)))/2.3;
    block*=1.-.46*step(.45,trH(gi+29.))*(1.-S(.011,.017+rdFw,r))*(1.-S(.012,.03,rdFw));
  }
`);
  c = once(c, 'stPaved=isWalk*stNear;', 'stPaved=isWalk*stNear;if(isWalk>.5)stGrain=0.;');
  // The guide line runs where people walk, inside the row of trees, poles and planters. A 1.8 m pavement has no room for one.
  c = once(c, 'abs(cw-.57));\n', 'abs(cw-2.35));\n');
  c = once(c, '  if(cw<.92+ax){', '  walkHeight=-.11*slab.y;\n  walkHeight-=bevel*(.078+.045*profile.y);\n  if(cw<.32+ax||abs(cw-2.35)<.35+ax){');
  c = once(c, 'S(.35-ax,.35+ax,abs(cw-.57))', 'S(.35-ax,.35+ax,abs(cw-2.35))');
  c = once(c, 'fract((cw-.42)/.075)', 'fract((cw-2.2)/.075)');
  // Kerb stones: street dirt climbs from the gutter, joints hold it, every metre is its own cut of granite.
  c = once(c, 'vec3 kerb=vec3(.41,.405,.38)*speck*(1.-.43*cut+.1*rim);', `vec3 kerb=vec3(.41,.405,.38)*speck*(1.-.6*cut+.1*rim);
    float soil=uRoadAge*uTrace>.5?surfaceRead(tRoadAge,vec2(cl,cw)/3.7,uvDx.yx/18.5,uvDy.yx/18.5).b-.502:0.;
    kerb*=(.80+.24*trH(vec2(mod(floor(cl),512.),9.)))*clamp(1.+1.1*soil,.55,1.15)*(1.-.28*(1.-S(.0,.09,cw)));`);
  c = once(c, '(.91+.20*rib)*(1.-.29*cut);', '(.91+.20*rib)*(1.-.42*cut)*(.76+.28*trH(vec2(mod(floor(cl/.3),512.),4.)))*clamp(1.+1.2*soil,.5,1.12);');
  // Derivatives are taken before any branch.
  c = once(c, 'float isWalk=step(.5,rdDet)', 'vec2 uvDx=dFdx(vRdUv)*5.,uvDy=dFdy(vRdUv)*5.;\nfloat isWalk=step(.5,rdDet)');
  // Stones of 5 to 10 mm close up, where the shared grain is too coarse. 1.625 repeats a metre divides the 8192 m origin step.
  c = once(c, 'stPaved=isWalk*stNear;', `if(uRoadAge*uTrace>.5&&stRoad>.5&&rdFw<.014){
  float close=1.-S(.004,.014,rdFw);
  float stones=surfaceRead(map,mat2(0.,1.625,-1.625,0.)*stPos,mat2(0.,1.625,-1.625,0.)*stDx,mat2(0.,1.625,-1.625,0.)*stDy).r-.502;
  stGrain=mix(stGrain,.4*stGrain+.85*stones,close);
}
stPaved=isWalk*stNear;`);
  // Tar is smoother than stone.
  c = once(c, 'rdRough=clamp(.93-.15*wt-.03*boxW+(grit-.5)*.05,.75,.96);', 'rdRough=clamp(.93-.15*wt-.03*boxW+(grit-.5)*.05-.34*age.seam,.55,.96);');
  // Carriageway.
  c = once(c, 'col*=(1.-.19*wt-.05*boxW)*(1.+stGrain*1.85)*(1.-stWear);', `
RoadAge age=RoadAge(1.,0.,0.,0.);
if(uRoadAge>.5){
  // Lanes are counted from the middle on both sides. Keep the side, or cracks and tar on the centre line come out mirrored.
  float jl=(laneF-floor(laneF+.5))*lw,roadSide=(sharedRoad?ribbonX+hw-med:isOne>.5?1.:ac)<0.?-1.:1.;
  age=roadAge(vec2(ribbonX,al),uvDx,uvDy,-hw+.6,hw-.6,jl*roadSide,floor(laneF+.5)*roadSide,1.-isExp);
  // Oil drips between the wheels, tyres scrub the stone pale either side.
  float oil=(1.-S(.05,.52,abs(laneU-.5)*lw))*inRoad*S(-1.,2.,jDist)*(1.+1.1*(1.-S(5.,20.,jDist)));
  col*=1.32*age.tone*(1.-(.13+.22*S(.02,.3,-age.loss))*oil)*(1.+.17*wt);
  col=mix(col,vec3(.021,.021,.022),.82*age.seam);
  col*=1.-.8*age.crack;
}
col*=(1.-.19*wt-.05*boxW)*(1.+stGrain*1.85)*(1.-stWear);`);
  c = once(c, 'pAlpha=.90+.10*S(.25,.72,grit);', `pAlpha=.90+.10*S(.25,.72,grit);
if(uRoadAge>.5){
  // Every dash has its own age. Paint goes first where tyres cross it.
  float own=trH(vec2(mod(floor(al/8.),512.),floor(laneF+.5)+40.));
  pAlpha*=1.-clamp(.06-1.1*stGrain+.24*own+.62*S(.05,.5,age.loss)*(.4+own)*(.3+1.4*mac)+.35*age.crack,0.,.8);
  pAlpha*=1.-.55*age.seam;
}`);
  // Crossings and stop lines.
  c = once(c, 'diffuseColor.rgb=vec3(.67,.66,.62)*wr;rdRough=.77+.05*(1.-wr);', `diffuseColor.rgb=vec3(.67,.66,.62)*wr;rdRough=.77+.05*(1.-wr);
if(uRoadAge>.5){
  float tread=1.-S(.05,.52,abs(abs(fract(ac/3.2)-.5)*3.2-.75));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.102,.097)*(1.+1.2*stGrain),zebraLoss(vec2(ac,al)/5.1,uvDx/5.1,uvDy/5.1,tread,stGrain));
}
`);
  // Stop lines, arrows and hatching laid as separate shapes.
  c = once(c, ':vColor.rgb;\nrdRough=.74;\n}\nelse if(abs(rdDet-8.)', `:vColor.rgb;
rdRough=.74;
if(uRoadAge>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.102,.097),paintLoss(stPos/5.12,stDx/5.12,stDy/5.12,.10-1.1*stGrain));
}
else if(abs(rdDet-8.)`);
  // Bus lanes: the red coat goes where the wheels run.
  c = once(c, 'inBus*.44*busF);', 'inBus*.44*busF*(1.-clamp(.36*wt+.5*S(.05,.5,age.loss),0.,.55)*step(.5,uRoadAge)));');
  // Words on the bus lanes: material 9, laid by public/structs/bus-words.js.
  c = once(c, 'else if(abs(rdDet-8.)<.5)', `else if(abs(rdDet-9.)<.5){
  // Across from the left and up the lane, as the driver sees it. Four rows of letters fill 9.6 m.
  vec2 q=vec2(-vRdUv.x*5.,vRdUv.y*5.)*vec2(.2,.232);
  float row=clamp(floor(q.y/2.9),0.,3.);
  float ink=busWord(vec2(q.x,q.y-row*2.9-1.2),3.-row,clamp(vec2(rdAx*.2,rdAz*.232),.004,1.2));
  if(ink<.05)discard;
  if(uRoadAge>.5)ink*=1.-paintLoss(stPos/5.12,stDx/5.12,stDy/5.12,.12-1.1*stGrain);
  // The worn red coat shows through, and softens the edges of the letters.
  diffuseColor.rgb=mix(vec3(.13,.07,.06),vColor.rgb,ink);
  rdRough=.76;
}
else if(abs(rdDet-8.)<.5)`);
  // Alleys and paths.
  c = once(c, 'diffuseColor.rgb*=(1.+stGrain*1.85)*(1.-stWear);rdRough=.88', `if(uRoadAge>.5&&rdDet>=-.005){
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

// Forecourts and squares between the pavement and the buildings are part of the terrain.
const ground = `/* road age */
uniform sampler2D tRoadAge,tLots,tWall;uniform float uRoadAge;
${cover}${blocks}/* /road age */`;

export function installGround(terrain) {
  if (terrain[0].includes('/* road age */')) {
    terrain[0] = terrain[0].replace(/\/\* road age \*\/[\s\S]*?\/\* \/road age \*\//, () => ground);
    return terrain;
  }
  // vegetation.mjs owns everything after this marker.
  terrain[0] = once(terrain[0], '/* surface scans */', ground + '\n/* surface scans */');
  let c = terrain[1];
  // Edges of open lots wander by about a metre. Stall directions come in 16 steps of a quarter turn (cover 16 to 31).
  c = once(c, 'max(vColor.r,max(vColor.g,vColor.b))))*step', 'max(vColor.r,max(vColor.g,vColor.b))+uRoadAge*(.014*(tMi-.5)+.012*(tMs-.5))))*step');
  c = once(c, 'clamp((pR-1.001)/.02,0.,1.)', 'clamp(floor((pR-1.001)*750.+.5)/16.,0.,1.)');
  c = once(c, 'lotAsphalt=tAs;\n', `lotAsphalt=tAs;
// Land without houses, such as depots and storage yards: old asphalt and gravel in ragged fields, with the
// tracks of lorries and dry weeds. What really lies there is not known, so this is an estimate.
float bare=0.,court=0.,far=distance(vTrW,cameraPosition);
// Railway yards (cover 33 in src/chunk-format.js, dark with r / b = 1.23): crushed stone, browner under brake dust and oil.
float hue=vColor.r/max(vColor.b,1e-3),ballast=S(1.13,1.18,hue)*(1.-S(1.29,1.36,hue))*(1.-S(.16,.2,vColor.r+.03*(tMi-.5)))*tU;
if(uRoadAge>.5&&far<900.&&tU>.01&&tAs<.5&&ballast<.5){
  // Paved squares (cover 6, green 1.2 % above red) are swept: no gravel and weeds, however few houses stand around them.
  vec4 lotAt=textureGrad(tLots,vTrW.xz/4000.,vec2(0.),vec2(0.));
  float swept=tU*(1.-S(550.,900.,far))*(1.-S(1.003,1.009,vColor.g/max(max(vColor.r,vColor.b),1e-3)));
  // Courts of palaces and tombs: raked sand of weathered granite, darker where feet have packed it. The edge is ragged, not a line.
  court=S(.27,.45,lotAt.a+.3*(tMs-.5)+.1*(tMi-.5))*swept;
  bare=S(.12,.5,lotAt.b)*swept*(1.-court);
  if(court>.001){
    // The grain is that of a scanned surface, read twice at sizes and angles that never meet, so no repeat shows and it thins
    // out by itself with distance. Drawn lattices looked woven here.
    float pack=S(.42,.62,tMs+.15*(tMi-.5)),grit=0.;
    vec2 sandX=stDx*vec2(2.,-2.),sandY=stDy*vec2(2.,-2.);
    if(uFw<.12){
      mat2 fineLay=mat2(.8,.6,-.6,.8)*1.15,wideLay=mat2(.28,.96,-.96,.28)*.31;
      float fine=readScan(vec2(0.),fineLay*r03(vTrL.xz,1.,1024.),fineLay*sandX,fineLay*sandY).tint.g-1.;
      float wide=readScan(vec2(0.),wideLay*r03(vTrL.xz,1.,1024.),wideLay*sandX,wideLay*sandY).tint.g-1.;
      grit=uScans*(3.2*fine+2.4*wide)*(1.-S(.05,.12,uFw));
    }
    if(uFw<.03){
      // Small stones, a few to the square metre, each lit on one side.
      vec2 bed=mat2(.96,.28,-.28,.96)*r03(vTrL.xz,6.,1024.)+1500.,cel=floor(bed);
      float pick=trH(cel+7.);
      vec2 off=bed-cel-.25-.5*vec2(trH(cel+19.),trH(cel+43.));
      float size=.05+.09*fract(pick*37.);
      grit+=step(.8,pick)*(1.-S(size*.7,size,length(off)))*(.35+4.*off.x+.8*(fract(pick*91.)-.5))*(1.-S(.006,.025,uFw));
    }
    // Faint strokes of the broom.
    vec2 stroke=mat2(.8,-.6,.6,.8)*r03(vTrL.xz,1.,1024.)+1500.;
    grit+=.09*(trN(stroke*vec2(.45,9.)+tMs*2.)-.5)*(1.-pack)*(1.-S(.02,.06,uFw));
    tB=mix(tB,mix(vec3(.305,.262,.202),vec3(.235,.197,.148),pack)*(.86+.2*tMc+.1*tMi)*(1.+.6*grit),court);
  }
  if(bare>.001){
    float old=S(.40,.45,tMc+.2*(tMs-.5)+.07*(tMi-.5));
    float way=abs(trN(r03(vTrL.xz,.023,1024.))-.5),ruts=(1.-S(.004,.012+.02*uFw,abs(way-.017)))*(1.-S(1.,4.,uFw));
    vec3 yard=mix(vec3(.80,.77,.71)*(.78+.44*tMi),vec3(.42,.43,.45)*(.84+.32*tMs),old);
    yard*=1.-.24*ruts*(.4+tMi);
    tB=mix(tB,tB*yard,bare);
    float weeds=S(.52,.64,tMs+.25*(tMi-.5))*(1.-.75*old);
    tB=mix(tB,vec3(.19,.165,.095)*(.7+.6*tMi),.7*weeds*bare);
    lotAsphalt=max(tAs,bare*old);
  }
}
`);
  c = once(c, 'S(.82,.96,tN.y)*(1.-S(.24,1.35,uFw));', 'S(.82,.96,tN.y)*(1.-S(.24,1.35,uFw));\nlotStone*=(1.-S(0.,.4,max(bare,court)))*(1.-ballast);');
  // One grid of stones at a time: the enlarged photograph of pavers stays for devices without the map.
  c = 'vec2 lotSlope=vec2(0.);\n' + c;
  c = once(c, 'float paving=uStreetGrain*uF*(1.-tAs);', `float aged=step(.5,uRoadAge);
// Sealed lots leave out the picture of the city ground, whose slabs and hard-edged stains showed through. Fine stone and dust
// take its place, bleached in broad fields.
// The rim between two covers is a dark mix of both colours: lift it to the tone of the ground outside.
if(aged>.5){
  float rim=clamp(.205/max(max(vColor.r,vColor.b),.12),1.,1.6);
  tB*=mix(1.,rim,tU*(1.-max(max(tAs,court),ballast))*(1.-S(1.24,1.3,hue)));
  if(tAs>.001){
    float chip=uFw<.022?(trN(r03(vTrL.xz,61.,1024.))-.5)*(1.-S(.006,.022,uFw)):0.;
    tB=mix(tB,vColor.rgb*vec3(.95,.97,1.)*(.8+.28*tMc+.2*(tMi-.5)+.1*(tMs-.5))*(1.+.62*chip+.34*(uG-.5)*uF),tAs);
  }
}
if(ballast>.001){
  float grit=1.-S(.01,.06,uFw),bank=(trN(r03(vTrL.xz,5.,1024.))-.5)*(1.-S(.06,.25,uFw)),lump=trN(r03(vTrL.xz,23.,1024.))-.5,chip=trH(floor(r03(vTrL.xz,41.,1024.)+lump))-.5;
  vec3 bed=mix(vec3(.122,.108,.094),vec3(.09,.076,.062),S(.35,.7,tMs))*(.88+.24*tMi);
  tB=mix(tB,bed*(1.+grit*(.7*chip+.9*lump)+.5*bank),ballast);
}
float paving=uStreetGrain*uF*(1.-tAs)*(1.-ballast)*(1.-aged);`);
  c = once(c, `  tB*=mix(vec3(1.),stone,lotStone);
  lotGroove=max(lotGroove,lotStone*mortar);`, `  if(aged>.5){
    // Laid along the walls around it (src/lot-grid.js), so the joints meet the buildings squarely.
    vec2 lot=surfaceRead(tLots,(floor(vTrW.xz/125.)+.5)/32.,vec2(0.),vec2(0.)).rg*255.;
    float turn=lot.x*.00616;
    mat2 lay=mat2(cos(turn),-sin(turn),sin(turn),cos(turn));
    vec2 at=lay*(r03(vTrL.xz,5./3.,1024.)*.6),gx=lay*(stDx*vec2(2.,-2.)),gy=lay*(stDy*vec2(2.,-2.)),foot=max(abs(gx)+abs(gy),vec2(.0001));
    vec3 dirt=surfaceRead(tRoadAge,stUv*.25,stDx*.25,stDy*.25).rgb-.502;
    float grey=dot(tB,vec3(.3,.59,.11));
    tB=mix(tB,vec3(grey)*vec3(1.01,1.,.975),.55*lotStone);
    // Crystals of flamed granite and the sand in concrete, a few centimetres down to millimetres.
    float fleck=uTrace<.5||uFw>.02?0.:(trN(r03(vTrL.xz,71.,1024.))-.5)*(1.-S(.006,.02,uFw))+(trN(r03(vTrL.xz,190.,1024.))-.5)*(1.-S(.002,.007,uFw));
    if(lot.y>.5&&lot.y<1.5){
      // Concrete poured in bays of 3 m with sawn joints. It cracks from the corners and stays dark where water sits.
      vec2 gap=(.5-abs(fract(at/3.)-.5))*3.;
      mortar=.8*max(ageLine(gap.x,.008,foot.x),ageLine(gap.y,.008,foot.y));
      float split=uFw<.12?surfaceRead(tRoadAge,at/3.7,gx/3.7,gy/3.7).g*S(.44,.62,tMs):0.;
      float sat=S(-.04,.3,-dirt.b-.5*dirt.r+.3*(tMi-.5));
      stone=vec3(1.05,1.03,.985)*(1.+.26*fleck)*(1.-.5*mortar)*(1.+.5*dirt.r+.25*dirt.b)*(1.-.16*sat)*(1.-.6*split);
    }else{
      // The two noise bands already resolve the grains. Threshold them
      // smoothly so a chip does not fill a whole square at close range.
      if(uTrace>.5&&uFw<.008)fleck+=.42*S(-.12,.42,fleck)*(1.-S(.002,.008,uFw));
      // Blocks around houses. Granite 600 x 300 mm, or 300 mm squares, one kind for a few streets of offices.
      float kind=lot.y>1.5?0.:1.+step(.36,trH(floor(vTrW.xz/430.)+vec2(17.,3.)));
      vec4 profile;
      vec2 slab=pavers(at,kind,foot,profile);
      lotSlope=(profile.zw*lay)*lotStone*(.84+.44*profile.y);
      slab.x*=(1.+profile.x*(.46-.63*slab.y))*(1.+.27*profile.y);
      mortar=slab.y;
      stone=vec3(slab.x*(1.+.29*fleck)*(1.-.5*slab.y)*(1.+.46*dirt.r+.3*dirt.b));
    }
  }
  tB*=mix(vec3(1.),stone,lotStone);
  lotGroove=max(lotGroove,lotStone*mortar);`);
  c = once(c, 'tB=mix(tB,vec3(.6,.6,.56),pL);', `tB=mix(tB,vec3(.6,.6,.56),pL);
// The foot of walls: the building hides half the sky there, rain splashes soot and soil against it, and moss and dry weeds
// hold on where nobody walks. The distance to the wall comes from src/wall-map.js.
if(uRoadAge>.5&&far<900.&&tU>.01){
  vec3 wallAt=surfaceRead(tWall,vTrW.xz/2000.,vec2(0.),vec2(0.));
  float wallD=wallAt.r*8.-2.,here=tU*(1.-S(600.,900.,far));
  if(wallD<4.&&here>.001){
    float rag=wallD+(tMs-.5)*.9+(tMi-.5)*.35;
    float footDirt=1.-S(-.1,.8+.9*tMs,rag),footShade=1.-S(-.6,4.,wallD);
    tB*=1.-here*(.38*footDirt+.3*footShade);
    float moss=(1.-S(.05,.3,rag))*S(.5,.68,tMs)*(1.-ballast);
    tB=mix(tB,vec3(.075,.078,.045)*(.6+.8*tMi),.55*moss*here);
  }
}`);
  terrain[1] = c;
  terrain[3] = once(terrain[3], 'if(pW>.001)normal=', `// Forecourt blocks use the direction of the local wall grid.
if(dot(lotSlope,lotSlope)>.000001){
  pN=mix(tN,pN,pW)+vec3(lotSlope.x,0.,lotSlope.y)*(1.-trSn);
  pW=1.;
}
if(pW>.001)normal=`);
  return terrain;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const source = readFileSync(path, 'utf8'), data = JSON.parse(source);
  const packed = JSON.stringify(Object.assign(data, { road: install(data.road), terrain: installGround(data.terrain), ui: data.ui.pbr.includes('road_age') ? data.ui : { ...data.ui, pbr: [...data.ui.pbr, 'road_age'] } }));
  if (process.argv.includes('--write')) writeFileSync(path, packed);
  else if (packed !== source) { console.error('road-age: shader is stale, run with --write'); process.exit(1); }
  console.log('[PASS] road age shader');
}
