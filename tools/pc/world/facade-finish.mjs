// Wall classes and finishes for the PC pack, decided by the same functions as the browser's relief windows.
// The finished colour goes into the vertex colour and the class into its alpha, so that the Unreal wall material needs no
// second copy of the colour rules. Classes, finishes and shares are estimates, as they are in the browser.
import { wallClass,cladding,finish } from '../../../public/props-ext/facade-relief.js';
import { aptWall,schemeOf } from '../../../public/structs/house-types.js';

// Class 7 with metal is a glass tower. With plain cladding it is a wall with piers.
export const CURTAIN=7,ESTATE=8;
export const TILE=0,STONE=1,METAL=2,PLAIN=3;
// Keep all 32 old combinations unchanged. In an 8-bit vertex colour those
// centres end in 3 or 4 modulo 8. Use 1 and 6 within the old tower range
// for registered apartments. Older materials still read a tower, and 255
// still means "no class". See estateTone in the original facade module.
export function facadeCode(kind,skin,D=6090) {
  if (kind!==ESTATE) return (kind*4+skin+.5)/32;
  const plan=Math.round(D/10)%100,accent=D<6500?0:D<7500?1:2;
  // Frames use their own wall colour. Columns and stripes have three accents.
  const slot=plan===9?0:(plan===10?1:4)+accent;
  return (225+8*(slot>>1)+5*(slot&1))/255;
}
export function readFacade(a) {
  if (a>=1) return null;
  const byte=Math.round(a*255),low=byte&7;
  if (byte>=225 && byte<=249 && (low===1 || low===6)) return {kind:ESTATE,skin:PLAIN};
  return {kind:Math.floor(a*32)>>2,skin:Math.floor(a*32)&3};
}

// Skins of the tables in facade-relief.js, by the same steps. Compare claddingOf and finishOf in the wall shader.
const CLAD=[[-9,TILE],[.16,STONE],[.34,METAL],[.5,STONE],[.66,METAL],[.8,TILE],[.92,METAL]];
const FINISH=[[-9,METAL],[-.04,STONE],[-.015,STONE],[.003,TILE],[.048,STONE],[.062,TILE],[.0676,PLAIN],[.0707,PLAIN],[.074,STONE],[.1,TILE]];
const pick=(table,v)=>table.findLast(row=>v>=row[0])[1];

// brickTone of the wall shader: fired clay is brown-red, not signal red.
export function brickTone([r,g,b]) {
  const l=.2126*r+.7152*g+.0722*b,h=(r-b)/Math.max(r+g+b,1e-4);
  const k=.68+.12*Math.sin(h*60),m=1+.14*Math.sin(h*41+2);
  return [r*.93,g,b*1.03].map(v=>(l+(v-l)*k)*m);
}

function skinned(kind,r,g,b) {
  const sum=Math.max(r+g+b,1e-4);
  if (kind===0) return [pick(CLAD,(b-r)*10/sum-.55),cladding(r,g,b)];
  return [pick(FINISH,(r-b)/sum),finish(r,g,b)];
}

// On a slope the two ends can straddle a regional repaint threshold.
// Interpolating their classes would invent several window patterns on
// one wall. Follow wallFaces and faceWindows: the end with smaller
// x*nz - z*nx sets the finish. Keep the darker foot of that same end.
function matchWallEnds({idx,pos,norm},tags,out) {
  for(let i=0;i+5<idx.length;i+=3) {
    const a=idx[i];
    if (tags[a*2+1]!==1 || a!==idx[i+3]) continue;
    // chunk-worker's q(a,b,e,f) reverses each triangle for a back face.
    const reversed=idx[i+1]===idx[i+5];
    if (!reversed && idx[i+2]!==idx[i+4]) continue;
    const b=idx[i+(reversed?2:1)],e=idx[i+(reversed?1:2)],f=idx[i+(reversed?4:5)];
    i+=3;
    const alpha=out[a*4+3];
    if (alpha===out[b*4+3] && alpha===out[e*4+3] && alpha===out[f*4+3]) continue;
    if ([b,e,f].some(v=>tags[v*2]!==tags[a*2] || tags[v*2+1]!==1)) continue;
    const left=(pos[b*3]-pos[a*3])*norm[a*3+2]-(pos[b*3+2]-pos[a*3+2])*norm[a*3];
    const [A,B,E,F]=left<0?[b,a,e,f]:[a,b,f,e];
    out.copyWithin(B*4,A*4,A*4+4);
    out.copyWithin(F*4,E*4,E*4+4);
    out[A*4+3]=out[B*4+3]=out[E*4+3];
  }
}

// part: a wall or detail mesh of the chunk worker, tags: from windowCoordinates. Returns RGBA per vertex.
export function facadeColours(part,tags,group) {
  const {pos,norm,col,detail}=part,count=pos.length/3,out=new Float32Array(count*4);
  for(let i=0;i<count;i++) {
    const at=i*3,[r,g,b]=[0,1,2].map(k=>Math.min(1,Math.max(0,col[at+k])));
    let rgb=[r,g,b],alpha=1;
    const D=detail?detail[i]:0,upright=!norm || Math.abs(norm[at+1])<.45;
    if (group==='glass') alpha=facadeCode(CURTAIN,METAL);
    else if (detail && upright && D!==5000) {
      const windowed=tags?.[i*2+1]===1,edge=D>8500;
      const seed=windowed?Math.max(0,tags[i*2]-1)>>1:0;
      const [kind,...body]=wallClass(r,g,b,D,seed,pos[at],pos[at+2],pos[at+1]-(D<5000?D:0));
      if (edge) {
        // Roof edges follow their wall. Darker trims stay as they are.
        const sum=r+g+b;
        if (sum<(kind===0?1.07:1.25)) { if (kind===0) rgb=rgb.map(v=>v*.42); }
        else if (kind===3) rgb=[r*.96,g*.95,b*.92];
        else if (kind!==4) rgb=skinned(kind,r,g,b)[1];
      } else {
        let skin=PLAIN;
        rgb=body;
        if (kind===4) rgb=brickTone(body);
        else if (kind===3 && D<5000 && schemeOf(body)>=0) rgb=aptWall(body,schemeOf(body),1,9); // paint of the estate, without its bands yet
        else if (windowed && D<5000 && [0,1,2,5].includes(kind)) {
          // The regional repaint keeps its own colours, as in the shader.
          if (kind===0 || body.every((v,k)=>v===[r,g,b][k])) [skin,rgb]=skinned(kind,...body);
        }
        // A wall without windows is render, unless it is brick.
        if (windowed || kind===4) alpha=facadeCode(kind,skin,D);
      }
    }
    for(let k=0;k<3;k++) out[i*4+k]=Math.min(1,Math.max(0,rgb[k]));
    out[i*4+3]=alpha;
  }
  if (group==='wall' && tags && part.idx && norm && detail) matchWallEnds(part,tags,out);
  return out;
}
