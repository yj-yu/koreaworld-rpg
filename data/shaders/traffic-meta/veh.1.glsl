#ifdef TGLB
#define Z .6
#else
#define Z (uZ>0.?uZ:2.)
#endif
vec3 p=position,c=color;wM=step(c.b,-.0005);c.b=wM>0.?-c.b-.001:c.b;vColor.b=c.b;vC=vec4(1);
#ifdef USE_INSTANCING_COLOR
vC.rgb=instanceColor;vColor.b*=instanceColor.b;
#endif
bool b=abs(p.x)>1.2||abs(p.z)>(uZ<0.?-uZ:4.8);
float k=p.y>1.5&&abs(c.r-.62)<.03&&abs(c.g-.3)<.03&&c.b<.03?9.:p.y>1.5&&(abs(c.r-.6)<.03&&c.g<.03||abs(c.b-.55)<.03&&c.r<.05&&c.g>.04)?8.:c.g>.8&&c.r<.05?5.:p.z<-Z&&c.r>c.g*3.&&c.b>c.g*.6?2.:p.z>Z*1.1&&c.b>.62&&c.b>c.r*1.1?1.:b&&p.y>.4&&c.b>.1&&c.g>c.r*1.7?3.:p.y>1.44&&abs(p.x)<.25&&c.r>c.b*1.8&&c.g>.4?4.:c.r>.9&&c.g>.2&&c.g<.45&&c.b<.05?7.:
#ifdef TGLB
min(c.r,min(c.g,c.b))<.69?6.:
#else
c.r==c.b&&c.g<c.r||c.g==c.b&&c.r<c.g&&c.b<.25||c.r>.5&&c.b<.2*c.r&&c.g>.15*c.r||b&&p.y>2.7&&c.r!=c.g?6.:
#endif
0.;
vP=vec4(p,floor(aSig/32.));vC.a=k;vS=floor(aSig);if(k>.5)vColor.xyz=k==5.?vec3(.01):c;if(wM>.5)vColor.xyz=c;
vB=vec4(0);vLv=1.-wM;
#ifdef USE_INSTANCING_COLOR
if(instanceColor.r>1.5){\
vec3 x=instanceColor-2.;\
float P=floor(x.b/256.);\
x.b-=P*256.;\
vC.rgb=floor(x)/255.;\
vB=vec4(fract(x)*256./255.,P);\
if(k<.5)vColor.xyz=c;\
}
#endif
#ifndef TGLB
if(uZ>0.&&uZ<.9){
float t=wM>.5?3.:mod(floor(pow(max(c.b,0.),1./2.2)*255.+.5),8.);
if(t>.5){
if(t>1.5&&t<4.5)c.b=c.g*1.06;
if(t<1.5&&c.g<1.2*c.r){
float h=fract(vP.w*.618+.31);
c*=vC.r>3.*vC.g&&vC.r>3.*vC.b?vC.rgb*.9:h<.46?vec3(.022):h<.62?vec3(.075,.08,.085):h<.74?vec3(.02,.045,.14):h<.86?vec3(.33,.03,.022):vec3(.6,.61,.6);
}
vC.a=6.+.02*t;vColor.xyz=c;
}else{
vColor.xyz=c*vC.rgb;
vC.a=max(vC.r,max(vC.g,vC.b))<.16||vC.b>1.3*vC.r?6.16:0.;
}
}
vNose=dot(cameraPosition-instanceMatrix[3].xyz,instanceMatrix[2].xyz);
#endif
/* cabin and street */
#ifdef CAR_CABIN
{
mat3 cq=mat3(modelViewMatrix)*mat3(instanceMatrix);
vCabQ=.5*sqrt(max(vec4(0.),1.+vec4(cq[0][0]-cq[1][1]-cq[2][2],cq[1][1]-cq[0][0]-cq[2][2],cq[2][2]-cq[0][0]-cq[1][1],cq[0][0]+cq[1][1]+cq[2][2])));
vCabQ.xyz*=vec3(cq[1][2]<cq[2][1]?-1.:1.,cq[2][0]<cq[0][2]?-1.:1.,cq[0][1]<cq[1][0]?-1.:1.);
vStreet=vec3(aStreet.xy*4.,mod(dot(instanceMatrix[3].xyz,instanceMatrix[2].xyz),256.));
if(aStreet.z>.5)vStreet.z=-1.-vStreet.z;
}
#endif
/* cabin and street end */
/* street lamp reflection */
vPool=vec4(mat3(viewMatrix)*(aPool.xyz/512.-mat3(instanceMatrix)*p),aPool.w/512.);
