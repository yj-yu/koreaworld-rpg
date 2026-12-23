#include <color_fragment>
vec2 u=vBisUv;\
if(vKind<.5){\
float contact=smoothstep(-.03,.45,vStop.y);\
diffuseColor.rgb*=(.53+.47*contact)*(.68+.32*smoothstep(.0,.042,min(min(u.x,1.-u.x),min(u.y,1.-u.y))));\
}\
else if(vKind<1.5){\
float glancing=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));\
float up=smoothstep(.2,2.34,vStop.y);\
float frit=1.-smoothstep(.007,.015,abs(abs(vStop.y-1.34)-.026));\
float seam=(1.-smoothstep(.002,.004,abs(u.x-.5)))*step(.9,vStop.w);\
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.8,.83),.43*up+.51*frit);\
diffuseColor.a=.105+.38*glancing*glancing+.35*frit+.12*seam;\
}\
else if(isKind(3.)>.5){\
float row=fract((.75-u.y)/.24);\
vec3 led=mix(vec3(.005,.009,.015),vec3(.033,.05,.065),step(.924,row));\
if(u.y>.77)led=mix(vec3(.009,.058,.12),vec3(.011,.148,.215),smoothstep(.77,1.,u.y));\
diffuseColor.rgb=led*(.86+.14*rect(fract(u*vec2(84.,21.))-.5,vec2(.37)));\
}\
else if(isKind(4.)>.5){\
diffuseColor.rgb=vec3(.013,.051,.114);\
if(u.x<.125){\
vec2 p=vec2((u.x-.0625)*18.,u.y-.5);\
float bus=rect(p,vec2(.284,.303))-rect(p-vec2(0.,.084),vec2(.231,.114));\
diffuseColor.rgb=mix(vec3(.013,.195,.429),vec3(.86,.94,1.),bus);\
}\
}\
else if(isKind(5.)>.5){\
vec2 p=vec2((u.x-.59)*.62,u.y-.631);\
vec3 sky=mix(vec3(1.,.55,.275),vec3(.011,.071,.216),smoothstep(.37,1.,u.y));\
sky=mix(sky,vec3(1.,.849,.569),1.-smoothstep(.066,.069,length(p)));\
float ridge=.42-.19*abs(u.x-.35)+.016*sin(18.*u.x);\
vec3 c=mix(vec3(.068,.204,.267),sky,smoothstep(ridge-.004,ridge,u.y));\
if(u.y<.31+.04*sin(6.*u.x+.5))c=vec3(.013,.069,.154);\
if(u.y<.246)c=mix(vec3(.013,.087,.19),vec3(.29,.439,.47),u.y*3.9);\
vec2 t=u-vec2(.35,.525);\
float tower=max(rect(t,vec2(.008,.114)),max(rect(t-vec2(0.,.065),vec2(.024,.017)),rect(t-vec2(0.,.14),vec2(.003,.051))));\
diffuseColor.rgb=mix(c,vec3(.033,.07,.115),tower);\
}\
else if(isKind(6.)>.5&&vStop.w>.9){\
vec2 p=vec2(u.y-.5,.5-u.x);\
float r=length(p);\
vec3 c=mix(vec3(.005,.106,.483),vec3(.035,.04,.053),smoothstep(.435,.446,r));\
vec2 a=vec2(abs(p.x),p.y);\
float bus=rect(p,vec2(.202,.222))-rect(p-vec2(0.,.033),vec2(.166,.102))-rect(p-vec2(0.,.178),vec2(.125,.014));\
bus+=rect(a-vec2(.137,-.246),vec2(.039,.028))-rect(a-vec2(.132,-.143),vec2(.031,.021));\
diffuseColor.rgb=mix(c,vec3(.88,.94,1.),clamp(bus,0.,1.));\
}\
else if(isKind(7.)>.5){\
float rim=min(u.y,1.-u.y),soft=.006+length(vViewPosition)*.005;\
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.35,.35),.006/soft*(1.-smoothstep(.005,.005+soft,abs(rim-.1))))*(.74+.26*smoothstep(.01,.08,rim));\
}\
else if(isKind(8.)>.5){\
float trim=step(.72,u.y)+step(u.y,.034);\
diffuseColor.rgb=mix(vec3(.014,.022,.032),vec3(.014,.103,.225),trim);\
}\
else if(isKind(9.)>.5){\
vec2 q=u*vec2(1.5,.95);\
float aa=max(.0008,length(vViewPosition)*.0009);\
vec3 c=vec3(.74,.77,.76);\
if(u.y>.868)c=vec3(.014,.103,.225);\
else if(u.x<.375){\
float river=abs(q.y-.24-.05*sin(q.x*8.));\
c=mix(vec3(.66,.7,.64),vec3(.36,.6,.74),1.-smoothstep(.035,.035+aa,river));\
float a=abs(q.y-.52-.1*sin(q.x*7.)),b=abs(q.x-.3-.09*sin(q.y*6.)),d=abs(q.y-.12-1.05*q.x)*.69;\
c=mix(c,vec3(.045,.17,.55),1.-smoothstep(.006,.006+aa,a));\
c=mix(c,vec3(.05,.36,.12),1.-smoothstep(.006,.006+aa,b));\
c=mix(c,vec3(.62,.05,.035),1.-smoothstep(.005,.005+aa,d));\
vec2 e=vec2(fract(q.x/.07)-.5,fract(q.y/.07)-.5)*.07;\
float stop=min(length(vec2(e.x,a)),length(vec2(b,e.y)));\
c=mix(c,vec3(.88),1.-smoothstep(.005,.005+aa,stop));\
}\
else{\
float row=(.848-u.y)/.1,k=floor(row);\
vec2 e=vec2((fract((q.x-.79)/.036)-.5)*.036,(fract(row)-.5)*.095);\
if(q.x>.79&&q.x<1.474&&row<8.){\
c=mix(c,vec3(.2,.23,.26),1.-smoothstep(.0035,.0035+aa,abs(e.y)));\
float here=step(abs(floor((q.x-.79)/.036)-4.-mod(k*5.,11.)),.5);\
c=mix(c,mix(vec3(.2,.23,.26),vec3(.72,.03,.02),here),1.-smoothstep(.0075+.003*here,.0075+.003*here+aa,length(e)));\
c=mix(c,vec3(.88),(1.-here)*(1.-smoothstep(.0045,.0045+aa,length(e))));\
}\
c*=1.-.3*(1.-smoothstep(.001,.001+aa,abs(fract(row+.5)-.5)*.095))*step(row,8.);\
}\
diffuseColor.rgb=c;\
}
