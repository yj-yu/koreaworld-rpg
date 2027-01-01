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
if(vLv>.5&&vC.a<.5&&ctP.y>.9&&diffuseColor.b<.3&&diffuseColor.b>.02&&diffuseColor.b>1.25*diffuseColor.r&&diffuseColor.b>1.02*diffuseColor.g){\
ctKind=1.;\
diffuseColor.rgb*=.3;\
}
#endif
if(uW.y>0.&&vLv>.5&&ctP.y<1.1&&vC.r>=0.){
float e=9.;
for(int i=0;i<5;i++)e=min(e,length(vec2(ctP.z-uA[i],ctP.y-uW.x))/uW.y);
ctArch=1.-smoothstep(1.02,1.34,e);
if(e<.96&&vB.a<.5&&uW.z>0.&&abs(ctP.x)>uW.z-.12){\
ctKind=4.;\
diffuseColor.rgb=min(diffuseColor.rgb/max(vC.rgb,vec3(.01)),vec3(.6));\
}
}
float ctWhole=1.;\
if(vC.r<0.){\
float bs=.5+.25*sin(vP.x*3.1+vP.z*1.7)+.25*sin(vP.z*4.3-vP.y*5.2+1.3);\
ctKind=ctWhole=0.;\
diffuseColor.rgb=vec3(.024+.03*bs)*vec3(1.2-.2*bs,1.,.9);\
totalEmissiveRadiance=vec3(0.);\
}
vec4 ctBox=vec4(uCab[1],uCab[2],uCab[4],uCab[5]);float ctCab=uCab[3]==1.?1.:0.,ctPark=1.-pkd,ctLat=abs(cabO(normal).x);
float ctPale=0.,ctInk=0.,ctFar=length(vViewPosition),ctNear=1.-smoothstep(24.,48.,ctFar),ctRough=.05,ctSpark=0.,ctSn=0.;
vec3 ctNm=normal,ctUp=viewMatrix[1].xyz;
if(ctKind>.5&&ctKind<1.5){
float hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
float solid=max(smoothstep(.62,.8,lo),smoothstep(.55,.8,(hi-lo)/max(hi,.02))*smoothstep(.2,.5,hi));
float flake=.55*(1.-solid);
ctPale=smoothstep(.45,.8,lo);ctInk=1.-smoothstep(.02,.14,hi);
diffuseColor.rgb*=mix(1.,.62,ctPale);
metalnessFactor=flake;
roughnessFactor=mix(.5,.4,1.-solid);
float cell=length(fwidth(ctP))*500.;
if(cell<1.2){
float h=ctH(floor(ctP*500.));
ctSpark=flake*(1.-smoothstep(.5,1.2,cell))*h;
diffuseColor.rgb*=1.+.34*flake*(1.-smoothstep(.5,1.2,cell))*(h-.5);
}
}
if(ctKind>1.5&&ctKind<2.5)diffuseColor.rgb=vec3(.004);
if(ctKind>3.5){
float hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
if(hi>.05){\
diffuseColor.rgb=mix(vec3(.98,.99,1.),vec3(.7,.655,.61),.15+.5*ctSeed)*min(hi*1.12,.68);\
metalnessFactor=.6;\
roughnessFactor=.3;\
}
else{\
diffuseColor.rgb=diffuseColor.rgb*.5+.007+vec3(.02,.0185,.0165)*(.4+ctSeed);\
metalnessFactor=0.;\
roughnessFactor=.92;\
}
}
if(n>.05){
if(totalEmissiveRadiance.r>8.*totalEmissiveRadiance.g&&ctKind!=1.&&vCoat>-.5)totalEmissiveRadiance*=vec3(1.+1.5*n,1.+7.*n,1.+4.*n);
if(vCoat<-.5&&ctP.z<0.)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.95,.86)*(.55*n*step(.5,pkd));
}
if(ctKind<.5)diffuseColor.rgb=max(diffuseColor.rgb,vec3(.034,.035,.037)*(diffuseColor.b>1.35*diffuseColor.r&&diffuseColor.b<.05?.2:1.));
if(ctKind<1.5)diffuseColor.rgb*=mix(.5,1.,smoothstep(.08,.62,ctP.y));
#ifdef CAR_FINISH
bool ctGap=ctKind<.5&&vMod.z<-.015;
if(ctGap)diffuseColor.rgb=vec3(.0015);
#endif
float ctFilm=0.;
if(ctNear>0.){
float side=1.-abs(dot(normal,ctUp));
vec2 at=abs(dot(normal,ctUp))>.7?ctP.xz:vec2(ctP.x*.6+ctP.z,ctP.y);
float low=1.-smoothstep(.2,.86,ctP.y),n=.4*ctN(at*vec2(4.,2.)+ctSeed*40.)+.35*ctN(at*vec2(47.,19.))+.25*ctN(at*vec2(170.,90.));
float dirt=.16+.4*ctSeed*ctSeed;
ctFilm=dirt*(.95*low*low*side+.06+.45*ctArch*ctArch)*(.4+1.2*n)*(ctKind>3.5?.6:ctKind>1.5?.3:1.);
ctFilm=clamp(ctFilm*ctNear*(1.-.55*uWet),0.,.72);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.19,.176)*(1.-.45*uWet),ctFilm*(ctKind<.5?.55:1.));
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
if(uVSnow*ctWhole>0.){
float up=dot(normal,ctUp),c=uVSnow,y=ctP.y,h=ctBox.y-ctBox.x;
float roof=ctCab>0.?smoothstep(ctBox.x+.62*h,ctBox.x+.85*h,y):smoothstep(1.,1.5,y);
float tail=ctCab>0.?1.-smoothstep(ctBox.z-.1,ctBox.z+.25,ctP.z):0.,glass=ctKind>1.5&&ctKind<2.5?1.:0.;
float draught=ctCab>0.?1.-smoothstep(mix(ctBox.z,ctBox.w,.42),mix(ctBox.z,ctBox.w,.72),ctP.z+.5*(ctN(vec2(ctP.x*3.,ctSeed*50.))-.5)):1.;
float run=max(roof*(.3+.7*draught)*(.7+.3*ctSeed),max(tail*.72,.14))*(1.-glass);
float hold=mix(run,1.-.45*glass*(1.-smoothstep(ctBox.x,ctBox.y,y)),ctPark);
if(ctKind>3.5)hold=0.;
hold*=1.-glass*smoothstep(.45,.7,ctLat);
vec2 q=ctP.xz+ctSeed*37.;
float grain=.55*ctN(q*4.3)+.28*ctN(q*15.)+.17*ctN(q*67.),face=smoothstep(mix(.5,.22,ctPark),mix(.88,.6,ctPark),up),d=c*hold;
ctSn=smoothstep(0.,.17,1.75*d*face-grain*(.3+.95*(1.-d)));
ctSn=max(ctSn,face*min(mix(1.2,3.,ctPark)*d,.62)*(.35+.65*ctN(q*140.)*ctNear));
float salt=c*(1.-ctPark)*(1.-ctSn)*(1.-.75*glass)*((1.-smoothstep(.22,1.05,y))*(.35+.45*ctSeed)+.4*ctArch+(ctP.z<-1.4?.22:0.)*(1.-smoothstep(.5,1.5,y)))*(.45+.8*ctN(vec2(ctP.x*.6+ctP.z,y)*vec2(5.,2.6)+ctSeed*40.));
salt=clamp(salt*(1.-smoothstep(.5,.9,up)),0.,.7);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.3,.295),salt);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.835,.89)*(.8+.2*smoothstep(.2,1.,ctSn))*(.93+.1*grain),ctSn);
float dull=max(ctSn,salt);
roughnessFactor=mix(roughnessFactor,.92,dull);metalnessFactor*=1.-dull;ctFilm=max(ctFilm,salt);
ctNm=normalize(mix(ctNm,normal,ctSn));totalEmissiveRadiance*=1.-ctSn;
if(n>=.05&&vPool.w>0.)totalEmissiveRadiance+=ctSn*n*vPool.w*.82*vec3(1.,.734,.451)*(.84*max(dot(normal,normalize(vPool.xyz)),0.)+.26);
}
material.diffuseColor=diffuseColor.rgb;
material.diffuseContribution=diffuseColor.rgb*(1.-metalnessFactor);
material.metalness=metalnessFactor;
material.roughness=min(max(roughnessFactor,.045)+geometryRoughness,1.);
material.specularColorBlended=mix(material.specularColor,diffuseColor.rgb,metalnessFactor);
if(ctKind>1.5&&ctKind<2.5&&ctFar<110.){material.specularColorBlended=vec3(0.);material.specularF90=0.;}
#ifdef CAR_FINISH
if(ctGap){material.specularColorBlended=vec3(0.);material.specularF90=0.;}
#endif
#endif
#include <lights_fragment_begin>
#ifdef CAR_CABIN
if(ctKind>.5&&ctKind<3.5&&ctFar<110.){
vec3 V=geometryViewDir;
float nv=clamp(dot(ctNm,V),0.,1.),F=.04+.96*pow(1.-nv,5.);
vec3 dn=fwidth(normal);
float r=clamp(ctRough+.35*max(dn.x,max(dn.y,dn.z))+.5*ctFilm,.045,.5),share=(ctKind<2.5?1.:.55)*(1.-.8*ctFilm)*(ctKind>1.5?1.:1.-smoothstep(75.,110.,ctFar))*(1.-ctSn);
vec3 R=reflect(-V,ctNm),up=viewMatrix[1].xyz,world=vec3(0.);
#ifdef USE_ENVMAP
world=getIBLRadiance(V,ctNm,r);
#endif
{
vec3 Ro=cabO(R),So=cabO(directLight.direction);vec4 st=cabStreet(Ro,.012+.7*r);
vec3 sunC=directionalLights[0].color;float st0=smoothstep(.02,-.02,Ro.y);
vec3 fill=vec3(0.);
#ifdef USE_ENVMAP
fill=getIBLRadiance(up,up,1.);
#endif
float sx=max(abs(So.x),.03),cut=(So.x>0.?vStreet.x:vStreet.y)-2.*So.y/sx;
float sunlit=smoothstep(cut-.1,cut+.1,Ro.y/max(abs(Ro.x),.03));
world=mix(world,st.rgb*(.9*fill+sunC*RECIPROCAL_PI*max(-sign(Ro.x)*So.x,0.)*sunlit),st.a);
float out1=max(ctP.y,.05)*abs(Ro.x)/max(-Ro.y,.01),wide=1.4*max(-sign(Ro.x)*So.x,0.)/max(So.y,.1);
float open=smoothstep(-.2,.3,2.2*So.y/sx-(So.x>0.?vStreet.x:vStreet.y))*smoothstep(wide-.12,wide+.12+.6*r,out1);
world=mix(world,mix(.11,.38,smoothstep(5.,6.5+6.*r,out1))*(fill*smoothstep(-.3,1.3,out1)+sunC*RECIPROCAL_PI*max(So.y,0.)*open),st0);
if(ctInk>.01&&n<.95){
float far=out1/max(abs(Ro.x),.03);
float band=smoothstep(.1,3.4,out1)*(1.-.8*smoothstep(2.2,7.,out1))*(.45+1.1*ctN(vec2(ctP.z+Ro.z*far,out1)*vec2(.8,1.7)+ctSeed*30.));
world=mix(world,(.19*sunC*RECIPROCAL_PI*max(So.y,0.)*smoothstep(wide-.4,wide+1.8,out1)*smoothstep(-.2,.3,2.2*So.y/sx-(So.x>0.?vStreet.x:vStreet.y))+.46*fill*vec3(1.,.93,.84))*band,st0*ctInk*(1.-n));
}
if(n>.05){
float a=max(abs(Ro.x),.03),e=Ro.y/a,z=max(vStreet.z,-1.-vStreet.z)+14.*Ro.z/a,q=Ro.x>0.?3.:7.,w=.02+r;
float bay=ctH(vec3(floor(z/6.),q,2.)),shop=smoothstep(-.09-w,-.05+w,e)*(1.-smoothstep(.2-w,.2+w,e))*step(.3,bay);
shop*=mix(.7,smoothstep(.02,.1,abs(fract(z/6.)-.5)),1.-smoothstep(.1,.3,w));
vec2 g=vec2(z/3.2,e*14./3.3),f=abs(fract(g)-.5);
float lit=step(.74,ctH(vec3(floor(g),q)))*smoothstep(.47,.3,f.x)*smoothstep(.45,.3,f.y)*step(.24,e);
vec3 warm=mix(vec3(1.,.72,.44),vec3(.8,.93,1.),fract(bay*7.));
world+=n*st.a*(warm*shop*2.6+vec3(1.,.86,.66)*lit*.5);
world+=n*st0*smoothstep(.2,3.,out1)*vec3(1.,.9,.79)*(.45+.5*step(.3,bay)*exp(6.*min(e,0.)));
}
}
world*=mix(mix(3.1,1.3,n)*(1.+ctPale*(1.-n)*mix(1.9,.8,max(dot(ctNm,up),0.))+.7*ctInk*(1.-n))*mix(1.,mix(.55,1.5,ctInk),smoothstep(.02,-.06,dot(R,up))),1.,F);
float sun=0.;
#if NUM_DIR_LIGHTS>0
vec3 L=directLight.direction,H=normalize(L+V);
float nl=max(dot(ctNm,L),0.),nh=max(dot(ctNm,H),0.),a=max(r*r,.005),k=nh*nh*(a*a-1.)+1.;
sun=min(a*a/(PI*k*k)*.25,30.)*nl*(.04+.96*pow(1.-max(dot(V,H),0.),5.))/max(.25,nl*nv);
sun+=ctSpark>.0?step(.93,ctSpark/.55)*pow(nh,14.)*nl*.3:0.;
world+=directLight.color*sun/max(F,.04);
#endif
float keep=1.-F*share;
if(ctKind<1.5)material.diffuseContribution*=mix(1.,mix(.42,.86,smoothstep(.15,1.05,ctP.y)),smoothstep(.15,.95,1.-dot(ctNm,up)));
material.diffuseContribution*=keep;material.specularColorBlended*=keep;material.specularF90*=1.-share;
reflectedLight.directDiffuse*=keep;reflectedLight.directSpecular*=keep;
totalEmissiveRadiance=totalEmissiveRadiance*keep+world*F*share;
}
#endif
