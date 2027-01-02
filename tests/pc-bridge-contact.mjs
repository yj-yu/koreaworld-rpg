// Direct PC ground must meet the same raised finish as the walking camera.
// Sample both carriageways, footways, banks and raised paths.
import assert from 'node:assert/strict';
import {fineHeight} from '../src/chunk-decode.js';
import {openGround} from '../tools/pc/world/ground.mjs';
import {bridgeSurfaceAt,HAN_BRIDGE_PROFILES,offsetAt} from '../src/han-geo.js';
import {deckHeightAt} from '../src/hanriver.js';

const ground=await openGround();
try {
  const b=HAN_BRIDGE_PROFILES[8], s=536;
  const point=l=>{
    const t=offsetAt(b.curve,s)+l;
    return [b.x1+b.ux*s-b.uz*t,b.z1+b.uz*s+b.ux*t];
  };
  await ground.load(...point(0));
  for (const side of [-1,1]) {
    for (const [l,rise] of [[7.6,0],[20.3,.14],[22.3,.152]]) {
      const [x,z]=point(side*l);
      assert.ok(ground.ready(x,z));
      const road=bridgeSurfaceAt(x,z,0);
      assert.ok(Number.isFinite(road));
      const deck=deckHeightAt(x,z,road,1.2);
      assert.ok(Math.abs(deck-road-rise)<1e-5);
      const pc=ground.surfaceAt(x,z,road,1.2);
      assert.ok(Math.abs(pc-deck)<1e-5,`Mapo ${side*l} m, PC ${pc}, web ${deck}`);
      assert.ok(ground.surfaceAt(x,z,0,1.2)<road-5,'Do not pull boats onto the deck');
    }
  }
  assert.ok(ground.surfaceAt(...point(0),0,1.2)<4,'Centre slot stays open');

  // Mapo's footways sit above the ground. Elsewhere the path itself
  // follows the metre survey. Check fractional samples on the riverbank,
  // the slope east of the centre and the top of Naksan's south steps.
  // The new entrance paving crosses the original sample at 2566. Keep that
  // contact and a bare point on the same landing, 1.5 m to its west.
  for (const [x,z,paved] of [[-3711.75,4774.11],[3743,2533.61],[2564.5,-1505.5],[2566,-1505.5,true]]) {
    await ground.load(x,z);
    const tile=ground.tiles.get(Math.floor(x/1000)+','+Math.floor(z/1000));
    const y=fineHeight(tile,x,z);
    assert.ok(Number.isFinite(y),'the route must hit a surveyed patch');
    assert.ok(Math.abs(ground.heightAt(x,z)-y)<.001,'detailed terrain at '+[x,z]);
    const top=paved ? ground.collider.roadAt(x,z,y+.9,y) : y;
    if(paved) assert.ok(Math.abs(top-y-.05934)<.001,'Naksan entrance paving');
    assert.ok(Math.abs(ground.surfaceAt(x,z,y,.9)-top)<.001,'walking surface at '+[x,z]);
    assert.ok(Math.abs(ground.collider.surfaceAt(x,z,y,.9)-top)<.001,'citizen at '+[x,z]);
  }
} finally {
  ground.close();
}
console.log('PC contact matches the Mapo bridge deck and surveyed paths');
