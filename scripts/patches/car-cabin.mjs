// Rebuild with node scripts/patches/car-cabin.mjs --write (without --write it only checks that the baked shader is current).
// Vehicle glazing shows the cabin behind it, and bus glass mirrors the building fronts beside it (car glass and paint: car-coat.mjs).
// Both stay in the existing draw: no pass, no texture, two flat varyings. Data: public/traffic-ext/car-cabin.js
// (cabin box per model as uCab, roof line beside each car as the instanced attribute aStreet).
//
// Cars, vans and trucks (CAR_SEATS): seats, wheel and sitters are solids, marched inside the cabin box (carMan below: head, hair, face, arms,
// belt), and seen this way up to 60 m. Coaches keep flat rounded cut-outs on two crossed planes per row.
// Simplifications, all estimates: build, clothes, hair and pose of the sitters; one driver in every moving
// car (until they get out), a front passenger in 30%, rear passengers in about 20%, 42% of bus seats taken; side and rear glass lets 32% of the light
// through, a windscreen 62%, bus glass 60%, the pane on the far side 28%; building fronts stand 14 m from the car, 16 m wide, with a floor every 3.3 m; their
// height is the measured roof line, their colour is not. Parked vehicles are empty. Low-spec devices skip all of it (no CAR_CABIN).
// City buses do not use the cut-outs: busRay() below traces seats, poles, straps, cockpit, driver and passengers as solids (46% of the
// seats and 42% of the standing places taken, side glass lets 65% through, both estimates).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { minifyGLSL } from '../vite-glsl-minify.mjs';

const BEGIN = '\n/* cabin and street */\n', END = '\n/* cabin and street end */', LAMP = '\n/* street lamp reflection */\n';
const glsl = s => minifyGLSL(s, false).trim();

