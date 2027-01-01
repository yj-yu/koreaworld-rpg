// This tool reports disagreement with selected OSM tags. The game map stays read-only.
import assert from 'node:assert/strict';
import { preview, options, seoul } from '../scripts/realign-expressway-bridges.mjs';
import {
  RFLAG_BRIDGE, RFLAG_EXPLICIT, RFLAG_LAYER_MASK, RFLAG_BUSLANE, RFLAG_ONEWAY,
  RFLAG_CONT0, RFLAG_CONT1,
} from '../src/chunk-decode.js';
const flags=RFLAG_BRIDGE|RFLAG_EXPLICIT|RFLAG_ONEWAY|RFLAG_BUSLANE;
const deck={c:0,w:8,flags,pts:new Float32Array([0,0,100,0])};
const segment={id:'part',c:'motorway',pts:[[0,0],[100,0]],br:[[.72,1]]};
const fixture={
  ways:[{p:[[0,0],[100,0]],n:'test'}],origin:{kx:1,kz:1,lat:0,lon:0},
  segments:[segment],chunks:[{file:'a',roads:[deck]}],
  terrain:()=>({h:4}),han:()=>null,caps:{},air:new Set(),groundJoints:new Set(),
};
const run=opts=>preview({...fixture,...opts});
const rows=opts=>run(opts).features.map(f=>f.properties);
const span=(r=deck,other=[],opts={})=>rows({
  chunks:[{file:'a',roads:[r]},{file:'b',roads:other}],...opts,
})[0];

const before=JSON.stringify(fixture);
const [match]=rows();
assert.equal(match.status,'review');
assert.equal(match.lengthM,68);
assert.equal(match.flags,flags);
assert.deepEqual(run().summary,{
  inZoneM:100,taggedM:30,unknownM:2,outsideTagM:68,shortM:0,review:1,protected:0,
});
assert.deepEqual(rows({near:[0,35,.1]}),[match], 'search radius must not create two unguarded ends');
assert.deepEqual(rows({near:[20,35,1]}),[]);
assert.deepEqual(span(deck,[deck]).locations,['a#0','b#0']);
for (const flags of [0,RFLAG_BRIDGE,RFLAG_EXPLICIT,deck.flags|RFLAG_LAYER_MASK])
  assert.equal(span({...deck,flags}),undefined);
assert.equal(span({...deck,c:3}),undefined);
assert.equal(span({...deck,pts:[0,0,0,0,100,0]}).lengthM,68);

// A coarse hash match, a joint point, a missing segment or a perpendicular road proves nothing.
assert.equal(run({segments:[],groundJoints:new Set(['0,0','100,0'])}).summary.unknownM,100);
assert.deepEqual(rows({ways:[{p:[[0,12.1],[100,12.1]]}]}),[]);
for (const alt of [{c:'path'},{br:[]},{pts:[[0,3.6],[100,3.6]]},{pts:[[20,40],[20,-40]]}])
  assert.equal(run({segments:[{...segment,...alt}]}).summary.unknownM,100);
assert.equal(rows({segments:[{...segment,pts:[[3,0],[100,0]]}]})[0].fromM,4);
assert.throws(()=>run({segments:[{...segment,br:[[1,.6]]}]}),/invalid bridge/);
const bridge={...segment,id:'opposite',pts:[[100,3],[0,3]],br:[[0,1]]};
for (const segments of [[segment,bridge],[bridge,segment]]) assert.equal(run({segments}).summary.taggedM,100);
assert.equal(rows({segments:[{...segment,pts:[[100,0],[0,0]],br:[[0,.28]]}]})[0].lengthM,68);
assert.equal(run({segments:[{...segment,br:[[.31,1]]}]}).summary.shortM,28);

// Stay on the original polyline. A crossing at a shared vertex is easy to miss when resampling.
const bend=[[0,0],[0,20],[60,20]];
const angled=run({
  chunks:[{file:'bend',roads:[{...deck,pts:bend.flat()}]}],ways:[{p:bend}],
  segments:[{...segment,pts:bend.map(([x,z])=>[x,-z]),br:[[.95,1]]}],
}).features[0];
assert.equal(angled.properties.lengthM,72);
assert.ok(angled.geometry.coordinates.some(([lo,la])=>lo===0 && la===-20));
// A 1 m offset at a bend can project onto the interior reference vertex from both arms.
const corner=run({
  chunks:[{file:'offset',roads:[{...deck,pts:[0,0,60,0,60,41]}]}],
  ways:[{p:[[0,0],[60,0],[60,41]]}],
  segments:[{...segment,pts:[[0,-1],[59,-1],[59,-42]],br:[[.97,1]]}],
});
assert.equal(corner.features.length,1);
assert.ok(corner.features[0].properties.lengthM>=94);
for (const pts of [[40,-30,40,0,40,30],[39.8,12,39.8,-1],[40,0,41,0]])
  assert.deepEqual(span(deck,[{c:5,flags:0,pts}]).guards,['ground-contact']);
const multi={...deck,flags:flags|RFLAG_CONT0|RFLAG_CONT1};
assert.deepEqual(span(multi).guards,['continuation','short-approach']);
const capped=span(multi,[],{caps:{'0,0':0,'25,0':3.2},air:new Set(['0,0'])});
assert.deepEqual(capped.guards,['air-joint','graded-landing','ramp-cap']);
assert.deepEqual(capped.endCaps,[0,3.2]);
const danger=span(deck,[],{terrain:(x,z)=>({h:x*.2,water:z===4}),han:x=>x===36?11:null});
assert.deepEqual(danger.guards,['han-profile','steep-terrain','waterside']);
assert.equal(danger.maxTerrainGradePct,20);
const missing=span(deck,[],{terrain:()=>null});
assert.deepEqual(missing.guards,['missing-terrain']);
assert.equal(missing.maxTerrainGradePct,null);
assert.equal(JSON.stringify(fixture),before);
for (const arg of ['--write','--geojson=report','--raw=file','--near=,127,2','--near=37,127,-1','--top=oops'])
  assert.throws(()=>options([arg]));
assert.throws(()=>options(['--top=1','--geojson']));

// Check the actual processed data without pinning a particular discrepancy in place.
const {summary,features}=seoul();
assert.ok(summary.taggedM>0 && summary.unknownM>0);
assert.ok(Math.abs(summary.inZoneM-summary.unknownM-summary.outsideTagM-summary.taggedM)<.03);
assert.equal(features.length,summary.review+summary.protected);
assert.ok(features.some(f=>f.properties.guards.includes('ramp-cap')));
assert.ok(features.some(f=>f.properties.guards.includes('han-profile')));
for (const {properties:p,geometry:g} of features) {
  assert.ok(p.lengthM>=30 && g.coordinates.length>1 && p.locations.length);
  assert.ok(g.coordinates.every(([lon,lat])=>lon>126 && lon<128 && lat>37 && lat<38));
  assert.equal(p.status==='protected',p.guards.length>0);
}
console.log('[PASS] expressway deck preview: ranges, uncertain coverage, landings, crossings, terrain and Han guards');
