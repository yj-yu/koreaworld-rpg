vec3 rc=color,rh=vec3(0.);float ri=mod(floor(pow(max(rc.b,0.),1./2.2)*255.+.5),4.),rm=0.;
#ifdef USE_INSTANCING_COLOR
if(ri>.5){
float h=ri<1.5?instanceColor.r:ri<2.5?instanceColor.g:instanceColor.b,s=rc.r/(ri<1.5?.1168:ri<2.5?.0582:.6801);
rh=pow(vec3(floor(h/65536.),mod(floor(h/256.),256.),mod(h,256.))/255.,vec3(2.2));
if(ri>2.5)rm=mod(h,4.)>1.5?3.:2.;
else if(ri<1.5&&s>1.35){\
if(mod(instanceColor.b,2.)>.5){\
rm=4.;\
rh=vec3(.62,.64,.65);\
s=rc.r/.791;\
}\
else s=min(1.,rc.r/.791);\
}
else if(ri<1.5&&mod(h,2.)>.5)rm=6.;
rc=rh*s;
}
#endif
if(ri<.5)rm=rc.b>1.7*rc.r&&rc.b<.02?1.:5.;
vColor.rgb=rc;vRp=position;vRk=rm;
