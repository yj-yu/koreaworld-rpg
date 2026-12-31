
float front=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
roughnessFactor=clamp(mix(.59,.39,inkFace)+.13*aged+.072*grain,.28,.8);
metalnessFactor=mix(.16,.035,inkFace);
if(letter && !guide){
  vec3 up=viewMatrix[1].xyz;
  vec3 axis=cross(up,normal);
  normal=normalize(normal-.19*(axis*bevel.x+up*bevel.y));
}
roughnessFactor=mix(roughnessFactor,.42,rim);
// Dark letters are matt film: a glossy face in full sun turned them as pale as the board (sheen by eye).
roughnessFactor=mix(roughnessFactor,.74,inkFace*(1.-smoothstep(.04,.14,dot(diffuseColor.rgb,vec3(.3,.59,.11)))));
float sgE=sheet>0?0.:max(vSgEm,0.)*(1.-rim);
float allDay=step(2.5,sgE); // letters that burn by day too, under a market roof
if(allDay>0.)sgE=2.*sgE-5.;
if(sgE>1.5)sgE=(sgE-1.)*(.3+.7*step(.28,fract(uSgT*.55+vSgPh)));
float night=smoothstep(.12,.79,emissive.r);
roughnessFactor=mix(roughnessFactor,.86,.75*old);
// Old light boxes: tubes that have grown dim or gone out, and single letters that no longer light.
if(old>.3){
  float tube=inkNoise(vec2(panel.x*1.5+vSgPh*40.,3.));
  if(letter)sgE*=1.-.92*step(inkHash(floor(vMapUv*texels/64.)+floor(vSgPh*90.)),.05*old);
  else sgE*=1.-old*.5*smoothstep(.45,.75,tube);
  sgE*=1.-.2*old;
}
float diffuser=.92+.18*inkNoise(panel*vec2(4.,3.))-.22*aged;
if(letter && !guide){
  float scatter=inkNoise(panel*32.);
  diffuser*=1.+(.14*(scatter-.5)+.12*dust)*detail;
}
// After dark the letters are the lamp: brighter than any lamp-lit wall. By day they keep their paint.
// Dark and coloured letters on a light box keep their colour.
float gain=guide?.15+.38*pow(front,5.):mix(.95,mix(1.75,mix(2.4,5.,smoothstep(.03,.25,min(paint.r,min(paint.g,paint.b)))),night),inkFace);
// White and pale boards are light boxes, the brightest signs of a Korean street at night.
if(!letter && !guide && sgE<.6)gain=mix(gain,2.3,night*smoothstep(.15,.5,dot(paint,vec3(.3,.59,.11))));
totalEmissiveRadiance=paint*sgE*mix(emissive.r*gain,max(emissive.r*gain,1.5),allDay)*diffuser;
// Lit letters also light the board behind them. The board keeps its colour.
if(!letter && !guide && sgE>.1)totalEmissiveRadiance+=(paint*1.1+vec3(.019,.018,.015))*(1.-rim)*night*max(0.,1.-3.*max(paint.r,max(paint.g,paint.b)));
// A small amount of light escapes through the two existing return faces.
if(letter && sgE==0.)totalEmissiveRadiance+=paint*night*(.12+.37*rimLight);
// Sheet and planks have no light inside: the small lamps above them do that.
if(sheet>0)totalEmissiveRadiance=paint*vec3(1.,.8,.54)*lamp*night*1.5;