export const cabinChunks = [
  // 0 vertex declarations
  glsl(`
#ifdef CAR_CABIN
attribute vec4 aStreet;flat varying vec3 vStreet;flat varying vec4 vCabQ;
#endif`),
  // 1 vertex main: the rotation from the car's axes to view space as a quaternion, the roof lines, and the distance driven along
  // the car's own heading (so the building fronts slide past in the mirror image)
  glsl(`
#ifdef CAR_CABIN
{
mat3 cq=mat3(modelViewMatrix)*mat3(instanceMatrix);
vCabQ=.5*sqrt(max(vec4(0.),1.+vec4(cq[0][0]-cq[1][1]-cq[2][2],cq[1][1]-cq[0][0]-cq[2][2],cq[2][2]-cq[0][0]-cq[1][1],cq[0][0]+cq[1][1]+cq[2][2])));
vCabQ.xyz*=vec3(cq[1][2]<cq[2][1]?-1.:1.,cq[2][0]<cq[0][2]?-1.:1.,cq[0][1]<cq[1][0]?-1.:1.);
vStreet=vec3(aStreet.xy*4.,mod(dot(instanceMatrix[3].xyz,instanceMatrix[2].xyz),256.));
if(aStreet.z>.5)vStreet.z=-1.-vStreet.z; // the driver has got out (traffic-ext/street-dents.js)
}
#endif`),
  // 2 fragment declarations and helpers that need nothing from the lighting code
  glsl(`
#ifdef CAR_CABIN
flat varying vec3 vStreet;flat varying vec4 vCabQ;uniform float uCab[6];
// view space to the car's axes (x left, y up, z forward)
vec3 cabO(vec3 v){vec3 u=-vCabQ.xyz;return v+2.*cross(u,cross(u,v)+vCabQ.w*v);}
float cabH(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);}
// Building fronts beside the car for a direction r in the car's axes: rgb = reflectance, a = share of the lobe they fill.
vec4 cabStreet(vec3 r,float blur){
  float top=r.x>0.?vStreet.x:vStreet.y;
  if(top<.03)return vec4(0.);
  float a=max(abs(r.x),.03),e=r.y/a;
  float s=max(vStreet.z,-1.-vStreet.z)+14.*r.z/a,side=r.x>0.?3.:7.;
  float b=mod(floor(s/16.+side*.11),16.);
  // neighbouring houses differ in height, so the mirrored skyline has steps that slide past (the average is the measured roof line)
  top*=.72+.56*cabH(vec2(b,side+11.));
  float m=(1.-smoothstep(top-blur,top+blur,e))*smoothstep(-.12-blur,-.02,e);
  if(m<.004)return vec4(0.);
  float sharp=clamp(1.-3.*blur,0.,1.);
  float tone=.2+.3*cabH(vec2(b,side));
  float rows=smoothstep(.25,.45,abs(fract(e*14./3.3)-.5));
  float cols=smoothstep(.2,.4,abs(fract(s/3.2)-.5));
  vec3 c=mix(vec3(tone)*vec3(1.,.96,.9),vec3(.05,.07,.09),rows*cols*sharp*(.35+.5*cabH(vec2(side,b))));
  return vec4(c,m);
}
// Clothes: half black, charcoal and navy, the rest beige, white and a few colours (estimated)
vec3 cabWear(vec2 v){
  float h=cabH(v),g=cabH(v+3.7);
  return h<.5?mix(vec3(.03,.032,.036),vec3(.07,.09,.15),g):h<.8?mix(vec3(.34,.27,.19),vec3(.62,.61,.58),g):.07+.17*pow(.5+.5*cos(6.283*(g+vec3(0.,.33,.67))),vec3(1.4)); // dark street clothes, beige and white, and a muted colour on one in five
}
#ifdef CAR_SEATS
// People and seats of a car, met as solids along the view ray. The parts of a body run into each other (carU), so there are no doll joints.
float carC(vec3 q,vec3 a,vec3 b,float r){vec3 d=b-a,e=q-a;return length(e-d*clamp(dot(e,d)/dot(d,d),0.,1.))-r;}
float carE(vec3 q,vec3 r){float k=length(q/r);return k*(k-1.)/max(length(q/(r*r)),1e-4);}
float carB(vec3 q,vec3 h,float r){vec3 a=abs(q)-h;return length(max(a,vec3(0.)))+min(max(a.x,max(a.y,a.z)),0.)-r;}
float carU(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
// Into the space of the head: it turns and nods about the top of the neck. turn = cosine and sine of the turn, then of the nod.
vec3 carHead(vec3 q,vec4 turn){
  q-=vec3(0.,.24,0.);
  q=vec3(turn.x*q.x-turn.y*q.z,q.y,turn.y*q.x+turn.x*q.z);
  return vec3(q.x,turn.z*q.y+turn.w*q.z,turn.z*q.z-turn.w*q.y)-vec3(0.,.1,.022);
}
// q: metres from the middle of the seat (x left, z forward) and above the belt line. who.x: 0 an empty seat, 1 a passenger, 2 the driver;
// who.y: half width of the seat; who.z: long hair from .5 on.
// Distance and material: 1 seat, 2 clothes, 3 skin, 4 hair, 5 trousers, 6 steering wheel
vec2 carMan(vec3 q,vec3 who,vec4 turn){
  vec3 b=vec3(q.x,q.y+.12,q.z+.135+.25*q.y),c=vec3(abs(q.x),q.y,q.z);
  vec2 r=vec2(.94*min(carB(b,vec3(who.y,.3,.012),.04),carB(vec3(c.x-(who.y>.25?.03:0.),q.y-.31,q.z+.185),vec3(.095,.05,.008),.03)),1.);
  if(who.x<.5)return r;
  bool drives=who.x>1.5;
  // arms: the driver holds the wheel at a quarter to three, the others rest their hands in the lap
  vec3 el=drives?vec3(.245,-.11,.15):vec3(.225,-.15,.06),ha=drives?vec3(.168,.035,.375):vec3(.075,-.185,.255);
  if(drives){
    vec3 w=q-vec3(0.,.0,.415);w=vec3(w.x,.93*w.y+.37*w.z,.93*w.z-.37*w.y);
    float ring=length(vec2(length(w.xy)-.178,w.z))-.0135;
    ring=min(ring,carB(w+vec3(0.,.0,-.02),vec3(.05,.035,.004),.02));
    ring=min(ring,carB(vec3(abs(w.x)-.1,w.y+.01,w.z-.008),vec3(.07,.012,.002),.006));
    if(ring<r.x)r=vec2(ring,6.);
  }
  float body=carC(vec3(q.x*.66,q.y,q.z),vec3(0.,-.29,.045),vec3(0.,.0,-.008),.108);
  body=carU(body,carC(c,vec3(0.,.098,-.02),vec3(.142,.078,-.022),.052),.09);
  body=carU(body,min(carC(c,vec3(.176,.066,-.018),el,.047),carC(c,el,ha,.036)),.035);
  body=carU(body,carC(q,vec3(0.,.1,-.012),vec3(0.,.155,.0),.056),.04); // the collar
  if(body<r.x)r=vec2(body,2.);
  float legs=carC(c,vec3(.085,-.3,.08),vec3(.13,-.26,.5),.074);
  if(legs<r.x)r=vec2(legs,5.);
  float skin=min(carC(q,vec3(0.,.12,-.004),vec3(0.,.27,.02),.047),carE(c-ha-(drives?vec3(-.008,.0,.03):vec3(-.02,.0,.035)),vec3(.03,.036,.046)));
  vec3 h=carHead(q,turn);
  float ball=length(h)-.19;
  if(ball<.05){
    vec3 s=vec3(abs(h.x),h.yz);
    float face=carU(carE(h-vec3(0.,.022,0.),vec3(.075,.095,.094)),carE(h-vec3(0.,-.05,.026),vec3(.054,.066,.064)),.045);
    face=carU(face,carC(h,vec3(0.,.008,.09),vec3(0.,-.022,.103),.0095),.014);
    face=min(face,carE(s-vec3(.077,-.008,.002),vec3(.011,.03,.018)));
    skin=carU(skin,face,.02);
    // hair: a cap a finger thick, cut along the line from the forehead over the ear to the nape; long hair falls behind the ears
    float cap=max(carE(h-vec3(0.,.03,-.006),vec3(.087,.113,.108)),.62*(h.z-.082)-.8*(h.y-.047)-.1*s.x+.0045*sin(h.x*210.+3.*sin(h.x*47.)))+.0012*sin(h.x*150.+40.*h.z);
    if(who.z>.5)cap=carU(cap,max(carE(h-vec3(0.,-.06,-.045),vec3(.094,.15,.062)),h.z-.012),.03);
    if(cap<min(skin,r.x))r=vec2(cap,4.);
  }else skin=min(skin,ball);
  if(skin<r.x)r=vec2(skin,3.);
  return r;
}
// Paint of the face at h in the space of the head, w = size of a pixel there: eyes, brows and lips
vec3 carFace(vec3 h,vec3 skin,vec3 hair,float w,float woman){
  float x=abs(h.x),on=smoothstep(.055,.075,h.z);w+=.0012;
  vec2 e=vec2(x-.031,h.y-.004-.07*(x-.031));
  float eye=1.-smoothstep(-w,w,(length(e/vec2(.0145,.0062))-1.)*.0062),iris=1.-smoothstep(-w,w,length(e)-.0056);
  float brow=1.-smoothstep(-w,w,abs(h.y-.0285+.16*max(x-.036,0.)+.05*max(.036-x,0.))-.0028),lips=1.-smoothstep(-w,w,(length(vec2(h.x,h.y+.063)/vec2(.021,.0068))-1.)*.0068);
  brow*=smoothstep(.012,.018,x)*(1.-smoothstep(.046,.054,x));
  vec3 c=mix(skin,skin*vec3(.8,.62,.58),.5*(1.-smoothstep(.006,.03,length(e/vec2(1.5,1.)))));
  c=mix(c,vec3(.55,.52,.48),eye*on);c=mix(c,vec3(.02,.014,.01),iris*on);
  c=mix(c,vec3(.03,.02,.016),on*eye*smoothstep(.0,.003,e.y)); // the lash line
  c=mix(c,hair*1.3+.01,.8*brow*on);
  return mix(c,skin*mix(vec3(.82,.55,.52),vec3(.95,.38,.36),woman),.8*lips*on);
}
#else
// Coaches: rows deep behind dark glass and curtains, where flat cut-outs are enough.
// A seat and its sitter from the side: q = (metres ahead of the seat back, metres above the belt line).
// 0 nothing, 1 seat, 2 clothes, 3 skin, 4 hair; up to .3 more or less says how much light the rounded shape catches there
float cabBar(vec2 q,vec2 a,vec2 b,float r){vec2 d=b-a;return length(q-a-d*clamp(dot(q-a,d)/dot(d,d),0.,1.))-r;}
float cabSide(vec2 q,float occ,float drive){
  float r=0.;
  if(min(cabBar(q,vec2(-.02,-.1),vec2(-.12,.17),.06),cabBar(q,vec2(-.155,.27),vec2(-.175,.34),.042))<0.)r=1.;
  if(occ>.5){
    // the near arm lies over the body: to the wheel for the driver, down to the lap for the others
    vec2 el=drive>.5?vec2(.17,-.11):vec2(.09,-.15),hand=drive>.5?vec2(.385,.045):vec2(.29,-.2);
    float c=cabBar(q,vec2(.08,-.3),vec2(-.01,.12),.115),arm=min(cabBar(q,vec2(-.005,.1),el,.058),cabBar(q,el,hand,.036)),lap=cabBar(q,vec2(.1,-.3),vec2(.5,-.27),.085);
    if(length(q-hand-vec2(.025,.01))<.036)r=2.8;
    else if(arm<0.)r=2.04-.26*smoothstep(-.03,0.,arm);
    else if(drive>.5&&cabBar(q,vec2(.375,.12),vec2(.475,-.1),.013)<0.)r=1.;
    else if(c<0.)r=1.96-.3*smoothstep(-.09,0.,c);
    else if(lap<0.)r=1.72-.2*smoothstep(-.06,0.,lap);
    else if(cabBar(q,vec2(.02,.13),vec2(.02,.24),.05)<0.)r=2.75;
    vec2 h=(q-vec2(.035,.335))/vec2(.095,.118);float g=dot(h,h);
    if(g<1.){
      // the hairline runs from the forehead past the temple to the jaw
      r=(h.x>.9*h.y-.1&&h.y<.6?3.:4.)+.25*h.y-.25*g;
      if(length((h-vec2(.68,.06))/vec2(.13,.05))<1.)r=2.74;
    }else if(length(q-vec2(.122,.32))<.016)r=2.93;
  }
  return r;
}
// The same from the front or the back: q = (metres from the middle of the seat, metres above the belt line).
float cabFront(vec2 q,float occ){
  float r=0.;q.x=abs(q.x);
  if(min(cabBar(q,vec2(0.,-.1),vec2(.05,.06),.17),cabBar(q,vec2(0.,.31),vec2(.06,.31),.058))<0.)r=1.;
  if(occ>.5){
    float c=min(cabBar(q,vec2(0.,.06),vec2(.13,.03),.085),max(q.x-.205,q.y-.03));
    if(c<0.)r=2.-.3*smoothstep(-.08,0.,c);
    else if(cabBar(q,vec2(0.,.1),vec2(0.,.24),.052)<0.)r=2.7;
    vec2 h=(q-vec2(0.,.335))/vec2(.08,.118);float g=dot(h,h);
    if(g<1.){
      r=h.y<.3-.45*h.x*h.x?3.+.2*h.y-.25*g:4.+.2*h.y-.2*g;
      // eyes and mouth, seen from the front only (from behind all of it turns into hair)
      if(length((h-vec2(.38,.02))/vec2(.17,.055))<1.)r=2.74;
      if(length((h-vec2(0.,-.52))/vec2(.24,.04))<1.)r=2.85;
    }
  }
  return r;
}
#endif
// Only the city bus materials carry this (sign-wheel.js CAR_BUS). It is long, and the program that every other vehicle shares must stay
// short enough for any graphics driver.
#ifdef CAR_BUS
float busK=0.; // 1 on the glazing of a city bus: vehGlass takes the ordinary lighting away there
// City bus interior, ray traced against simple solids (sizes and seat plan are estimates of a low-floor bus with doors on the right).
// Each helper keeps the nearest hit so far: t = distance, m = normal, c = surface colour.
void busEll(vec3 o,vec3 d,vec3 at,vec3 r,vec3 a,inout float t,inout vec3 m,inout vec3 c){
  vec3 q=(o-at)/r,e=d/r;float A=dot(e,e),B=dot(q,e),D=B*B-A*(dot(q,q)-1.);
  if(D>0.){float s=(-B-sqrt(D))/A;if(s>0.&&s<t){t=s;m=normalize((q+s*e)/r);c=a;}}
}
void busBox(vec3 o,vec3 d,vec3 at,vec3 h,vec3 a,inout float t,inout vec3 m,inout vec3 c){
  vec3 i=1./d,q=(at-o)*i,k=abs(i)*h,u=q-k,v=q+k;float s=max(u.x,max(u.y,u.z));
  if(s>0.&&s<t&&s<min(v.x,min(v.y,v.z))){t=s;m=-sign(d)*step(u.yzx,u.xyz)*step(u.zxy,u.xyz);c=a;}
}
// a post along y (or a rail along z when the caller swaps the axes)
void busPost(vec3 o,vec3 d,vec2 at,float y0,float y1,float r,inout float t,inout vec3 m,inout vec3 c){
  vec2 q=o.xz-at;float A=dot(d.xz,d.xz),B=dot(q,d.xz),D=B*B-A*(dot(q,q)-r*r);
  if(D>0.){float s=(-B-sqrt(D))/A,y=o.y+s*d.y;if(s>0.&&s<t&&y>y0&&y<y1){t=s;m=vec3((q+s*d.xz)/r,0.).xzy;c=vec3(.75,.42,.03);}}
}
// 1 where the side wall is glass: eight windows on the left, the two doors and seven windows on the right
float busOpen(vec3 h){
  float a=-5.2,k=1.3,z=h.z;
  if(h.x<0.){
    if(abs(z-4.28)<.386||abs(z+.152)<.533)return step(.51,h.y)*step(h.y,2.48)*step(.06,abs(z-(z>3.?4.28:-.152)))*step(abs(z-(z>3.?4.28:-.152)),z>3.?.34:.49);
    a=z<0.?-5.2:z<4.?.41:4.7;k=z<0.?1.494:z<4.?1.15:.5;
  }
  float w=fract((z-a)/k)*k;
  return step(.045,w)*step(w,k-.045)*step(1.38,h.y)*step(h.y,2.42)*step(abs(z),5.2);
}
vec3 busCloth(float h){
  h=fract(h*7.3)*6.;
  return h<1.8?vec3(.03,.032,.04):h<2.7?vec3(.05,.075,.15):h<3.5?vec3(.2,.2,.21):h<4.3?vec3(.4,.32,.22):h<5.3?vec3(.62,.61,.58):vec3(.3,.07,.06);
}
// one person: at = hip (sitting) or waist (standing), h = random number, sit 1 or 0, reach 1 = an arm up at the strap
void busMan(vec3 o,vec3 d,vec3 at,float h,float sit,float reach,inout float t,inout vec3 m,inout vec3 c){
  vec3 q=o-at-vec3(0.,.28,0.);float b=dot(q,d);
  if(dot(q,q)-b*b>(sit>.5?.36:1.1))return;
  vec3 a=busCloth(h),skin=vec3(.52,.33,.24),hair=vec3(.022,.017,.014),L=at;float w=.9+.2*fract(h*3.7);
  busEll(o,d,at+vec3(0.,.22,-.01),vec3(.17*w,.4,.125),a,t,m,c);
  busEll(o,d,at+vec3(0.,.41,-.015),vec3(.215*w,.15,.1),a,t,m,c);
  busEll(o,d,at+vec3(0.,.58,0.),vec3(.052,.09,.055),skin,t,m,c);
  busEll(o,d,at+vec3(0.,.715,.03),vec3(.074,.112,.095),skin,t,m,c);
  busEll(o,d,at+vec3(0.,.768,.002),vec3(.081,.075,.1),hair,t,m,c);
  busEll(o,d,at+vec3(0.,fract(h*5.1)<.45?.67:.72,-.04),vec3(.088,fract(h*5.1)<.45?.17:.1,.072),hair,t,m,c);
  if(sit>.5){
    busEll(o,d,at+vec3(.19*w,.27,.03),vec3(.055,.19,.075),a,t,m,c);
    busEll(o,d,at+vec3(-.19*w,.27,.03),vec3(.055,.19,.075),a,t,m,c);
    busEll(o,d,at+vec3(0.,.14,.16),vec3(.2*w,.045,.13),fract(h*13.)<.5?a:skin,t,m,c);
    busEll(o,d,at+vec3(0.,.03,.2),vec3(.18,.085,.27),vec3(.035,.04,.055),t,m,c);
  }else{
    busEll(o,d,at-vec3(0.,.42,0.),vec3(.15,.5,.1),vec3(.035,.04,.055),t,m,c);
    if(reach>.5){busEll(o,d,at+vec3(.21,.62,.05),vec3(.05,.24,.05),a,t,m,c);busEll(o,d,at+vec3(.21,.87,.06),vec3(.036,.06,.036),skin,t,m,c);}
    else busEll(o,d,at+vec3(0.,.2,0.),vec3(.255*w,.27,.06),a,t,m,c);
  }
}
// everything behind the glass along o + t d: returns t; g = own light (1 = ceiling lamp), -1 = out through the far glass
float busRay(vec3 o,vec3 d,float slot,float crew,float r,out vec3 m,out vec3 c,out float g){
  d+=vec3(1e-5);
  float tx=((d.x>0.?1.2:-1.2)-o.x)/d.x,tz=((d.z>0.?5.32:-5.3)-o.z)/d.z,ty=((d.y>0.?2.52:.39)-o.y)/d.y,t=min(tx,min(ty,tz));
  g=0.;
  if(d.y<0.){float s=(.72-o.y)/d.y;if(s<t&&s>0.&&o.z+s*d.z<-.95){t=s;ty=s;}}
  vec3 h=o+t*d;
  if(t==ty){
    m=vec3(0.,-sign(d.y),0.);
    if(d.y>0.){c=vec3(.6);g=step(abs(abs(h.x)-.42),.075)*step(.08,fract(h.z/1.3))*step(abs(h.z),4.8);}
    else c=abs(h.x)<.42&&abs(h.x)>.38?vec3(.6,.4,.05):vec3(.13,.135,.14);
  }else if(t==tx){
    m=vec3(-sign(d.x),0.,0.);
    c=h.y>2.42?vec3(.5):h.y<1.34?vec3(.42,.43,.42):vec3(.1);
    if(h.y>2.42&&fract(h.z/.62)>.06)c=mix(vec3(.55),busCloth(floor(h.z/.62)*.37)+.12,step(fract(floor(h.z/.62)*.41),.4)); // advertising cards
    if(busOpen(h)>.5)g=-1.;
  }else{
    m=vec3(0.,0.,-sign(d.z));c=vec3(.4);
    if(d.z>0.?h.y>1.3&&h.y<2.5&&abs(h.x)<1.1:h.y>1.7&&h.y<2.5&&abs(h.x)<.78)g=-1.;
  }
  float t0=t;
  // seat rows every 0.86 m in the order the ray meets them: single seats in front, pairs on the raised rear floor
  float dir=d.z>0.?1.:-1.,j=clamp(floor(o.z/.86),-6.,4.);
  for(int i=0;i<7;i++){
    if(j<-6.||j>3.||((j+(dir>0.?0.:1.))*.86-o.z)/d.z>t)break;
    float z=(j+.5)*.86-.06,back=step(j,-1.5),y=back>.5?1.22:j>2.5?1.12:.92;
    for(int k=0;k<4;k++){
      float s=k<2?1.:-1.,in2=mod(float(k),2.);
      if(in2>.5&&back<.5||s<0.&&abs(j+.5)<1.)continue;
      vec3 at=vec3(s*(back>.5?.96-.46*in2:.9),y,z);
      vec3 q=o-at-vec3(0.,.3,0.);float b=dot(q,d);
      if(dot(q,q)-b*b>.42)continue;
      float e=cabH(vec2(j*4.+float(k),slot+3.));
      vec3 a=e<.12?vec3(.5,.12,.2):vec3(.05,.12,.27);
      busBox(o,d,at+vec3(0.,.29,-.2),vec3(.205,.35,.03),d.z>0.?vec3(.16,.165,.17):a,t,m,c);
      busBox(o,d,at+vec3(0.,-.07,.02),vec3(.205,.06,.21),a,t,m,c);
      busBox(o,d,at+vec3(0.,.68,-.21),vec3(.14,.014,.014),vec3(.75,.42,.03),t,m,c);
      if(crew*step(fract(e*9.7),.46)>.5)busMan(o,d,at+vec3(0.,.02,0.),e,1.,0.,t,m,c);
    }
    if(mod(j,2.)<.5||back<.5)for(int k=0;k<2;k++)busPost(o,d,vec2(k==0?.66:-.66,z-.24),.4,2.5,r,t,m,c);
    if(back<.5){
      float e=cabH(vec2(j,slot+9.));
      if(crew*step(e,.42)>.5)busMan(o,d,vec3((fract(e*17.)-.5)*.5,1.02+.1*fract(e*31.),z+.25*fract(e*23.)),e+.31,0.,step(fract(e*41.),.6),t,m,c);
    }
    j+=dir;
  }
  // rails along the ceiling and the straps hanging from them
  for(int i=0;i<2;i++){
    float x=i==0?.6:-.6;
    float t1=t;vec3 m1=m;busPost(o.xzy,d.xzy,vec2(x,2.2),-4.8,3.8,r,t,m1,c);if(t<t1)m=m1.xzy;
    float s=(x-o.x)/d.x;vec3 q=o+s*d;
    if(s>0.&&s<t&&q.z>-4.6&&q.z<3.6&&q.y>1.9&&q.y<2.2){
      vec2 u=vec2((fract(q.z/.34)-.5)*.34,q.y-1.97);
      if(abs(length(u)-.052)<.6*r+.002||abs(u.x)<.012&&u.y>.05){t=s;m=vec3(-sign(d.x),0.,0.);c=u.y>.055?vec3(.12):vec3(.7,.68,.62);}
    }
  }
  // cockpit: dashboard, instrument hood, partition, steering wheel, fare box with its lit reader, sun blind, driver
  if(max(o.z,h.z)>2.9){
    vec3 dark=vec3(.045,.046,.05);
    busBox(o,d,vec3(0.,1.02,5.1),vec3(1.1,.2,.17),dark,t,m,c);
    busBox(o,d,vec3(.6,1.24,5.06),vec3(.36,.1,.12),dark,t,m,c);
    busBox(o,d,vec3(.72,1.1,3.72),vec3(.46,.7,.02),vec3(.2,.21,.22),t,m,c);
    busBox(o,d,vec3(-.22,1.05,4.62),vec3(.11,.27,.13),vec3(.3,.31,.32),t,m,c);
    float t1=t;
    busBox(o,d,vec3(-.3,1.5,4.72),vec3(.075,.1,.03),vec3(.05,.12,.2),t,m,c);
    if(t<t1)g=.35;else if(t<t0)g=0.;
    busBox(o,d,vec3(.56,2.38,5.14),vec3(.5,.12,.01),vec3(.07),t,m,c);
    busBox(o,d,vec3(.6,1.38,4.08),vec3(.22,.42,.05),vec3(.06,.065,.075),t,m,c);
    busPost(o,d,vec2(-.42,3.84),.4,2.5,r,t,m,c);
    vec3 w=vec3(0.,.78,-.62);float s=dot(vec3(.6,1.27,4.8)-o,w)/dot(d,w);vec3 q=o+s*d-vec3(.6,1.27,4.8);float l=length(q);
    if(s>0.&&s<t&&(abs(l-.215)<.017||l<.06||l<.215&&abs(abs(q.x)-.35*abs(q.y))<.016)){t=s;m=-w*sign(dot(d,w));c=vec3(.02);}
    if(crew>.5){
      busMan(o,d,vec3(.6,1.,4.3),.215,1.,0.,t,m,c);
      for(int k=0;k<2;k++){
        float x=k==0?1.:-1.;
        busEll(o,d,vec3(.6+x*.2,1.27,4.54),vec3(.05,.06,.2),busCloth(.215),t,m,c);
        busEll(o,d,vec3(.6+x*.195,1.34,4.74),vec3(.036,.042,.05),vec3(.52,.33,.24),t,m,c);
      }
    }
  }
  if(t<t0&&t!=t0&&g!=.35)g=0.;
  return t;
}
#endif
// Route sign behind the top of a coach windscreen: 40 x 9 light points reading "우등고속" (premium express, a service class, no operator)
const int cabLed[18]=int[18](254460,520224,266496,4176,266748,4492,253952,4128,1022,37886,1046528,32768,33016,33276,33028,1046532,33016,4);
float cabInk(vec2 uv){
  vec2 q=uv*vec2(40.,9.);ivec2 c=ivec2(q);
  if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>=1.)return 0.;
  float b=float((cabLed[c.y*2+c.x/20]>>(19-c.x%20))&1);
  return b*(1.-smoothstep(.34,.55,length(fract(q)-.5))*(1.-smoothstep(4.,12.,length(vViewPosition))));
}
#endif`),
  // 3 fragment main, after the lamp and livery code and before the lighting
  glsl(`
#ifdef CAR_CABIN
{
float pane=0.;
#ifdef CAR_FINISH
if(vCoat==2.)pane=1.;
#endif
if(uCab[3]>1.5&&k>2.5&&k<3.5){
  bool w=abs(p.y-2.04)<.38&&(abs(p.x)>1.2?abs(p.z)<4.55&&fract(p.z*.58)>.15:abs(p.x)<1.08);
#ifdef TGLB
  w=w||route;
#endif
  if(uCab[3]<2.5)w=true; // every pane of a city bus, the doors too
  pane=w?2.:0.;
}
if(uCab[3]<.5)pane=0.;
// the black print around the panes and the destination signs are behind glass too
// a shorter bus (bus-forms.js) is stretched to the length of the city bus room: kz
float kz=5.2/max(uCab[5],.1),az=abs(p.z)*kz;
if(uCab[3]>1.5&&uCab[3]<2.5&&(k==5.||k==6.)&&max(diffuseColor.r,diffuseColor.b)<.013&&p.y>1.24&&(abs(p.x)>1.215&&az<5.25?abs(p.x)<1.27&&p.y<2.58:az>5.2&&p.y<2.9)||uCab[3]==2.&&k==6.&&max(diffuseColor.r,diffuseColor.b)<.013&&az>5.2&&abs(p.x)>.5&&p.y>.57&&p.y<1.34)pane=9.; // and the lamp housings
#ifdef CAR_BUS
if(pane>1.5&&uCab[3]<2.5){
  // city bus: a lit interior behind tinted glass, the street and the sky mirrored in panes that never hang quite flat
  vec3 Vv=normalize(vViewPosition),Vo=cabO(Vv),amb=vec3(0.),sunO=vec3(0.,1.,0.),sunC=vec3(0.),world=vec3(0.),m,c;
  float day=1.-n,far=length(vViewPosition),lod=1.-smoothstep(35.,60.,far),lit=n*pkd*float(mod(vB.a,32.)<15.5),g;
  bool side=abs(p.x)>1.2;
  float cell=floor(side?p.z/.65:p.x*.5+9.),a1=cabH(vec2(cell,slot+p.x)),a2=cabH(vec2(cell,slot+40.));
  vec3 bend=(side?vec3(0.,.018*(a1-.5)+.005*sin(p.y*5.+a2*6.),.016*(a2-.5)+.005*sin(p.z*4.6+a1*6.)):vec3(.006*sin(p.x*3.+1.),0.,0.));
  vec3 Nv=normalize(normal+bend+2.*cross(vCabQ.xyz,cross(vCabQ.xyz,bend)+vCabQ.w*bend)),No=cabO(Nv);
#ifdef USE_ENVMAP
  amb=getIBLRadiance(viewMatrix[1].xyz,viewMatrix[1].xyz,1.);
  world=getIBLRadiance(Vv,Nv,.02);
#endif
#if NUM_DIR_LIGHTS>0
  sunO=cabO(directionalLights[0].direction);sunC=directionalLights[0].color*RECIPROCAL_PI;
#endif
  vec3 inside=vec3(.05)*amb+lit*vec3(.42,.38,.31);
  if(pane>8.)inside=vec3(.004)*amb+totalEmissiveRadiance*1.4;
  else if(lod>0.){
    vec3 bp=vec3(p.xy,p.z*kz);
    float t=busRay(bp,-Vo,slot,pkd,max(.017,far*.0006),m,c,g);
    vec3 h=bp-t*Vo,see;
    if(g<-.5){
      vec3 sky=vec3(0.);
#ifdef USE_ENVMAP
      sky=getIBLRadiance(Vv,normalize(cross(Vv,vec3(.3,.9,.3))),.1);
#endif
      vec4 fs=cabStreet(-Vo,.05);
      see=mix(sky,(fs.rgb*1.5+.06)*(1.5*vec3(dot(amb,vec3(.3,.5,.2)))+sunC*max(sign(Vo.x)*sunO.x,0.)),fs.a*day)*(.95-.6*n);
    }else{
      // daylight from the windows on both sides and the windscreen, sun patches where the sun really shines in, ceiling lamps at night
      vec3 grey=vec3(dot(amb,vec3(.3,.5,.2)));
      float open=(.4+.75*abs(m.x)+.3*max(m.y,0.)+1.2*max(m.z,0.)*smoothstep(1.5,4.5,h.z))*mix(.35,1.,smoothstep(.5,1.5,h.y))*mix(1.,1.35,smoothstep(.5,1.1,abs(h.x)));
      float s=(sign(sunO.x)*1.2-h.x)/(abs(sunO.x)<.02?.02:sunO.x);
      vec3 w=h+s*sunO;w.x=sunO.x;
      see=c*(mix(amb,grey,.75)*open+sunC*.6*max(dot(m,sunO),0.)*busOpen(w)*step(0.,s));
      see+=lit*vec3(1.,.93,.8)*(c*(.5+.55*max(m.y,0.)+.22*abs(m.x)+.1*max(m.z,0.))*mix(.55,1.,smoothstep(.4,1.8,h.y))*(1.-.78*smoothstep(3.,3.9,h.z)*(side?.6:1.))+max(g,0.)*2.2);
      see+=max(g,0.)*.12*day*step(g,.5);
    }
    inside=mix(inside,see,lod);
  }
  vec3 Ro=reflect(-Vo,No);vec4 st=cabStreet(Ro,.03);
  world=mix(world,st.rgb*(1.1*amb+sunC*max(-sign(Ro.x)*sunO.x,0.)),st.a*day);
  float nv=clamp(dot(Nv,Vv),0.,1.),F=.055+.945*pow(1.-nv,5.);
  vec3 H=normalize(Vo+sunO);
  world+=sunC*min(pow(max(dot(No,H),0.),5000.)*300.,60.)*step(0.,dot(No,sunO));
  diffuseColor.rgb=vec3(0.);roughnessFactor=.9;metalnessFactor=0.;
  totalEmissiveRadiance=inside*(side?vec3(.6,.68,.65):vec3(.76,.82,.8))*(1.-F)+world*F*1.25;
  pane=0.;busK=1.;
}
#endif
if(pane>0.){
  vec3 Vv=normalize(vViewPosition),Vo=cabO(Vv),No=cabO(normal);
  float rough=.105,day=1.-n;
  vec3 amb=vec3(0.),sunO=vec3(0.,1.,0.),sunC=vec3(0.);
#ifdef USE_ENVMAP
  amb=getIBLRadiance(viewMatrix[1].xyz,viewMatrix[1].xyz,1.);
#endif
#if NUM_DIR_LIGHTS>0
  sunO=cabO(directionalLights[0].direction);sunC=directionalLights[0].color*RECIPROCAL_PI;
#endif
  vec2 fab=texture2D(dfgLUT,vec2(rough,clamp(dot(normal,Vv),0.,1.))).rg;
  vec3 spec=vec3(.04*fab.x+fab.y);
  // bus glass: the building fronts take the place of the sky in the mirror image (car glass and paint: car-coat.mjs)
  vec3 Ro=reflect(-Vo,No);
  vec4 st=cabStreet(Ro,.04+1.1*rough);
  vec3 mirror=vec3(0.);
  if(pane>1.5&&st.a>0.&&day>.05){
    vec3 sky=vec3(0.);
#ifdef USE_ENVMAP
    sky=getIBLRadiance(Vv,normal,rough);
#endif
    mirror=spec*st.a*day*.9*(st.rgb*(1.2*amb+sunC*max(-sign(Ro.x)*sunO.x,0.))-sky);
  }
  if(pane>0.){
    vec3 d=-Vo,o=p;
    if(uCab[3]>3.5)o.y+=p.y>2.35?-.85:.75; // each deck of a double-decker, moved to the window band of the coach
    float hw=uCab[0],yb=uCab[1],yr=uCab[2],zr=uCab[4],zf=uCab[5];
    float seed=cabH(vec2(slot,hw*9.)),tb=1e3;
    float lod=1.-smoothstep(30.,60.,length(vViewPosition));
#ifdef CAR_SEATS
    // a car: two front seats half way along the glass and a rear bench near its end
    vec3 inside=vec3(0.);
    float hit=-1.,room=yr-yb;
    if(lod>0.){
      float xs=clamp(.5*hw,.34,.41),zs=min(mix(zr,zf,.54),zf-.5),zb=max(mix(zr,zf,.14),zr+.2),rear=step(2.,zf-zr),drop=min(room-.5,.12);
      float crewed=pkd*step(slot,2047.5); // slot 2048 and up: everybody has got out (traffic-ext/ambulance-kit.js)
      float far=length(vViewPosition),px=far*.0011,way=max(vStreet.z,-1.-vStreet.z)*.02454369; // whole turns in 256 m
      float person=0.,mat=0.;vec3 at=vec3(0.);vec3 who=vec3(0.);vec4 turn=vec4(1.,0.,1.,0.);
      for(int i=0;i<4;i++){
        float fi=float(i),back=step(1.5,fi),side=mod(fi,2.)<.5?1.:-1.;
        if(back>.5&&rear<.5)continue;
        float e=cabH(vec2(seed*17.,fi+2.)),taken=crewed*(i==0?step(-.5,vStreet.z)*2.:i==1?step(seed,.3):i==2?step(fract(seed*7.3),.18):step(fract(seed*13.7),.22));
        float tall=.95+.07*fract(e*5.3);
        vec3 seat=vec3(side*xs,yb+drop+back*.02,back>.5?zb:zs),q=(o-seat)/tall;
        // where the ray passes the box round this seat
        vec3 inv=1./(d+vec3(1e-5)),half3=vec3(back>.5?.4:.29,.5,.42),mid=vec3(0.,-.01,.13),k0=(mid-q)*inv,k1=abs(inv)*half3;
        float t0=max(max(k0.x-k1.x,max(k0.y-k1.y,k0.z-k1.z)),0.),t1=min(min(k0.x+k1.x,min(k0.y+k1.y,k0.z+k1.z)),tb/tall);
        if(t0>=t1)continue;
        // Everybody looks about a little as the car rolls on: the driver mostly ahead, passengers out of their window or down at a phone.
        float a=.34*sin(way*floor(1.+4.*e)+e*40.)*(i==0?.7:1.)+(i==0?0.:side*(e-.35)*.9),nod=i==0?.03:fract(e*11.)<.35?.42:.05;
        vec3 w=vec3(taken,back>.5?.33:.17,fract(e*7.7));vec4 tn=vec4(cos(a),-sin(a),cos(nod),sin(nod));
        vec2 r=vec2(1.,0.);float t=t0;
        for(int j=0;j<30;j++){
          r=carMan(q+t*d,w,tn);
          if(r.x<.0012+px*.4||t>t1)break;
          t+=r.x;
        }
        if(t<t1&&r.x<.012+px){tb=t*tall;mat=r.y;at=q+t*d;who=w;turn=tn;person=fi+e;}
      }
      if(mat>.5){
        vec2 u=vec2(1.,-1.);float s=.0015+px*.5;
        // Four looks for the direction of the surface and one for its shade. One loop, so that the body is in the program once and not five times.
        vec3 m=vec3(0.),nx=u.xyy;float shut=0.;
        for(int j=int(min(uCab[3],0.));j<5;j++){
          if(j==4)m=normalize(m);
          float g=carMan(at+(j==4?.05*m:nx*s),who,turn).x;
          if(j==4)shut=clamp(.35+.65*g/.05,.3,1.);else m+=nx*g;
          nx=j==0?u.yyx:j==1?u.yxy:u.xxx;
        }
        float g=fract(person*3.7+seed),woman=step(.5,who.z);
        vec3 skin=mix(vec3(.6,.405,.3),vec3(.44,.275,.19),fract(person*5.3+seed)),hair=mix(vec3(.013,.011,.01),vec3(.05,.027,.015),step(.7,g));
        if(g>.55&&g<.66)hair=vec3(.23,.225,.215);
        vec3 wear=cabWear(vec2(seed,floor(person))),c=wear;
        if(mat<1.5)c=fract(seed*3.1)<.7?vec3(.03):vec3(.17,.15,.125);
        else if(mat<2.5){
          // an open coat over a shirt on half of them, and the belt from the shoulder by the window to the other hip
          float gap=.018+.42*max(at.y+.05,0.)-abs(at.x);
          if(g<.5&&m.z>.1)c=mix(c,mix(vec3(.55,.55,.53),vec3(.05,.052,.06),step(.25,g)),smoothstep(0.,.006+px,gap));
          c*=1.-.35*(1.-smoothstep(.002,.006+px,abs(gap)))*step(g,.5)*step(.1,m.z);
          float out1=person<1.||person>=2.&&person<3.?1.:-1.,belt=abs(.8*at.x*out1-.6*at.y-.046);
          if(m.z>.0&&abs(at.x)<.17)c=mix(c,vec3(.022),1.-smoothstep(.02,.022+px,belt));
        }else if(mat<3.5){vec3 h=carHead(at,turn);c=length(h)<.15?carFace(h,skin,hair,px,woman):skin;}
        else if(mat<4.5){vec3 h=carHead(at,turn);c=hair*(1.+.45*sin(h.x*330.+25.*h.z+4.*sin(h.y*30.))*(1.-smoothstep(.002,.006,px)));} // locks
        else if(mat<5.5)c=mix(vec3(.022,.024,.03),vec3(.05,.07,.13),step(.5,fract(person*9.1)));
        else c=vec3(.016);
        // Light: the sky through the windscreen and the side windows, less of it below the belt line and where parts meet; the sun where
        // it really shines in, past the edge of the roof; at night the glow of the instruments from below.
        vec3 h=o+tb*d,grey=mix(amb,vec3(dot(amb,vec3(.3,.5,.2))),.7);
        float sky=(.42+.5*abs(m.x)+.55*max(m.z,0.)+.25*m.y)*mix(.16,1.,smoothstep(-.3,.12,h.y-yb))*shut;
        vec3 si=1./(sunO+vec3(1e-4));
        float up=h.y+sunO.y*min(((sunO.x>0.?hw:-hw)-h.x)*si.x,((sunO.z>0.?zf:zr)-h.z)*si.z),sun=max(dot(m,sunO),0.)*step(0.,sunO.y)*(1.-smoothstep(yr-.12,yr-.02,up))*shut;
        float gloss=mat>3.5&&mat<4.5?.25*pow(max(dot(normalize(sunO+Vo),m),0.),24.):0.;
        inside=c*(grey*1.55*sky+sunC*1.5*sun)+gloss*sunC*sun*.3;
        inside+=c*pkd*n*vec3(.05,.052,.06)*max(.6*m.z-.4*m.y,0.)*step(h.z,zs+.5)*step(zs-.4,h.z);
        hit=mat;
      }
    }
    float glow=1.;
    bool coach=false;
#else
    float kind=0.,who=0.;
    if(lod>0.){
      // city bus and coach: seats every 0.86 m on both sides of the aisle, people standing in it
      for(int i=0;i<3;i++){
        float t=abs(d.x)>1e-4?((i==0?.82:i==1?-.82:0.)-o.x)/d.x:-1.;
        if(t>0.&&t<tb){
          vec3 h=o+t*d;float a=0.;
          if(h.y>yb&&h.y<yr&&abs(h.z)<4.9){
            vec2 s=vec2((fract(h.z/.86)-.25)*.86,h.y-yb-.28);
            if(i<2&&uCab[3]>2.5&&min(cabBar(s,vec2(-.06,-.1),vec2(-.17,.22),.095),cabBar(s,vec2(-.18,.28),vec2(-.20,.36),.07))<0.)a=1.;
            if(i<2&&a<.5)a=cabSide(s,pkd*step(cabH(vec2(floor(h.z/.86),float(i)+slot)),.42),0.);
            else if(pane>1.5&&pkd*cabH(vec2(floor(h.z/1.27),slot+5.))>.8){
              vec2 q=vec2((fract(h.z/1.27)-.5)*1.27,h.y-2.36);
              a=dot(q,q)<.011?4.:abs(q.x)<.16&&q.y<-.08?2.:0.;
            }
            if(a>.5){tb=t;kind=a;who=floor(h.z/.86)*3.+float(i);}
          }
        }
      }
    }
    vec3 inside;float glow=1.,led=0.,hit=-1.;
    bool coach=uCab[3]>2.5;float far=1.;
    if(coach&&lod>0.){
      if(No.z>.45){
        // through the windscreen: the driver on the left, then rows of high-backed seats
        for(int i=0;i<3;i++){
          float t=((i==0?uCab[5]-.8:uCab[5]-1.2-.86*float(i))-o.z)/d.z;
          if(t>0.&&t<tb){
            vec3 h=o+t*d;
            float a=h.y<yr&&abs(h.x)<hw?cabFront(vec2(i==0?h.x-.7:abs(abs(h.x)-.78)-.24,h.y-(i==0?1.78:1.86)),i==0?pkd*step(p.y,2.35+3.*step(uCab[3],3.5)):0.):0.;
            if(a>.5){tb=t;kind=a;who=float(i);far=i==0?a<1.5?.12:.75:.3;}
          }
        }
        // the printed border, the dark sun shade across the top with the route sign in it, and the top of the dashboard
        if(o.y>2.74||o.y<1.36||abs(o.x)>1.14){kind=9.;led=route?0.:cabInk(vec2(o.x/.84+.5,(2.965-o.y)/.17));}
        else if(o.y+d.y/max(-d.z,.05)*.35<1.5)kind=8.;
      }else if(abs(No.x)>.6&&o.z<4.42){
        // the side glass is one band: pillars and border are printed on it, curtains hang gathered beside each pillar
        float w=(o.z+5.3)/1.3886,e=.5-abs(fract(w)-.5);
        if(e<.034||o.y<1.8||o.y>2.94)kind=9.;
        else{
          float z=o.z+d.z/max(abs(d.x),.2)*.08,c=floor(w),f=(z+5.3)/1.3886-c;
          float q=cabH(vec2(c+slot*3.,o.x>0.?5.:9.)),g=.1+.62*q*q*q;
          if(f<g||1.-f<.09+.1*fract(q*9.)){kind=5.+.45*sin(z*62.+3.*sin(z*17.));who=o.y;}
        }
      }
    }
    if(kind>8.5){inside=vec3(.002);glow=0.;}
    else if(kind>4.4&&kind<5.6){
      vec3 a=seed<.4?vec3(.36,.31,.24):seed<.75?vec3(.16,.2,.27):vec3(.27,.1,.1);
      inside=a*(.75+.55*(kind-5.))*(mix(amb,vec3(dot(amb,vec3(.3,.5,.2))),.5)*2.+.6*sunC*max(dot(No,sunO),0.)+pkd*n*vec3(.1,.08,.05));glow=.3;
    }else if(kind>7.5){inside=vec3(.02)*amb;glow=.2;}
    else if(kind>.5){
      vec3 a=kind<1.5?(fract(seed*3.1)<.7?vec3(.035):vec3(.2,.18,.15)):kind<2.5?cabWear(vec2(seed,who)):kind<3.5?mix(vec3(.58,.39,.29),vec3(.45,.29,.205),fract(seed*5.3+who*.37)):mix(vec3(.016,.012,.01),vec3(.06,.033,.02),step(.7,fract(seed*9.1+who*.61)));
      // daylight falls in through the windscreen and the side windows: faces and shoulders catch it, the seats behind stay dim
      float shape=clamp(1.+2.4*(fract(kind+.5)-.5),.2,1.7);
      vec3 lit=mix(amb,vec3(dot(amb,vec3(.3,.5,.2))),.7); // the cloth and trim around them take the blue out of the sky light
      if(coach){
        // seat cloth in one colour for the whole coach, with a pale cover over each head rest; dim aisle lamps at night
        float y=o.y+tb*d.y;
        if(kind<1.5)a=mix(seed<.5?vec3(.16,.19,.32):vec3(.34,.13,.12),vec3(.4,.39,.36),smoothstep(2.02,2.06,y));
        lit=(lit*1.7+pkd*n*vec3(.13,.1,.06))*far;
      }
      if(pane<1.5&&!coach)lit*=mix(.12,1.,smoothstep(-.3,.1,o.y+tb*d.y-yb)); // it gets dark below the windows
      inside=a*(lit*(.5+.7*clamp((o.y+tb*d.y-yb)/(yr-yb),0.,1.))*(kind>1.5?1.9:1.)+(kind>1.5?.4:.12)*sunC*clamp(sunO.y,0.,1.))*shape;glow=.3;
    }
    if(kind>.5)hit=kind;
#endif
    if(hit<0.){
      float tx=abs(d.x)>1e-4?((d.x>0.?hw:-hw)-o.x)/d.x:1e3,ty=abs(d.y)>1e-4?((d.y>0.?yr+.04:yb-.04)-o.y)/d.y:1e3,tz=abs(d.z)>1e-4?((d.z>0.?zf:zr)-o.z)/d.z:1e3;
      vec3 h=o+min(tx,tz)*d;
      bool wall=pane>1.5&&tx<tz&&!(abs(h.y-2.04)<.38&&abs(h.z)<4.55&&fract(h.z*.58)>.15)||tz<tx&&d.z<0.&&pane<1.5&&(uCab[3]>2.5||zf-zr<1.9); // a truck cab or a coach ends in a wall
      if(ty<min(tx,tz)||wall)inside=(d.y>0.||wall?vec3(.3,.29,.27)*.4:vec3(.04))*amb*.55;
      else{
        // out through the far glass: the sky and ground of the environment, or a building front
        vec3 sky=vec3(0.);
#ifdef USE_ENVMAP
        sky=getIBLRadiance(Vv,normalize(cross(Vv,vec3(.3,.9,.3))),.12);
#endif
        vec4 fs=cabStreet(d,.06);
        inside=mix(sky,fs.rgb*(1.2*amb+sunC*max(-sign(d.x)*sunO.x,0.)),fs.a*day)*.28;glow=.6;
      }
    }
    inside=mix(amb*.03,inside,lod);
    diffuseColor.rgb*=.2;
    if(pane>1.5){roughnessFactor=.14;metalnessFactor=0.;totalEmissiveRadiance*=mix(1.,glow,lod);}
    totalEmissiveRadiance+=inside*(hit>1.5&&hit<4.4?vec3(1.12,1.02,.95):vec3(.86,.95,1.))*(pane>1.5?.6:No.z>.35?.62:coach?.5:.32)*(1.-max(spec.r,max(spec.g,spec.b)));
#ifndef CAR_SEATS
    totalEmissiveRadiance+=vec3(1.,.42,.06)*led*(.9+1.4*n);
#endif
  }
  totalEmissiveRadiance+=mirror;
}
}
#endif`),
  // 4 after the lights (vehGlass): the glazing of a city bus already carries all of its light
  glsl(`
#ifdef CAR_BUS
if(busK>.5){
  reflectedLight.directDiffuse=reflectedLight.directSpecular=vec3(0.);
  material.diffuseContribution=material.diffuseColor=material.specularColorBlended=vec3(0.);material.specularF90=0.;
}
#endif`),
];

