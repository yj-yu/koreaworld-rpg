if(vCoat>.5){
bool glass=vCoat==2.;
roughnessFactor=glass?.105:vCoat==1.?.255:.18;
metalnessFactor=glass?.08:vCoat==1.?.29:.04;
if(glass){
float rim=1.-abs(dot(normal,normalize(vViewPosition)));
diffuseColor.rgb=diffuseColor.rgb*.64+vec3(.012,.028,.045)+vec3(.07,.12,.16)*rim*rim;
}
#ifdef FLEET_LED
else if(vCoat>2.5&&vCoat<8.5){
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
if(x>.54&&(fleetTurn==3.||fleetTurn==(vLamp.x>0.?1.:2.))){
diffuseColor.rgb=vec3(.93,.22,.006);
totalEmissiveRadiance+=led*vec3(1.65,.42,.006);
}else totalEmissiveRadiance+=led*(front?vec3(.78,.91,1.)*(.44+2.8*fleetNight):
vec3(.10,.001,.003)+vec3(.28,.002,.005)*fleetNight+vec3(1.28,.003,.021)*fleetBrake);
}
#endif
if(vCoat>2.5&&(vCoat>8.5||vCoat<4.5&&vMod.z>.05)){
bool front=mod(vCoat,2.)>.5;
vec3 lV=normalize(vViewPosition),lU=viewMatrix[1].xyz;
vec2 at=-vec2(dot(lV,normalize(cross(lU,normal)))*(front?1.:-1.),dot(lV,lU))/max(abs(dot(normal,lV)),.3);
if(vCoat>8.5){
float t=(vLamp.y+at.y*.035)*(front?27.:46.),near=1.-smoothstep(.2,.7,fwidth(t)),up=mix(.3,smoothstep(.35,.95,fract(t)),near*step(.005,vMod.z));
diffuseColor.rgb=front?vec3(.012,.013,.015)+vec3(.013,.0145,.016)*up:vec3(.035,.006,.007)+vec3(.045,.006,.007)*up;
}else{
vec2 u=vMod.xy;
float w=vMod.z*.1,h=clamp(length(vec2(dFdx(vLamp.y),dFdy(vLamp.y)))/max(length(vec2(dFdx(u.y),dFdy(u.y))),1e-5),.008,.09);
vec2 size=vec2(w,h),in1=u+at*.028/size,px=fwidth(u);
float near=1.-smoothstep(.3,.9,max(px.x,px.y));
vec2 e=abs(in1);float side=max(e.x,e.y),lens=1.-smoothstep(.8-max(px.x,px.y),.8+max(px.x,px.y),side);
vec2 q=in1/.8;
float core=exp(-2.6*dot(q,q)),wall=in1.y<-.8?.62:in1.y>.8?.12:.3;
vec2 cut=abs(fract(in1*size*(front?0.:105.))-.5);
float prism=front?1.:.62+.76*(cut.x+cut.y);
vec3 shade=front?mix(vec3(wall),vec3(.05,.055,.065)+vec3(.3,.33,.37)*smoothstep(-.2,1.,q.y),lens):
mix(vec3(wall,.03*wall,.03*wall),vec3(.3,.008,.01)*prism,lens);
diffuseColor.rgb=mix(diffuseColor.rgb,shade,near);
totalEmissiveRadiance*=mix(1.,mix(.16,(.35+1.35*core)*prism,lens),near);
}
}
}else{
roughnessFactor=.57;
metalnessFactor=.03;
if(vMod.z<-.005&&vMod.z>-.015){
#ifndef FLEET_LED
diffuseColor.rgb=vec3(1.05,1.,.91)*dot(diffuseColor.rgb,vC.rgb)/max(dot(vC.rgb,vC.rgb),1e-5);
#endif
diffuseColor.rgb=min(diffuseColor.rgb*1.9,vec3(.7,.67,.615));
roughnessFactor=.27;
metalnessFactor=.88;
}
}
