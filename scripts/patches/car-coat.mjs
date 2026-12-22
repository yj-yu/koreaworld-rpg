// Rebuild with node scripts/patches/car-coat.mjs --write (without --write it only checks that the baked shaders are current).
// Car bodies get a clear lacquer over the paint, metallic flake, road film, tyre rubber, alloy and rain drops.
// Traffic and parked vehicles read it from public/data/traffic-meta.json (veh), the car the player drives from
// public/data/streamer-shaders.json (plate). Both stay in the existing draw: no pass, no texture, no attribute, no CPU work.
//
// surface: before the lights, what the point on the body is made of. lacquer: after the lights, the second specular layer.
// Every vehicle uses the same two texts; the part before each says where the numbers come from.
//
// All amounts are estimates chosen by eye: white and saturated solid colours without flake, greys and dark colours half metallic;
// how dirty a car is follows the square of a per-car random number, so most are clean and a few are not.
// The road film (more towards the sill, broken up by noise, a random share per car) follows the idea of the car material in
// https://bikenyc.netlify.app, which its author offers for public use; the text here is written anew and nothing else was taken.
// Low-spec devices skip all of it (no CAR_CABIN on traffic, no CAR_COAT on the player's car).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { minifyGLSL } from '../vite-glsl-minify.mjs';

const glsl = s => minifyGLSL(s, false).trim();

const helpers = `
uniform float uWet;
float ctH(vec3 v){v=fract(v*.1031);v+=dot(v,v.zyx+31.32);return fract((v.x+v.y)*v.z);}
float ctN(vec2 v){
  vec2 a=floor(v),t=fract(v);t=t*t*(3.-2.*t);
  return mix(mix(ctH(vec3(a,1.)),ctH(vec3(a+vec2(1.,0.),1.)),t.x),mix(ctH(vec3(a+vec2(0.,1.),1.)),ctH(vec3(a+1.,1.)),t.x),t.y);
}
// Slope of the rain drops on a panel, in cells of 17 mm: sizes and places are random and most cells stay empty.
vec2 ctDrop(vec2 v){
  vec2 a=floor(v);float h=ctH(vec3(a,7.)),r=.13+.27*fract(h*17.);
  vec2 d=(fract(v)-.5-.3*vec2(fract(h*31.)-.5,fract(h*57.)-.5))/r;
  return h<.62?vec2(0.):d*(1.-smoothstep(.55,1.,dot(d,d)));
}`;

// ctP: the point on the car (metres, y up from the road). ctKind: 0 trim, 1 paint, 2 glass, 3 lamp cover, 4 wheel.
// ctSeed: 0 to 1 per car. ctArch: spray around the wheels.
const surface = `
float ctFar=length(vViewPosition),ctNear=1.-smoothstep(24.,48.,ctFar),ctRough=.05,ctSpark=0.;
vec3 ctNm=normal,ctUp=viewMatrix[1].xyz;
if(ctKind>.5&&ctKind<1.5){
  float hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
  float solid=max(smoothstep(.62,.8,lo),smoothstep(.55,.8,(hi-lo)/max(hi,.02))*smoothstep(.2,.5,hi));
  float flake=.55*(1.-solid);
  diffuseColor.rgb*=mix(1.,.86,smoothstep(.6,.9,lo));
  metalnessFactor=flake;
  roughnessFactor=mix(.5,.4,1.-solid);
  // single flakes, 4 mm, only while a pixel is smaller than one
  float cell=length(fwidth(ctP))*250.;
  if(cell<1.2){
    float h=ctH(floor(ctP*250.));
    ctSpark=flake*(1.-smoothstep(.5,1.2,cell))*h;
    diffuseColor.rgb*=1.+.34*flake*(1.-smoothstep(.5,1.2,cell))*(h-.5);
  }
}
// the cabin behind the glass is drawn as light (car-cabin.mjs), and the lacquer below is its only mirror
if(ctKind>1.5&&ctKind<2.5)diffuseColor.rgb=vec3(.004);
if(ctKind>3.5){
  float hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
  if(hi>.05){diffuseColor.rgb=vec3(.98,.99,1.)*min(hi*1.12,.68);metalnessFactor=.6;roughnessFactor=.3;}
  else{diffuseColor.rgb=diffuseColor.rgb*.5+.007;metalnessFactor=0.;roughnessFactor=.92;}
}
CT_NIGHT
// less sky reaches the sills and the lower doors, which face the road under the car
// black plastic and rubber seals still send back a few per cent (estimate)
if(ctKind<.5)diffuseColor.rgb=max(diffuseColor.rgb,vec3(.034,.035,.037));
if(ctKind<1.5)diffuseColor.rgb*=mix(.5,1.,smoothstep(.08,.62,ctP.y));
float ctFilm=0.;
if(ctNear>0.){
  float side=1.-abs(dot(normal,ctUp));
  vec2 at=abs(dot(normal,ctUp))>.7?ctP.xz:vec2(ctP.x*.6+ctP.z,ctP.y);
  float low=1.-smoothstep(.2,.86,ctP.y),n=.4*ctN(at*vec2(4.,2.)+ctSeed*40.)+.35*ctN(at*vec2(47.,19.))+.25*ctN(at*vec2(170.,90.));
  float dirt=.1+.4*ctSeed*ctSeed;
  ctFilm=dirt*(.6*low*low*side+.06+.3*ctArch*ctArch)*(.4+1.2*n)*(ctKind>3.5?.6:ctKind>1.5?.3:1.);
  ctFilm=clamp(ctFilm*ctNear*(1.-.55*uWet),0.,.72);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.185,.162)*(1.-.45*uWet),ctFilm);
  roughnessFactor=mix(roughnessFactor,.88,ctFilm);metalnessFactor*=1.-ctFilm;
  if(uWet>.05&&ctKind>.5&&ctKind<3.5){
    vec2 d=at*(abs(dot(normal,ctUp))>.7?vec2(58.):vec2(58.,40.));float cell=length(fwidth(d));
    if(cell<.62){
      d=ctDrop(d)*uWet*.6*(1.-smoothstep(.2,.62,cell));
      vec3 T=normalize(cross(ctUp+vec3(.013,0.,.017),normal));
      ctNm=normalize(normal+d.x*T+d.y*cross(normal,T));
    }
  }
}
// the numbers above again in the terms of lights_physical_fragment, which has run already
material.diffuseColor=diffuseColor.rgb;
material.diffuseContribution=diffuseColor.rgb*(1.-metalnessFactor);
material.metalness=metalnessFactor;
material.roughness=min(max(roughnessFactor,.045)+geometryRoughness,1.);
material.specularColorBlended=mix(material.specularColor,diffuseColor.rgb,metalnessFactor);
if(ctKind>1.5&&ctKind<2.5&&ctFar<110.){material.specularColorBlended=vec3(0.);material.specularF90=0.;}`;

