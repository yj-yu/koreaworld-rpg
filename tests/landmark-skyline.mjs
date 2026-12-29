// One upload and one multi-draw for both historic silhouettes and lit towers.
// Metadata order follows farShapes. 0 preserves the surface. 1 office, 2 hotel,
// 3 red steel, 4 stair, 5 upper lattice, 6 mall, 7 amber bevel, 8 glass shaft,
// 9 atrium, 10 vertical fins, 11 concourse, 12 open office, 13 busy hotel,
// 14 cool office bands under a pale roof edge, 15 gold curtain wall,
// 16 observation tower, 17 IFC glass, 18 open floors on the Han.
// Negative tags share levels across adjacent solids.
// Run with node tests/landmark-skyline.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, ShaderLib } from 'three';
import '../scripts/lib/world-static.mjs';
import { yongsanFarShapes } from '../scripts/patches/yongsan-silhouette.mjs';
import { nightTowers } from '../scripts/patches/han-towers.mjs';

const data = JSON.parse(readFileSync(new URL('../public/data/landmarks-meta.json', import.meta.url)));
const { skyline, ...legacy } = data;
assert.ok(skyline?.lights, 'Missing skyline finishes');
const { walls } = skyline;
assert.deepEqual(nightTowers(data), skyline, 'Rebuild the river skyline');
// Weverpolis shows the far mesh while the detailed model is arriving.
// Both houses have windows. The lift houses above them stay plain.
const wever = 'gwanak-weverpolis';
assert.deepEqual(walls[wever], [2, 2, 2, 2, 2, 2, 2, 0, 0]);
const finish = skyline.lights.match(/^   float bandShade=[\s\S]*?else diffuseColor\.rgb\*=bandShade;/m)?.[0];
assert.ok(finish, 'missing daytime window finish');
// Rebuilding an already updated catalog alone would miss a broken upgrade from horizontal bands.
const bands = '   diffuseColor.rgb*=mix(.82,.71+.21*pane,detail);';
const prior = { ...skyline, lights: skyline.lights.replace(finish, bands) };
assert.deepEqual(nightTowers({ ...data, skyline: prior }), skyline, 'restore daylight windows from plain bands');

const extra = { '63-building': 15, 'namsan-tower': 16, 'ifc-parc1': 17, parc1: 18, 'lg-twin-towers': 18 };
for (const [id, tag] of Object.entries(extra)) assert.ok(walls[id].flat().some(t => Math.abs(t) === tag), id);
for (const id of ['parc1', 'ifc-parc1', 'yongsan-station', 'amorepacific-hq', 'lotte-tower']) {
  assert.ok(walls[id]?.some(Boolean), id);
}
if (data.farShapes['yeongdeungpo-times-square']) {
  assert.deepEqual(walls['yeongdeungpo-times-square'].slice(2), [2, 0, 0, 0, 9, 0],
    'The cinema, retail walls and skylight should stay unlit');
}
const yongsan = data.farShapes['yongsan-station'];
assert.equal(yongsan.length, 25);
assert.deepEqual(yongsanFarShapes(yongsan), yongsan, 'Rebuild the Yongsan silhouette');
assert.deepEqual(walls['yongsan-station'].slice(1, 4), [0, 0, 0], 'No office lights on the curved roof');
assert.deepEqual(walls['yongsan-station'].slice(15), Array(10).fill(0), 'Unlit decks and walkways');
// The fitted towers can remain visible after their 6.5 m street tiles
// have gone. Check the entire height range of the standalone silhouette.
const fitted = data.meta.filter(m => m.walkableRoof && m.far && m.near === 1250 && m.pre === 330 && m.ev === 750);
for (const id of ['gs-tower', 'tower-palace-f', 'sangbong-amco-b', 'sowol-station']) {
  assert.ok(fitted.some(m => m.id === id), id);
}
for (const { id, h } of fitted) {
  const blocks = data.farShapes[id].map(([op, , y, , , height]) => {
    assert.equal(op, 'b', id);
    return [y, y + height];
  }).sort((a, b) => a[0] - b[0]);
  let top = 0;
  for (const [y, roof] of blocks) {
    assert.ok(y <= top + .01, id + ' gap in skyline from ' + top + ' to ' + y);
    top = Math.max(top, roof);
  }
  assert.ok(top >= h - 1.5, id + ' missing roof');
}

