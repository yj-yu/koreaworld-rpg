vec3 hN=objectNormal;
vBlock=vec4(0.); vSize=vec2(1.);
#ifdef USE_INSTANCING
vec2 centre=instanceMatrix[3].xz;
vec3 scramble=fract(centre.xyx*vec3(.1031,.1030,.0973));
scramble+=dot(scramble,scramble.yzx+33.33);
float seed=fract((scramble.x+scramble.y)*scramble.z);
float metres=instanceMatrix[1].y;
float kind=0.;
#ifdef USE_INSTANCING_COLOR
kind=mod(floor(instanceColor.b*32768.+.5),8.);
#endif
vSize=vec2(length(instanceMatrix[0].xz),length(instanceMatrix[2].xz));
// Two intermediate rings only exist on the tower geometry.
// A recessed penthouse or mechanical crown stays inside the recorded height.
float top=smoothstep(17.,47.,metres)*smoothstep(.35,.98,uNight);
float cap=min(.21,(2.4+seed*5.)/max(1.,metres))*top;
if(position.y>.1 && position.y<.9) transformed.y=1.-cap;
if(position.y>.5) {
  vec2 inset=mix(vec2(.82,.73),vec2(.29,.45),seed);
  transformed.xz*=mix(vec2(1.),inset,top);
  transformed.xz+=top*(1.-inset)*(seed-.5)*.56;
}
vBlock=vec4(seed,kind,transformed.y*metres,metres);
vec4 hW=instanceMatrix*vec4(transformed,1.);
hN=mat3(instanceMatrix)*hN;
#else
vec4 hW=vec4(transformed,1.);
#endif
vHw=(modelMatrix*hW).xyz;vHn=normalize(mat3(modelMatrix)*hN);
/* distant floors */
vRoof=position.xz+.5;

