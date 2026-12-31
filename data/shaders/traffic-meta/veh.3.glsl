vec3 p=vP.xyz;\
float k=vC.a,n=uNight,l=.12+3.2*n,pkd=1.-step(23.5,mod(vS,32.)),hf=mod(floor(vS*.125),4.)==1.?1.:0.;\
if(k<.5&&vC.r>.8&&vC.g>.1&&vC.g<.3&&vC.b<.06)diffuseColor.rgb*=1.+n*vec3(.15,1.3,.6);
float slot=floor(vP.w+.5);
bool route=slot<uBusRows.y;
if(route&&k==5.){
  bool side=abs(p.x)>1.2;
  vec2 uv=.5+(side?vec2(-sign(p.x)*(p.z-uBusAt[0])/uBusAt[1],(p.y-uBusAt[2])/.17):vec2(sign(p.z)*p.x/1.72,(p.y-uBusAt[3])/.26));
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
#ifdef TGLB
  // city bus (cityLamps in buses.js): round lenses, a daytime strip above the head lamps
  if(k<1.5){
    float q=min(length(vec2(x-.8,y-.84)),length(vec2(x-1.,y-.86)));
    float strip=step(.96,y),core=(1.-smoothstep(.006,.045,q))*(1.-strip);
    diffuseColor.rgb*=mix(.22,.8,strip)+.4*smoothstep(.034,.044,q)*(1.-strip);
    totalEmissiveRadiance+=vec3(.94,.97,1.)*pkd*(strip*(.55+1.1*n)+(n+2.*hf)*(core*4.2+(.22+.5*hf)*(1.-strip)));
  }else{
    float q=min(abs(y-1.225),abs(y-1.045));q=length(vec2(abs(x)-1.03,q));
    float ring=1.-smoothstep(.006,.02,abs(q-.052)),brake=mod(floor(vS*.25),2.),cells=.75+.25*sin(p.x*190.)*sin(y*190.);
    float lamp=y>1.4?1.:step(1.13,y);
    diffuseColor.rgb*=(.45+.5*cells)*(y>1.4?.6:1.);
    totalEmissiveRadiance+=vec3(1.,.012,.008)*cells*(n*pkd*(.16+.9*ring+(y>1.4?.6:0.))+brake*(.5+2.2*lamp));
  }
#else
  if(k<1.5){
    float rail=tall?.90:y>.74?.852:.645;
    float edge=1.-smoothstep(.009,.025,abs(y-rail));
    float power=max(edge,cell*.85);
    if(y<.49)power=.25;
    diffuseColor.rgb*=.18+.39*power;
    totalEmissiveRadiance+=mix(vec3(.43,.54,.67),vec3(.98,.98,1.),power)*(.08+edge*.24+(n+2.*hf)*pkd*(.36+power*1.85));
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
#endif
}
else if(k>2.5&&k<3.5){bool s=abs(p.x)>1.2,w=abs(p.y-2.04)<.38&&(s?abs(p.z)<4.55&&fract(p.z*.58)>.15:abs(p.x)<1.08);
w=w||route;
diffuseColor.rgb=w?diffuseColor.rgb*.35:vec3(p.y>2.44?.9:.07);

#ifdef TGLB
if(route){
  float skyBand=smoothstep(1.05,2.48,p.y);
  float fresnel=1.-abs(dot(normal,normalize(vViewPosition)));
  diffuseColor.rgb=vec3(.008,.023,.037)+vec3(.042,.073,.096)*(skyBand+.6*fresnel*fresnel)*(1.-.8*n);
  roughnessFactor=.16;
}
#endif
if(w&&mod(vB.a,32.)<15.5)totalEmissiveRadiance+=a*max(n-.15,0.)*(s?.8:p.z>4.5?.14:.42)*(route?mix(.25,1.,smoothstep(.7,2.4,p.y)):1.);}
else totalEmissiveRadiance+=k>4.5?float(vB.a<31.5)*mix(a,vC.rgb*2.5+.15,step(p.x,-.28))*float(length(fract(g)-.5)<.4&&(abs(p.x)<.84||abs(p.x)>1.2)&&abs(p.y-2.66)<.105&&mod(c.x,4.)<3.&&fract(sin(q.x*12.+q.y*78.+vP.w)*4e4)>.3)*(.85+1.55*n):(abs(p.x)>.14?(mod(vP.w,2.)<.5?r:r.grb)*(.2+l*.8):a*l);
#ifndef TGLB
if(k>3.5&&k<4.5&&abs(p.x)<.13){
  // roof lamp of a taxi: dark letters, and the lamp is lit while the ends show green (free)
  float ink=taxiInk(vec2(8.5+(vNose>0.?1.:-1.)*p.x/.0095,(1.568-p.y)/.0095));
  diffuseColor.rgb*=1.-.93*ink;
  totalEmissiveRadiance*=(1.-.95*ink)*(mod(vP.w,2.)<.5?.12:1.);
}
#endif
\
}
#ifndef TGLB
float px=min(length(dFdx(vViewPosition)),length(dFdy(vViewPosition)));
float distanceToEye=length(vViewPosition);
if(n+hf>.02&&slot<uLens[0].w&&distanceToEye>58.){
  float f=smoothstep(58.,96.,distanceToEye)*smoothstep(.075,.23,px)*smoothstep(.25,.81,abs(vNose)/distanceToEye);
  vec3 lamp=vNose>0.?uLens[0].xyz:uLens[1].xyz;
  vec3 q=abs(vec3(abs(p.x),p.y,p.z)-lamp);
  float w=min(px,.64)*uLens[1].w;
  vec3 a=1.-smoothstep(vec3(.07,.035,.07),vec3(.23,.09,.17)+w*vec3(.82,1.03,.38),q);
  f*=a.x*a.y*a.z;
  float stop=mod(floor(vS*.25),2.);
  vec3 led=(vNose>0.?vec3(.98,.98,1.)*3.15*(n+hf):vec3(1.,.008,.012)*(1.65*n+stop*2.3))*pkd;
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
diffuseColor.rgb=diffuseColor.r>diffuseColor.b?vec3(1,.02,.01):vec3(.02,.12,1);\
totalEmissiveRadiance=diffuseColor.rgb*(1.4+1.4*n);\
}\
else diffuseColor.rgb*=.5;\
}
#ifndef TGLB
if(vW.z>.05){float r=length(vW.xy)/vW.z;if(r<.7&&r>.12)diffuseColor.rgb*=.6+.4*step(.5,fract(atan(vW.y,vW.x)*.955));}
#endif
if(vB.a>.5&&k<.5&&vLv>.5){\
float y=p.y,P=mod(vB.a,16.);\
float cb=.8+.26*smoothstep(-4.6,3.,-p.z)+2.6*pow(smoothstep(3.,6.6,-p.z),1.5);bool s=P<1.5?y<.75||abs(y-1.5)<.05:P<2.5?abs(y-1.12)<.17:P<3.5?y<min(.45+.11*(p.z+4.9),1.6):P<4.5?y>2.75||y<.7:P<5.5?y<cb||y>cb+.07&&y<cb+.11:abs(y-.78)<.06&&abs(normalize(cross(dFdx(p),dFdy(p))).y)<.5;\
vec3 t=s?vB.rgb:vC.rgb;\
\
diffuseColor.rgb*=t;\
}
// number plate on the flank: rounded, thin dark edge, only on a bus that shows a number (corner pixel of its strip, bus-display.js)
if(route&&k<.5&&abs(p.x)>1.2&&abs(p.z-uBusAt[4])<.42&&abs(p.y-uBusAt[5])<.15&&busInk(vec2(.0026,.982),slot)>.5){
  vec2 uv=vec2(.1875-sign(p.x)*(p.z-uBusAt[4])*.43,.5+(p.y-uBusAt[5])*3.1),q=abs(vec2(p.z-uBusAt[4],p.y-uBusAt[5]))-vec2(.375,.105);
  float edge=length(max(q,0.))-.045,aa=length(fwidth(p.zy));
  vec3 plate=mix(mix(vec3(.8),vec3(.02,.025,.035),busInk(uv,slot)),vec3(.1),smoothstep(-.009-aa,-.009,edge));
  diffuseColor.rgb=mix(plate,diffuseColor.rgb,smoothstep(-aa*.5,aa*.5,edge));
}
#ifdef TGLB
// condenser grilles on the roof unit
if(p.y>3.29&&k>5.5&&abs(abs(p.x)-.42)<.29&&abs(abs(p.z+.1)-.95)<.62&&length(vec2(abs(p.x)-.42,abs(p.z+.2)-.75))>.27)diffuseColor.rgb=vec3(.05+.13*step(.62,fract(p.z*14.)));
#endif
#if !defined(TGLB)&&!defined(CAR_FINISH)
if(k>6.01&&k<6.19){
float t=floor((k-6.)*50.+.5);
vec3 c=diffuseColor.rgb,tV=normalize(vViewPosition);
float hi=max(c.r,max(c.g,c.b)),near=1.-smoothstep(.35,1.1,length(fwidth(p))*420.);
metalnessFactor=0.;
if(t<3.5&&near>0.){
vec3 g=fract(sin(floor(p*420.)*mat3(12.9,78.2,37.7,39.3,11.1,83.1,73.2,52.2,9.7))*43758.5)-.5;
normal=normalize(normal+g*near*(t<1.5?.07:t<2.5?.16:.1));
}
if(t<1.5){
roughnessFactor=.62;
// handled for years: paler and rougher along the lid edge and the bottom corners (estimate)
vec2 q=floor(vec2(p.x+p.z,p.y)*vec2(230.,900.));
float h=fract(sin(dot(q,vec2(12.9898,78.233))+slot)*43758.5453),rub=exp(-abs(p.y-1.235)*70.)+exp(-abs(p.y-.885)*45.);
diffuseColor.rgb=mix(c,vec3(.33,.32,.30),near*rub*.3*step(.55,h));
}
else if(t<2.5)roughnessFactor=.68;
else if(t<3.5)roughnessFactor=.52;
else if(t<4.5){
metalnessFactor=.88;
roughnessFactor=hi>.5?.16:hi>.3?.3:.45;
diffuseColor.rgb=c*(hi>.3?1.25:1.6);
}
else if(t<5.5){
roughnessFactor=.12;
float cell=.5+.5*smoothstep(.1,.3,min(abs(fract(p.x*90.)-.5),abs(fract(p.y*90.)-.5)));
cell=mix(cell,.8,smoothstep(.3,.9,fwidth(p.x)*90.));
if(c.b>.12&&c.r<.06){
diffuseColor.rgb=vec3(.02);
vec2 q=vec2(p.x+.105,p.y-1.08)*40.;
float road=min(abs(q.x+.3*q.y),abs(q.y-.5*q.x-.6));
totalEmissiveRadiance+=mix(vec3(.35,.5,1.),mix(vec3(.62,.72,.66),vec3(.8,.82,.84),smoothstep(.24,.2,road)),smoothstep(.12,.2,abs(q.x-.4)))*mix(.42,.3,n)*pkd;
}else if(c.b>.06&&c.b>.4*c.r){
diffuseColor.rgb=c*.6;
totalEmissiveRadiance+=vec3(.93,.97,1.)*pkd*(.5+6.*(n+hf))*max(smoothstep(.03,.6,c.r),.4*hf);
}else if(c.g>.12){
bool on=p.y>.55&&(p.x>0.?mod(vS,2.)>.5:mod(floor(vS*.5),2.)>.5);
diffuseColor.rgb=vec3(.62,.2,.02)*cell;
if(on)totalEmissiveRadiance+=vec3(1.,.27,.01)*(1.5+1.2*n)*cell;
}else{
float stop=mod(floor(vS*.25),2.),lit=step(.55,p.y)*step(p.y,.9);
diffuseColor.rgb=vec3(.42,.012,.014)*cell;
totalEmissiveRadiance+=vec3(1.,.012,.012)*cell*lit*(pkd*(.05+.55*n)+stop*(1.1-.2*n));
}
}
else if(t<6.5||t>7.5){
bool glassy=c.b>1.2*c.r&&hi>.2;
roughnessFactor=t>7.5?.16:.09;
if(glassy)metalnessFactor=.9;
else{
if(t<6.5&&hi<.2)diffuseColor.rgb=vec3(.012,.014,.017)+c*.1;
if(t<6.5&&p.z>.6&&p.y<.9){vec2 q=vec2(abs(p.x)-.085,p.y-.768);totalEmissiveRadiance+=vec3(.9,.95,1.)*(1.1*n*pkd*exp(-dot(q,q)*900.));}
#ifdef USE_ENVMAP
if(hi<.3||t>7.5){float f=1.-abs(dot(normal,tV));totalEmissiveRadiance+=getIBLRadiance(tV,normal,.09)*(.045+.75*f*f*f*f*f)*(1.-.7*n);}
#endif
}
}
else if(p.z<-.8&&p.y<.6){
vec2 uv=vec2(.5-p.x/.21,.5+(p.y-.495)/.128);
float px=fwidth(uv.x)*210.,aa=max(px*.7,.35),d=9e2,s=slot*.6180339+vC.r;
if(uv.y>.62){
vec2 q=vec2((uv.x-.5)*210./19.,(uv.y-.68)*128./26.);
q.x+=q.x<0.?2.45:1.55;float i=floor(q.x);
if(i>=0.&&i<4.)d=26.*twH(vec2(fract(q.x)*.84+.02,q.y),fract(sin(i*7.1+floor(s*3.)*3.3)*91.7),1.)-1.4;
}else{
vec2 q=vec2(uv.x*210.-20.,(uv.y-.1)*128.);
if(q.x<34.)d=30.*twH(q/vec2(34.,58.),fract(s*5.3),0.)-2.7;
else{q.x-=40.;float i=floor(q.x/33.);if(i<4.)d=min(33.,58.)*twD(vec2(fract(q.x/33.),q.y/58.),s*(3.7+2.3*i)+.17*i)-3.1;}
}
vec2 e=min(uv,1.-uv)*vec2(210.,128.);float rim=min(e.x,e.y);
float ink=max(1.-smoothstep(-aa,aa,d),smoothstep(1.4,2.2,rim)*(1.-smoothstep(3.8,4.6,rim)));
diffuseColor.rgb=mix(vec3(.72,.73,.71),vec3(.018,.07,.27),ink);
roughnessFactor=.42;
totalEmissiveRadiance+=diffuseColor.rgb*(.5*n*pkd*(.45+.55*uv.y));
}else{
diffuseColor.rgb=vec3(.60,.61,.59);roughnessFactor=.32;
totalEmissiveRadiance+=vec3(.1)*n;
}
}
#endif
if(vC.r<0.){float bs=.5+.25*sin(vP.x*3.1+vP.z*1.7)+.25*sin(vP.z*4.3-vP.y*5.2+1.3);diffuseColor.rgb=vec3(.024+.03*bs)*vec3(1.2-.2*bs,1.,.9);totalEmissiveRadiance=vec3(0.);}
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
if(uCab[3]<2.5)w=true;
pane=w?2.:0.;
}
if(uCab[3]<.5)pane=0.;
float kz=5.2/max(uCab[5],.1),az=abs(p.z)*kz;
if(uCab[3]>1.5&&uCab[3]<2.5&&(k==5.||k==6.)&&max(diffuseColor.r,diffuseColor.b)<.013&&p.y>1.24&&(abs(p.x)>1.215&&az<5.25?abs(p.x)<1.27&&p.y<2.58:az>5.2&&p.y<2.9)||uCab[3]==2.&&k==6.&&max(diffuseColor.r,diffuseColor.b)<.013&&az>5.2&&abs(p.x)>.5&&p.y>.57&&p.y<1.34)pane=9.;
#ifdef CAR_BUS
if(pane>1.5&&uCab[3]<2.5){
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
if(uCab[3]>3.5)o.y+=p.y>2.35?-.85:.75;
float hw=uCab[0],yb=uCab[1],yr=uCab[2],zr=uCab[4],zf=uCab[5];
float seed=cabH(vec2(slot,hw*9.)),tb=1e3;
float lod=1.-smoothstep(30.,60.,length(vViewPosition));
#ifdef CAR_SEATS
vec3 inside=vec3(0.);
float hit=-1.,room=yr-yb;
if(lod>0.){
float xs=clamp(.5*hw,.34,.41),zs=min(mix(zr,zf,.54),zf-.5),zb=max(mix(zr,zf,.14),zr+.2),rear=step(2.,zf-zr),drop=min(room-.5,.12);
float crewed=pkd*step(slot,2047.5);
float far=length(vViewPosition),px=far*.0011,way=max(vStreet.z,-1.-vStreet.z)*.02454369;
float person=0.,mat=0.;vec3 at=vec3(0.);vec3 who=vec3(0.);vec4 turn=vec4(1.,0.,1.,0.);
for(int i=0;i<4;i++){
float fi=float(i),back=step(1.5,fi),side=mod(fi,2.)<.5?1.:-1.;
if(back>.5&&rear<.5)continue;
float e=cabH(vec2(seed*17.,fi+2.)),taken=crewed*(i==0?step(-.5,vStreet.z)*2.:i==1?step(seed,.3):i==2?step(fract(seed*7.3),.18):step(fract(seed*13.7),.22));
float tall=.95+.07*fract(e*5.3);
vec3 seat=vec3(side*xs,yb+drop+back*.02,back>.5?zb:zs),q=(o-seat)/tall;
vec3 inv=1./(d+vec3(1e-5)),half3=vec3(back>.5?.4:.29,.5,.42),mid=vec3(0.,-.01,.13),k0=(mid-q)*inv,k1=abs(inv)*half3;
float t0=max(max(k0.x-k1.x,max(k0.y-k1.y,k0.z-k1.z)),0.),t1=min(min(k0.x+k1.x,min(k0.y+k1.y,k0.z+k1.z)),tb/tall);
if(t0>=t1)continue;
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
float gap=.018+.42*max(at.y+.05,0.)-abs(at.x);
if(g<.5&&m.z>.1)c=mix(c,mix(vec3(.55,.55,.53),vec3(.05,.052,.06),step(.25,g)),smoothstep(0.,.006+px,gap));
c*=1.-.35*(1.-smoothstep(.002,.006+px,abs(gap)))*step(g,.5)*step(.1,m.z);
float out1=person<1.||person>=2.&&person<3.?1.:-1.,belt=abs(.8*at.x*out1-.6*at.y-.046);
if(m.z>.0&&abs(at.x)<.17)c=mix(c,vec3(.022),1.-smoothstep(.02,.022+px,belt));
}else if(mat<3.5){vec3 h=carHead(at,turn);c=length(h)<.15?carFace(h,skin,hair,px,woman):skin;}
else if(mat<4.5){\
vec3 h=carHead(at,turn);\
c=hair*(1.+.45*sin(h.x*330.+25.*h.z+4.*sin(h.y*30.))*(1.-smoothstep(.002,.006,px)));\
}
else if(mat<5.5)c=mix(vec3(.022,.024,.03),vec3(.05,.07,.13),step(.5,fract(person*9.1)));
else c=vec3(.016);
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
for(int i=0;i<3;i++){
float t=((i==0?uCab[5]-.8:uCab[5]-1.2-.86*float(i))-o.z)/d.z;
if(t>0.&&t<tb){
vec3 h=o+t*d;
float a=h.y<yr&&abs(h.x)<hw?cabFront(vec2(i==0?h.x-.7:abs(abs(h.x)-.78)-.24,h.y-(i==0?1.78:1.86)),i==0?pkd*step(p.y,2.35+3.*step(uCab[3],3.5)):0.):0.;
if(a>.5){tb=t;kind=a;who=float(i);far=i==0?a<1.5?.12:.75:.3;}
}
}
if(o.y>2.74||o.y<1.36||abs(o.x)>1.14){kind=9.;led=route?0.:cabInk(vec2(o.x/.84+.5,(2.965-o.y)/.17));}
else if(o.y+d.y/max(-d.z,.05)*.35<1.5)kind=8.;
}else if(abs(No.x)>.6&&o.z<4.42){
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
inside=a*(.75+.55*(kind-5.))*(mix(amb,vec3(dot(amb,vec3(.3,.5,.2))),.5)*2.+.6*sunC*max(dot(No,sunO),0.)+pkd*n*vec3(.1,.08,.05));\
glow=.3;
}else if(kind>7.5){inside=vec3(.02)*amb;glow=.2;}
else if(kind>.5){
vec3 a=kind<1.5?(fract(seed*3.1)<.7?vec3(.035):vec3(.2,.18,.15)):kind<2.5?cabWear(vec2(seed,who)):kind<3.5?mix(vec3(.58,.39,.29),vec3(.45,.29,.205),fract(seed*5.3+who*.37)):mix(vec3(.016,.012,.01),vec3(.06,.033,.02),step(.7,fract(seed*9.1+who*.61)));
float shape=clamp(1.+2.4*(fract(kind+.5)-.5),.2,1.7);
vec3 lit=mix(amb,vec3(dot(amb,vec3(.3,.5,.2))),.7);
if(coach){
float y=o.y+tb*d.y;
if(kind<1.5)a=mix(seed<.5?vec3(.16,.19,.32):vec3(.34,.13,.12),vec3(.4,.39,.36),smoothstep(2.02,2.06,y));
lit=(lit*1.7+pkd*n*vec3(.13,.1,.06))*far;
}
if(pane<1.5&&!coach)lit*=mix(.12,1.,smoothstep(-.3,.1,o.y+tb*d.y-yb));
inside=a*(lit*(.5+.7*clamp((o.y+tb*d.y-yb)/(yr-yb),0.,1.))*(kind>1.5?1.9:1.)+(kind>1.5?.4:.12)*sunC*clamp(sunO.y,0.,1.))*shape;\
glow=.3;
}
if(kind>.5)hit=kind;
#endif
if(hit<0.){
float tx=abs(d.x)>1e-4?((d.x>0.?hw:-hw)-o.x)/d.x:1e3,ty=abs(d.y)>1e-4?((d.y>0.?yr+.04:yb-.04)-o.y)/d.y:1e3,tz=abs(d.z)>1e-4?((d.z>0.?zf:zr)-o.z)/d.z:1e3;
vec3 h=o+min(tx,tz)*d;
bool wall=pane>1.5&&tx<tz&&!(abs(h.y-2.04)<.38&&abs(h.z)<4.55&&fract(h.z*.58)>.15)||tz<tx&&d.z<0.&&pane<1.5&&(uCab[3]>2.5||zf-zr<1.9);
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
totalEmissiveRadiance+=inside*(hit>1.5&&hit<4.4?vec3(1.12,1.02,.95):vec3(.86,.95,1.))*(pane>1.5?.6:No.z>.35?.62:coach?.5:.32)*(1.-max(spec.r,max(spec.g,spec.b)));
#ifndef CAR_SEATS
totalEmissiveRadiance+=vec3(1.,.42,.06)*led*(.9+1.4*n);
#endif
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
