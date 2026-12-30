// Reapply the shipped 10 m terrace to a coarse or a detailed terrain source.
// Sample at the four cell vertices before interpolating, like the tile worker.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { sampleTri } from '../../src/streamer.js';
import { forecourt } from '../../scripts/lib/convention-grades.mjs';

export function withForecourt(id, ground) {
  const expected = forecourt(id);
  const [tx,tz,q] = expected;
  const pads = JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
  const rows = pads.filter(([i,j,k]) => i===tx && j===tz && k===q);
  assert.deepEqual(rows,[expected],id+' missing or duplicated profile');
  const local = new Map(rows[0][3]);
  assert.equal(local.size,rows[0][3].length,'no duplicate grid node');
  const x0 = 1000*tx-20+10*(q%105), z0 = 1000*tz-20+10*Math.floor(q/105);
  const base = ground(x0,z0);
  const h = (i,j) => {
    const rise = local.get(105*j+i);
    return rise == null ? ground(x0+10*i,z0+10*j) : base+rise*.1;
  };
  return (x,z) => {
    const i = Math.floor((x-x0)/10), j = Math.floor((z-z0)/10);
    const grid = [h(i,j),h(i+1,j),h(i,j+1),h(i+1,j+1)];
    return sampleTri(grid,2,2,x0+i*10,z0+j*10,10,x,z);
  };
}
