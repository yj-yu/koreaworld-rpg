vW=vec3(0);\
if(wF>0.){\
vec2 d=vec2(transformed.z-wZ,transformed.y-uW.x);\
vW=vec3(d,uW.y);\
transformed.zy=vec2(wZ,uW.x)+vec2(d.x*wC+d.y*wS,d.y*wC-d.x*wS);\
if(wF>1.5){\
vec2 q=vec2(transformed.x-wX,transformed.z-wZ);\
transformed.xz=vec2(wX,wZ)+vec2(q.x*wK+q.y*wN,q.y*wK-q.x*wN);\
}\
}
