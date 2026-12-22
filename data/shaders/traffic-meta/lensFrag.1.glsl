#include <color_fragment>
float sl=floor(vSU.x*6.),r=vSC.r,pg=vSC.g,nt=vSC.b,gOn=1.-step(.375,r),yOn=step(.375,r)*(1.-step(.625,r)),rOn=step(.625,r),arOn=step(.125,r)*(1.-step(.375,r))+step(.625,r)*(1.-step(.875,r)),pedRed=1.-step(.25,pg),pedGrn=step(.75,pg),arr=max(step(abs(vLP.y),.17)*step(-.68,vLP.x)*step(vLP.x,.36),step(0.,vLP.x)*step(vLP.x,.76)*step(abs(vLP.y),(.76-vLP.x)*.86)),lt=(sl<.5?gOn:sl<1.5?arOn*arr:sl<2.5?yOn:sl<3.5?rOn:sl<4.5?pedRed:pedGrn)*(1.-step(1.5,r)),co=smoothstep(0.,.85,vSU.y),boost=1.+.75*nt;\
vec3 lc=sl<.5?vec3(.01,.89,.15):sl<1.5?vec3(.01,.84,.18):sl<2.5?vec3(.97,.42,.01):sl<3.5?vec3(.96,.02,.01):vSL;\
diffuseColor.rgb=mix(lc*mix(.04,.10,co),(lc*mix(1.05,2.35,co)+vec3(.24)*co*co)*boost,lt);
