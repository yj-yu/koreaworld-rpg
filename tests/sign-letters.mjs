// Signs built a slice per frame: few new letters at a time, and the same mesh and letter sheet as when built at once.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// Each letter leaves its own mark, so a letter in the wrong cell shows.
const code = t => [...t].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 7);
let most = 0, measured = 0;
globalThis.Path2D = class { constructor(d) { this.d = d; } };
globalThis.OffscreenCanvas = class {
  getContext() {
    let marks = [], at = 0;
    return {
      save() {}, restore() {}, beginPath() {}, clip() {}, rect() {},
      translate(x) { at = x; }, clearRect() { marks = []; },
      fill(p) { marks.push([at, code(p.d)]); }, fillText(t, x) { marks.push([x - 32, code(t)]); },
      measureText(t) { measured++; return { width: 20 + code(t) % 40 }; },
      getImageData(x, y, w, h) {
        most = Math.max(most, marks.length);
        const data = new Uint8ClampedArray(w * h * 4);
        for (const [x0, v] of marks) for (let i = 0; i < 64; i++) data[((i * w) + x0 + i) * 4 + 3] = v % 255 + 1;
        return { data };
      },
    };
  }
};
const { createSignChunkTask, setSignBrands, setSignFaces } = await import('../src/signs.js');
const { getSignAtlas, disposeSignAtlas } = await import('../src/sign-glyphs.js');
setSignBrands({ '별빛상회': ['#ffffff', '#123456', { t: [['STAR', '#ff0000'], ['빛', '#00ff00']], g: [['M8 8H40V40H8Z', '#0000ff']] }] });

const pip = (x, z, p) => x >= p[0] && x <= p[2] && z >= p[1] && z <= p[5];
const blds = [], shops = [];
for (let i = 0; i < 40; i++) {
  const x = i % 8 * 16, z = (i >> 3) * 30;
  blds.push({ x0: x, x1: x + 13, z0: z, z1: z + 12, k: 3, top: 22, fl: 6, pts: [x, z, x + 13, z, x + 13, z + 12, x, z + 12] });
  for (let j = 0; j < 4; j++) {
    const n = i * 4 + j, name = n % 9 ? String.fromCharCode(...[0, 1, 2, 3].map(k => 0xac00 + (n * 37 + k * 211) % 900)) + (n % 5 ? '' : '약국') : '별빛상회';
    shops.push([x + 1.5 + j * 3, z + 1, j & 1 ? 314 : 0, n % 5 ? n % 6 : 2, name]);
  }
}
function build(deadline) {
  disposeSignAtlas();
  const task = createSignChunkTask(shops, () => 0, .08, { blds, pip });
  let mesh, worst = 0;
  for (let i = 0; !task.done; i++) {
    assert.ok(i < 5000, 'every call must get further');
    const before = measured;
    mesh = task.step(deadline, 3);
    worst = Math.max(worst, measured - before);
  }
  const atlas = getSignAtlas(), { attributes, index } = mesh.geometry;
  return { worst, n: atlas.count, sheet: atlas.texture.image.data, info: mesh.userData, index: index.array, arrays: Object.values(attributes).map(a => a.array) };
}
const whole = build(Infinity);
most = 0;
const sliced = build(0); // out of time from the start: the least each call may do
assert.ok(whole.n > 200 && whole.info.signCount > 100);
assert.ok(sliced.worst <= 1 && most <= 8, `one call measured ${sliced.worst} letters and painted ${most}`);
for (const k of ['n', 'sheet', 'info', 'index', 'arrays']) assert.deepEqual(sliced[k], whole[k], k);