// The two angled shops cross a passage. Extending either shop to grade
// would cover the gap between the columns when the near model unloads.
const passage = data.farShapes['sangbong-amco-b'];
function solidAt(u, v) {
  const theta = Math.atan2(37, 114), c = Math.cos(theta), s = Math.sin(theta);
  return passage.some(([, x, y, z, w, h, d, angle]) => {
    const a = u * c + v * s - x, b = v * c - u * s - z;
    return y < 3 && y + h > 3 && Math.abs(a * Math.cos(angle) - b * Math.sin(angle)) < w / 2 &&
      Math.abs(a * Math.sin(angle) + b * Math.cos(angle)) < d / 2;
  });
}
assert.ok(solidAt(-82, 18.41) && solidAt(31.9, 11) && solidAt(-57, 17));
for (const u of [-85, -65, -26, 33]) assert.ok(!solidAt(u, 8), 'blocked arcade ' + u);

const { document, fetch } = globalThis;
async function sample(doc, version) {
  globalThis.document = { createElement: () => ({ getContext: () => ({
    fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }),
  }) }) };
  globalThis.fetch = async file => {
    assert.equal(file, 'data/landmarks-meta.json');
    return Response.json(doc);
  };
  const { createLandmarkManager, LandmarkAssembler } = await import('../src/landmarks/index.js?' + version);
  const scene = new Scene();
  const lm = createLandmarkManager({ scene, nearScale: () => .6 });
  const batch = scene.getObjectByName('lm-far-batch');
  assert.ok(batch?.isBatchedMesh);
  return { lm, batch, LandmarkAssembler, scene };
}

// The 15 wall slots keep their eaves. Five of them now have visible
// undersides. Count the new unlit pieces too, including their caps.
function checkYongsan(parts, { position, normal }) {
  const ry = data.farShapes['yongsan-station'][0][7], c = Math.cos(ry), s = Math.sin(ry);
  const faces = [[s, 0, c], [-s, 0, -c], [-c, 0, s], [c, 0, -s], [0, 1, 0], [0, -1, 0]];
  const bases = [9.25, null, 9.25, 9.25, 9.25, 23.5, 9, 9, 8, 9.25, null, null, null, 8.2, 8.2];
  for (const [base, top, cap = base > 0] of [
    [8.2, 9.25], [8.2, 9.25], [9.25, 33, false], [15, 21.8], [10, 19.6],
    [10, 18.7], [21, 22], [8.15, 9.25], [-4, 9], [-4, 8],
  ]) {
    const part = parts[bases.length];
    assert.deepEqual([part.to - part.from, part.t, part.top], [cap ? 36 : 30, 0, top]);
    bases.push(base);
  }
  for (let i = 0; i < 22; i++) {
    const from = parts.at(-1).to;
    parts.push({ from, to: from + 24, t: 0, top: 8.2 });
    bases.push(-6);
  }
  for (const [slot, base] of bases.entries()) {
    if (base === null) continue; // frustum
    const { from, to, top } = parts[slot], label = 'station box ' + slot;
    for (let j = from; j < to; j += 6) {
      const [nx, ny, nz] = faces[(j - from) / 6];
      const heights = [];
      for (let i = j; i < j + 6; i++) {
        assert.ok(Math.hypot(normal.getX(i) - nx, normal.getY(i) - ny, normal.getZ(i) - nz) < 1e-6, label + ' winding');
        heights.push(position.getY(i));
      }
      assert.equal(Math.min(...heights), Math.fround(ny > 0 ? top : base), label + ' bottom');
      assert.equal(Math.max(...heights), Math.fround(ny < 0 ? base : top), label + ' top');
    }
  }
  const from = parts.at(-1).to;
  parts.push({ from, to: from + 36, t: 0 }); // stair ramp, including sides
}

