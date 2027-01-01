#ifdef USE_FOG
#ifdef FOG_EXP2
float fogFactor=1.0-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
#else
float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);\
{\
float gap=max(vFogDepth-55.,0.);\
float a=1.-fogFactor;\
float b=a*a;\
fogFactor+=.45*b*b*gap/(gap+.35*fogFar);\
}\
if(fogNear<0.)fogFactor=1.-exp(vFogDepth/fogNear);
#endif
vec3 fgC=fogColor;
#if (defined(STANDARD)||defined(LAMBERT)||defined(PHONG)||defined(TOON))&&NUM_DIR_LIGHTS>0
{
vec3 sun=directionalLights[0].color;
vec3 hue=sun/max(max(sun.r,sun.g),max(sun.b,1e-4));
float open=step(0.,fogNear);
float ray=open*max(dot(normalize(-vViewPosition),directionalLights[0].direction),0.);
float cone=ray*ray*ray;
float sky=open*smoothstep(.18,.9,sun.b)*smoothstep(.56,.84,hue.b);
float veil=sky*(1.-cone)*smoothstep(55.,860.,vFogDepth)*(1.-fogFactor);
fgC=mix(fogColor,min(fogColor*(1.1956+.3904*hue),vec3(1.)),.7*cone*cone);
fgC*=1.+veil*vec3(-.22,-.085,.065);
#ifndef FOG_EXP2
if(open>.5&&vFogDepth>55.&&fogFactor<.999&&sun.r>.14){
vec3 sight=normalize(-vViewPosition);
float rise=(vec4(sight,0.)*viewMatrix).y;
float path=min(length(vViewPosition),fogFar);
float h=clamp(rise*path/330.,-10.,10.);
float density=exp2(-max(cameraPosition.y,0.)/330.);
float column=abs(h)<.01?1.-.34657*h:(1.-exp2(-h))/(.693147*h);
float optical=clamp(density*column,.035,1.);
float mu=dot(sight,directionalLights[0].direction);
float den=1.5329-1.46*mu;
float mie=.073/(den*sqrt(den));
float blue=.72+.28*mu*mu;
float lit=smoothstep(.14,1.8,sun.r);
float amount=smoothstep(55.,340.,vFogDepth)*(1.-fogFactor)*lit;
float tau=(.14*blue+optical*(.38+.35*min(mie,1.)))*path/max(1.,fogFar);
float scatter=amount*(1.-exp2(-2.1*tau));
vec3 air=mix(fogColor*vec3(.69,.84,1.09),hue,clamp(mie*.61,.0,.86));
gl_FragColor.rgb=mix(gl_FragColor.rgb,air,scatter);
}
#endif
}
#endif
#if (defined(KR_RIDGE)||defined(KR_SKYLINE))&&!defined(FOG_EXP2)
if(uNight>.16&&uNight<.8){
float fade=1.-3.125*abs(uNight-.48);
#ifdef KR_RIDGE
float h=vTrW.y;
float level=smoothstep(18.,120.,h)*(1.-wM);
#else
float h=vHw.y;
float level=smoothstep(.30*fogFar,.82*fogFar,vFogDepth);
#endif
float rise=(h-cameraPosition.y)/(1.+vFogDepth);
float slope=smoothstep(-.075,-.005,rise);
float k=fade*level*slope;
float scale=fogFar+.75*vFogDepth;
float cool=.10*(1.-smoothstep(.012,.076,rise));
#if NUM_DIR_LIGHTS>0
cool=mix(.16,cool,smoothstep(.95,1.7,directionalLights[0].color.r));
#endif
fgC*=1.-k*(vec3(.31,.27,.22)+cool);
fogFactor*=scale/(scale+.45*k*fogFactor*fogFar);
}
#endif
#if (defined(KR_RIDGE)||defined(KR_SKYLINE))&&!defined(FOG_EXP2)
float airNight=smoothstep(.55,.98,uNight)*smoothstep(160.,600.,cameraPosition.y);
float haze=airNight*smoothstep(.12,.83,vFogDepth/fogFar)*(1.-fogFactor);
fgC+=vec3(.026,.066,.13)*haze;
fogFactor+=.14*haze;
#endif
#if (defined(KR_RIDGE)||defined(KR_SKYLINE))&&!defined(FOG_EXP2)&&NUM_DIR_LIGHTS>0
float clear=(1.-smoothstep(.02,.16,uNight))*smoothstep(1.,1.6,directionalLights[0].color.r)*step(0.,fogNear)*smoothstep(7600.,9200.,fogFar)*smoothstep(900.,7000.,vFogDepth);
fogFactor*=1.-.27*clear;
fgC*=1.-clear*vec3(.20,.13,.05);
#endif
gl_FragColor.rgb=mix(gl_FragColor.rgb,fgC,fogFactor);
#endif