// Two pairs of shop windows alternate between distant cells. Drawing
// groups the pairs, but a window must still follow its own tenant's hours.
{
  const hosts = [6, 0, 7, 1].map(i => blds[i]);
  const pins = hosts.map(({ x0, z1 }, i) => [x0 + 6.5, z1 - 1, 0, 0, '가나다라'[i]]);
  const shop = {
    pos: hosts.flatMap(({ x0, x1, z1 }) => [x0, 0, z1, x1, 0, z1, x1, 4.2, z1, x0, 4.2, z1]),
    norm: hosts.flatMap(() => [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
    uv: hosts.flatMap(() => [0, 0, 1, 0, 1, 1, 0, 1]),
  };
  let occupants;
  const task = createSignChunkTask(pins, () => 0, .08, {
    blds: hosts, shop, pip, trackRooms: true, rooms(colors, open, links) { occupants = links; },
  });
  const { signNames, signInfo } = task.step(Infinity).userData;
  assert.equal(signNames.length, pins.length);
  assert.notDeepEqual(signNames, pins.map(p => p[4]), 'the mesh must actually reorder the shop fronts');
  assert.equal(occupants.length, pins.length * 2);
  for (let i = 0; i < occupants.length; i += 2) {
    const pin = pins[occupants[i] / 16], info = signInfo[occupants[i + 1]];
    assert.equal(info[3], pin[4], 'the window belongs to its original tenant');
    assert.equal(info.pinX, pin[0]);
  }
}

// Names whose letters are all in a face take that face, brands and other names keep the plain one, and the lowest quality has only the plain one.
const drawn = names => {
  disposeSignAtlas();
  const fonts = [], proto = globalThis.OffscreenCanvas.prototype, own = proto.getContext;
  proto.getContext = function () { const g = own(); return Object.assign(g, { measureText: t => (fonts.push([g.font.match(/sg\d+/)?.[0] || '', t]), { width: 40 }) }); };
  const task = createSignChunkTask(names.map((n, i) => [1.5 + i * 3, 1, 0, 0, n]), () => 0, .08, { blds: blds.slice(0, 1), pip });
  while (!task.done) task.step(Infinity);
  proto.getContext = own;
  return fonts;
};
const brand = { '별빛상회': ['#ffffff', '#123456'] }, faces = { sets: ['가나다라', '별빛상회나무'], rules: [['나무', '2'], ['', '1']] };
setSignBrands(brand, { rooms: [], faces });
assert.deepEqual(drawn(['가나다', '나무']), [['sg1', '가'], ['sg1', '나'], ['sg1', '다'], ['sg2', '나'], ['sg2', '무']]);
assert.ok(drawn(['가나마', '별빛상회']).every(f => f[0] === ''));
// A plain letter that the bold gothic (face 9) holds is the same cell as the gothic one.
setSignBrands(brand, { rooms: [], faces: { ...faces, sets: [...faces.sets, '', '', '', '', '', '', '별빛'] } });
assert.deepEqual(drawn(['별빛상회']), [['sg9', '별'], ['sg9', '빛'], ['', '상'], ['', '회']]);
assert.equal(getSignAtlas().glyph('별'), getSignAtlas().glyph('\t별'));
setSignBrands(brand, { rooms: [], faces });
setSignFaces(false);
assert.ok(drawn(['가나다', '나무']).every(f => f[0] === ''));
const look = JSON.parse(readFileSync(new URL('../public/data/sign-brands.json', import.meta.url))).look.faces;
assert.equal(look.files.length, look.sets.length);
assert.ok(look.files[6] === 'icons' && !look.sets[6], 'face 7 holds the pictures of the trades');
assert.ok(look.sets[8].length > 1000, 'face 9 takes the names no other face can write');
for (const f of look.files) assert.ok(existsSync(new URL(`../public/data/sign-fonts/${f}.woff2`, import.meta.url)), f);
for (const [r, picks] of look.rules) assert.ok(RegExp(r) && [...picks].every(p => look.sets[parseInt(p, 36) - 1]), r);
assert.equal(look.rules.at(-1)[0], '', 'the last rule takes every name');
// Each letter of a face costs 4 KB. Once the sheet holds FACE_ROOM letters a name takes a face only if all its letters are there already.
const pool = '가개거고구그기나내너노누느다대더도두드라래러로루르마매머모무므바배버보부브사새서소수스아애어오우으자재저조주즈차채처초추츠카커코쿠크타태터토투트파퍼포푸프하해허호후흐'.split('');
setSignBrands({}, { rooms: [], faces: { sets: Array(6).fill(pool.join('')), rules: [['', '123456']] } });
setSignFaces(true);
drawn(['가나다라']);
const sheet = getSignAtlas();
for (let i = 0; sheet.count < 1500; i++) sheet.glyph(String.fromCharCode(0xac00 + i));
const full = sheet.count;
assert.ok(createSignChunkTask([[1.5, 1, 0, 0, '가나다라'], [4.5, 1, 0, 0, '호후흐허']], () => 0, .08, { blds: blds.slice(0, 1), pip }).step(Infinity));
assert.ok(getSignAtlas().count - full <= 4, 'a full sheet gets plain letters only');
disposeSignAtlas();
console.log(`[PASS] ${whole.info.signCount} signs with ${whole.n} letters are the same built in slices or at once`);
