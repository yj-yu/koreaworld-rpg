// Bake readable material hooks into the same payloads as the existing street shaders.
import { readFileSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';

function update(name, apply) {
  const path = new URL('../../public/data/' + name + '.json', import.meta.url);
  const source = readFileSync(path,'utf8'), data = JSON.parse(source);
  apply(data);
  const output = JSON.stringify(data);
  if (process.argv.includes('--write')) writeFileSync(path,output);
  else assert.ok(output===source,'Run node scripts/patches/sign-finishes.mjs --write');
}

const grain = `
float inkHash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float inkNoise(vec2 p){
  vec2 a=floor(p), t=fract(p);
  t=t*t*(3.-2.*t);
  return mix(mix(inkHash(a),inkHash(a+vec2(1.,0.)),t.x),
             mix(inkHash(a+vec2(0.,1.)),inkHash(a+1.),t.x),t.y);
}`;

// The same R8 atlas also supplies solid quads (the white centre of slot
// zero). Restrict the extra taps to glyphs and keep all reads inside a cell.
const ink = `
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
`;

// A broad satin reflection, shallow bevel and warm, uneven diffuser. Guide
// plates use the view lobe only at night and retain their higher contrast.
const surface = `
float front=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
roughnessFactor=clamp(mix(.59,.39,inkFace)+.13*aged+.072*grain,.28,.8);
metalnessFactor=mix(.16,.035,inkFace);
if(letter && !guide){
  vec3 up=viewMatrix[1].xyz;
  vec3 axis=cross(up,normal);
  normal=normalize(normal-.19*(axis*bevel.x+up*bevel.y));
}
roughnessFactor=mix(roughnessFactor,.42,rim);
float sgE=vSgEm*(1.-rim);
if(sgE>1.5)sgE=(sgE-1.)*(.3+.7*step(.28,fract(uSgT*.55+vSgPh)));
float night=smoothstep(.12,.79,emissive.r);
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
totalEmissiveRadiance=paint*sgE*emissive.r*gain*diffuser;
// Lit letters also light the board behind them. The board keeps its colour.
if(!letter && !guide && sgE>.1)totalEmissiveRadiance+=(paint*1.1+vec3(.019,.018,.015))*(1.-rim)*night*max(0.,1.-3.*max(paint.r,max(paint.g,paint.b)));
// A small amount of light escapes through the two existing return faces.
if(letter && sgE==0.)totalEmissiveRadiance+=paint*night*(.12+.37*rimLight);
`;

// Negative aCoat codes reserve four corners per plate colour. Collapse the
// baked placeholder bars before rasterization. All other surfaces keep XY.
const plateVertex = `
if(aCoat.x < -7.5){
  float k=-aCoat.x-8.;
  vLamp=vec2(mod(k,2.),mod(floor(k*.5),2.));
  vCoat=-1.-floor(k*.25);
}else if(aCoat.x < -6.5)transformed=vec3(0.);
`;

// Fictional 00 series. Stroke distances are in units of character height,
// with a pixel footprint for antialiasing and a mean ink value at distance.
const plateInk = `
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
}else `;

update('streamer-shaders',data=>{
  data.plate.splice(0,2,plateVertex,plateInk); // the rest belongs to car-coat.mjs
  data.lettering=[grain,ink,surface];
});

// Keep the 28 px route row isolated when filtering LED dots. Adjacent buses
// may carry different names even if they share the same material and draw.
update('traffic-meta',data=>{
  const v=data.veh;
  const start='    vec2 pixel=', end='\n  }\n}else if(k>.5&&k<5.5)';
  const a=v[3].indexOf(start), b=v[3].indexOf(end,a);
  assert.ok(a>=0 && b>a,'route LED hook');
  v[3]=v[3].slice(0,a)+`    vec2 pixel=fract(uv*vec2(96.,14.))-.5;
    vec2 stepLed=vec2(1./192.,1./28.);
    vec2 at=clamp(uv,stepLed*1.6,1.-stepLed*1.6);
    vec2 x=vec2(stepLed.x,0.), y=vec2(0.,stepLed.y);
    float light=busInk(at,slot);
    float spill=.25*(busInk(at+x,slot)+busInk(at-x,slot)+busInk(at+y,slot)+busInk(at-y,slot));
    float closeUp=1.-smoothstep(3.,13.,length(vViewPosition));
    float dots=mix(.78,1.-smoothstep(.30,.53,length(pixel)),.73*closeUp);
    float board=mix(.91,1.,smoothstep(.0,.22,uv.y));
    vec3 diode=uv.x<.375?vec3(.48,.94,.19):vec3(1.,.46,.067);
    totalEmissiveRadiance+=diode*(light*dots*.89+spill*.22)*(2.21+.71*n)*board;`+v[3].slice(b);
  data.signFrag[1]=`#include <map_fragment>
#ifdef USE_MAP
vec2 grainCell=floor(vMapUv*8192.);
float bead=fract(52.982*fract(dot(grainCell,vec2(.06711056,.00583715))));
float clarity=1.-smoothstep(.35,1.6,length(fwidth(vMapUv*8192.)));
float grime=.92-.15*pow(abs(fract(vMapUv.y*16.)-.5)*2.,5.)+.10*(bead-.5)*clarity;
diffuseColor.rgb*=vec3(.91,.90,.86)*grime;
#endif
diffuseColor.rgb=mix(vec3(.04,.06,.09),diffuseColor.rgb,vSF);`;
  data.signFrag[2]=`#include <emissivemap_fragment>
float sheet=pow(max(0.,dot(normal,normalize(vViewPosition))),5.);
totalEmissiveRadiance+=diffuseColor.rgb*(.024+(.38+.49*sheet)*uNight)*vSF;`;
});
