// node tests/airport-walk-budget.mjs [--base origin/main]
// Vary only the airport modules. Both runs share Three, craft data and Node.
// This measures attribute storage, potential draws before frustum culling and
// JS walking cost. It does not measure a phone GPU or rasterize canvas text.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { batch } from '../public/airports/geometry.js';
import { decode } from '../public/app-ext/craft-pack.js';

const directory = new URL('../public/airports/', import.meta.url);
const craft = decode(new Uint8Array(gunzipSync(readFileSync(new URL('../craft/airliner.bin', directory)))));
const git = (...args) => execFileSync('git', args, {
  cwd: fileURLToPath(new URL('../../', directory)), encoding: 'utf8'
});

async function modules(ref) {
  const sha = ref && git('rev-parse', '--verify', '--end-of-options', ref + '^{commit}').trim();
  const tag = sha ? '?base=' + sha : '';
  const hook = sha && registerHooks({
    resolve(name, ctx, next) {
      const result = next(name, ctx);
      if (ctx.parentURL?.endsWith(tag) && result.url.startsWith(directory.href))
        return { ...result, url: result.url + tag };
      return result;
    },
    load(url, ctx, next) {
      if (!url.startsWith(directory.href) || !url.endsWith(tag)) return next(url, ctx);
      const file = url.slice(directory.href.length, -tag.length);
      const source = git('show', sha + ':public/airports/' + file);
      return { format: 'module', source, shortCircuit: true };
    }
  });
  try {
    const airport = name => import(directory.href + name + '.js' + tag);
    const { buildAirport } = await airport('render');
    const { airports, point, local } = await airport('layout');
    const { schedule } = await airport('service');
    const { jetX, elbow } = await airport('boarding');
    const { parkedJets } = await airport('stands');
    return { buildAirport, airports, point, local, schedule, jetX, elbow, parkedJets };
  } finally {
    hook?.deregister();
  }
}

const noop = () => {};
function canvas() {
  const gradient = () => ({ addColorStop: noop });
  const context = new Proxy({
    measureText: text => ({ width: text.length * 64 }),
    createLinearGradient: gradient, createRadialGradient: gradient
  }, { get: (source, key) => source[key] ?? noop });
  return { getContext: () => context };
}

// The bent terminal uses nonplanar quads. The diagonal endpoints must
// retain both triangles' contributions, including in mixed/degenerate faces.
function checkBatchNormals() {
  const material = new T.MeshStandardMaterial();
  const surface = batch(T, new T.Group(), material);
  const p = [913.125, 4.43, -123.1], q = [914.2, 6, -124], r = [914.1, 4, -125.52];
  surface.quad(p, q, r, [911.3, 4, -126.31], 0xffffff);
  surface.quad(r, q, p, p, 0xffffff);
  surface.quad(q, q, q, q, 0xffffff);
  // Rotated walls, reversed winding, a collapsed wall and a sloping sill.
  const a = [14.2, .12, -3.17], b = [19.23, .12, -1.2];
  const c = [19.23, 3.45, -1.2], d = [14.2, 3.45, -3.17];
  surface.quad(a, b, c, d, 0xffffff);
  surface.quad(b, a, d, c, 0xffffff);
  surface.quad(a, b, b, a, 0xffffff);
  surface.quad(a, b, c, [14.2, 3.46, -3.17], 0xffffff);
  // A folded horizontal quad has opposite triangle normals.
  surface.quad([0,1,0], [0,1,1], [1,1,0], [1,1,1], 0xffffff);
  surface.quad([0,1,0], [0,1,0], [1,1,0], [1,1,1], 0xffffff);
  const { geometry } = surface.finish();
  const actual = geometry.attributes.normal.array.slice();
  geometry.computeVertexNormals();
  assert.deepEqual(actual, geometry.attributes.normal.array, 'match Three across shared diagonals');
  geometry.dispose();
  material.dispose();
}

