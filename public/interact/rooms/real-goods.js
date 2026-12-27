// Chairs, a stool and baked goods cut down from NVIDIA SimReady assets (CC BY 4.0, docs/ASSETS.md), made by scripts/bake-room-goods.mjs.
// Their pictures go into free cells of the sheet a room already has: no texture and no draw of their own. Until the files are here,
// or if they never come, the rooms use the shapes they draw themselves.
const TILES = { chair: [0, 0, 2, 1], stool: [2, 0, 1, 1], cake: [3, 0, 1, 1], croissant: [0, 1, 1, 1], bagel: [1, 1, 1, 1], donut: [2, 1, 1, 1] }, TILE = 256;   // as in the bake script
let asked = null, shapes = null, picture = null;

const image = url => new Promise((done, fail) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => done(i); i.onerror = () => fail(Error('goods picture')); i.src = url; });
export function use(parts, img) {
  picture = img; shapes = {};
  for (const [name, g] of Object.entries(parts)) shapes[name] = { p: g.attributes.position.array, n: g.attributes.normal.array, u: g.attributes.uv.array, i: g.index.array };
}
export function loadGoods() {
  const lib = globalThis.__koopLib; if (!lib?.assetUrl || !lib.loadGlbGeometries || typeof Image === 'undefined') return;
  return asked ||= Promise.all([lib.loadGlbGeometries(lib.assetUrl('zones/interior-goods.glb')), image(lib.assetUrl('textures/interior-goods.webp'))]).then(([parts, img]) => use(parts, img)).catch(() => { asked = null; });
}

// The goods of one room. cells: { name: cell on its sheet }. put() answers false when the shape is not here yet.
export function goodsFor(low, cells) {
  const has = shapes, img = picture;   // one room keeps to what was there when it was begun
  return {
    // L: a room kit or a corner of it (room-parts.js local). size: one number or [across, up, along]
    put(L, name, a, y, b, { ry = 0, size = 1, col = '#ffffff', tag = '' } = {}) { if (!has || !cells[name]) return false; L.mesh(has[low ? name + 'Low' : name], a, y, b, { ry, size, col, tag, cell: cells[name] }); return true; },
    paint(at) { if (has) for (const [name, cell] of Object.entries(cells)) { const [x, y, w, h] = TILES[name].map(v => v * TILE); at(...cell, (g, cw, ch) => g.drawImage(img, x, y, w, h, 0, 0, cw, ch)); } },
  };
}
// A bentwood chair: the front looks along +b, the seat top is at h.
export const SEAT = .4846, STOOL = .6368;
export const bentwood = (goods, L, h, col) => goods.put(L, 'chair', 0, 0, 0, { ry: -Math.PI / 2, size: [.94, h / SEAT, .94], col, tag: 'lacquer' });
