// Direct PC ground must meet the same raised finish as the walking camera.
// Load the real tile once and sample across both carriageways and paths.
import assert from 'node:assert/strict';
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
} finally {
  ground.close();
}
console.log('PC contact matches both Mapo footways, cycle lanes and carriageways');