// Schlick Fresnel at 1.5, the sky and ground of the environment map, the building fronts beside the car, and the sun with the
// shadow three.js just worked out for the layer below. What the lacquer reflects is taken away from the paint.
const lacquer = `
// nothing of it from 110 m on
if(ctKind>.5&&ctKind<3.5&&ctFar<110.){
  vec3 V=geometryViewDir;
  float nv=clamp(dot(ctNm,V),0.,1.),F=.04+.96*pow(1.-nv,5.);
  vec3 dn=fwidth(normal);
  float r=clamp(ctRough+.35*max(dn.x,max(dn.y,dn.z))+.5*ctFilm,.045,.5),share=(ctKind<2.5?1.:.55)*(1.-.8*ctFilm)*(ctKind>1.5?1.:1.-smoothstep(75.,110.,ctFar));
  vec3 R=reflect(-V,ctNm),up=viewMatrix[1].xyz,world=vec3(0.);
#ifdef USE_ENVMAP
  world=getIBLRadiance(V,ctNm,r);
#endif
  CT_STREET
  // the road right beside the car lies in the car's own shade
  float down=smoothstep(.0,-.35,dot(R,up));
  world*=mix(1.9,1.,F); // the game exposes for the street, so its sky is dimmer against sunlit paint than a real one: by eye
  world*=1.-.55*down*(1.-smoothstep(.3,1.1,ctP.y));
  float sun=0.;
#if NUM_DIR_LIGHTS>0
  vec3 L=directLight.direction,H=normalize(L+V);
  float nl=max(dot(ctNm,L),0.),nh=max(dot(ctNm,H),0.),a=max(r*r,.005),k=nh*nh*(a*a-1.)+1.;
  sun=min(a*a/(PI*k*k)*.25,30.)*nl*(.04+.96*pow(1.-max(dot(V,H),0.),5.))/max(.25,nl*nv);
  sun+=ctSpark>.0?step(.93,ctSpark/.55)*pow(nh,14.)*nl*.9:0.;
  world+=directLight.color*sun/max(F,.04);
#endif
  float keep=1.-F*share;
  // under a lacquer light never meets the paint at a grazing angle, so the paint has no bright rim of its own
  material.diffuseContribution*=keep;material.specularColorBlended*=keep;material.specularF90*=1.-share;
  reflectedLight.directDiffuse*=keep;reflectedLight.directSpecular*=keep;
  totalEmissiveRadiance=totalEmissiveRadiance*keep+world*F*share;
}`;

