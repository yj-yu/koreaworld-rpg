import assert from 'node:assert/strict';
import {deflateRawSync} from 'node:zlib';

// A 16 km tile where isolated farm buildings and a village share the same
// label grid. The first shop in a cell can be ineligible for display.
function pack(signature,records) {
  const header=4+1025*4;
  const offsets=Buffer.alloc(header);
  offsets.write(signature);
  let end=header;
  offsets.writeUInt32LE(end,4);
  for(let slot=0;slot<1024;slot++) {
    end+=records[slot]?.length ?? 0;
    offsets.writeUInt32LE(end,8+4*slot);
  }
  return deflateRawSync(Buffer.concat([offsets,...records]));
}
function village(heights,shops) {
  const rows=Buffer.alloc(2+10*heights.length+1);
  rows.writeUInt16LE(heights.length);
  for(const [i,height] of heights.entries()) {
    const o=2+i*10;
    rows[o+2]=height;
    rows.writeUInt16LE((300+i*30)*64,o+4);
    rows.writeUInt16LE(300*64,o+6);
    rows[o+8]=rows[o+9]=20;
  }
  rows[rows.length-1]=shops.length;
  const data=Buffer.concat([rows,...shops.map(([x,name])=>{
    const bytes=Buffer.from(name);
    const sign=Buffer.alloc(6);
    sign.writeUInt16LE((x+250)*64);
    sign.writeUInt16LE(300*64,2);
    sign[5]=bytes.length;
    return Buffer.concat([sign,bytes]);
  })]);
  return data.length%2?Buffer.concat([data,Buffer.alloc(1)]):data;
}
const buildings=pack('SKRB',[
  village([20,22],[[10,'약국'],[20,'서울상회'],[30,'오일장'],[40,'과일가게'],[370,'시장입구']]),
  village([100,32],[[1,'마을회관'],[205,'면사무소']]),
  village([],[[200,'공동작업장']])
]);
const road=Buffer.alloc(16);
road.writeUInt16LE(1);
road[2]=4;
road.writeUInt16LE(2,6);
road.writeInt16LE(1200,12);
const roads=pack('SKRR',[road]);

const fills=[], strokes=[], messages=[];
let paths=0, decodes=0;
globalThis.self={postMessage:message=>messages.push(message)};
globalThis.Path2D=class {
  constructor(){paths++;}
  rings=0;
  moveTo(){}
  lineTo(){}
  closePath(){this.rings++;}
};
globalThis.OffscreenCanvas=class {
  getContext(){return {
    scale(){},
    fill(path){fills.push([this.fillStyle,path.rings]);},
    stroke(){strokes.push(this.lineWidth);}
  };}
  transferToImageBitmap(){return {};}
};
globalThis.TextDecoder=class extends TextDecoder {
  decode(input){decodes++;return super.decode(input);}
};
globalThis.fetch=async(url,{signal})=>{
  assert.ok(signal instanceof AbortSignal);
  if(url==='houses') return new Response(buildings);
  if(url==='roads') return new Response(roads);
  return Response.json([[160200,-159200,0,0,'마을입구']]);
};
await import('../src/regional-worker.js');
const key='1_-1';
await self.onmessage({data:{key,urls:[null,'houses','roads',null]}});
const tile=messages.pop();
assert.equal(tile.partial,false);
assert.deepEqual(tile.labels,[
  ['오일장','shop',30,50],['시장입구','shop',370,50],
  ['면사무소','shop',705,50],['공동작업장','shop',1200,50]
]);
assert.deepEqual(fills,[['#deddd9',2],['#cacfd5',1],['#b5c4d5',1]]);
assert.deepEqual(strokes,[19,10]);
assert.equal(paths,4);
assert.equal(decodes,6);

const urls=[null,null,null,'stops.json?v=2'];
const nativeTimeout=AbortSignal.timeout;
try {
  AbortSignal.timeout=undefined;
  for (const stopsOnly of [false,true]) {
    await self.onmessage({data:{key,urls,stopsOnly}});
    const overlay=messages.pop();
    assert.deepEqual(overlay.labels,[['마을입구','bus',20,80]]);
    assert.ok(!overlay.partial && !overlay.image);
  }
} finally {
  AbortSignal.timeout=nativeTimeout;
}
console.log('[PASS] Sparse regional map paths, cross-slot shop labels and versioned bus overlays');
