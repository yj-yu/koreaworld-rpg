// Add one short reach to the shared water program. Camera rays, normal,
// wind, micro ripples, sky and fog come from the current lake shader.
import { strict as assert } from 'node:assert';
import { readFileSync,writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { minifyGLSL } from '../vite-glsl-minify.mjs';

const label='varying float vMoj;';
const mask=minifyGLSL(`
  vec3 dMoj=abs(w.xyz-vec3(109.,35.1,-292.5));
  vMoj=1.-smoothstep(.78,1.,max(dMoj.x/67.,max(dMoj.y/1.6,dMoj.z/13.)));
`);
// The road runs slightly across world Z. Estimate the two arch mouths
// and the waterfall in this same frame, before the ice and fog passes.
// The reflected field is analytic, not a screen copy or a planar camera.
const sheen=minifyGLSL(`
if(vMoj>0.){
  vec2 rel=vW.xz-vec2(114.267,-292.6);
  float x=dot(rel,vec2(.99834,.05752));
  float z=dot(rel,vec2(-.05752,.99834));
  float clipM=abs(x)-13.75;
  float wallM=1.-smoothstep(-2.,2.5,clipM);
  float inner=1.-smoothstep(14.,55.,dm);
  float chop=0.;
  if(inner>0.){
    vec3 capillary=lwN(vec2(x*8.75+z*.91-t*1.9+h,z*3.48-x*.76-t*.6+spk));
    chop=inner*(capillary.x-.5+.18*capillary.y);
  }
  float ripple=clamp(.48+.29*g.x+.14*g.y+.5*(spk-.5)+.69*chop,0.,1.);
  vec3 rayM=reflect(-V,normalize(vec3(N.x*.19+chop*.13,1.,N.z*.27)));
  float slopeM=1./max(.065,rayM.y);
  float mouth=x+rayM.x*(3.6*slopeM);
  float bankM=smoothstep(7.58,9.2,abs(z+rayM.z*(4.8*slopeM)));
  float edgeM=abs(abs(mouth)-13.75);
  float bM=1./(1.+edgeM*edgeM*.075);
  float foamM=1.-smoothstep(-59.,-37.,x);
  float rimM=1./(1.+clipM*clipM*.029);
  float sideM=smoothstep(1.7,5.4,abs(z+1.5+g.y*.55));
  float m=.45*spk+.49*ripple+.061+.19*h+chop*.56;
  float glints=smoothstep(.48,1.06,m);
  vec3 ribbon=mix(vec3(.38,.65,1.),vec3(.98,.61,.83),smoothstep(-2.,3.,z+2.*g.y));
  vec3 litStone=ribbon*(rimM*(.083+.54*glints)+bM*(.24+.32*ripple));
  litStone+=vec3(.84,.91,1.)*foamM*(.076+.44*glints)+vec3(.37,.29,.54)*sideM*(.07+.19*ripple);
  litStone+=vec3(1.,.72,.45)*glints*glints*(.11+.23*sideM);
  vec3 openM=col*.83+vec3(.036,.031,.029);
  vec3 stoneM=vec3(.169,.191,.181)+ripple*vec3(.13,.115,.092);
  vec3 dayM=mix(openM,stoneM,bankM);
  dayM*=1.-wallM*.53;
  float sheenM=glints*glints;
  dayM+=vec3(.93,.93,.86)*sheenM*(.16+.16*foamM+.15*(1.-bankM)*sheenM)*(1.-wallM*.86);
  vec3 nightM=col*(1.-wallM*.61)+vec3(.028,.038,.061)+litStone*.82;
  vec3 localC=mix(dayM,nightM,uNight);
  col=mix(col,localC*max(.58,1.+(.46+.27*uNight)*chop),vMoj);
}
`);
const head='varying vec3 vW;', pos='vW=w.xyz;', end='float fg=smoothstep(uFogNear';
export function fitLake(plain) {
  const [vert,frag]=plain;
  if(vert.includes(label)||frag.includes(label)){
    assert.ok(vert.includes(label+head) && frag.includes(label+head) && vert.includes(pos+mask) && frag.includes(sheen+end),
      'unexpected local shader, start from the unmodified lake program');
    return plain;
  }
  for(const [src,match] of [[vert,head],[frag,head],[vert,pos],[frag,end]])
    assert.equal(src.split(match).length,2,'review water stage '+match);
  return [vert.replace(head,label+head).replace(pos,pos+mask),frag.replace(head,label+head).replace(end,sheen+end)];
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const file='public/data/streamer-shaders.json', text=readFileSync(file,'utf8'), data=JSON.parse(text);
  const prev=JSON.stringify(data.lake);
  const next=JSON.stringify(fitLake(data.lake));
  assert.equal(text.split(prev).length,2);
  if(process.argv[2]==='--write')writeFileSync(file,text.replace(prev,next));
  else assert.equal(prev,next,'missing reflected bridge lighting');
}