const street = `
  if(vStreet.x+vStreet.y>.03){
    vec3 Ro=cabO(R),So=cabO(directLight.direction);vec4 st=cabStreet(Ro,.03+r);float st0=smoothstep(.04,-.04,Ro.y);
    vec3 fill=vec3(0.);
#ifdef USE_ENVMAP
    fill=getIBLRadiance(up,up,1.);
#endif
    // the block on the sunny side shades the fronts across the street up to its roof line less the fall of the ray over 2 x 14 m
    float sx=max(abs(So.x),.03),cut=(So.x>0.?vStreet.x:vStreet.y)-2.*So.y/sx;
    float sunlit=smoothstep(cut-.1,cut+.1,Ro.y/max(abs(Ro.x),.03));
    world=mix(world,st.rgb*(.9*fill+directLight.color*RECIPROCAL_PI*max(-sign(Ro.x)*So.x,0.)*sunlit),st.a);
    if(n>.05){
      // after dark the same fronts show lit shops up to 4 m and scattered lit windows above them (estimated, not the real shops)
      float a=max(abs(Ro.x),.03),e=Ro.y/a,z=vStreet.z+14.*Ro.z/a,q=Ro.x>0.?3.:7.,w=.02+r;
      float bay=ctH(vec3(floor(z/6.),q,2.)),shop=smoothstep(-.09-w,-.05+w,e)*(1.-smoothstep(.2-w,.2+w,e))*step(.3,bay);
      shop*=mix(.7,smoothstep(.02,.1,abs(fract(z/6.)-.5)),1.-smoothstep(.1,.3,w));
      vec2 g=vec2(z/3.2,e*14./3.3),f=abs(fract(g)-.5);
      float lit=step(.74,ctH(vec3(floor(g),q)))*smoothstep(.47,.3,f.x)*smoothstep(.45,.3,f.y)*step(.24,e);
      vec3 warm=mix(vec3(1.,.72,.44),vec3(.8,.93,1.),fract(bay*7.));
      world+=n*st.a*(warm*shop*2.6+vec3(1.,.86,.66)*lit*.5);
      // the lamp-lit road in front of them, brighter where a shop shines on it
      world+=n*st0*vec3(1.,.9,.79)*(.45+.5*step(.3,bay)*exp(6.*min(e,0.)));
    }
  }`;

// Tail and brake lamps are the brightest red in the street after dark, and a small lamp lights the rear number plate.
const night = (n, on) => `if(${n}>.05){
  if(totalEmissiveRadiance.r>8.*totalEmissiveRadiance.g&&ctKind!=1.&&vCoat>-.5)totalEmissiveRadiance*=vec3(1.+1.5*${n},1.+7.*${n},1.+4.*${n});
  if(vCoat<-.5&&ctP.z<0.)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.95,.86)*(.55*${n}*${on});
}`;

// What each marked surface of a car is before the coat (aCoat of src/fleet/exterior.js, all devices): 1 paint, 2 glass, 3 and 4
// lamps, 5 and 6 the shuttle's lamp panels. The car the player drives lights its lamps here, along the outline of the lens;
// far away the gaps between the light points are averaged so they do not shimmer.
export const finish = glsl(`
if(vCoat>.5){
  bool glass=vCoat==2.;
  roughnessFactor=glass?.105:vCoat==1.?.255:.18;
  metalnessFactor=glass?.08:vCoat==1.?.29:.04;
  if(glass){
    float rim=1.-abs(dot(normal,normalize(vViewPosition)));
    diffuseColor.rgb=diffuseColor.rgb*.64+vec3(.012,.028,.045)+vec3(.07,.12,.16)*rim*rim;
  }
#ifdef FLEET_LED
  else if(vCoat>2.5){
    bool front=vCoat==3.||vCoat==5.;
    float x=abs(vLamp.x),y=vLamp.y;
    float cell=x*17.+y*4.;
    float led=mix(.46+.54*smoothstep(.04,.16,abs(fract(cell)-.5)),.89,smoothstep(.17,.65,fwidth(cell)));
    if(vCoat>4.5){
      vec2 q=abs(vec2(x-.93,y-.86))/vec2(.224,.136);
      float edge=max(q.x,q.y);
      if(edge<1.)diffuseColor.rgb=vec3(.016);
      led*=float(edge<.84&&(q.y>.54||x>1.07||front&&q.y<.27&&abs(fract(x*12.)-.5)<.31));
    }
    // The fleet model is rotated by pi relative to its root. Positive local X is left.
    if(x>.54 && (fleetTurn==3. || fleetTurn==(vLamp.x>0.?1.:2.))){
      diffuseColor.rgb=vec3(.93,.22,.006);
      totalEmissiveRadiance+=led*vec3(1.65,.42,.006);
    }else totalEmissiveRadiance+=led*(front?vec3(.78,.91,1.)*(.44+2.8*fleetNight):
      vec3(.10,.001,.003)+vec3(.28,.002,.005)*fleetNight+vec3(1.28,.003,.021)*fleetBrake);
  }
#endif
}else{
  roughnessFactor=.57;
  metalnessFactor=.03;
}`);