// The lamp reflection of car-paint-light.mjs is rebuilt from its marker to the end of each part, so this block sits before it.
export function applyCabin(data) {
  const parts = data.veh;
  if (!parts[0].includes('float aSig;') || !parts[1].includes('vec3 p=position') || !parts[2].includes('uNight') || !parts[3].includes('vec3 p=vP.xyz') || !parts[3].includes('pkd=')) throw Error('Vehicle shader changed');
  for (let i = 0; i < 4; i++) {
    let s = parts[i];
    const a = s.indexOf(BEGIN);
    if (a >= 0) { const b = s.indexOf(END, a); if (b < 0) throw Error('Unclosed cabin block in part ' + i); s = s.slice(0, a) + s.slice(b + END.length); }
    // the clear coat of car-coat.mjs and the lamp block use the same define in their own text
    if (s.split(LAMP)[0].replace(/\n\/\* clear coat \*\/[^]*?\/\* clear coat end \*\//, '').includes('CAR_CABIN')) throw Error('Stray cabin code in part ' + i);
    const at = s.indexOf(LAMP), cut = at < 0 ? s.length : at;
    parts[i] = s.slice(0, cut) + BEGIN + cabinChunks[i] + END + s.slice(cut);
  }
  data.vehGlass = cabinChunks[4];
  return data;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = new URL('../../public/data/traffic-meta.json', import.meta.url);
  const raw = readFileSync(file, 'utf8'), data = JSON.parse(raw);
  if (JSON.stringify(data) !== raw) throw Error('Unexpected traffic metadata encoding');
  const next = JSON.stringify(applyCabin(data));
  if (next !== raw) {
    if (!process.argv.includes('--write')) throw Error('Rebuild the cabin shader with --write');
    writeFileSync(file, next);
  }
}
