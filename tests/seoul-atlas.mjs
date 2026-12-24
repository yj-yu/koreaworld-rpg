import assert from 'node:assert/strict';
import { paintSeoul } from '../public/app-ext/seoul-atlas.js';

// No roads needed for the layout test. Exercise both candidate offsets and
// reserve district labels before placing stops.
const g = {
  canvas: { width: 2800, height: 1800 },
  measureText: text => ({ width: text.length*14 }),
  beginPath() {}, arc() {}, stroke() {}, fill() {}, strokeText() {}, fillText() {},
};
const identity = x => x;
const config = {
  X: identity, Z: identity, scale: 1, s: .07, roads: [], landmarks: [], buildings: [],
  font: 'px sans-serif', translate: identity, toXZ: (x,z) => [x,z],
  places: [{ kind:'gu', name:'용산구', x:200, z:175 }],
  transit: {
    lines: { 1:{color:'#0052a4'}, 4:{color:'#00a4e3'} },
    stations: [{name:'서울역',lat:200,lon:200,lines:['1','4']},
      {name:'이촌',lat:400,lon:200,lines:['4']}]
  }
};
const boxes = paintSeoul(g,config);
for (const [name,x,y] of [['서울역',200,218], ['이촌역',400,182]]) {
  const label = boxes.find(p => !p.stop && p.label === name);
  assert.deepEqual([label.x,label.y,label.tx,label.ty],[x,y,x,200]);
  assert.ok(boxes.some(p => p.stop && p.x === x && p.y === 200 && p.label === name));
}
for (const [i,a] of boxes.entries()) for (const b of boxes.slice(i+1))
  assert.ok(Math.abs(a.x-b.x) >= a.w+b.w || Math.abs(a.y-b.y) >= a.h+b.h);
const fallback = paintSeoul(g,{ ...config,transit:null,places:[{kind:'station',name:'이촌',x:400,z:200}] });
assert.ok(fallback.some(p => p.label === '이촌역' && p.tx === 400));
console.log('[PASS] Seoul atlas station anchors, label clearance and fallback');

const names = paintSeoul(g,{ ...config, player:{x:700,z:200}, annotations:[
  ['park','서울숲',500,600], ['park','서울숲',560,600],
  ['bridge','동작대교',700,200], ['bridge','마포대교',750,400],
  ['street','세종대로',1000,200]
] });
assert.equal(names.filter(p=>p.label==='서울숲').length,1);
assert.ok(!names.some(p=>p.label==='동작대교'));
assert.ok(names.some(p=>p.label==='마포대교' && p.tx===750 && p.ty===400));
assert.ok(names.some(p=>p.label==='세종대로'));
console.log('[PASS] Seoul detail anchors, repeated names and player clearance');