// The skyline uses the same assembler as the close models. At a material seam
// the two copies of each edge have to match and run in opposite directions.
function checkShells(Assembler) {
  function check(make, triangles, boundary = 0) {
    const a = new Assembler();
    make(a);
    const { pos, col, nor, uv } = a.b.stone;
    assert.equal(pos.length, triangles * 9);
    assert.equal(nor.length, pos.length);
    assert.equal(col.length, pos.length);
    assert.equal(uv.length, triangles * 6);
    for (const attr of [pos, nor, col, uv]) assert.ok(attr.every(Number.isFinite));
    const edges = new Map();
    for (let i = 0; i < pos.length; i += 9) {
      const vertex = k => pos.slice(i + 3 * k, i + 3 * k + 3).map(v => Math.round(v * 1e6)).join();
      for (let k = 0; k < 3; k++) {
        const p = vertex(k), q = vertex((k + 1) % 3);
        assert.notEqual(p, q);
        assert.ok(!edges.has(p + '/' + q), 'duplicate directed edge');
        edges.set(p + '/' + q, q + '/' + p);
      }
    }
    const open = [...edges.values()].filter(e => !edges.has(e));
    assert.equal(open.length, boundary, 'unexpected open edges at ' + open.slice(0, 2));
  }
  check(a => a.frustum('stone', 6, 10, 8, 4, 3, 2, 1, 5, 11, .42, 0xcebca9, 1, 3, true, true), 44);
  check(a => a.ringShell('stone', 6, 10, 8, 4, 5, 3, 3.5, 2, 11, .76, .42, 0xcebca9), 88);
  // A raised gallery also needs a soffit. A dome has one rim at the base.
  check(a => a.splitArcWall('stone', 6, 10, 8, 5, 4, 3, 2, 5, -.3, 2.8, 11, .6, .42, 0xcebca9), 92);
  check(a => a.dome('stone', 6, 10, 8, 5, 3, 4, 11, 4, 0xcebca9, { ry: .42, ribs: 6 }), 77, 11);
  for (const panelled of [false, true]) {
    check(a => a.curvedShell('stone', 6, 10, 8, 12, 8, .4, 4, 3, .42,
      (u, v) => u * v + v * v, 0xcebca9, (u, v) => .4 + u * v, panelled), 76);
  }
}


