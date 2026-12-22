vec3 p=vP.xyz;\
float k=vC.a,n=uNight,l=.12+3.2*n,pkd=1.-step(23.5,mod(vS,32.));\
if(k<.5&&vC.r>.8&&vC.g>.1&&vC.g<.3&&vC.b<.06)diffuseColor.rgb*=1.+n*vec3(.15,1.3,.6);
float slot=floor(vP.w+.5);
bool route=slot<uBusRows.y;
if(route&&k==5.){
  bool side=abs(p.x)>1.2;
  vec2 uv=.5+(side?vec2(-sign(p.x)*(p.z-2.675)/1.55,(p.y-2.615)/.17):vec2(sign(p.z)*p.x/1.72,(p.y-2.66)/.26));
  if(all(lessThan(abs(uv-.5),vec2(.5)))){
    vec2 pixel=fract(uv*vec2(96.,14.))-.5;
    vec2 stepLed=vec2(1./192.,1./28.);
    vec2 at=clamp(uv,stepLed*1.6,1.-stepLed*1.6);
    vec2 x=vec2(stepLed.x,0.), y=vec2(0.,stepLed.y);
    float light=busInk(at,slot);
    float spill=.25*(busInk(at+x,slot)+busInk(at-x,slot)+busInk(at+y,slot)+busInk(at-y,slot));
    float closeUp=1.-smoothstep(3.,13.,length(vViewPosition));
    float dots=mix(.78,1.-smoothstep(.30,.53,length(pixel)),.73*closeUp);
    float board=mix(.91,1.,smoothstep(.0,.22,uv.y));
    vec3 diode=uv.x<.375?vec3(.48,.94,.19):vec3(1.,.46,.067);
    totalEmissiveRadiance+=diode*(light*dots*.89+spill*.22)*(2.21+.71*n)*board;
  }
}\
else if(k>.5&&k<5.5){\
vec3 r=vec3(1,.04,.02),a=vec3(1,.74,.32);\
vec2 g=(abs(p.x)>1.2?p.zy:p.xy)*26.,c=floor(g),q=floor(c*.5);
if(k<2.5){
  float x=abs(p.x),y=p.y;
  bool tall=abs(p.z)>3.;
  float phase=tall?y*12.:(x-y*.22)*15.;
  float cell=1.-smoothstep(.28,.45,abs(fract(phase)-.5));
  if(k<1.5){
    float rail=tall?.90:y>.74?.852:.645;
    float edge=1.-smoothstep(.009,.025,abs(y-rail));
    float power=max(edge,cell*.85);
    if(y<.49)power=.25;
    diffuseColor.rgb*=.18+.39*power;
    totalEmissiveRadiance+=mix(vec3(.43,.54,.67),vec3(.98,.98,1.),power)*(.08+edge*.24+n*pkd*(.36+power*1.85));
  }else{
    float brake=mod(floor(vS*.25),2.);
    float strip=tall?.95:y>.9?.94:.812;
    float guide=max(1.-smoothstep(.009,.022,abs(y-strip)),1.-step(.365,x));
    float bank=step(.345,x)*(.19+.81*cell);
    float power=.03+n*pkd*(.13+.72*guide+.32*bank)+brake*(.23+2.6*bank);
    if(y<.56)power=.075*n;
    diffuseColor.rgb*=.22+.33*guide;
    totalEmissiveRadiance+=vec3(1.,.005+.016*brake,.008)*power;
  }
}
else if(k>2.5&&k<3.5){bool s=abs(p.x)>1.2,w=abs(p.y-2.04)<.38&&(s?abs(p.z)<4.55&&fract(p.z*.58)>.15:abs(p.x)<1.08);
diffuseColor.rgb=w?diffuseColor.rgb*.35:vec3(p.y>2.44?.9:.07);

#ifdef TGLB
if(route){
  float skyBand=smoothstep(1.05,2.48,p.y);
  float fresnel=1.-abs(dot(normal,normalize(vViewPosition)));
  diffuseColor.rgb=vec3(.008,.023,.037)+vec3(.042,.073,.096)*(skyBand+.6*fresnel*fresnel)*(1.-.8*n);
  roughnessFactor=.16;
}
#endif
if(w&&mod(vB.a,32.)<15.5)totalEmissiveRadiance+=a*max(n-.15,0.)*(s?.8:p.z>4.5?.14:.42);}
else totalEmissiveRadiance+=k>4.5?float(vB.a<31.5)*mix(a,vC.rgb*2.5+.15,step(p.x,-.28))*float(length(fract(g)-.5)<.4&&(abs(p.x)<.84||abs(p.x)>1.2)&&abs(p.y-2.66)<.105&&mod(c.x,4.)<3.&&fract(sin(q.x*12.+q.y*78.+vP.w)*4e4)>.3)*(.85+1.55*n):(abs(p.x)>.14?(mod(vP.w,2.)<.5?r:r.grb)*(.2+l*.8):a*l*(.35+.65*step(.018,abs(p.y-1.51))));\
}
#ifdef TGLB
if((k==6.||k==1.)&&p.z>2.05&&p.y>.61&&p.y<.76){
  float x=abs(p.x);
  bool coach=route&&p.z>5.28&&x>.74&&x<1.055;
  bool car=p.z<2.57&&x>.49&&x<.72&&p.y>.632&&p.y<.693;
  if(coach||car){
    float tile=1.-smoothstep(.31,.46,abs(fract(x*(coach?15.:19.))-.5));
    float row=1.-smoothstep(.011,.019,abs(p.y-(coach?.676:.66)));
    totalEmissiveRadiance=vec3(.54,.77,1.)*(.035+n*(.04+1.28*tile*row));
    diffuseColor.rgb*=.24;
  }
}
#endif
#ifndef TGLB
float px=min(length(dFdx(vViewPosition)),length(dFdy(vViewPosition)));
float distanceToEye=length(vViewPosition);
if(n>.02&&slot<uLens[0].w&&distanceToEye>58.){
  float f=smoothstep(58.,96.,distanceToEye)*smoothstep(.075,.23,px)*smoothstep(.25,.81,abs(vNose)/distanceToEye);
  vec3 lamp=vNose>0.?uLens[0].xyz:uLens[1].xyz;
  vec3 q=abs(vec3(abs(p.x),p.y,p.z)-lamp);
  float w=min(px,.64)*uLens[1].w;
  vec3 a=1.-smoothstep(vec3(.07,.035,.07),vec3(.23,.09,.17)+w*vec3(.82,1.03,.38),q);
  f*=a.x*a.y*a.z;
  float stop=mod(floor(vS*.25),2.);
  vec3 led=(vNose>0.?vec3(.98,.98,1.)*3.15*n:vec3(1.,.008,.012)*(1.65*n+stop*2.3))*pkd;
  totalEmissiveRadiance=max(totalEmissiveRadiance,led*f);
  diffuseColor.rgb*=1.-.48*f;
}
#endif
if((k>6.5&&k<7.5||k>.5&&k<2.5&&abs(p.x)>.6)&&(p.x>0.?mod(vS,2.)>.5:mod(floor(vS*.5),2.)>.5)){\
diffuseColor.rgb=vec3(1,.3,0);\
totalEmissiveRadiance=vec3(1,.22,0)*(1.2+.8*n);\
}
if(k>8.5){\
if(mod(vS,4.)>2.5){\
diffuseColor.rgb=vec3(1,.45,0);\
totalEmissiveRadiance=vec3(1,.4,0)*(1.2+1.6*n);\
}\
else diffuseColor.rgb*=.6;\
}\
else if(k>7.5){\
float r=mod(floor(vS*.125),4.)*pkd;\
if(r<.5&&mod(vS,4.)>2.5)r=3.;\
if(r>.5&&(r>2.5||(r>1.5)==(p.x<0.))){\
diffuseColor.rgb=p.x<0.?vec3(1,.02,.01):vec3(.02,.12,1);\
totalEmissiveRadiance=diffuseColor.rgb*(1.4+1.4*n);\
}\
else diffuseColor.rgb*=.5;\
}
#ifndef TGLB
if(vW.z>.05){float r=length(vW.xy)/vW.z;if(r<.7&&r>.12)diffuseColor.rgb*=.6+.4*step(.5,fract(atan(vW.y,vW.x)*.955));}
#endif
if(vB.a>.5&&k<.5&&vLv>.5){\
float y=p.y,P=mod(vB.a,16.);\
bool s=P<1.5?y<.75||abs(y-1.5)<.05:P<2.5?abs(y-1.12)<.17:P<3.5?y<min(.45+.11*(p.z+4.9),1.6):P<4.5?y>2.75||y<.7:P<5.5?y<1.1:abs(y-.78)<.06&&abs(normalize(cross(dFdx(p),dFdy(p))).y)<.5;\
vec3 t=s?vB.rgb:vC.rgb;\
if(P>4.5&&P<5.5&&abs(y-1.15)<.05)t=vec3(.55);\
diffuseColor.rgb*=t;\
}
if(route&&k<.5&&abs(p.x)>1.2&&abs(p.z-1.5)<.56&&abs(p.y-1.14)<.25){
  vec2 uv=vec2(.1875-sign(p.x)*(p.z-1.5)*.335,.5+(p.y-1.14)*2.);
  diffuseColor.rgb=mix(vec3(.92),vec3(.015,.025,.04),busInk(uv,slot));
}
#ifdef TGLB
if(uBusRows.y>0.&&p.y>3.015&&abs(p.x)<.9&&p.z<2.5){
  bool vent=p.y>3.2&&abs(abs(p.x)-.39)<.28&&abs(p.z-.6)<.94;
  diffuseColor.rgb=vent?vec3(.05+.13*step(.62,fract(p.z*14.))):vec3(.58,.60,.61);
}
#endif
/* cabin and street */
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
pane=w?2.:0.;
}
if(uCab[3]<.5)pane=0.;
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
float hw=uCab[0],yb=uCab[1],yr=uCab[2],zr=uCab[4],zf=uCab[5];
float seed=cabH(vec2(slot,hw*9.)),tb=1e3,kind=0.,who=0.;
float lod=1.-smoothstep(30.,60.,length(vViewPosition));
if(lod>0.&&pane<1.5){
float xs=.5*hw,zs=mix(zr,zf,.5),zb=mix(zr,zf,.14),rear=step(2.,zf-zr);
float oL=pkd,oR=pkd*step(seed,.3),bL=pkd*rear*step(fract(seed*7.3),.18),bR=pkd*rear*step(fract(seed*13.7),.22);
for(int i=0;i<2;i++){
float t=abs(d.x)>1e-4?((i==0?xs:-xs)-o.x)/d.x:-1.;
if(t>0.&&t<tb){
vec3 h=o+t*d;float y=h.y-yb;
if(y>-.06&&h.y<yr&&h.z>zr&&h.z<zf){
float a=cabSide(vec2(h.z-zs,y),i==0?oL:oR);
if(a<.5&&rear>.5)a=cabSide(vec2(h.z-zb,y+.04),i==0?bL:bR);
if(a>.5){tb=t;kind=a;who=float(i)+(h.z<zs-.3?2.:0.);}
}
}
}
for(int i=0;i<2;i++){
float t=abs(d.z)>1e-4&&(i==0||rear>.5)?((i==0?zs:zb)-o.z)/d.z:-1.;
if(t>0.&&t<tb){
vec3 h=o+t*d;float y=h.y-yb+(i==0?0.:.04);
if(y>-.06&&h.y<yr&&abs(h.x)<hw){
float a=cabFront(vec2(abs(h.x)-xs,y),h.x>0.?(i==0?oL:bL):(i==0?oR:bR));
if(i==1&&a<.5&&y<.14)a=1.;
if(a>.5){tb=t;kind=a>2.5&&a<3.5&&d.z>0.?4.:a;who=(h.x>0.?0.:1.)+2.*float(i);}
}
}
}
}else if(lod>0.){
for(int i=0;i<3;i++){
float t=abs(d.x)>1e-4?((i==0?.82:i==1?-.82:0.)-o.x)/d.x:-1.;
if(t>0.&&t<tb){
vec3 h=o+t*d;float a=0.;
if(h.y>yb&&h.y<yr&&abs(h.z)<4.9){
if(i<2)a=cabSide(vec2((fract(h.z/.86)-.25)*.86,h.y-1.78),pkd*step(cabH(vec2(floor(h.z/.86),float(i)+slot)),.42));
else if(pkd*cabH(vec2(floor(h.z/1.27),slot+5.))>.8){
vec2 q=vec2((fract(h.z/1.27)-.5)*1.27,h.y-2.36);
a=dot(q,q)<.011?4.:abs(q.x)<.16&&q.y<-.08?2.:0.;
}
if(a>.5){tb=t;kind=a;who=floor(h.z/.86)*3.+float(i);}
}
}
}
}
vec3 inside;float glow=1.;
if(kind>.5){
vec3 a=kind<1.5?(fract(seed*3.1)<.7?vec3(.035):vec3(.2,.18,.15)):kind<2.5?mix(vec3(.04,.05,.08),vec3(.3,.26,.24),cabH(vec2(seed,who))):kind<3.5?vec3(.46,.33,.26):vec3(.03,.025,.02);
inside=a*amb*(.4+.5*clamp((o.y+tb*d.y-yb)/(yr-yb),0.,1.));glow=.3;
}else{
float tx=abs(d.x)>1e-4?((d.x>0.?hw:-hw)-o.x)/d.x:1e3,ty=abs(d.y)>1e-4?((d.y>0.?yr+.04:yb-.04)-o.y)/d.y:1e3,tz=abs(d.z)>1e-4?((d.z>0.?zf:zr)-o.z)/d.z:1e3;
vec3 h=o+min(tx,tz)*d;
bool wall=pane>1.5&&tx<tz&&!(abs(h.y-2.04)<.38&&abs(h.z)<4.55&&fract(h.z*.58)>.15);
if(ty<min(tx,tz)||wall)inside=(d.y>0.||wall?vec3(.3,.29,.27)*.4:vec3(.04))*amb*.55;
else{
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
totalEmissiveRadiance+=inside*vec3(.86,.95,1.)*(pane>1.5?.6:No.z>.35?.62:.32)*(1.-max(spec.r,max(spec.g,spec.b)));
}
totalEmissiveRadiance+=mirror;
}
}
#endif
/* cabin and street end */
/* street lamp reflection */
if(n>=.05&&vPool.w>0.&&(k<.5||abs(k-6.)<.2)){
vec3 V=normalize(vViewPosition);
vec3 L=normalize(vPool.xyz);
float nl=max(dot(normal,L),0.);
float nv=clamp(dot(normal,V),0.,1.);
float f=(1.-nv)*(1.-nv);
float gl=pow(max(dot(normal,normalize(V+L)),0.),38.);
vec3 T=vec3(1.,.734,.451);
float a=vPool.w;
vec3 c=diffuseColor.rgb;
vec3 lamp=T*a*(c*(.84*nl+.26)+.047*nl+(.56+f)*gl);
vec3 R=reflect(-V,normal);
float yr=dot(R,viewMatrix[1].xyz);
float wall=max(0.,1.-abs(yr-.20)*2.);
float trim=max(0.,1.-abs(yr-.27)*21.);
float pane=.5+.5*dot(R,L);
vec3 strip=mix(vec3(.29,.53,.92),T,pane*pane);
vec3 bounce=(.12+.64*f)*strip*(wall*wall+.82*trim);
vec3 sheen=sqrt(a)*(bounce+.12*c+vec3(.042,.072,.105)*(.34+f));
#ifdef CAR_CABIN
lamp=T*a*(c*(.84*nl+.26)+.9*pow(max(dot(normal,normalize(V+L)),0.),420.));
sheen=sqrt(a)*.12*c;
#endif
totalEmissiveRadiance+=(lamp+sheen)*n*smoothstep(.25,.67,p.y);
}
