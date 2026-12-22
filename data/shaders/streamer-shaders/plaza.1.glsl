
vec2 pl=vTrW.xz-uPlazaOrigin;\
float rWk=uR01Walk*S(38.,44.,pl.x)*(1.-S(100.,114.,pl.x))*(1.-S(33.,43.,abs(pl.y)))*(1.-trSn);\
vec2 wkU=r03(vTrL.xz,1./2.3,1.)*vec2(1.,-1.),wkX=dFdx(wkU),wkY=dFdy(wkU);\
if(rWk>.001)diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*(textureGrad(tR01WalkA,wkU,wkX,wkY).r/0.0764),rWk);
