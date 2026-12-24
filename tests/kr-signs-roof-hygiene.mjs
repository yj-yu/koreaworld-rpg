import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { getSignAtlas, getSignMaterial, disposeSignAtlas } from '../src/sign-glyphs.js';
import { drawChannelSignCell, planChunkSigns, bakeGlyphSign, countSignVerts, createSignChunkTask, createChannelSign, setSignBrands } from '../src/signs.js';
import makeRooftops from '../public/app-ext/rooftops.js';
setSignBrands({}, JSON.parse(fs.readFileSync(new URL('../public/data/sign-brands.json', import.meta.url))).look);

let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
}

// 1. sign-glyphs.js control-char/non-string safety and disposeSignAtlas()
await test('sign-glyphs guards empty, non-string, and control-char inputs and disposes cleanly', () => {
  disposeSignAtlas();
  const a1 = getSignAtlas();
  const c0 = a1.count;
  assert.equal(a1.glyph(null), 0);
  assert.equal(a1.glyph(undefined), 0);
  assert.equal(a1.glyph(''), 0);
  assert.equal(a1.glyph('\n'), 0);
  assert.equal(a1.glyph('\u0007'), 0);
  assert.equal(a1.glyph(123), 0);
  assert.equal(a1.count, c0, 'invalid glyphs must not allocate atlas slots');

  const s1 = a1.glyph('카');
  const s2 = a1.glyph('페');
  assert.ok(s1 > 0 && s2 > s1);
  const mat1 = getSignMaterial();
  assert.ok(mat1);

  disposeSignAtlas();
  disposeSignAtlas(); // idempotent
  const a2 = getSignAtlas();
  assert.notEqual(a2, a1, 'disposeSignAtlas must reset singleton');
  disposeSignAtlas();
});

// 2. signs.js text sanitization, zero-length/empty guards, and createChannelSign NaN guards
await test('signs.js sanitizes control chars and guards empty names, zero edges, and NaN dims', () => {
  const filled = [];
  const fakeCtx = {
    clearRect() {},
    fillRect() {},
    fillText(txt) { filled.push(txt); },
    measureText: t => ({ width: t.length * 24 }),
    save() {},
    translate() {},
    scale() {},
    restore() {},
  };
  drawChannelSignCell(fakeCtx, 0, 0, { text: '  서울\n\t카페\u0007 ', aspect: NaN, style: 'bar' });
  assert.equal(filled[0], '서울카페');

  // planChunkSigns ignores control-only names and NaN shop coords
  const pip = (x, z, pts) => x >= pts[0] && x <= pts[2] && z >= pts[1] && z <= pts[5];
  const bld = { pts: [0, 0, 12, 0, 12, 12, 0, 12], x0: 0, x1: 12, z0: 0, z1: 12, top: 15, k: 3 };
  const items = planChunkSigns(
    [
      [NaN, 5, 0, 0, '깨진상가'],
      [6, 13, 0, 0, '  \n\t  '],
      [6, 13, 0, 0, '부산\n국밥'],
    ],
    { blds: [bld], pip, heightAt: () => 0 },
  );
  assert.ok(items.every(it => it[8] === '부산국밥'));

  // bakeGlyphSign handles empty string without NaN/Infinity vertices
  const atlas = getSignAtlas();
  const face = [0, 0, 0, 4, 3.8, 12, 0, 1, 1, 0, 10, bld, 1, null, null, null];
  const fakeBuf = {
    v: 0, i: 0,
    pos: new Float32Array(300), norm: new Float32Array(300),
    uv: new Float32Array(200), col: new Float32Array(300),
    em: new Float32Array(100), idx: new Uint16Array(300),
  };
  bakeGlyphSign(fakeBuf, [face, 5, 1.5, 0.76, 3.0, 3.76, 1, 0, '', 1], atlas);
  bakeGlyphSign(fakeBuf, [face, 5, 0.3, 1.2, 4.5, 5.7, 5, 0, '', 1], atlas);
  for (let k = 0; k < fakeBuf.v * 3; k++) {
    assert.ok(Number.isFinite(fakeBuf.pos[k]), `pos[${k}] must stay finite`);
  }

  // createChannelSign with NaN dims does not produce NaN vertices
  const origDoc = globalThis.document;
  globalThis.document = {
    createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx }),
  };
  try {
    const m = createChannelSign({ text: '제주\t감귤', width: NaN, height: NaN, depth: NaN, em: NaN });
    const pos = m.geometry.attributes.position.array;
    for (let k = 0; k < pos.length; k++) assert.ok(Number.isFinite(pos[k]));
    assert.ok(Number.isFinite(m.material.emissiveIntensity));
    m.geometry.dispose();
    m.material.map?.dispose();
    m.material.dispose();
  } finally {
    globalThis.document = origDoc;
  }

  // createSignChunkTask dispose is idempotent
  const task = createSignChunkTask([[6, 13, 0, 0, '강릉커피']], () => 0, 0.08, { blds: [bld], pip });
  assert.ok(task);
  task.dispose();
  task.dispose();
  assert.equal(task.done, true);
  disposeSignAtlas();
});

