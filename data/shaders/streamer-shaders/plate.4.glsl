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
if(x>.54&&(fleetTurn==3.||fleetTurn==(vLamp.x>0.?1.:2.))){
diffuseColor.rgb=vec3(.93,.22,.006);
totalEmissiveRadiance+=led*vec3(1.65,.42,.006);
}else totalEmissiveRadiance+=led*(front?vec3(.78,.91,1.)*(.44+2.8*fleetNight):
vec3(.10,.001,.003)+vec3(.28,.002,.005)*fleetNight+vec3(1.28,.003,.021)*fleetBrake);
}
#endif
}else{
roughnessFactor=.57;
metalnessFactor=.03;
}
