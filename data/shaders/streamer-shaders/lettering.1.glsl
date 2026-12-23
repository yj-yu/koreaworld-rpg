
vec2 panel=vSgAt;
float footprint=max(length(dFdx(panel)),length(dFdy(panel)));
float detail=1.-smoothstep(.006,.037,footprint);
float patina=inkNoise(panel*vec2(.63,.82));
float streak=inkNoise(panel*vec2(19.,1.9));
float dust=(inkHash(floor(panel*380.))-.5)*(1.-smoothstep(.001,.004,footprint));
float aged=.65*patina+.35*streak;
float grain=(streak-.5)*detail;
vec2 texels=vec2(textureSize(map,0));
vec2 texel=1./texels;
vec2 sx=dFdx(vMapUv), sy=dFdy(vMapUv);
float span=max(length(sx*texels),length(sy*texels));
bool letter=span>.001;
bool guide=abs(vSgEm-.7)<.001;
float coating=1., coverage=1., rimLight=0.;
vec2 bevel=vec2(0.);
// Boards that spread the white cell of the atlas: an aluminium extrusion runs round the
// face. The view position gives metres here, since world coordinates are too coarse.
float rim=0., grime=0.;
vec2 cellAt=vMapUv*texels;
if(letter && max(cellAt.x,cellAt.y)<64.){
  letter=false;
  vec3 px=dFdx(vViewPosition), py=dFdy(vViewPosition);
  vec2 tx=sx*texels, ty=sy*texels;
  float det=max(abs(tx.x*ty.y-tx.y*ty.x),1e-9);
  vec2 board=vec2(length(px*ty.y-py*tx.y),length(py*tx.x-px*ty.x))/det*30.;
  vec2 p=clamp((cellAt-17.)/30.,0.,1.)*board, e=min(p,board-p);
  float edge=min(e.x,e.y), soft=max(max(length(px),length(py))*.7,.002);
  float seen=min(1.,.045/soft);
  rim=(1.-smoothstep(.028-soft,.028+soft,edge))*seen;
  // A dark gap under the extrusion, then dust that rain has drawn down from it.
  grime=.5*(1.-smoothstep(.03,.05+soft,edge))*seen;
  grime+=.30*exp(-p.y*3.2)*smoothstep(.3,.75,streak)+.22*exp(-(board.y-p.y)*9.);
}
if(letter){
  // Preserve narrow Hangul counters. The blur width is capped in glyph
  // texels so a tilted legend never picks up its neighbour's strokes.
  vec2 f=fract(vMapUv*texels/64.);
  vec2 inset=(.5-abs(f-.5))*64.;
  float r=min(1.12,.63+.16*span);
  vec2 stepUv=texel*min(vec2(r),max(inset-.55,vec2(0.)));
  float level=min(1.,6./max(span,.01));
  vec2 gx=sx*level, gy=sy*level;
  vec2 x=vec2(stepUv.x,0.), y=vec2(0.,stepUv.y);
  float l=textureGrad(map,vMapUv-x,gx,gy).r, h=textureGrad(map,vMapUv+x,gx,gy).r;
  float b=textureGrad(map,vMapUv-y,gx,gy).r, t=textureGrad(map,vMapUv+y,gx,gy).r;
  float core=textureGrad(map,vMapUv,gx,gy).r;
  coverage=mix(core,(l+h+b+t)*.25,guide?.34:.61);
  bevel=vec2(h-l,b-t)*(1.-smoothstep(.8,3.,span));
  // The top acrylic layer has a rolled lip. Its inner falloff extends a
  // little farther than the bevel normal, without widening the silhouette.
  if(!guide){
    vec2 centred=(floor(vMapUv*texels/64.)+.5)*64.;
    vec2 safeUv=clamp(vMapUv*texels,centred-29.,centred+29.)*texel;
    float fill=textureLod(map,safeUv,2.).r;
    rimLight=(1.-smoothstep(.22,.92,fill))*(1.-smoothstep(.65,2.25,span));
    coating=mix(.42,1.,smoothstep(.20,.99,coverage))*(1.-.21*rimLight);
  }
  diffuseColor.a*=coverage;
}
float inkFace=float(letter && vSgEm>0.);
float chalk=mix(.022,.095,aged);
vec3 paint=mix(vColor.rgb,vec3(.32,.30,.263),chalk);
paint*=vec3(1.,.986,.95)*(.965-.14*aged+.088*grain+.087*dust);
paint*=mix(1.,coating*(guide?1.:.88),inkFace);
paint*=1.-min(grime,.6);
paint=mix(paint,vec3(.40,.415,.43)*(.86+.2*patina),rim);
diffuseColor.rgb=paint;