let old, now, disposed = 0;
try {
  old = await sample(legacy, 'cached');
  now = await sample(data, 'live');
  checkShells(now.LandmarkAssembler);
  const { lm, batch } = now;
  const trim = now.scene.getObjectByName('lm-roof-lights');
  assert.equal(old.scene.getObjectByName('lm-roof-lights'), undefined);
  assert.equal(trim.material.uniforms.anchors.value, batch._matricesTexture);
  assert.equal(trim.material.uniforms.gain.value, batch.material.emissive);
  assert.ok(trim.material.forceSinglePass && !trim.material.depthWrite);
  for (const res of [trim.geometry, trim.material]) res.addEventListener('dispose', () => disposed++);
  const { position, uv, normal } = trim.geometry.attributes;
  let count = 0;
  const far = lm.entries.filter(e => e.farMesh);
  for (const [i, entry] of far.entries()) {
    for (const line of skyline.trim.lines[entry.id] || []) {
      assert.ok(line.every(Number.isFinite) && line[7] > 0);
      const j = count++ * 4;
      for (let k = 0; k < 4; k++) {
        const tip = k === 1 || k === 2 ? 1 : 0;
        assert.equal(uv.getY(j + k), i * 2 + tip);
        assert.equal(uv.getX(j + k), Math.fround(k < 2 ? -line[7] : line[7]));
        for (let axis = 0; axis < 3; axis++) {
          assert.equal(position.getComponent(j + k, axis), Math.fround(line[3 * tip + axis]));
          assert.equal(normal.getComponent(j + k, axis), Math.fround(line[axis + 3] - line[axis]));
        }
      }
    }
  }
  assert.equal(count, Object.values(skyline.trim.lines).flat().length);
  assert.equal(trim.geometry.index.count, count * 6);
  assert.ok(count > 0 && count * 2 < 800);
  assert.deepEqual(Object.keys(skyline.trim.lines).sort(), [...Object.keys(extra), 'lotte-tower'].sort());
  const a = old.batch.geometry.attributes, b = batch.geometry.attributes;
  assert.deepEqual(Object.keys(a), Object.keys(b));
  for (const key of ['position', 'color', 'normal']) assert.deepEqual(a[key].array, b[key].array);
  assert.equal(a.uv.count, b.uv.count);
  const marked = [];
  let offset = 0;
  for (const { id, farMesh } of lm.entries) {
    if (!farMesh) continue;
    const tags = walls[id]?.flat(), end = offset + farMesh.geometry.attributes.uv.count;
    // Derive the range of each shape separately. Multiple adjoining shapes
    // may reuse one material with opposite vertical anchors.
    const parts = [];
    if (tags) {
      assert.equal(walls[id].length, data.farShapes[id].length, id);
      for (const [i, t] of walls[id].entries()) {
        const [op, ...args] = data.farShapes[id][i];
        if (id === 'yongsan-station' && [6, 7, 9, 13, 14].includes(i)) assert.equal(args[10], true);
        const a = new now.LandmarkAssembler();
        a[{ b: 'box', f: 'frustum', r: 'ringShell' }[op]]('glass', ...args);
        const from = parts.at(-1)?.to ?? offset;
        const to = from + a.b.glass.uv.length / 2;
        parts.push({ from, to, t, top: args[1] + args[op === 'b' ? 4 : 7] });
        if (t) {
          assert.ok(op === 'b' || op === 'f', id + ' unsupported wall');
          const scale = op === 'b' ? 8 : 11;
          assert.ok(!args[scale] && !args[scale + 1], id + ' requires metric UVs');
        }
        if (Array.isArray(t)) {
          assert.equal(data.farShapes[id][i][0], 'b');
          assert.equal(t.length, 4, id + ' face count');
        }
      }
      if (id === 'yongsan-station') checkYongsan(parts, b);
      assert.equal(parts.at(-1).to, end, id + ' shape allocation');
      assert.ok(tags.every(t => Number.isInteger(t) && (Math.abs(t) <= 14 || Math.abs(t) === extra[id])));
    }
    const actual = new Set();
    for (let start = offset; start < end; start += 3) {
      const tag = b.uv.getX(start) < -64 ? Math.floor(-b.uv.getX(start) / 64) : 0;
      const part = parts.find(p => p.from <= start && start < p.to);
      const label = Array.isArray(part?.t) ? part.t[Math.floor((start - part.from) / 6)] : part?.t;
      const wall = Math.abs(b.normal.getY(start)) <= .5 ? label || 0 : 0;
      assert.equal(tag, Math.abs(wall), id + ' wrong finish');
      for (let i = start; i < start + 3; i++) {
        const u = b.uv.getX(i), v = b.uv.getY(i);
        assert.ok(a.uv.getX(i) > -64, id + ' base UV uses reserved range');
        if (tag) {
          assert.ok(tags && Math.abs(b.normal.getY(i)) <= .5, id + ' non-wall illumination');
          assert.equal(Math.floor(-u / 64), tag, id + ' mixed tag on triangle');
          assert.ok(Number.isFinite(v));
          const y = b.position.getY(i);
          assert.ok(Math.abs(v * 6 - (wall < 0 ? y : part.top - y)) < .001, id + ' floor seam');
          if (id === wever && tag === 2) {
            const { position, uv } = b;
            const span = Math.hypot(position.getX(i) - position.getX(start), position.getZ(i) - position.getZ(start));
            assert.ok(Math.abs(Math.abs(u - uv.getX(start)) * 6 - span) < .001, 'Weverpolis horizontal window spacing');
          }
          actual.add(tag);
        } else {
          assert.equal(u, a.uv.getX(i), id);
          assert.equal(v, a.uv.getY(i), id);
        }
      }
    }
    if (tags) {
      assert.deepEqual(actual, new Set(tags.filter(Boolean).map(Math.abs)), id);
      farMesh.visible = true;
      marked.push(id);
    }
    offset = end;
  }
  assert.equal(offset, b.uv.count);
  assert.deepEqual(marked.sort(), Object.keys(walls).sort());
  batch.onBeforeRender();
  assert.equal(batch._multiDrawCount, marked.length);

  const m = batch.material, version = m.version;
  assert.equal(m.emissiveMap, null);
  assert.equal(m.defines.USE_UV, '');
  const shader = { fragmentShader: ShaderLib.standard.fragmentShader };
  m.onBeforeCompile(shader);
  const base = { fragmentShader: ShaderLib.standard.fragmentShader };
  old.batch.material.onBeforeCompile(base);
  assert.equal(shader.fragmentShader, base.fragmentShader.replace('#include <emissivemap_fragment>', skyline.lights)
    .replace('#include <fog_fragment>', skyline.haze));
  for (const [id, value] of [['night', 1], ['sunset', .35], ['noon', 0], ['morning', 0]]) {
    lm.setTod({ id });
    old.lm.setTod({ id });
    assert.equal(m.emissive.r, value);
    assert.equal(trim.visible, value > 0);
    assert.equal(m.version, version, 'Time change rebuilt the batch shader');
    assert.equal(old.batch.material.emissive.r, 0, 'Cached metadata must stay unlit');
  }
  // Cutaway changes transparency and intentionally invalidates the shader.
  lm.setTod({ id: 'night' });
  lm.setCutaway(true);
  assert.equal(trim.visible, false);
  lm.setCutaway(false);
  assert.equal(trim.visible, true);
  console.log('[PASS] Landmark skyline', { lit: marked.length, vertices: offset, lights: count });
} finally {
  now?.lm.dispose();
  old?.lm.dispose();
  Object.assign(globalThis, { document, fetch });
}
assert.equal(disposed, 2);