// Check the three material paths independently of the terminal layout.
function checkBatchAttributes() {
  const map = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  for (const material of [new T.MeshStandardMaterial({ map }), new T.MeshStandardMaterial(), new T.MeshBasicMaterial()]) {
    const surface = batch(T, new T.Group(), material, true);
    surface.quad([0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 0], 0xffffff, 3, 2);
    const { geometry } = surface.finish();
    const { position, color, uv, normal } = geometry.attributes;
    assert.equal(surface.count, 0, 'a completed terminal batch releases its scratch positions');
    assert.equal(position.count, 4);
    assert.equal(color.count, 4);
    assert.equal(geometry.index.count, 6);
    if (material.map) assert.deepEqual([...uv.array], [0, 0, 3, 0, 3, 2, 0, 2]);
    else assert.equal(uv, undefined, 'untextured panels need no UV buffer');
    if (material.isMeshBasicMaterial) assert.equal(normal, undefined, 'unlit signs need no normal buffer');
    else assert.deepEqual([...normal.array], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]);
    // Reusing the builder must not prepend colours or UVs from the last surface.
    surface.quad([1, 0, 0], [1, 0, 1], [2, 0, 1], [2, 0, 0], 0xff0000, 5, 4);
    const second = surface.finish().geometry;
    assert.equal(second.attributes.position.count, 4);
    assert.deepEqual([...second.attributes.color.array.slice(0, 3)], [1, 0, 0]);
    if (material.map) assert.deepEqual([...second.attributes.uv.array], [0, 0, 5, 0, 5, 4, 0, 4]);
    assert.deepEqual([...color.array.slice(0, 3)], [1, 1, 1], 'first mesh owns its finished buffers');
    second.dispose();
    geometry.dispose();
    material.dispose();
  }
  // The last apron rectangle can be the first face on a new page.
  const pavement = new T.MeshStandardMaterial({ map });
  const apron = batch(T, new T.Group(), pavement, true);
  for (let i = 0; i <= 512; i++)
    apron.quad([i,0,0], [i,0,1], [i+1,0,1], [i+1,0,0], 0xffffff, i+.5, i/4);
  const geometry = apron.finish().geometry;
  assert.deepEqual([...geometry.attributes.uv.array.slice(-16)],
    [0,0,511.5,0,511.5,127.75,0,127.75, 0,0,512.5,0,512.5,128,0,128]);
  geometry.dispose();
  pavement.dispose();
  map.dispose();
}

// Preserve quad winding and per-face colours across the WebGL restart limit.
function checkBatchIndices() {
  const material = new T.MeshBasicMaterial({ vertexColors: true });
  const surface = batch(T, new T.Group(), material);
  const points = [[0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 0]];
  const tint = new T.Color(0xff0000);
  surface.quad(...points, tint);
  surface.quad(...points, tint.set(0x00ff00));
  // The renderer reuses its corner arrays. Each page must keep its own
  // coordinates even if the last page is only partly filled.
  for (let i = 2; i < 16383; i++) {
    points[0][0] = i + .125;
    surface.quad(...points, 0x0000ff);
  }
  const small = surface.finish().geometry;
  const position = small.attributes.position;
  assert.equal(position.count, 16383 * 4);
  for (let i = 2; i < 16383; i++) assert.equal(position.getX(i * 4), i + .125);
  assert.ok(small.index.array instanceof Uint16Array);
  assert.deepEqual([...small.index.array.slice(-6)], [65528, 65529, 65530, 65528, 65530, 65531]);
  const rgb = small.attributes.color.array;
  for (const [face, channel] of [[0, 0], [1, 1], [2, 2], [16382, 2]]) {
    for (let i = 0; i < 12; i++) assert.equal(rgb[12 * face + i], Number(i % 3 === channel));
  }
  small.dispose();
  points[0][0] = 0;
  surface.quad(...points, 0xffffff);
  const large = surface.finish().geometry;
  assert.equal(large.attributes.position.getX(65532), 0);
  assert.equal(position.getX(65528), 16382.125);
  assert.ok(large.index.array instanceof Uint32Array, '0xffff is reserved for primitive restart');
  assert.deepEqual([...large.index.array.slice(-6)], [65532, 65533, 65534, 65532, 65534, 65535]);
  large.dispose();
  material.dispose();
}

function geometryBytes(root) {
  const buffers = new Set();
  root.traverse(object => {
    const mesh = object.geometry;
    if (!mesh) return;
    const attrs = [...Object.values(mesh.attributes), mesh.index, object.instanceMatrix, object.instanceColor];
    for (const attr of attrs) if (attr) buffers.add(attr.array.buffer);
  });
  return [...buffers].reduce((sum, buffer) => sum + buffer.byteLength, 0);
}

function draws(root) {
  let n = 0;
  root.traverseVisible(object => {
    if (!object.geometry || !object.geometry.drawRange.count || object.count === 0) return;
    if (Array.isArray(object.material)) {
      for (const group of object.geometry.groups) if (object.material[group.materialIndex].visible) n++;
    } else if (object.material.visible) n++;
  });
  return n;
}

