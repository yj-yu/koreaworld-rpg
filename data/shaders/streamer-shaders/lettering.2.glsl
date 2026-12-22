
float front=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
roughnessFactor=clamp(mix(.59,.39,inkFace)+.13*aged+.072*grain,.28,.8);
metalnessFactor=mix(.16,.035,inkFace);
if(letter && !guide){
  vec3 up=viewMatrix[1].xyz;
  vec3 axis=cross(up,normal);
  normal=normalize(normal-.19*(axis*bevel.x+up*bevel.y));
}
float sgE=vSgEm;
if(sgE>1.5)sgE=(sgE-1.)*(.3+.7*step(.28,fract(uSgT*.55+vSgPh)));
float night=smoothstep(.12,.79,emissive.r);
float diffuser=.92+.18*inkNoise(panel*vec2(4.,3.))-.22*aged;
if(letter && !guide){
  float scatter=inkNoise(panel*32.);
  diffuser*=1.+(.14*(scatter-.5)+.12*dust)*detail;
}
float gain=guide?.60+.91*pow(front,5.):mix(.59,1.32,inkFace);
totalEmissiveRadiance=paint*sgE*emissive.r*gain*diffuser;
// A small amount of light escapes through the two existing return faces.
if(letter && sgE==0.)totalEmissiveRadiance+=paint*night*(.12+.37*rimLight);

