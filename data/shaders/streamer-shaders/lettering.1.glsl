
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
bool outline=vSgEm<-.5, pole=abs(vSgEm-.55)<.001;
int sheet=abs(vSgEm-.461)<.002?1:abs(vSgEm-.472)<.002?2:0;
float lamp=0.;
float coating=1., coverage=1., rimLight=0.;
vec2 bevel=vec2(0.);
// Boards that spread the white cell of the atlas: an aluminium extrusion runs round the
// face. The view position gives metres here, since world coordinates are too coarse.
float rim=0., grime=0.;
// Years on the wall, 0 to 1, one number a sign (src/signs.js). 0 for guide signs and boards of other makers.
float old=guide||pole?0.:vSgAge, wet=0., rust=0., worn=0.;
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
  rim=(1.-smoothstep(.028-soft,.028+soft,edge))*seen*float(sheet==0&&!pole);
  if(pole){ // red, white and blue stripes that climb a turning pole
    float s=fract((cellAt.x-17.)/30.+p.y*2.6-uSgT*.35)*4.;
    diffuseColor.rgb=s<1.?vec3(.62,.03,.04):s<2.||s>=3.?vec3(.86,.85,.82):vec3(.03,.09,.42);
  }
  float near=1.-smoothstep(.012,.05,soft);
  if(sheet==1){ // upright ribs of a folded steel sheet, 9 cm apart
    float r=abs(fract(p.x/.09)-.5)*2.;
    diffuseColor.rgb*=mix(.86,.62+.5*smoothstep(.18,.42,r)-.12*smoothstep(.8,.98,r),near);
  }
  if(sheet==2){ // planks 17 cm high, each with its own tone and a grain
    float n=p.y/.17, i=floor(n), g=inkNoise(vec2(p.x*2.2+i*7.,p.y*46.));
    diffuseColor.rgb*=(.84+.3*inkHash(vec2(i,floor(board.x*9.))))*mix(1.,(.8+.36*g)*smoothstep(.0,.07,.5-abs(fract(n)-.5)),near);
  }
  // Water runs down from the top edge, screws and the frame rust, film lifts at the edges first.
  // A few single drips, each of its own length and width, and soft clouds between them. Never stripes side by side.
  float low=board.y-p.y, runs=0.;
  for(int i=0;i<2;i++){
    float wide=i==0?.31:.19, c=p.x/wide+vSgPh*37.+float(i)*9.3, k=floor(c), h=inkHash(vec2(k,float(i)+3.)), g=inkHash(vec2(k,float(i)+17.));
    float far=board.y*(.18+.8*g*g), dx=abs((fract(c)-.25-.5*h)*wide+.012*(inkNoise(vec2(k,p.y*5.))-.5)), thin=.004+.016*g*g;
    runs=max(runs,step(fract(h*7.3),.08+.24*old)*(1.-smoothstep(thin,thin*2.6+footprint,dx))*(1.-smoothstep(.25*far,far,p.y))*(.5+.5*h)*thin/(thin+footprint*.5));
  }
  float cloud=smoothstep(.45,.85,.7*inkNoise(p*vec2(2.1,3.4)+vSgPh*50.)+.3*inkNoise(p*vec2(9.,6.)));
  wet=max(runs,cloud*.45*(.4+.6*exp(-p.y*2.)));
  float spot=inkNoise(panel*vec2(9.,5.)+31.)*.6+inkNoise(panel*vec2(27.,9.))*.4;
  rust=smoothstep(.66-.16*old,.80-.10*old,spot)*exp(-edge*(sheet==1?2.5:15.))*smoothstep(.35,.8,old)*float(sheet!=2);
  rust=max(rust,.8*smoothstep(.75,.95,inkNoise(vec2(p.x*7.+3.,1.)))*exp(-p.y*3.2)*smoothstep(.6,1.,old)*float(sheet!=2));
  worn=(inkNoise(panel*4.1+7.)*.62+inkNoise(panel*17.)*.38)+.16*exp(-edge*9.);
  if(sheet>0){
    diffuseColor.rgb*=1.-.35*(1.-smoothstep(.0,.03+soft,edge));
    lamp=exp(-p.y*1.5);
  }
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
  if(outline){ // a printed edge, 3 texels round the letter
    vec2 o=min(vec2(3.),max(inset-1.,vec2(0.)))*texel;
    for(int i=0;i<8;i++){ float a=float(i)*.785398; coverage=max(coverage,textureGrad(map,vMapUv+vec2(cos(a),sin(a))*o,gx,gy).r); }
  }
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
  // Chips and scratches in old letters, more of them low down where water stands.
  float chip=inkNoise(panel*9.+5.)*.62+inkNoise(panel*31.)*.38;
  coverage*=1.-.9*smoothstep(.88-.15*old,.91-.15*old,chip)*smoothstep(.75,.95,old)*(1.-smoothstep(.012,.04,footprint));
  diffuseColor.a*=coverage;
}
float inkFace=float(letter && vSgEm>0.);
float chalk=mix(.022,.095,aged);
vec3 paint=mix(pole?diffuseColor.rgb:sheet>0?vColor.rgb*diffuseColor.rgb:vColor.rgb,vec3(.32,.30,.263),chalk);
paint*=vec3(1.,.986,.95)*(.965-.14*aged+.088*grain+.087*dust);
paint*=mix(1.,coating*(guide?1.:.88),inkFace);
// Sun takes the colour out, reds and greens first. White plastic yellows, dark film turns grey.
if(old>0.){
  if(!letter && rim==0. && wet==0. && worn==0.){ // plates cut to a shape have no edges to go by
    wet=.6*smoothstep(.40,.85,.6*inkNoise(panel*vec2(2.1,2.6)+vSgPh*50.)+.4*inkNoise(panel*vec2(8.,2.2)));
    worn=inkNoise(panel*4.1+7.)*.62+inkNoise(panel*17.)*.38;
    rust=smoothstep(.62,.82,inkNoise(panel*vec2(8.,3.)+31.)*.7+inkNoise(panel*31.)*.3)*smoothstep(.6,.95,old)*.6;
  }
  float tone=dot(paint,vec3(.3,.59,.11)), bleach=old*(.36+.34*patina)*(letter?.6:1.);
  paint=mix(paint,vec3(tone)*vec3(1.04,1.,.93)+.035,bleach*(paint.b>max(paint.r,paint.g)?.85:1.));
  paint=mix(paint,vec3(.21,.195,.165),old*(.10+.20*patina)*(letter?.4:1.)); // a film of dust
  paint*=mix(vec3(1.),vec3(.90,.81,.62),old*smoothstep(.25,.6,tone)*(.55+.45*patina));
  if(!letter && sheet==0){ // film that has peeled to the sheet behind, with a lifted dark edge
    float gone=.92-.20*smoothstep(.75,1.,old), aa=.02+footprint*3.;
    float bared=smoothstep(gone-aa,gone+aa,worn);
    paint*=1.-.5*smoothstep(gone-.05-aa,gone,worn)*(1.-bared);
    paint=mix(paint,vec3(.34,.33,.30)*(.8+.4*streak),bared);
    float crack=abs(inkNoise(panel*2.3+19.)-.5);
    paint*=1.-.55*(1.-smoothstep(.004,.010+footprint,crack))*smoothstep(.55,.9,old)*step(.45,patina)*detail;
  }
  paint=mix(paint,vec3(.085,.078,.066),min(.55,wet*(.16+.46*old)));
  paint=mix(paint,vec3(.17,.066,.026)*(.7+.6*streak),min(.85,rust));
  grime*=1.+1.6*old;
}
paint*=1.-min(grime,.72);
paint=mix(paint,mix(vec3(.40,.415,.43)*(.86+.2*patina),vec3(.20,.10,.055),smoothstep(.55,.8,.5*streak+.5*patina+.3*old-.12)*smoothstep(.4,.9,old)),rim);
diffuseColor.rgb=paint;

