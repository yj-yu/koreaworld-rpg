float rk=vRk,rd=length(vViewPosition),rf=1.-smoothstep(5.,16.,rd);
bool cloth=rk<.5||rk>5.5;
roughnessFactor=rk<.5?.92:rk<1.5?.07:rk<2.5?.2:rk<3.5?.5:rk<4.5?.55:rk<5.5?.8:.42;
metalnessFactor=0.;
if(cloth&&rf>0.){
float q=.0058*rdN(vRp*vec3(24.,15.,24.))+.0009*rdN(vRp*vec3(80.,55.,80.)+7.);
vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),a=cross(dy,normal),b=cross(normal,dx);
float D=dot(dx,a);
vec3 g=sign(D)*(dFdx(q)*a+dFdy(q)*b);
normal=normalize(abs(D)*normal-rf*g);
diffuseColor.rgb*=1.+rf*.1*(rdN(vRp*620.)-.5);
}
if(cloth)diffuseColor.rgb+=.02*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
if(rk>3.5&&rk<4.5)totalEmissiveRadiance+=uNight*diffuseColor.rgb*.35;
