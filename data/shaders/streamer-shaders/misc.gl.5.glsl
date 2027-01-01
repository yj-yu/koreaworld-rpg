vRdUv=uv;\
float rdCode=floor(max(0.,-4.*color.r));\
if(color.r<0.)vColor.r=-color.r-rdCode*.25;\
float rdBus=step(131072.,rdCode);\
rdCode-=rdBus*131072.;\
float rdMedian=floor(rdCode/512.),rdBand=floor((rdMedian-1.)/9.),rdGap=3.+mod(rdMedian-1.,9.);\
rdGap+=max(0.,rdGap-7.)+max(0.,rdGap-8.)+step(11.,rdGap);\
vec3 rdBits=rdCode/vec3(1.,2.,4.);\
vRdLine=vec4(mod(floor(rdBits),2.)-mod(floor(rdBits*.125),2.),mod(floor(rdCode/256.),2.)-mix(rdMedian,11.+rdGap,rdBus));\
vRdControl=vec4(mod(floor(rdCode/vec2(64.,128.)),2.),rdBus*.5*(rdBand-13.+max(0.,rdBand-20.)),0.);\
float rdBlue=color.b;\
if(surfaceDetail>9.5){\
rdBlue=abs(rdBlue);\
float rdSolid=step(8388608.,rdBlue);\
rdBlue-=rdSolid*8388608.;\
vRdControl.w=color.b<0.?4.*rdSolid-1.:rdSolid;\
}\
vRdControl.x=mix(vRdControl.x,2.,mod(floor(rdBlue+.5),2.))-rdBus*max(3.,-vRdLine.w-11.);\
if(vRdLine.w>.5)gl_Position+=projectionMatrix*viewMatrix*vec4(0.,-.025,0.,0.);\
vRdDash=vec4(mod(floor((rdBlue+.5)*vec2(.015625,.0078125)),2.),mod(floor(rdBlue/256.),256.)-128.,floor(rdBlue/65536.)-64.);\
vHdPaint=mod(floor((rdBlue+.5)*vec4(.03125,.25,.125,.0625)),2.);\
vHdPaint.x+=.25*mod(floor((rdBlue+.5)*.5),2.);
// From the air a painted lane line is thinner than a pixel and broke into specks that twinkled in flight. Its vertices carry the way
// across the line and their metres off its middle in the normal (public/traffic-ext/guide-curves.js). Widen it to about a pixel and let the colour fade by as much.
if(surfaceDetail>2.5&&surfaceDetail<4.5){
  vec2 rdSide=normal.xz*250.;
  if(normal.y<.995&&abs(dot(rdSide,rdSide)-1.)<.1){
    vec4 rdStep=projectionMatrix*viewMatrix*vec4(rdSide.x,0.,rdSide.y,0.);
    vec2 rdSeen=(rdStep.xy-gl_Position.xy/gl_Position.w*rdStep.w)/gl_Position.w*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.);
    float rdWide=clamp(.0127/max(length(rdSeen),.0001),1.,12.);
    gl_Position+=rdStep*(normal.y-.98)*10.*(rdWide-1.);
    vRdControl.z=rdWide;
  }
}
#ifdef USE_MAP
float stScale=abs(surfaceDetail-1.)<.5?.5:(surfaceDetail<-.5?1.25:.25);
vMapUv=vR01L.xz*vec2(stScale,-stScale);
#endif
#ifdef USE_ROUGHNESSMAP
vRoughnessMapUv=vR01L.xz*vec2(.25,-.25);
#endif

