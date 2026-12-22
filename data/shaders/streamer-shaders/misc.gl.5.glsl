vRdUv=uv;\
float rdCode=floor(max(0.,-4.*color.r));\
if(color.r<0.)vColor.r=-color.r-rdCode*.25;\
float rdBus=step(131072.,rdCode);\
rdCode-=rdBus*131072.;\
float rdMedian=floor(rdCode/512.),rdBand=floor((rdMedian-1.)/9.),rdGap=3.+mod(rdMedian-1.,9.);\
rdGap+=max(0.,rdGap-7.)+max(0.,rdGap-8.)+step(11.,rdGap);\
vec3 rdBits=rdCode/vec3(1.,2.,4.);\
vRdLine=vec4(mod(floor(rdBits),2.)-mod(floor(rdBits*.125),2.),mod(floor(rdCode/256.),2.)-mix(rdMedian,11.+rdGap,rdBus));\
vRdControl=vec3(mod(floor(rdCode/vec2(64.,128.)),2.),rdBus*.5*(rdBand-13.+max(0.,rdBand-20.)));\
vRdControl.x=mix(vRdControl.x,2.,mod(floor(color.b+.5),2.))-rdBus*max(3.,-vRdLine.w-11.);\
if(vRdLine.w>.5)gl_Position+=projectionMatrix*viewMatrix*vec4(0.,-.025,0.,0.);\
vRdDash=vec4(mod(floor((color.b+.5)*vec2(.015625,.0078125)),2.),mod(floor(color.b/256.),256.)-128.,floor(color.b/65536.)-64.);\
vHdPaint=mod(floor((color.b+.5)*vec4(.03125,.25,.125,.0625)),2.);\
vHdPaint.x+=.25*mod(floor((color.b+.5)*.5),2.);
#ifdef USE_MAP
float stScale=abs(surfaceDetail-1.)<.5?.5:(surfaceDetail<-.5?1.25:.25);
vMapUv=vR01L.xz*vec2(stScale,-stScale);
#endif
#ifdef USE_ROUGHNESSMAP
vRoughnessMapUv=vR01L.xz*vec2(.25,-.25);
#endif