// The terrain is a triangulated grid. Looking at only the corners misses
// a dip partway along a wide wall. Test ground-level blocks and piers at
// half-metre intervals. Suspended shop floors are checked separately.
const {heightAt} = await import('../scripts/bake-props.mjs');
const {origin} = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
let samples = 0;
for (const {id,lat,lon} of fitted) {
  const x = (lon - origin.lon) * origin.kx, z = (origin.lat - lat) * origin.kz;
  const ground = heightAt(x, z);
  for (const [, dx, y, dz, w, , d, angle] of data.farShapes[id]) {
    if (y > 0) continue;
    const c = Math.cos(angle), s = Math.sin(angle);
    function probe(u, v) {
      const h = heightAt(x + dx + c * u + s * v, z + dz + c * v - s * u);
      if (ground + y > h + .01) assert.fail(id + ' floats ' + (ground + y - h).toFixed(2) + ' m above ground');
      samples++;
    }
    const nx = Math.ceil(w * 2), nz = Math.ceil(d * 2);
    for (const side of [-.5, .5]) {
      for (let i = 0; i <= nx; i++) probe(w * (i / nx - .5), d * side);
      for (let i = 1; i < nz; i++) probe(w * side, d * (i / nz - .5));
    }
  }
}
console.log('[PASS] Skyline ground clearance', fitted.length, 'landmarks,', samples, 'edge samples');
