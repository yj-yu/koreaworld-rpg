const int PW[64]=int[](5774616,661281,3941632,854368,13642834,852240,7375016,8260866,3676544,661281,1854720,853762,8013360,12847616,2119992,7540032,2166098,362242,3212384,8334593,3540896,6690210,6816864,11540032,6497890,12321792,3672200,2131553,5680386,656546,8618496,854080,13633474,8607280,4225285,10889568,6522936,5267557,2098432,8809847,6948408,12978736,2119296,8808711,13795456,6692098,6299909,6946977,5901408,208,8260866,2034,7963744,1636,2655648,1538,3211648,1288,655880,2056,362242,2034,8791552,210);
varying vec3 vPs,vPv;flat varying vec3 vPk;flat varying float vPh;
float pH(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}
#define pS smoothstep
#define pV vec2
#define pN min
const int PM[14]=int[](17,12,13,103,29,30,128,2048,129,768,19,15,1029,4352);
float pL(pV p,pV a,pV b){pV c=p-a,d=b-a;return length(c-d*clamp(dot(c,d)/max(dot(d,d),1e-5),0.,1.))-.038;}
float pR(pV p,pV c,float R){return abs(length(p-c)-R)-.038;}
float pJ(pV p,pV a,pV b,int c){
  int m=PM[c];float x0=a.x,y0=a.y,x1=b.x,y1=b.y,xm=.5*(x0+x1),ym=.5*(y0+y1),y2=y1-.22*(y1-y0),d=9.;
  pV tl=pV(x0,y1),br=pV(x1,y0),ml=pV(x0,ym),mr=pV(x1,ym),s=b-a;
  if((m&1)!=0)d=pN(d,pL(p,tl,b));
  if((m&2)!=0)d=pN(d,pL(p,ml,mr));
  if((m&4)!=0)d=pN(d,pL(p,a,br));
  if((m&8)!=0)d=pN(d,pL(p,tl,a));
  if((m&16)!=0)d=pN(d,pL(p,b,br));
  if((m&32)!=0)d=pN(d,pL(p,ml,a));
  if((m&64)!=0)d=pN(d,pL(p,b,mr));
  if((m&128)!=0)d=pN(d,pN(pL(p,pV(xm,y1),a),pL(p,pV(xm,y1),br)));
  if((m&256)!=0)d=pN(d,pN(pL(p,pV(xm-.15*s.x,y1),pV(xm+.15*s.x,y1)),pL(p,pV(x0,y2),pV(x1,y2))));
  if((m&512)!=0)d=pN(d,pN(pL(p,pV(xm,y2),a),pL(p,pV(xm,y2),br)));
  if((m&1024)!=0)d=pN(d,pN(pL(p,pV(mix(x0,x1,.28),y1),pV(mix(x0,x1,.28),y0)),pL(p,pV(mix(x0,x1,.72),y1),pV(mix(x0,x1,.72),y0))));
  if((m&2048)!=0)d=pN(d,pR(p,pV(xm,ym),pN(s.x,s.y)*.45));
  if((m&4096)!=0)d=pN(d,pR(p,pV(xm,mix(y0,y1,.33)),pN(s.x,s.y*.58)*.42));
  return d;
}
float pG(pV p,int cd){
  int c0=cd>>8,ju=(cd>>4)&15,jo=cd&15;bool hb=jo>0;
  pV a0=ju<7?pV(.08,hb?.48:.2):ju<13&&ju>7?pV(.22,hb?.62:.5):pV(.12,hb?.62:.54);
  pV b0=ju<7?pV(.5,hb?.9:.86):ju<13&&ju>7?pV(.78,hb?.92:.9):pV(.6,hb?.92:.9);
  float d=pJ(p,a0,b0,c0);
  if(hb)d=pN(d,pJ(p,pV(ju<7?.18:.2,.08),pV(ju<7?.82:.8,ju<7?.32:ju<13&&ju>7?.28:.26),jo-1));
  if(ju<7){
    float y0=hb?.44:.1,ym=hb?.68:.51,vx=ju==1?.66:ju==4?.72:ju==6?.76:ju<3?.7:.82;
    d=pN(d,pL(p,pV(vx,y0),pV(vx,.92)));
    if(ju==1||ju==4)d=pN(d,pL(p,pV(.88,y0),pV(.88,.92)));
    float tx0=ju==4?.58:ju<3?vx:.62,tx1=ju==1?.88:ju==4?.72:ju<3?.9:vx;
    if(ju==0||ju==1||ju==3||ju==4)d=pN(d,pL(p,pV(tx0,ym),pV(tx1,ym)));
    else if(ju==2||ju==5)d=pN(d,pN(pL(p,pV(tx0,ym+.1),pV(tx1,ym+.1)),pL(p,pV(tx0,ym-.1),pV(tx1,ym-.1))));
  }else if(ju>7&&ju<13){
    float vy=ju<10?(hb?.42:.26):ju<12?(hb?.5:.36):(hb?.46:.3),dy=ju<10?.13:-.13;
    d=pN(d,pL(p,pV(.1,vy),pV(.9,vy)));
    if(ju==8||ju==10)d=pN(d,pL(p,pV(.5,vy),pV(.5,vy+dy)));
    else if(ju==9||ju==11)d=pN(d,pN(pL(p,pV(.38,vy),pV(.38,vy+dy)),pL(p,pV(.62,vy),pV(.62,vy+dy))));
  }else{
    float y0=hb?.38:.1,vy=ju==15?(hb?.52:.4):(hb?.44:.3),vx=ju==13?.76:ju==15?.84:.8,ym=hb?.64:.58;
    d=pN(d,pN(pL(p,pV(.08,vy),pV(.66,vy)),pL(p,pV(vx,y0),pV(vx,.92))));
    if(ju==7||ju==13)d=pN(d,pL(p,pV(.36,vy),pV(.36,vy+.11)));
    if(ju==13)d=pN(d,pL(p,pV(.76,ym),pV(.92,ym)));
    if(ju==15)d=pN(d,pN(pL(p,pV(.36,vy),pV(.36,vy-.11)),pL(p,pV(.68,ym),pV(.84,ym))));
  }
  return d;
}
