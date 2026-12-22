if(uNight>.16){
  // Stable apartment clusters, a separate office floor schedule, and
  // individually tinted windows. No scrolling noise or periodic light waves.
  float duty=mix(uWindowRates.z,uWindowRates.x+hB*uWindowRates.y,home);
  float hRate=clamp((.12+.26*hB)*duty*4.,0.,.92);
  float openFloor=1.-smoothstep(hRate-.07,hRate+.07,level);
  float hFl=mix(.64*(1.-suite)+.36*fract((floor(hP.y)+17.)*(hB+.31)),level,office);
  float rooms=mix(.3808*hRate,step(hR,hRate+.28*(hFl-.5))*hG,hA);
  float officeLights=mix(.3808*hRate,step(hR,.08*hRate+.81*openFloor)*hG,hA);
  vec2 band=1.-smoothstep(vec2(1.1),vec2(2.7),hFw);
  float group=mix(step(suite,hRate),openFloor,office);
  float hLt=mix(rooms,officeLights,office)*hS;
  hLt+=.3808*(group-hRate)*.45*band.x*band.y*(1.-hA)*hS;
  float aerial=vAir;
  vec3 wards=1.-smoothstep(vec3(450.),vec3(2700.),vec3(
    length(vHw.xz-vec2(800.,-430.)),length(vHw.xz-vec2(-4150.,4740.)),length(vHw.xz-vec2(4450.,7700.))));
  float activity=dot(wards,vec3(.14,.48,.31));
  float warm=clamp(.26+.39*home+.36*(hB-.5)+.46*(suite-.5)*band.x*band.y+.20*(hR-.5)*hA,0.,1.);
  vec3 hue=mix(vec3(.64,.84,1.),vec3(1.,.53,.21),warm);
  hue*=1.+aerial*(wards.x*vec3(.14,-.05,-.16)+wards.y*vec3(-.15,.02,.19)+wards.z*vec3(.1,-.08,.04));
  float signBand=(1.-smoothstep(3.,5.8,vBlock.z))*office*hS;
  float dim=smoothstep(.16,.95,uNight);
  vec3 glow=hue*hLt*(.64+1.04*hB+aerial*(.44+activity))*(1.+hA*(suite-.5)*.98);
  glow+=mix(vec3(1.,.38,.14),vec3(.55,.78,1.),hB)*signBand*uWindowRates.w*(.08+.38*hG);
  // Skylight and warm street bounce reveal walls even with every room dark.
  glow+=aerial*hS*(vec3(.034,.046,.069)*(.41+.82*hB)*(.82+.36*abs(vHn.z))+vec3(.055,.029,.013)*(1.-smoothstep(0.,22.,vBlock.z)));
  vec2 edge=min(vRoof,1.-vRoof)/roofPixel;
  float rim=1.-smoothstep(0.,1.2,min(edge.x,edge.y));
  vec2 plant=abs((vRoof-vec2(.27+.41*hB,.42))*vSize);
  float shed=(1.-smoothstep(1.3,2.6,max(plant.x,plant.y)))*smoothstep(9.,20.,min(vSize.x,vSize.y));
  vec3 roof=mix(vec3(.058,.081,.109),vec3(.132,.144,.163),hB)*(.74+.53*hB)*mix(vec3(1.),roofTint,.72);
  roof+=vec3(.053,.064,.08)*shed+hue*rim*(.025+.09*hB*hB);
  glow+=aerial*(1.-hS)*roof;
  totalEmissiveRadiance+=glow*dim;
}
