
if(vCoat<-.5){
  vec2 uv=vLamp;
  float series=floor((-vCoat-1.)*.5);
  #ifndef FLEET_LED
  series+=10.*floor(vP.w+.5); // traffic and parked vehicles: a number of its own per place in the batch
  #endif
  vec2 q=(uv-.5)*vec2(8.85,1.52)+vec2(3.5,.5);
  float span=max(fwidth(q.x),fwidth(q.y));
  float aa=clamp(span*.48+.013,.016,.21);
  float slot=floor(q.x);
  vec2 p=vec2(fract(q.x),q.y);
  float x=p.x, y=p.y;
  float d=2.;
  if(slot==2.){
    // ㄱ and ㅏ
    d=min(length(p-vec2(clamp(x,.10,.47),.80)),length(p-vec2(.47,clamp(y,.19,.80))));
    d=min(d,min(length(p-vec2(.72,clamp(y,.07,.93))),length(p-vec2(clamp(x,.72,.91),.52))));
  }else if(slot>=0. && slot<7.){
    // Seven segments, ordered clockwise from the top, then the middle.
    // The front mounting height identifies a series, stable through repaint
    // and on either end of the vehicle. No registration data is used.
    const int digits[10]=int[10](63,6,91,79,102,109,125,7,127,111);
    int number=slot<2.?0:int(10.*fract(series*(.0973+.1371*slot)+.31*slot));
    int mask=digits[number];
    float bar=abs(y-.5);
    float horizontal=x-clamp(x,.28,.72);
    if((mask & (y>.5?1:8))!=0)d=length(vec2(horizontal,bar-.424));
    if((mask & 64)!=0)d=min(d,length(vec2(horizontal,y-.5)));
    float vertical=bar-clamp(bar,.04,.376);
    if((mask & (y>.5?2:4))!=0)d=min(d,length(vec2(x-.757,vertical)));
    if((mask & (y>.5?32:16))!=0)d=min(d,length(vec2(x-.243,vertical)));
  }
  float fade=smoothstep(.16,.62,span);
  float ink=mix(1.-smoothstep(.078-aa,.078+aa,d),.26,fade);
  vec2 edge=min(uv,1.-uv)*vec2(4.56,1.);
  float rim=smoothstep(.0,.086,min(edge.x,edge.y));
  float bolt=1.-smoothstep(.04-aa,.04+aa,length(edge-vec2(.206,.5)));
  vec3 film=mod(-vCoat,2.)==0.?vec3(.72,.42,.054):mix(vec3(.017,.073,.32),vec3(.55,.60,.57),smoothstep(.058-aa*.14,.058+aa,uv.x));
  diffuseColor.rgb=mix(film*(.59+.41*rim),vec3(.019,.024,.028),max(ink,.8*bolt*(1.-fade)));
  normal=normalize(normal-.23*vec3(dFdx(ink),dFdy(ink),0.));
  metalnessFactor=.12;
  roughnessFactor=.34+.23*ink;
}else 
