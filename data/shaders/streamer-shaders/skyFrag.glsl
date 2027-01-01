{\
float oL=max(dot(gl_FragColor.rgb,vec3(.3,.59,.11)),smoothstep(-.08,.3,vSunDirection.y)*smoothstep(.3,.9,uOvc));\
gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(oL)*vec3(.97,1.,1.04),uOvc*.85);\
}
float hg=exp(-4.8*max(direction.y,0.));\
vec3 cityLight=uCitySkyglow*mix(mix(vec3(.026,.034,.062),vec3(.130,.125,.136),uOvc),vec3(.262,.196,.142),mix(hg*hg,hg,uOvc));\
vec3 sc=gl_FragColor.rgb+cityLight;
gl_FragColor.rgb=mix(sc,max(sc*.65,mix(vec3(.62,.77,.91),mix(vec3(.60,.62,.74),vec3(1.12,.479,.297),max(cosTheta,0.)),smoothstep(.08,.26,uHa))),uHa*hg);
if(uHa>.15&&vSunDirection.y<.12&&uOvc<1.){
float late=(1.-smoothstep(.035,.12,vSunDirection.y))*(1.-uOvc);
float y=max(0.,direction.y),f=max(0.,cosTheta);
float high=smoothstep(.018,.24,y),west=f*f;
vec3 zen=mix(vec3(.24,.53,1.15),vec3(.049,.143,.408),smoothstep(.175,.75,y));
vec3 veil=mix(vec3(.204,.262,.367),zen,high);
veil+=vec3(.193,.128,.08)*hg+vec3(7.,5.,3.6)*west*west*f*hg*hg;
vec3 rays=gl_FragColor.rgb;
vec3 blue=veil+rays*mix(vec3(.98,1.12,1.27),vec3(.64,.73,.8),high);
gl_FragColor.rgb=mix(rays,blue,late*(1.-.93*smoothstep(.855,1.,f)));
}
if(vSunDirection.y<.045){
float sy=vSunDirection.y,last=smoothstep(-.16,0.,sy);
float dim=smoothstep(-.225,.01,sy);
float up=max(0.,direction.y),west=max(0.,cosTheta),clear=1.-uOvc;
vec3 dome=mix(vec3(.150,.185,.330),vec3(.022,.070,.265)+vec3(.052,.060,.024)*last,smoothstep(0.,.50,up))*(1.+2.8*last);
dome+=(vec3(.95,.36,.10)*exp(-13.*up)+vec3(.22,.10,.13)*exp(-4.*up))*(west*west*west*clear);
vec3 veil=vec3(.105,.110,.165)*(1.+2.2*last)+vec3(.42,.15,.09)*(west*west*clear*smoothstep(-.09,0.,sy));
dome=mix(dome,veil,.75*cover);
dome=mix(dome,vec3(dot(dome,vec3(.3,.59,.11))),.7*uOvc)*dim;
dome+=cityLight+uCitySkyglow *cover*vec3(.060,.056,.058);
gl_FragColor.rgb=mix(gl_FragColor.rgb,dome,1.-smoothstep(0.,.045,sy));
}
#include <tonemapping_fragment>
