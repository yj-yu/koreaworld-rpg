// node --test tests/regional-terrain-buildings.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inflateRawSync } from 'node:zlib';
import make from '../public/app-ext/korea-stream.js';
import { koreaStreamDeps } from '../src/korea-stream-deps.js';
import { regionPack } from '../src/region-pack.js';

const { decodeBuildingSlot, terrainBounds, massCut } = make(koreaStreamDeps());

test('a long polygon, rotated greenhouse and rounded edge survive the neighbour filter', () => {
  // Build one SKRB cell at x = -500. The adjacent terrain starts at -20 m.
  const data = new ArrayBuffer(4300), dv = new DataView(data);
  let o = 4104;
  const byte = x => dv.setUint8(o++, x);
  const word = x => { dv.setUint16(o, x, true); o += 2; };
  const point = (x,z) => { word((x + 750) * 64); word((z + 250) * 64); };
  word(4);
  word(4); byte(18); byte(0);
  point(-100,50); point(-60,50); point(-60,60); point(-100,60);
  word(1 << 13); byte(0); byte(64); point(-100, 150); byte(80); byte(80);
  word(3); byte(24); byte(0);
  point(-75.03125,200); point(-100,208); point(-98,192);
  word(0); byte(12); byte(0); point(-450,300); byte(20); byte(20);
  byte(1); point(-452,302); byte(7); byte(3); byte(65); byte(66); byte(67);
  if (o & 1) byte(0);
  dv.setUint32(0, 0x42524b53, true);
  for (let i = 0; i <= 1024; i++) dv.setUint32(4 + i * 4, i <= 31 ? 4104 : o, true);
  const macro = regionPack(data.slice(0,o), true);
  const bounds = terrainBounds(-20,-20,1020,1020,10);
  const read = clip => decodeBuildingSlot(macro,-1,0,false,clip);
  const before = read(), filtered = read(bounds);
  assert.equal(before.blds.length, 4);
  assert.equal(before.signs[0][4], 'ABC');
  assert.deepEqual(filtered.blds, before.blds.slice(0,3));
  assert.equal(filtered.blds[1].k, 7);
  assert.equal(filtered.blds[2].x1, -75);
  assert.equal(filtered.signs, undefined);
  assert.deepEqual(read(), before, 'an active chunk still gets every building and sign');
});

test('real neighbouring footprints preserve mass, coast, river and greenhouse inputs', () => {
  let examined = 0, kept = 0, signs = 0;
  for (const [gx,gz] of [[-2,19],[-2,27],[10,13],[11,17]]) {
    const bytes = readFileSync(new URL(`../public/korea/m_${gx}_${gz}.bin`, import.meta.url));
    const macro = regionPack(Uint8Array.from(inflateRawSync(bytes)).buffer, true);
    for (let j = 2; j < 30; j += 6) for (let i = 2; i < 30; i += 6) {
      const tx = gx * 32 + i, tz = gz * 32 + j;
      const x = tx * 500 - 20, z = tz * 500 - 20;
      const bounds = terrainBounds(x,z,x+1040,z+1040,10);
      const all = [], cut = [];
      for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) {
        if (a >= 0 && a <= 1 && b >= 0 && b <= 1) continue;
        const read = clip => decodeBuildingSlot(macro,tx+a,tz+b,false,clip);
        const subset = read(bounds), full = read();
        if (!full) { assert.equal(subset, null); continue; }
        signs += full.signs.length;
        all.push(...full.blds);
        cut.push(...subset.blds);
      }
      examined += all.length;
      kept += cut.length;
      // 30 m is the coastline guard. It contains river (6 m) and
      // greenhouse (7 m, with a further cell for floor/ceil) footprints.
      const affects = p => p.x1 >= x - 30 && p.z1 >= z - 30 &&
        p.x0 <= x + 1070 && p.z0 <= z + 1070;
      assert.deepEqual(cut.filter(affects), all.filter(affects));
      assert.deepEqual(massCut(cut,105,10,x,z), massCut(all,105,10,x,z));
    }
  }
  assert.ok(examined > kept && kept > 0 && signs > 0);
});
