varying vec4 vP;\
flat varying vec4 vC;\
flat varying float vS;\
uniform float uNight;\
varying vec3 vW;\
flat varying vec4 vB;\
varying float vLv;
uniform sampler2D uBusText;uniform vec2 uBusRows;uniform float uBusAt[6];
#ifndef TGLB
// the word on the roof lamp of a taxi: 17 x 9 cells, one bit each
float taxiBit(vec2 c){
  const int rows[9]=int[9](69807,69793,69871,75937,75951,82944,83198,65664,65664);
  return c.x<0.||c.x>16.||c.y<0.||c.y>8.?0.:float(rows[int(c.y)]>>int(c.x)&1);
}
float taxiInk(vec2 g){
  float px=fwidth(g.x);
  if(px>3.)return 0.;
  vec2 q=g-.5,c=floor(q),t=clamp((fract(q)-.5)/clamp(px,.35,1.)+.5,0.,1.);
  return mix(mix(taxiBit(c),taxiBit(c+vec2(1.,0.)),t.x),mix(taxiBit(c+vec2(0.,1.)),taxiBit(c+1.),t.x),t.y)*(1.-.6*smoothstep(1.,3.,px));
}
#endif
float busInk(vec2 uv,float slot){\
return textureLod(uBusText,vec2(uv.x,1.-(uBusRows.x+slot+1.-uv.y)*28./float(textureSize(uBusText,0).y)),0.).a;\
}
#ifndef TGLB
uniform vec4 uLens[2];flat varying float vNose;
#endif
#if !defined(TGLB)&&!defined(CAR_FINISH)
float twL(vec2 p,vec2 a,vec2 b){b-=a;p-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
float twH(vec2 p,float h,float tail){
float d,i=floor(h*4.);
if(tail>.5){
d=fract(h*13.)<.6?abs(length(p-vec2(.52,.17))-.14):min(twL(p,vec2(.2,.32),vec2(.2,.06)),twL(p,vec2(.2,.06),vec2(.88,.06)));
p.y=(p.y-.42)/.58;
}else d=9.;
if(i==0.)d=min(d,min(twL(p,vec2(.1,.9),vec2(.5,.9)),twL(p,vec2(.5,.9),vec2(.4,.3))));
else if(i==2.)d=min(d,min(twL(p,vec2(.3,.92),vec2(.08,.3)),twL(p,vec2(.3,.92),vec2(.54,.3))));
else{
d=min(d,min(twL(p,vec2(.12,.9),vec2(.12,.35)),twL(p,vec2(.12,.35),vec2(.54,.35))));
if(i==3.)d=min(d,twL(p,vec2(.12,.9),vec2(.5,.9)));
}
return min(d,min(twL(p,vec2(.8,1.02),vec2(.8,.04)),twL(p,vec2(.8,.56),vec2(1.,.56))));
}
float twD(vec2 p,float n){
const int D[10]=int[10](63,6,91,79,102,109,125,7,127,111);
int m=D[int(10.*fract(n))];float d=9.;
if((m&1)!=0)d=min(d,twL(p,vec2(.2,.94),vec2(.8,.94)));
if((m&2)!=0)d=min(d,twL(p,vec2(.8,.94),vec2(.8,.5)));
if((m&4)!=0)d=min(d,twL(p,vec2(.8,.5),vec2(.8,.06)));
if((m&8)!=0)d=min(d,twL(p,vec2(.2,.06),vec2(.8,.06)));
if((m&16)!=0)d=min(d,twL(p,vec2(.2,.5),vec2(.2,.06)));
if((m&32)!=0)d=min(d,twL(p,vec2(.2,.94),vec2(.2,.5)));
if((m&64)!=0)d=min(d,twL(p,vec2(.2,.5),vec2(.8,.5)));
return d;
}
#endif
/* clear coat */
#ifdef CAR_CABIN
uniform float uWet,uVSnow;
float ctH(vec3 v){v=fract(v*.1031);v+=dot(v,v.zyx+31.32);return fract((v.x+v.y)*v.z);}
float ctN(vec2 v){
vec2 a=floor(v),t=fract(v);t=t*t*(3.-2.*t);
return mix(mix(ctH(vec3(a,1.)),ctH(vec3(a+vec2(1.,0.),1.)),t.x),mix(ctH(vec3(a+vec2(0.,1.),1.)),ctH(vec3(a+1.,1.)),t.x),t.y);
}
vec2 ctDrop(vec2 v){
vec2 a=floor(v);float h=ctH(vec3(a,7.)),r=.13+.27*fract(h*17.);
vec2 d=(fract(v)-.5-.3*vec2(fract(h*31.)-.5,fract(h*57.)-.5))/r;
return h<.62?vec2(0.):d*(1.-smoothstep(.55,1.,dot(d,d)));
}
uniform float uA[5];uniform vec3 uW;
#endif
/* clear coat end */
/* cabin and street */
#ifdef CAR_CABIN
flat varying vec3 vStreet;flat varying vec4 vCabQ;uniform float uCab[6];
vec3 cabO(vec3 v){vec3 u=-vCabQ.xyz;return v+2.*cross(u,cross(u,v)+vCabQ.w*v);}
float cabH(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);}
vec4 cabStreet(vec3 r,float blur){
float top=r.x>0.?vStreet.x:vStreet.y;
if(top<.03)return vec4(0.);
float a=max(abs(r.x),.03),e=r.y/a;
float s=max(vStreet.z,-1.-vStreet.z)+14.*r.z/a,side=r.x>0.?3.:7.;
float b=mod(floor(s/16.+side*.11),16.);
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
vec3 cabWear(vec2 v){
float h=cabH(v),g=cabH(v+3.7);
return h<.5?mix(vec3(.03,.032,.036),vec3(.07,.09,.15),g):h<.8?mix(vec3(.34,.27,.19),vec3(.62,.61,.58),g):.07+.17*pow(.5+.5*cos(6.283*(g+vec3(0.,.33,.67))),vec3(1.4));
}
#ifdef CAR_SEATS
float carC(vec3 q,vec3 a,vec3 b,float r){vec3 d=b-a,e=q-a;return length(e-d*clamp(dot(e,d)/dot(d,d),0.,1.))-r;}
float carE(vec3 q,vec3 r){float k=length(q/r);return k*(k-1.)/max(length(q/(r*r)),1e-4);}
float carB(vec3 q,vec3 h,float r){vec3 a=abs(q)-h;return length(max(a,vec3(0.)))+min(max(a.x,max(a.y,a.z)),0.)-r;}
float carU(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
vec3 carHead(vec3 q,vec4 turn){
q-=vec3(0.,.24,0.);
q=vec3(turn.x*q.x-turn.y*q.z,q.y,turn.y*q.x+turn.x*q.z);
return vec3(q.x,turn.z*q.y+turn.w*q.z,turn.z*q.z-turn.w*q.y)-vec3(0.,.1,.022);
}
vec2 carMan(vec3 q,vec3 who,vec4 turn){
vec3 b=vec3(q.x,q.y+.12,q.z+.135+.25*q.y),c=vec3(abs(q.x),q.y,q.z);
vec2 r=vec2(.94*min(carB(b,vec3(who.y,.3,.012),.04),carB(vec3(c.x-(who.y>.25?.03:0.),q.y-.31,q.z+.185),vec3(.095,.05,.008),.03)),1.);
if(who.x<.5)return r;
bool drives=who.x>1.5;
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
body=carU(body,carC(q,vec3(0.,.1,-.012),vec3(0.,.155,.0),.056),.04);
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
float cap=max(carE(h-vec3(0.,.03,-.006),vec3(.087,.113,.108)),.62*(h.z-.082)-.8*(h.y-.047)-.1*s.x+.0045*sin(h.x*210.+3.*sin(h.x*47.)))+.0012*sin(h.x*150.+40.*h.z);
if(who.z>.5)cap=carU(cap,max(carE(h-vec3(0.,-.06,-.045),vec3(.094,.15,.062)),h.z-.012),.03);
if(cap<min(skin,r.x))r=vec2(cap,4.);
}else skin=min(skin,ball);
if(skin<r.x)r=vec2(skin,3.);
return r;
}
vec3 carFace(vec3 h,vec3 skin,vec3 hair,float w,float woman){
float x=abs(h.x),on=smoothstep(.055,.075,h.z);w+=.0012;
vec2 e=vec2(x-.031,h.y-.004-.07*(x-.031));
float eye=1.-smoothstep(-w,w,(length(e/vec2(.0145,.0062))-1.)*.0062),iris=1.-smoothstep(-w,w,length(e)-.0056);
float brow=1.-smoothstep(-w,w,abs(h.y-.0285+.16*max(x-.036,0.)+.05*max(.036-x,0.))-.0028),lips=1.-smoothstep(-w,w,(length(vec2(h.x,h.y+.063)/vec2(.021,.0068))-1.)*.0068);
brow*=smoothstep(.012,.018,x)*(1.-smoothstep(.046,.054,x));
vec3 c=mix(skin,skin*vec3(.8,.62,.58),.5*(1.-smoothstep(.006,.03,length(e/vec2(1.5,1.)))));
c=mix(c,vec3(.55,.52,.48),eye*on);c=mix(c,vec3(.02,.014,.01),iris*on);
c=mix(c,vec3(.03,.02,.016),on*eye*smoothstep(.0,.003,e.y));
c=mix(c,hair*1.3+.01,.8*brow*on);
return mix(c,skin*mix(vec3(.82,.55,.52),vec3(.95,.38,.36),woman),.8*lips*on);
}
#else
float cabBar(vec2 q,vec2 a,vec2 b,float r){vec2 d=b-a;return length(q-a-d*clamp(dot(q-a,d)/dot(d,d),0.,1.))-r;}
float cabSide(vec2 q,float occ,float drive){
float r=0.;
if(min(cabBar(q,vec2(-.02,-.1),vec2(-.12,.17),.06),cabBar(q,vec2(-.155,.27),vec2(-.175,.34),.042))<0.)r=1.;
if(occ>.5){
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
r=(h.x>.9*h.y-.1&&h.y<.6?3.:4.)+.25*h.y-.25*g;
if(length((h-vec2(.68,.06))/vec2(.13,.05))<1.)r=2.74;
}else if(length(q-vec2(.122,.32))<.016)r=2.93;
}
return r;
}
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
if(length((h-vec2(.38,.02))/vec2(.17,.055))<1.)r=2.74;
if(length((h-vec2(0.,-.52))/vec2(.24,.04))<1.)r=2.85;
}
}
return r;
}
#endif
#ifdef CAR_BUS
float busK=0.;
void busEll(vec3 o,vec3 d,vec3 at,vec3 r,vec3 a,inout float t,inout vec3 m,inout vec3 c){
vec3 q=(o-at)/r,e=d/r;float A=dot(e,e),B=dot(q,e),D=B*B-A*(dot(q,q)-1.);
if(D>0.){float s=(-B-sqrt(D))/A;if(s>0.&&s<t){t=s;m=normalize((q+s*e)/r);c=a;}}
}
void busBox(vec3 o,vec3 d,vec3 at,vec3 h,vec3 a,inout float t,inout vec3 m,inout vec3 c){
vec3 i=1./d,q=(at-o)*i,k=abs(i)*h,u=q-k,v=q+k;float s=max(u.x,max(u.y,u.z));
if(s>0.&&s<t&&s<min(v.x,min(v.y,v.z))){t=s;m=-sign(d)*step(u.yzx,u.xyz)*step(u.zxy,u.xyz);c=a;}
}
void busPost(vec3 o,vec3 d,vec2 at,float y0,float y1,float r,inout float t,inout vec3 m,inout vec3 c){
vec2 q=o.xz-at;float A=dot(d.xz,d.xz),B=dot(q,d.xz),D=B*B-A*(dot(q,q)-r*r);
if(D>0.){\
float s=(-B-sqrt(D))/A,y=o.y+s*d.y;\
if(s>0.&&s<t&&y>y0&&y<y1){\
t=s;\
m=vec3((q+s*d.xz)/r,0.).xzy;\
c=vec3(.75,.42,.03);\
}\
}
}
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
if(reach>.5){\
busEll(o,d,at+vec3(.21,.62,.05),vec3(.05,.24,.05),a,t,m,c);\
busEll(o,d,at+vec3(.21,.87,.06),vec3(.036,.06,.036),skin,t,m,c);\
}
else busEll(o,d,at+vec3(0.,.2,0.),vec3(.255*w,.27,.06),a,t,m,c);
}
}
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
if(h.y>2.42&&fract(h.z/.62)>.06)c=mix(vec3(.55),busCloth(floor(h.z/.62)*.37)+.12,step(fract(floor(h.z/.62)*.41),.4));
if(busOpen(h)>.5)g=-1.;
}else{
m=vec3(0.,0.,-sign(d.z));c=vec3(.4);
if(d.z>0.?h.y>1.3&&h.y<2.5&&abs(h.x)<1.1:h.y>1.7&&h.y<2.5&&abs(h.x)<.78)g=-1.;
}
float t0=t;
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
for(int i=0;i<2;i++){
float x=i==0?.6:-.6;
float t1=t;vec3 m1=m;busPost(o.xzy,d.xzy,vec2(x,2.2),-4.8,3.8,r,t,m1,c);if(t<t1)m=m1.xzy;
float s=(x-o.x)/d.x;vec3 q=o+s*d;
if(s>0.&&s<t&&q.z>-4.6&&q.z<3.6&&q.y>1.9&&q.y<2.2){
vec2 u=vec2((fract(q.z/.34)-.5)*.34,q.y-1.97);
if(abs(length(u)-.052)<.6*r+.002||abs(u.x)<.012&&u.y>.05){\
t=s;\
m=vec3(-sign(d.x),0.,0.);\
c=u.y>.055?vec3(.12):vec3(.7,.68,.62);\
}
}
}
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
const int cabLed[18]=int[18](254460,520224,266496,4176,266748,4492,253952,4128,1022,37886,1046528,32768,33016,33276,33028,1046532,33016,4);
float cabInk(vec2 uv){
vec2 q=uv*vec2(40.,9.);ivec2 c=ivec2(q);
if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>=1.)return 0.;
float b=float((cabLed[c.y*2+c.x/20]>>(19-c.x%20))&1);
return b*(1.-smoothstep(.34,.55,length(fract(q)-.5))*(1.-smoothstep(4.,12.,length(vViewPosition))));
}
#endif
/* cabin and street end */
/* street lamp reflection */
varying vec4 vPool;
