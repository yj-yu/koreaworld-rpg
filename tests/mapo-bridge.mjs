import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene} from 'three';
import {buildHanRiverSystem} from '../src/han-river-build.js';
import {setHanRiverData} from '../src/hanriver.js';
import {bridgeSurfaceAt,bridgeCeilAt,deckYAt,HAN_BRIDGE_PROFILES,offsetAt,pushBridgeWalls} from '../src/han-geo.js';
import {mapoEdge} from '../src/mapo-section.js';
import {lamps,sections} from '../src/mapo-survey.js';
import cells from '../public/hanriver/yeouido-grid-data.js';

setHanRiverData(JSON.parse(readFileSync(new URL('../public/data/han-river.json',import.meta.url))));
const bridge=HAN_BRIDGE_PROFILES[8],deck=bridge.decks[0];
assert.equal(lamps.length,155);
assert.equal(sections.length,271);
for(const [s] of sections){
  const at=l=>{
    l+=offsetAt(bridge.curve,s);
    return [bridge.x1+bridge.ux*s-bridge.uz*l,bridge.z1+bridge.uz*s+bridge.ux*l];
  };
  const y=deckYAt(deck,s);
  assert.equal(bridgeSurfaceAt(...at(0),0),null);
  assert.equal(bridgeCeilAt(...at(0),y-5,y),Infinity);
  for(const side of [-1,1]){
    const inner=mapoEdge(s,side),outer=mapoEdge(s,side,true);
    assert(outer-inner>20);
    for(const v of [inner+.5,11,outer-.6])
      assert(Math.abs(bridgeSurfaceAt(...at(v*side),0)-y)<.01);
    assert.equal(bridgeSurfaceAt(...at((outer+.7)*side),0),null);
    const [x,z]=at((inner+.1)*side);
    assert(pushBridgeWalls({x,z},.35,y,{}));
  }
}
let area=0;
for(const [x,z,,polys,,,,axes] of cells)for(const [k,normal] of Object.entries(axes||{})){
  if(normal[0]!==-.5740597)continue;
  const ring=polys[k][2];
  let a=0;
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)a+=ring[j]*ring[i+1]-ring[i]*ring[j+1];
  area+=Math.abs(a)/20000;
}
assert(Math.abs(area-679)<2,'underpass stair coverage '+area);
const system=buildHanRiverSystem(new Scene(),{lat:37.5665,lon:126.978,kx:88237.38,kz:110950});
for(const obj of system.group.children)
  for(const attr of Object.values(obj.geometry.attributes))assert(attr.array.every(Number.isFinite));
system.dispose();
console.log('PASS Mapo deck edges, central void, collision, lighting and stairs',area);