const include = '\n#include <lights_fragment_begin>\n';
const chunks = {
  // vehicles of the traffic system: the slot number and the cabin box give a car its own random number, uA and uW are its wheels
  traffic: [`
#ifdef CAR_CABIN
${helpers}
uniform float uA[5];uniform vec3 uW;
#endif`, `
#ifdef CAR_CABIN
vec3 ctP=vP.xyz;
float ctSeed=cabH(vec2(floor(vP.w+.5),uCab[4]*3.+uCab[0])),ctArch=0.,ctKind=0.;
#ifndef CAR_FINISH
float vCoat=0.;
#endif
#ifdef CAR_FINISH
ctKind=vLv<.5?4.:vCoat<.5?0.:min(vCoat,3.);
#else
ctKind=vLv<.5?4.:vC.a<.5&&max(diffuseColor.r,diffuseColor.g)>.09?1.:0.;
// windows of trucks and work vehicles have no mark of their own: dark blue, above the belt line
if(vLv>.5&&vC.a<.5&&ctP.y>.9&&diffuseColor.b<.3&&diffuseColor.b>.02&&diffuseColor.b>1.25*diffuseColor.r&&diffuseColor.b>1.02*diffuseColor.g){ctKind=1.;diffuseColor.rgb*=.3;}
#endif
if(uW.y>0.&&vLv>.5&&ctP.y<1.1){
  float e=9.;
  for(int i=0;i<5;i++)e=min(e,length(vec2(ctP.z-uA[i],ctP.y-uW.x))/uW.y);
  ctArch=1.-smoothstep(1.02,1.34,e);
  // spokes modelled as loose pieces keep the body colour of the instance: take it out again
  if(e<.96&&vB.a<.5&&uW.z>0.&&abs(ctP.x)>uW.z-.12){ctKind=4.;diffuseColor.rgb=min(diffuseColor.rgb/max(vC.rgb,vec3(.01)),vec3(.6));}
}
${surface.replace('CT_NIGHT', night('n', 'step(.5,pkd)'))}
#endif`, `
#ifdef CAR_CABIN
${lacquer.replace('CT_STREET', street)}
#endif`],
  // the car the player drives (src/fleet/exterior.js): no roof lines beside it, so it mirrors the sky and the ground only
  player: [`
#ifdef CAR_COAT
${helpers}
varying vec3 vCar;
#endif`, `
#ifdef CAR_COAT
vec3 ctP=vCar;float ctSeed=.3,ctArch=0.,ctKind=vCoat<.5?0.:min(vCoat,3.);
${surface.replace('CT_NIGHT', night('fleetNight', '1.'))}
#endif`, `
#ifdef CAR_COAT
${lacquer.replace('CT_STREET', '')}
#endif`],
};
// [declarations, everything that replaces #include <lights_fragment_begin>]
const bake = ([a, b, c]) => [glsl(a), glsl(b) + include + glsl(c)];
export const coatTraffic = bake(chunks.traffic), coatPlayer = bake(chunks.player);

const BEGIN = '\n/* clear coat */\n', END = '\n/* clear coat end */', CABIN = '\n/* cabin and street */\n';
export function applyCoat(meta) {
  const V = meta.veh;
  let s = V[2];
  const a = s.indexOf(BEGIN), b = s.indexOf(END);
  if (a >= 0) { if (b < a) throw Error('Unclosed clear coat block'); s = s.slice(0, a) + s.slice(b + END.length); }
  if (V.length < 6 || !s.includes('uNight') || s.split(CABIN).length !== 2 || s.includes('ctDrop')) throw Error('Vehicle shader changed');
  V[2] = s.replace(CABIN, () => BEGIN + coatTraffic[0] + END + CABIN);
  V[6] = coatTraffic[1];
  return meta;
}
export function applyPlayerCoat(shaders) {
  if (!shaders.plate?.[1]?.includes('vCoat')) throw Error('Player car shader changed');
  shaders.plate.splice(2, 9, ...coatPlayer, finish);
  return shaders;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const [name, apply] of [['traffic-meta', applyCoat], ['streamer-shaders', applyPlayerCoat]]) {
    const file = new URL('../../public/data/' + name + '.json', import.meta.url);
    const raw = readFileSync(file, 'utf8'), data = JSON.parse(raw);
    if (JSON.stringify(data) !== raw) throw Error('Unexpected encoding of ' + name);
    const next = JSON.stringify(apply(data));
    if (next === raw) continue;
    if (!process.argv.includes('--write')) throw Error('Rebuild the clear coat with --write');
    writeFileSync(file, next);
  }
}