await test('a shop coordinate inside one building takes precedence over a neighbouring facade facing the same way', () => {
  const bld = z => ({ pts: [0, z, 9, z, 9, z + 8, 0, z + 8], x0: 0, x1: 9, z0: z, z1: z + 8, top: 15, k: 3 });
  const a = bld(0), b = bld(9);
  const pip = (x, z, p) => x >= p[0] && x <= p[2] && z >= p[1] && z <= p[5];
  const ctx = { shop: null, blds: [a, b], pip, heightAt: () => 0 };
  for (const [z, expected] of [[7.8, a], [8.8, b], [9.2, b]]) {
    const [sign] = planChunkSigns([[4.5, z, -314, 0, '카페']], ctx);
    assert.equal(sign[0][11], expected);
  }
});

await test('placed shop signs key at most ten ground-floor bays without changing sign placement', () => {
  const wall = (length, bays) => {
    const b = { pts: [0, 0, length, 0, length, 10, 0, 10], x0: 0, x1: length, z0: 0, z1: 10, top: 15, k: 3 };
    const shop = new THREE.BufferGeometry();
    // A skipped narrow quad before the real one catches offsets into a filtered face list.
    const faces = [1, length].flatMap(w => [0, 0, 10, w, 0, 10, w, 4.2, 10, 0, 4.2, 10]);
    shop.setAttribute('position', new THREE.Float32BufferAttribute(faces, 3));
    shop.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 8 }, () => [0, 0, 1]).flat(), 3));
    shop.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 37, 1024, 37 + bays, 1024, 37 + bays, 1025, 37, 1025], 2));
    shop.setAttribute('color', new THREE.Float32BufferAttribute(new Array(24).fill(.5), 3));
    return { blds: [b], shop, pip: (x, z) => x >= 0 && x <= length && z >= 0 && z <= 10, heightAt: () => 0 };
  };
  const ctx = wall(47.4, 11), seen = [];
  const shops = [
    [0, '동네커피'], [0, '서울갈비'], [1, '편의점'], [3, '도서관'], [4, '미용실'],
    [1, '봄꽃집'], [1, '의류'], [2, '병원'], [4, '세탁소'], [5, '세무사무소'], [0, '카페'],
  ].map(([cat, name], i) => [i === 9 ? 39.2 : (i + .5) * 47.4 / 11, 11, 0, cat, name]);
  const plain = planChunkSigns(shops, ctx);
  const actual = planChunkSigns(shops, { ...ctx, rooms: a => seen.push(a) });
  assert.deepEqual(actual.map(s => s.slice(1)), plain.map(s => s.slice(1)));
  assert.equal(actual[0][0][18], 4);
  assert.equal(seen.length, 1);
  const [packed] = seen;
  assert.ok(packed instanceof Float32Array && packed.length === ctx.shop.attributes.color.array.length);
  assert.ok(packed.slice(0, 12).every(x => x === 0));
  assert.ok(ctx.shop.attributes.color.array.every(x => x === .5), 'the planner must not mutate renderer buffers');
  for (let i = 12; i < 24; i += 3) assert.deepEqual([...packed.slice(i, i + 3)], [-38, 0x54e21, 0xbf876]);
  const other = [[0, '서울식당'], [2, '약국'], [3, '어학원'], [0, '단팥빵'], [0, '골목호프'],
    [1, '패션안경'], [1, '문구잡화'], [0, '왕갈비탕'], [0, '떡볶이'], [1, '떡집']];
  // An optician has room 15 and a stationer the book room 4, not the pharmacy shelves.
  planChunkSigns(other.map(([cat, name], i) => [(i + .5) * 4.5, 11, 0, cat, name]),
    { ...wall(45, 10), rooms: a => seen.push(a) });
  assert.equal(seen.length, 2);
  for (let i = 12; i < 24; i += 3) assert.deepEqual([...seen[1].slice(i, i + 3)], [-38, 0xdcba9, 0xc994f]);

  // Use the final snapped centre, not the POI. On a single narrow wall the
  // second sign goes upstairs, and on a wider one it moves to the next bay.
  const pair = [[1.95, 11, 0, 0, '카페'], [1.95, 11, 0, 2, '병원']];
  for (const [size, count, bits] of [[4.5, 1, 1], [5.9, 1, 1], [9, 2, 0x81]]) {
    let out;
    const result = planChunkSigns(pair, { ...wall(size, count), rooms: a => { out = a; } });
    assert.equal(result[1][6], size < 5 ? 2 : 1);
    assert.equal(out[13], bits, 'no second floor, competing signs or unsnapped centre leaks into another slot');
  }
  // At x = 2.2 the boundary computed as (edge + .35 + 1.1) - 1.1
  // is short by 4.44e-16 m. A genuine 2 micron shortfall must still snap out.
  for (const [x, x2, bits] of [[2.2, 2.2, 0x81], [2.2, 4.75 - 2e-6, 0x81], [6.8, 4.25 + 2e-6, 0x18]]) {
    let out;
    const [a, b] = planChunkSigns([[x, 11, 0, 0, '카페'], [x2, 11, 0, 2, '병원']],
      { ...wall(9, 2), rooms: a => { out = a; } });
    assert.equal(b[6], 1, 'a full 35 cm gap should keep both signs on the ground floor');
    // The boards then move to the middle of their windows, which can only widen the gap.
    assert.ok(Math.abs(b[1] - a[1]) - a[2] - b[2] > .35 - 1e-12);
    assert.equal(out[13], bits);
  }
  // Convenience stores are open all night (kind 14) and also take the free window under the rest of a wide board. Supermarkets close.
  for (const [rows, bits, bays] of [[[[3.9, 11, 0, 1, '동네편의점24']], 0xee0, [17, 18]], [[[3.9, 11, 0, 1, '동네슈퍼마켓']], 0x30, []],
    [[[3.9, 11, 0, 1, '동네편의점24'], [7.4, 11, 0, 1, '의류']], 0x7ee0, [17, 18]]]) {
    let out, open;
    planChunkSigns(rows, { ...wall(9, 4), rooms: (a, b) => { out = a; open = b; } });
    assert.equal(out[13], bits);
    assert.deepEqual([...open], bays);
  }
  const unused = () => assert.fail('no speculative buffer upload');
  for (const [cat, name] of [[6, '카페빌딩'], [4, '종합서비스'], [4, '헤어라인 클리닉'], [3, '태권도'],
    [2, '발달센터'], [1, '스마트'], [1, '전자마트'], [0, '노래주점'], [0, '스터디카페'],
    [1, '무신사킥스'], [3, '음악학원'], [3, '댄스학원']]) {
    // No picture for this trade: 15 tells the shader that a real shop stands here, so no stair entrance is put in its bay.
    let out;
    const [sign] = planChunkSigns([[2, 11, 0, cat, name]], { ...ctx, rooms: b => { out = b; } });
    assert.deepEqual(out && [...out.slice(12, 15)], sign[6] === 1 ? [-38, 15, 0] : undefined, name);
  }
  planChunkSigns([shops.at(-1)], { ...ctx, rooms: unused });
  planChunkSigns(pair, { ...ctx, shop: null, rooms: unused });
  const { position, normal } = ctx.shop.attributes;
  planChunkSigns(pair, { ...ctx, shop: { pos: position.array, norm: normal.array, get uv() { return unused(); } } });
  const task = createSignChunkTask(pair, () => 0, .08, { ...ctx, rooms: unused });
  task.step(-1);
  task.dispose();
  disposeSignAtlas();
});

