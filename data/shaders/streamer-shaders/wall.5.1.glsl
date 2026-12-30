vec3 wTone=vec3(0.);
if(uNight>=.16&&wFc>.01&&wWs>.5){\
int wSd=wCl.x;\
float il=r11Lit(wSd,wCl.y,wCl.z,wCl.w),nSc=mix(.38,1.,S(.42,.92,uNight))*step(.16,uNight);\
vec3 wLt=r11Col(wSd,wCl.y,wCl.z,wCl.w);
// Most homes here burn daylight-white panels. Half of the amber flats join them, the rest are warm white, not orange (estimated).
bool homeTv=wCl.w!=1&&wLt.g<.6;
// Upper floors of small shop and office blocks: about half of the suites have gone home by evening, and half of the cool ones burn warm (estimated).
if(wCl.w==1&&uNight>.5){
  float suite=t45Sample(wSd,int(floor(float(wCl.y)/3.)),wCl.z+419);
  il*=step(.55,suite);
  if(wLt.b>.9)wLt=mix(wLt,vec3(1.,.82,.58),step(suite,.78));
}
if(wCl.w!=1&&wLt.b<.7&&!homeTv)wLt=mix(wLt,t45Sample(wSd,wCl.y>>1,wCl.z+307)<.5?vec3(.93,.96,1.):vec3(1.,.78,.51),uNight*(wLt.b<.4?.8:.6));
/* eveningRoom */
if(uNight>.5&&il>.01&&wRim>0.)wSpill=wLt*emissive.r*wRim;
il*=wWm;
wTone=wLt*il*nSc*(homeTv?2.:1.);
if(uNight>.5&&il>.01){
  float office=float(wCl.w);
  float phase=float(wSd)*.73+float(wCl.z)*.271;
  float level=fract(phase*(phase+.87));
  vec3 tint=mix(vec3(1.),mix(vec3(.76,.95,1.17),vec3(.98,1.,.97),fract(phase*1.57)),office);
  float gain=(.45+.64*level)*(.75+.5*w2);
  if(wLod<1.){
    vec2 rear=wFu-.23*vec2(dot(wEye,wT),wEye.y)/max(.44,dot(wEye,rN));
    float side=S(.28,.48,abs(rear.x-.5));
    float desk=1.-S(.26,.34,rear.y+.13*w1-.07);
    float lamp=1.-S(.016,.077,abs(rear.y-.75));
    float width=1.-S(.14,.32,abs(rear.x-.27-.46*w2));
    float object=1.-S(.082,.135,abs(rear.x-.66+.43*w1));
    float screen=object*(1.-S(.40,.49,rear.y))*S(.23,.31,rear.y)*step(.49,w2);
    float shadow=max(.52*side,.45*desk+.53*screen);
    gain*=1.+(lamp*width*(.37+.67*office)-shadow)*(1.-wLod);
  }
  vec3 roomGain=vec3(gain);
  #ifdef ROOM_LAYER
  if(uTrace>1.5){
    vec4 furniture=furnishedRoom(vViewPosition);
    roomGain=mix(roomGain,(.56+.72*level)*furniture.rgb*1.53,furniture.a);
  }
  #endif
  wLt*=mix(vec3(1.),(.36+.64*wLt)*tint*roomGain,S(.5,.95,uNight));
}
/* /eveningRoom */
totalEmissiveRadiance=emissive.r*nSc*wLt*il*(.44+.64*fract(w1*5.3))*(.72+.5*wFu.y)*mix(.72,1.,S(.18,.32,wFu.y))*mix(1.,.4+.2*w1,step(1.-.55*fract(w2*7.1),wFu.y)*step(.5,fract(w1*3.1)));\
}\
else totalEmissiveRadiance=vec3(0.);\
totalEmissiveRadiance=max(totalEmissiveRadiance*(1.-max(rRf,rPl)),uFacadeFill*vec3(.68,.75,.86));
/* windowLights */
if(wWm>.5&&uNight>.32&&wLod<.95){
float lamp=S(.35,.70,wFu.y)*(1.-S(.73,.88,wFu.y));
float center=1.-S(.04,.32,abs(wFu.x-mix(.28,.72,w1)));
totalEmissiveRadiance*=1.+(lamp*(.25+.72*center)-.27*(1.-S(.21,.52,wFu.y)))*S(.32,.84,uNight)*(1.-wLod);
}
/* /windowLights */
/* litRoom */
if(wNr>.001&&wTone.r+wTone.g>.002){
  vec2 slope=vec2(dot(wEye,wT),wEye.y)/max(.35,dot(wEye,rN));
  float level=t45Sample(wCl.x,wCl.y>>1,wCl.z+59);
  vec3 room=nightRoom(wFu,slope,level,t45Sample(wCl.x,wCl.y,wCl.z+401),float(wCl.w),wCl.w!=1&&wTone.b>1.3*wTone.r?1.:0.,wAa,wCov);
  totalEmissiveRadiance=mix(totalEmissiveRadiance,emissive.r*wTone*room*(1.+.45*level)*(wCl.w==1?.85:1.),wNr*(1.-wLod));
}
/* /litRoom */
if(uNight>.32&&wWs>.5){
  float office=float(wCl.w);
  float duty=mix(uWindowRates.x+.5*uWindowRates.y,uWindowRates.z,office);
  vec3 tone=mix(vec3(1.,.73,.46),vec3(.81,.91,1.),office);
  float wash=S(.32,.94,uNight);
  vec3 light=totalEmissiveRadiance;
  light+=max(light-vec3(.036),vec3(0.))*(.58+office*.52)*wash;
  totalEmissiveRadiance=mix(light,max(light*.62,tone*(.074+.033*office)*duty*wash*(1.+S(100.,420.,cameraPosition.y-vR01W.y)*(.65+.55*fract(float(wCl.x)*.618)))),wLod*.75*wFc);
}

