// Exercise the native triangles against the authored keep-clear and
// island rules. A web shader edit must also revisit the native edge cuts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DASHED, DOUBLE, SOLID, withKerb, kerbOf, bare } from '../public/traffic-ext/road-marks/kerb-code.js';
import { cutPaint,streetChannels } from '../tools/pc/world/road-surface.mjs';

const web=JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json',import.meta.url)));
const code=web.road.find(([key])=>key==='color_fragment')[1].replace(/\s/g,'');
assert.ok(code.includes('vRdUv.x>.16&&abs(fract(vRdUv.y-vRdUv.x+.5)-.5)>.105)discard'),
  'review the 524 outline and spacing against the web shader');
assert.ok(code.includes('(vColor.r-vRdUv.x-vRdUv.y)*.707107);if(d<-.001)discard'),
  'review the triangular island edge distances against the web shader');

const quad=(d,x0,x1,y0,y1,b=0)=>({
  pos:Float32Array.from([0,0,y0,1,0,y0,1,0,y1,0,0,y1]),
  norm:Float32Array.from(Array(4).fill([0,1,0]).flat()),
  col:Float32Array.from([.3,y0,b,.3,y0,b,.3,y1,b,.3,y1,b]),
  detail:Float32Array.from([d,d,d,d]),idx:Uint32Array.from([0,1,2,0,2,3]),
  uv:Float32Array.from([x0,y0,x1,y0,x1,y1,x0,y1])
});
// Follow the game split, including its negative phase and one-way flag.
// Native road vertices carry linear tint rounded to bytes in KoopLive.
{
  const {cyclePieces,walkPieces,RED,BANDS,WALKS}=await import('../public/structs/river-path-colours.js');
  const first=([x,z,a,b])=>[[x,z],[a,b]];
  const ribbon=(kind,width=3.1,grade=null)=>cyclePieces(first(kind[0]),width,grade)[0].p;
  const check=([rgb,detail],band,oneWay)=>{
    const source=quad(detail,-.31,.31,-.37,3.3);
    source.col.set(Array(4).fill(rgb).flat());
    for (const regional of [false,true]) {
      const {color,tags,uv}=streetChannels(cutPaint(source),regional);
      assert.deepEqual(uv,source.uv);
      for (let i=0;i<4;++i) {
        const k=(regional?4:3)*i;
        assert.deepEqual(color.slice(k,k+3),Float32Array.from(rgb));
        assert.equal(tags[2*i],Math.fround(detail));
        if (oneWay===null) assert.ok(tags[2*i]<.25);
        else {
          assert.ok(tags[2*i]>.25 && tags[2*i]<.5);
          assert.equal(tags[2*i]>.4,oneWay);
        }
        const byte=n=>Math.round(n*255)/255;
        assert.equal(byte(color[k+2])>=byte(color[k])+.008,band);
      }
    }
  };
  check(ribbon(BANDS),true,false);
  check(ribbon(BANDS,3.1,[0,.2]),false,false);
  check(ribbon(RED),false,false);
  check(ribbon(RED,2.1),false,true);
  check(walkPieces(first(WALKS[0]),2.6)[0].p,false,null);
  for (const phrase of ['rdDet>.25&&rdDet<.5','step(rdDet,.4)','rdDet>.4?.86:1.36',
                        'step(vColor.r+.008,vColor.b)','abs(fract(along/3.)-.5)*3.-.75'])
    assert.ok(code.includes(phrase),'recheck the Han cycle ribbon material against '+phrase);
  console.log('[PASS] Han path splits, band tint and one-way tags survive the road conversion');
}