// 3. public/app-ext/rooftops.js NaN dt/pos guards and idempotent dispose
await test('rooftops.js guards NaN dt/pos and disposes idempotently without GPU leaks', async () => {
  let subDisposed = 0;
  const noopSub = () => ({ update() {}, dispose() { subDisposed++; } });
  const { createRooftopProps } = makeRooftops({
    THREE,
    assetUrl: p => p,
    pointInPoly: () => true,
    loadGlbGeometries: async () => ({ prop: new THREE.BoxGeometry() }),
    createGuideSigns: noopSub,
    createRoofBillboards: noopSub,
    createAptNumbers: noopSub,
    createBridgeNames: noopSub,
    createTowerNames: noopSub,
    SEOUL_HERO_LANDMARKS: [],
    heroLandmarkExclusion: l => l,
    inHeroLandmarkExclusion: () => false,
    J: {
      'chunks/bake-tiles.json': async () => ({ ok: false }),
      'data/rooftop-props-meta.json': async () => ({ ok: true, json: async () => ({ files: ['prop'], obstacles: {}, cr: [] }) }),
      'data/seoul-streams.json': async () => ({ ok: false }),
      'data/seoul-markets.json': async () => ({ ok: false }),
      'data/seoul-community-props.json': async () => ({ ok: false }),
    },
  });
  const scene = new THREE.Scene();
  const coll = { byChunk: new Map(), propObstacles: null };
  const rt = createRooftopProps({
    scene,
    manifest: { origin: { lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 }, zones: [] },
    heightAt: () => 0,
    streamer: { root: { children: [] }, committedCount: 0, roadSegsAround: () => [] },
    coll,
    isLowSpec: () => false,
  });
  await rt.readyPromise;
  // Two objects can straddle the camera without either being in view.
  const mesh = scene.getObjectByName('prop'), cam = new THREE.PerspectiveCamera(60, 1, .1, 100);
  mesh.count = 2;
  for (const i of [0, 1]) mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(i ? 20 : -20, 0, -5));
  mesh.computeBoundingSphere();
  const view = new THREE.Frustum().setFromProjectionMatrix(cam.projectionMatrix);
  assert.ok(view.intersectsObject(mesh));
  for (const [offset, expected] of [[0, 0], [20, 2], [0, 0]]) {
    mesh.position.x = offset;
    mesh.updateMatrixWorld();
    mesh.onBeforeRender(null, scene, cam);
    assert.equal(mesh.count, expected, 'only cull wholly hidden groups');
    mesh.onAfterRender();
    assert.equal(mesh.count, 2, 'restore the group before the next camera');
  }
  mesh.count = 0;
  // Non-finite position and dt must not throw or poison timers
  rt.update(NaN, { x: NaN, z: 0 }, 'noon');
  rt.update(-1, { x: 0, z: 0 }, 'night');
  rt.update(0.8, { x: 0, z: 0 }, 'sunset');

  rt.dispose();
  rt.dispose(); // idempotent
  assert.equal(subDisposed, 5, 'all 5 rooftop sub-modules must dispose exactly once');
  assert.equal(coll.propObstacles, null);
});

// 4. Banned punctuation check
await test('modified sign and rooftop files contain no banned punctuation', () => {
  for (const file of [
    'src/sign-glyphs.js',
    'src/signs.js',
    'public/app-ext/rooftops.js',
    'tests/kr-signs-roof-hygiene.mjs',
  ]) {
    const txt = fs.readFileSync(file, 'utf8');
    assert.ok(!/[\u2014\u2013\u00b7]/.test(txt), `${file} contains banned punctuation`);
  }
});

console.log(`kr-signs-roof-hygiene: ${passed} tests passed`);
