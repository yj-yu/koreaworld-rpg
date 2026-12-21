import assert from 'node:assert/strict';
import { BufferAttribute, BufferGeometry } from 'three';
import { ChunkCollider } from '../../src/streamer.js';
import { gridIndex, roadIndex, run } from '../../src/street-props.js';
import { placeShopFronts } from '../../src/shop-fronts.js';
import { placeSigns } from '../../src/projecting-signs.js';
import { placeBoards } from '../../src/sidewalk-boards.js';
import { placeCivic } from '../../src/civic-props.js';
import { heightAt } from '../../scripts/bake-props.mjs';

// Recreate street furniture from the same near geometry. Test the actual
// walk targets, including ornamental canopies above the character's head.
export function clearDoors(key, tile, fitted, pins, includeHousing = false) {
  const [tx,tz] = key.split(',').map(Number);
  const geometry = g => {
    const geo = new BufferGeometry();
    for (const [name,attr] of [['position','pos'],['normal','norm'],['color','col'],['uv','uv']]) {
      if (g[attr]) geo.setAttribute(name, new BufferAttribute(g[attr], attr==='uv'?2:3));
    }
    if (g.idx) geo.setIndex(new BufferAttribute(g.idx,1));
    return geo;
  };
  const col = new ChunkCollider();
  col.setChunk(key,tile.coll);
  const blds = tile.coll.filter(b=>!b.bx && !b.tank && !b.ledge).flatMap(b=>col.quads(b));
  const ctx = {
    tx,tz,coll:tile.coll,blds,own:tile.roadSegs,shop:geometry(tile.shop),
    rm:tile.road?[geometry(tile.road)]:[], ter:()=>true, H:heightAt, kr:true,
    bAt:gridIndex(blds,b=>[b.x0-.4,b.z0-.4,b.x1+.4,b.z1+.4]),
    rd:run(roadIndex(tile.roadSegs,9,undefined,.3)),
  };
  const street = placeShopFronts(ctx), signs = placeSigns(ctx);
  const objects = [
    ...street.filter(it=>includeHousing || it.t>0), ...placeBoards(ctx),
    ...signs.filter(it=>it.s?.[0]===1.7).map(it=>({
      x:it.x+Math.cos(it.yaw)*1.25, z:it.z-Math.sin(it.yaw)*1.25,
    })),
  ];
  assert.ok(street.length && objects.length && signs.length);
  const labels = new Set();
  for (const b of fitted) {
    const [x,z,r] = b.porch;
    const pin = pins.find(row=>row[4]===x && row[5]===z);
    assert.ok(pin && r>=2);
    labels.add(pin[3]);
    for (const p of objects) {
      assert.ok(Math.hypot(x-p.x,z-p.z)>r, pin[3]+' '+JSON.stringify(p));
    }
  }
  assert.equal(labels.size,fitted.length);
  assert.equal(placeCivic({...ctx,coll:fitted}).length,0);
}