// A surveyed strip may extend past a plain row with no track. Metres must
// survive colour quantisation and smoothly reach zero at that row.
for (const regional of [false,true]) {
  const walk=quad(1,0,3.5,0,14);
  const data=[[.4,8,0],[.4,8,0],[.4,8.7,2.25],[.4,8.7,2.25]];
  walk.col.set(data.flat());
  const original=walk.col.slice(), {tags,color,uv}=streetChannels(walk,regional);
  assert.deepEqual(walk.col,original);
  assert.deepEqual(uv,walk.uv);
  for (let i=0;i<4;i++) {
    assert.ok(Math.abs(tags[2*i+1]-data[i][1])<1e-5);
    assert.ok(Math.abs((tags[2*i]-1)*64-data[i][2])<1e-5);
    assert.ok(Math.abs(color[(regional?4:3)*i+1]-.3619)<1e-5);
  }
}
function area(part) {
  const {pos,idx}=part;
  let sum=0;
  for (let k=0;k<idx.length;k+=3) {
    const [a,b,c]=Array.from(idx.slice(k,k+3),i=>i*3);
    const cross=(pos[b]-pos[a])*(pos[c+2]-pos[a+2])-(pos[c]-pos[a])*(pos[b+2]-pos[a+2]);
    assert.ok(cross>0);
    sum+=cross*.5;
  }
  return sum;
}
for (const [x0,x1,duty] of [[-.1,.1,3],[1.1,1.3,4],[0,2,3.5]]) {
  const full=quad(4,x0,x1,-10,22);
  assert.equal(area(full),32);
  assert.ok(Math.abs(area(cutPaint(full))-duty*4)<1e-5);
}
assert.ok(Math.abs(area(cutPaint(quad(2,0,1,-2,5,-1)))-2)<1e-5);
assert.ok(Math.abs(area(cutPaint(quad(3,0,1,-1,4,-1)))-3.6)<1e-5);
// A full edge covers 16/80 of a strip. The remaining 64/80 have
// 21 cm of paint per metre. Check both sides of the phase origin.
for (const start of [-3,0,2.532]) {
  const region=quad(6,0,.8,start,start+6);
  const pieces=cutPaint(region);
  assert.ok(Math.abs(area(pieces)-6*(.2+.8*.21))<.00001);
  assert.equal(streetChannels(pieces).tags[0],6.25);
  // Reversing the diagonals or shifting their phase preserves area.
  // Each sliver must lie entirely inside one web paint interval.
  const phase=i=>pieces.uv[2*i+1]-pieces.uv[2*i];
  for (let j=0;j<pieces.idx.length;j+=3) {
    const ids=Array.from(pieces.idx.subarray(j,j+3));
    if (ids.every(i=>pieces.uv[2*i]<=.16001)) continue;
    const k=Math.round(phase(ids[0]));
    assert.ok(ids.every(i=>pieces.uv[2*i]>=.15999 && Math.abs(phase(i)-k)<.10501));
  }
}
const safety=quad(7,0,2,0,2);
for (let k=0;k<4;k++) safety.col[3*k]=2;
const fragment=cutPaint(safety);
assert.ok(Math.abs(area(fragment)-1.001414)<.00001);
assert.deepEqual([...streetChannels(fragment).tags.slice(0,2)],[7.25,2]);
// Surveyed arcs use a varying third distance. Clip all three edges and
// keep that value at each new vertex, even when it exceeds unit colour.
const bent=quad(7,-.5,2.5,-.25,2.75);
for (let i=0;i<4;i++) bent.col[3*i]=1.2+.25*bent.uv[2*i+1];
const cut=cutPaint(bent),mapped=streetChannels(cut);
// The web half-plane is x + .75y <= 1.2 + .001/.707107.
// Translate the -.001 bounds to the origin. The quad maps 3 UV metres to 1 m across.
const span=1.2+.001/.707107+(1+.75)*.001;
assert.ok(Math.abs(area(cut)-span**2/(2*.75*3))<.00001);
for (const i of cut.idx)
  assert.ok(Math.abs(mapped.tags[2*i+1]-1.2-.25*cut.uv[2*i+1])<.00001);
for (const d of [2,3]) assert.equal(streetChannels(quad(d,0,1,0,1,-1)).tags[0],d+4);
assert.throws(()=>cutPaint(quad(6,0,.8,-1,2000)),/keep-clear/);
const road=quad(64,-.8,.8,2,3);
const sample=[[0,0],[64,4227072],[248320,7897346],[262143,16777215]];
sample.forEach(([code,bits],i)=>road.col.set([code?-code*.25-.125:.125,.9,bits],i*3));
const {color,tags}=streetChannels(road);
for (const [i,[code,bits]] of sample.entries()) {
  assert.equal((color[4*i+1]-.125)*2**22,code);
  assert.equal(color[4*i+3]*2**24,bits);
  assert.equal(tags[i*2+1],road.col[i*3+1]);
  assert.equal(color[4*i],.125);
}
// Actual signed web payloads include -10.25 at Busan 367,534 and
// -4325122 at Jeju -81,899. The zero dash must keep its sign as well.
for (const mask of [0,10,4194303,4325122,8388607]) {
  for (const [i,style] of [0,SOLID,DASHED,DOUBLE].entries()) road.col[3*i+2]=withKerb(mask,style);
  const before=structuredClone(road);
  const dst=streetChannels(road);
  for (const [i,[code]] of sample.entries()) {
    const packed=(dst.color[4*i+1]-.125)*2**22;
    const payload=dst.color[4*i+3]*2**24;
    assert.equal(Math.round(packed),code);
    assert.equal(payload%8388608,bare(road.col[3*i+2]));
    assert.equal((packed%1===.25?2:0)+(payload>=8388608?1:0),kerbOf(road.col[3*i+2]));
    assert.equal(dst.tags[2*i+1],road.col[3*i+1]);
  }
  assert.deepEqual(road,before);
  assert.deepEqual(streetChannels(road,false).tags,tags);
}
for (const bad of [-1,-.5,NaN,Infinity,2**24,-(2**24)]) {
  road.col[2]=bad;
  assert.throws(()=>streetChannels(road),/Unexpected web lane flags/);
}
road.col[2]=0;
road.col[0]=-65536;
assert.throws(()=>streetChannels(road));
// Check both sides of bit 8 with and without a median or a bus lane.
const offsets=quad(16,0,1,0,1);
for (const code of [0,255,256,257,511,512,768,131072,131328,262143]) {
  offsets.col[0]=-code*.25-.125;
  const display=offsets.pos.slice();
  streetChannels(offsets,true,display);
  assert.equal(display[1],Math.fround((code&256)&&code<512?-.025:0));
  assert.equal(offsets.pos[1],0);
  assert.deepEqual(display.slice(3),offsets.pos.slice(3));
}
assert.throws(()=>streetChannels(offsets,true,offsets.pos));
console.log('[PASS] Continuous phases over negative coordinates, both stripe duties, raised pads, web lane codes');