/* aerial ambient */
if(uNight>.5){\
float up=S(100.,420.,cameraPosition.y-vR01W.y)*S(.5,.95,uNight);\
totalEmissiveRadiance+=up*vec3(.045,.057,.082)*(.23+diffuseColor.rgb*1.65);\
}
/* eveningBounce */
if(uNight>.5&&wFc>.01&&wWs>.5){
  float dusk=S(.5,.95,uNight);
  float height=float(wCl.z)+wFu.y;
  float urban=max(float(wCl.w),S(1.7,6.,height));
  float salt=fract(float(wCl.x)*.714+.13);
  float turn=(.95+.34*dot(rN.xz,vec2(-.85,.52)))*(.62+.38*urban);
  vec3 air=vec3(1.54,1.92,2.61)+vec3(.57,.94,1.26)*S(.5,11.,height);
  vec3 warm=mix(vec3(1.12,.9,.65),vec3(2.54,1.40,.37),salt);
  air+=warm*(1.-S(.1,3.6,height))*(.31+.69*urban);
  vec3 ambient=uFacadeFill*air*(.65+1.32*diffuseColor.rgb)*turn*(1.-.45*mix(wWm,.44,wLod));
  totalEmissiveRadiance=mix(totalEmissiveRadiance,max(totalEmissiveRadiance,ambient),dusk);
  totalEmissiveRadiance+=wSpill*dusk;
  if(wWm>.001&&wLod<1.){
    float horizon=1.-S(.09,.48,abs(wEye.y+.17));
    float shade=(.63+.64*w2)*(.7+.43*wFu.y+.62*horizon);
    vec3 glass=mix(vec3(.30,.40,.44),vec3(.34,.38,.50),salt);
    wLight*=1.+glass*(.22+.78*urban)*shade*dusk/max(.04,1.-.96*uNight);
  }
}
/* /eveningBounce */
/* dayReflection */
totalEmissiveRadiance+=wLight*(1.-wLod);
/* /dayReflection */
