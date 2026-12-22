wF=0.;\
if(uW.y>0.&&wM>.5){\
float wf=fract(aSig)*64.,wa=floor(wf)/64.*6.2832,bd=99.,zf=-99.;\
wC=cos(wa);\
wS=sin(wa);\
for(int i=0;i<5;i++){\
float e=abs(position.z-uA[i]);\
if(e<bd){\
bd=e;\
wZ=uA[i];\
}\
}\
wF=1.;\
objectNormal.zy=vec2(objectNormal.z*wC+objectNormal.y*wS,objectNormal.y*wC-objectNormal.z*wS);\
for(int i=0;i<5;i++)if(uA[i]<50.)zf=max(zf,uA[i]);\
float st=(floor(fract(wf)*32.+.5)-16.)/30.;\
if(wZ==zf&&uA[1]<50.&&abs(st)>.01){\
wF=2.;\
wK=cos(st);\
wN=sin(st);\
wX=sign(position.x)*uW.z;\
objectNormal.xz=vec2(objectNormal.x*wK+objectNormal.z*wN,objectNormal.z*wK-objectNormal.x*wN);\
}\
}
