#!/usr/bin/env node
// The top of the wall of Gochang Eupseong as a walk. The collision boxes of the model were flat pieces up to 2 m apart in height, so nobody could walk
// along the drawn, sloping top. This reads the height of the drawn top at both ends of every piece from the GLB and writes
//   public/data/sights/gochang-wall.json   the pieces with their two end heights (public/visit/west/gochang/wall.js makes sloping floors of them)
//   landmarks-meta.json and honam-overrides.json   each box now ends at the lower end of its piece, and `plat: []` so that floors may be added
//   node scripts/patches/gochang-wall-walk.mjs          (repeatable: heights come from the GLB, not from the file it changes)
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const ROOT = path.join(import.meta.dirname, '../..'), ID = 'fort-gochang-eupseong', FIRST = 18, LAST = 131;
const META = path.join(ROOT, 'public/data/landmarks-meta.json'), PATCH = path.join(import.meta.dirname, 'honam-overrides.json'), OUT = path.join(ROOT, 'public/data/sights/gochang-wall.json');
// floors of the two gate pavilions, which join the wall on both sides of the passage (local x, z, half width along the wall, half depth, turn, height): read off the GLB
const DECKS = [[-119.4, -281.8, 6, 2.7, 4.976, 28.75], [260.2, -100.6, 6.8, 2, .788, 21.15]];
const EAVES = 13, UNDER = 1.6;          // within 13 m of a gate the roof hangs over the wall: only what lies less than this above the floor of the pavilion counts

export async function drawnTop(yOff) {
  globalThis.self ||= globalThis;
  const buf = fs.readFileSync(path.join(ROOT, `public/models/heroes/${ID}.glb`)), loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), ''), tris = [], v = new THREE.Vector3(); scene.updateMatrixWorld(true);
  scene.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position, ix = o.geometry.index, at = i => v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld).toArray(); for (let i = 0, n = ix ? ix.count : p.count; i < n; i += 3) tris.push([at(i), at(i + 1), at(i + 2)]); });
  return (x, z) => {
    const gate = DECKS.find(d => Math.hypot(d[0] - x, d[1] - z) < EAVES), lid = gate ? gate[5] + UNDER - yOff : Infinity; let top = -Infinity;
    for (const [a, b, c] of tris) {
      const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-9) continue;
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, w = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
      if (u < 0 || w < 0 || u + w > 1) continue;
      const y = u * a[1] + w * b[1] + (1 - u - w) * c[1]; if (y < lid && y > top) top = y;
    }
    return top + yOff;
  };
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], cm = v => Math.round(v * 100) / 100;

if (process.argv[1] === import.meta.filename) {
  const text = fs.readFileSync(META, 'utf8'), fort = JSON.parse(text).meta.find(m => m.id === ID), top = await drawnTop(fort.yOff);
  const pieces = fort.coll.slice(FIRST, LAST + 1).map(({ pts }) => {
    const a = mix(pts[0], pts[3], .5), b = mix(pts[1], pts[2], .5), p = top(...mix(a, b, .1)), q = top(...mix(a, b, .9)), s = (q - p) / .8;
    return [...pts.flat(), cm(p - s * .1), cm(q + s * .1)];
  });
  // before the west gate the drawn top goes up by a metre at once, over the outer wall. The floor is a ramp there, up to the deck of the pavilion
  const step = pieces.findIndex((p, i) => i && p[8] - pieces[i - 1][9] > .6 && p[8] - pieces[i - 1][9] < 2); if (step > 0) { pieces[step][8] = pieces[step - 1][9]; pieces[step][9] = DECKS[0][5]; }
  // only the heights change in the two files, their layout stays: the n-th "h" after the name of the fort belongs to the n-th box with corners
  const skip = fort.coll.slice(0, FIRST).filter(c => c.pts).length;
  for (const file of [META, PATCH]) {
    const s = fs.readFileSync(file, 'utf8'), from = s.indexOf(file === META ? `"id":"${ID}"` : `"${ID}"`); let n = -skip - 1, end = 0;
    let body = s.slice(from).replace(/("h":\s*)(-?[\d.]+)/g, (all, key, h, at) => { const p = pieces[++n]; if (!p) return all; end = at; return key + cm(Math.min(p[8], p[9])); });
    if (!/"plat":\s*\[\]/.test(body.slice(0, end + 9000))) body = body.replace(/("ry":\s*-2\.556,)/, '$1"plat":[],');
    fs.writeFileSync(file, s.slice(0, from) + body);
  }
  fs.writeFileSync(OUT, JSON.stringify({ source: `models/heroes/${ID}.glb, read by scripts/patches/gochang-wall-walk.mjs`, decks: DECKS, pieces }) + '\n');
  console.log(`${pieces.length} pieces, ${fs.statSync(OUT).size} bytes`);
}
