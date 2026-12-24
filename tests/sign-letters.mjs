// Signs built a slice per frame: few new letters at a time, and the same mesh and letter sheet as when built at once.
import assert from 'node:assert/strict';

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
const { createSignChunkTask, setSignBrands } = await import('../src/signs.js');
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
disposeSignAtlas();
console.log(`[PASS] ${whole.info.signCount} signs with ${whole.n} letters are the same built in slices or at once`);
