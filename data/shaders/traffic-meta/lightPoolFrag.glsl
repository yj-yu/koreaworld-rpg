if(vP.x>2.){\
vec2 xy=vP-vec2(4.,0.);\
float q=dot(xy,xy);\
if(q>=1.)discard;\
float edge=(1.-q)*(1.-q);\
float core=2.8/(1.+690.*q);\
float glow=.091/(1.+15.*q);\
float ray=.084/(1.+4200.*xy.y*xy.y+4.*q);\
vec3 halo=uColor*(glow+ray)+vec3(1.,.907,.781)*core;\
gl_FragColor=vec4(halo*(uGlow*uGlow*vW.x*edge),1.);\
}\
else{\
float r2=dot(vP,vP);\
if(r2>=1.)discard;\
float dome=pow(1.-r2,2.2),inv=1./(1.+7.5*r2),f=dome*(.28+.72*inv);\
vec2 g=floor(vW.xz*2.2),fr=fract(vW.xz*2.2);\
fr=fr*fr*(3.-2.*fr);\
float n0=fract(sin(dot(g,vec2(127.1,311.7)))*43758.5),n1=fract(sin(dot(g+vec2(1.,0.),vec2(127.1,311.7)))*43758.5),n2=fract(sin(dot(g+vec2(0.,1.),vec2(127.1,311.7)))*43758.5),n3=fract(sin(dot(g+vec2(1.,1.),vec2(127.1,311.7)))*43758.5);\
float gr=.84+.26*mix(mix(n0,n1,fr.x),mix(n2,n3,fr.x),fr.y);\
vec3 col=mix(uColor*vec3(1.,.86,.7),vec3(1.,.97,.92),pow(1.-r2,4.5)*.52);\
gl_FragColor=vec4(col*(.75*uGlow*uGlow*f*gr),1.);\
}