function fixture(api, field, t = field.terminals[0]) {
  const start = api.schedule(field, t, 1800000000000).start + 10;
  const scene = new T.Scene();
  const coll = { addExtra: noop, removeExtra: noop };
  let frame = 0;
  const clock = { now: () => (start + frame / 30) * 1000 };
  const model = api.buildAirport(T, scene, coll, field, clock);
  model.fill(T, craft, api.parkedJets);
  const gate = model.boarding;
  const [x, z] = api.point(t, t.door, 24);
  const p = new T.Vector3(x, field.y, z);
  const st = { mode: 'walk', onGround: true, pos: p, camYaw: t.ry, car: { pos: new T.Vector3() } };
  let notify = noop;
  function step(dx, dz) {
    const ox = p.x, oz = p.z;
    p.x += t.u * dx - t.v * dz;
    p.z += t.v * dx + t.u * dz;
    frame++;
    p.y = gate.walk(p, ox, oz, st, notify, 1 / 30);
    gate.update(p);
  }
  function leg(dx, dz, frames) {
    for (let i = 0; i < frames; i++) step(dx / frames, dz / frames);
  }
  // Visit the aisle-seat kiosk and the right-hand end of the bag belt.
  // Use identical input on older versions where both stops are inert.
  function checkIn() {
    leg(2.35, 0, 12);
    leg(0, 0, 30);
    leg(7.14 - 2.35, 0, 24);
    leg(0, -3.75, 20);
    leg(0, 0, 30);
    leg(0, 3.75, 20);
    leg(-7.14, 0, 36);
  }
  // The same 30 Hz input crosses the stop line, waits at security, walks
  // down the jet bridge and turns into the cabin at its elbow.
  function walk(detour, measure = false) {
    gate.clear();
    frame = 0;
    p.set(x, field.y, z);
    leg(0, -6.8, 34);
    if (detour) checkIn();
    leg(0, -6, 30);
    for (let i = 0; i < 75; i++) step(0, 0);
    const hall = measure && draws(model.root);
    const dz = api.elbow - api.local(t, p.x, p.z)[1];
    for (let i = 0; i < 400; i++) step(0, dz / 400);
    for (let i = 0; i < 50; i++) step(api.jetX / 50, 0);
    for (let i = 0; i < 25; i++) step(0, -.2);
    assert.ok(gate.cabin(st), field.code + ' reached cabin');
    if (measure) return { bytes: geometryBytes(model.root), hall, cabin: draws(model.root) };
    return frame;
  }
  function verifyPass() {
    const messages = [];
    notify = message => messages.push(message);
    const costs = walk(true, true);
    const label = messages.map(text => text.match(/\b(\d+C)석/)?.[1]).find(Boolean);
    const tags = messages.filter(text => text.startsWith('수하물표 '));
    assert.ok(label, field.code + ' did not issue an aisle seat');
    assert.equal(tags.length, 1, field.code + ' bag drop count');
    frame = Math.ceil((gate.booking.at - start) * 30);
    step(0, 0);
    assert.equal(st.airRide.seats.mine.label, label);
    assert.ok(st.airTrip.tag && tags[0].includes(st.airTrip.tag));
    return costs;
  }
  function dispose() {
    model.dispose();
    assert.equal(scene.children.length, 0);
    assert.equal(coll.airport, undefined);
  }
  return { walk, verifyPass, dispose };
}

function benchmark(versions) {
  const deltas = [];
  for (const field of versions[0].airports) {
    if (['ICN', 'GMP'].includes(field.code)) continue;
    for (const terminal of field.terminals) {
      const [current, base] = versions.map(api => {
        const airport = api.airports.find(a => a.code === field.code);
        const match = airport.terminals.find(t => t.label === terminal.label);
        assert.ok(match, field.code + ' missing ' + terminal.label);
        const f = fixture(api, airport, match);
        try {
          const direct = f.walk(false, true);
          const checked = api === versions[0] ? f.verifyPass() : f.walk(true, true);
          assert.deepEqual(checked, direct, field.code + ' detour changed render costs');
          return checked;
        } finally { f.dispose(); }
      });
      assert.ok(current.bytes > 0 && current.hall > 0 && current.cabin > 0);
      deltas.push({ field: field.code, terminal: terminal.label, ...current, ...(base && {
        deltaBytes: current.bytes - base.bytes,
        deltaHall: current.hall - base.hall,
        deltaCabin: current.cabin - base.cabin
      }) });
    }
  }
  console.table(deltas);
  assert.equal(deltas.length, 14);
  assert.equal(new Set(deltas.map(row => row.field)).size, 13);
  // Alternate runs to reduce warmup and host load bias. Report durations
  // rather than enforcing a machine-dependent timing threshold in CI.
  const runs = [false, true].flatMap(detour => versions.map((api, i) => ({
    label: (i ? 'baseline' : 'working tree') + (detour ? ' check-in + bag' : ' direct'),
    detour,
    ...fixture(api, api.airports.find(a => a.code === 'RSU')), samples: []
  })));
  for (let batch = 0; batch < 40; batch++) {
    for (const run of runs.reverse()) {
      let frames = 0;
      const start = performance.now();
      for (let trial = 0; trial < 4; trial++) frames += run.walk(run.detour);
      const us = (performance.now() - start) * 1000 / frames;
      if (batch >= 10) run.samples.push(us);
    }
  }
  for (const { label, samples, dispose } of runs) {
    dispose();
    samples.sort((a, b) => a - b);
    console.log(label, 'RSU microseconds per step across batches, median', samples[15].toFixed(2),
      'p95', samples[28].toFixed(2));
  }
  for (const row of deltas) if ('deltaBytes' in row) {
    assert.ok(row.deltaHall <= 0 && row.deltaCabin <= 0, row.field + ' extra draw submissions');
    assert.ok(row.deltaBytes <= 0, row.field + ' extra geometry storage');
  }
}

const versions = [await modules()];
if (process.argv[2] === '--base') versions.push(await modules(process.argv[3] || 'HEAD'));
const saved = globalThis.document;
try {
  globalThis.document = { createElement: canvas };
  checkBatchAttributes();
  checkBatchNormals();
  checkBatchIndices();
  benchmark(versions);
} finally {
  if (saved === undefined) delete globalThis.document;
  else globalThis.document = saved;
}
