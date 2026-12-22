#ifdef CAR_COAT
vec3 ctP=vCar;float ctSeed=.3,ctArch=0.,ctKind=vCoat<.5?0.:min(vCoat,3.);
float ctFar=length(vViewPosition),ctNear=1.-smoothstep(24.,48.,ctFar),ctRough=.05,ctSpark=0.;
vec3 ctNm=normal,ctUp=viewMatrix[1].xyz;
if(ctKind>.5&&ctKind<1.5){
float hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
float solid=max(smoothstep(.62,.8,lo),smoothstep(.55,.8,(hi-lo)/max(hi,.02))*smoothstep(.2,.5,hi));
float flake=.55*(1.-solid);
diffuseColor.rgb*=mix(1.,.68,smoothstep(.6,.9,lo));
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
if(hi>.05){diffuseColor.rgb=vec3(.98,.99,1.)*min(hi*1.12,.68);metalnessFactor=.6;roughnessFactor=.3;}
else{diffuseColor.rgb=diffuseColor.rgb*.5+.007;metalnessFactor=0.;roughnessFactor=.92;}
}
if(fleetNight>.05){
if(totalEmissiveRadiance.r>8.*totalEmissiveRadiance.g&&ctKind!=1.&&vCoat>-.5)totalEmissiveRadiance*=vec3(1.+1.5*fleetNight,1.+7.*fleetNight,1.+4.*fleetNight);
if(vCoat<-.5&&ctP.z<0.)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.95,.86)*(.55*fleetNight*1.);
}
if(ctKind<.5)diffuseColor.rgb=max(diffuseColor.rgb,vec3(.034,.035,.037));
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
#ifdef CAR_COAT
if(ctKind>.5&&ctKind<3.5&&ctFar<110.){
vec3 V=geometryViewDir;
float nv=clamp(dot(ctNm,V),0.,1.),F=.04+.96*pow(1.-nv,5.);
vec3 dn=fwidth(normal);
float r=clamp(ctRough+.35*max(dn.x,max(dn.y,dn.z))+.5*ctFilm,.045,.5),share=(ctKind<2.5?1.:.55)*(1.-.8*ctFilm)*(ctKind>1.5?1.:1.-smoothstep(75.,110.,ctFar));
vec3 R=reflect(-V,ctNm),up=viewMatrix[1].xyz,world=vec3(0.);
#ifdef USE_ENVMAP
world=getIBLRadiance(V,ctNm,r);
#endif
world*=1.-.55*smoothstep(.0,-.35,dot(R,up))*(1.-smoothstep(.3,1.1,ctP.y));
world*=mix(1.9,1.,F);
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
