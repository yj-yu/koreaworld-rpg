// One draw for a vertex coloured GLB, and fewer triangles when it is far away.
// The finish of each part (roughness, metalness, night light) moves into two
// textures a few pixels wide, so parts that differ only in finish share one
// material.
import { PNG } from 'pngjs';

const THIN = .25;
const srgb = v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));

// Extents of the connected piece each triangle belongs to, joined where corners meet.
function pieces(P, I) {
  const at = new Map(), parent = [], root = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  const spot = I.map(v => {
    const k = [0, 1, 2].map(a => Math.round(P[v * 3 + a] * 200)).join();
    if (!at.has(k)) { at.set(k, parent.length); parent.push(parent.length); }
    return at.get(k);
  });
  for (let t = 0; t < I.length; t += 3) for (const k of [1, 2]) parent[root(spot[t + k])] = root(spot[t]);
  const box = new Map();
  I.forEach((v, i) => {
    const r = root(spot[i]);
    if (!box.has(r)) box.set(r, [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
    const b = box.get(r);
    for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], P[v * 3 + a]); b[a + 3] = Math.max(b[a + 3], P[v * 3 + a]); }
  });
  return t => box.get(root(spot[t * 3]));
}

// Returns false when the document is already one draw.
export function oneDraw(doc) {
  const root = doc.getRoot(), parts = [];
  if (root.listTextures().length) return false;
  for (const node of root.listNodes()) for (const prim of node.getMesh()?.listPrimitives() || []) parts.push([node, prim]);
  if (!parts.length) return false;
  const finishes = [...new Set(parts.map(([, p]) => p.getMaterial()))], n = finishes.length;
  for (const m of finishes) {
    if (m.getAlphaMode() !== 'OPAQUE' || m.getBaseColorFactor().some(v => v !== 1)) throw new Error(m.getName() + ': needs its own draw');
  }
  if (new Set(finishes.map(m => m.getDoubleSided())).size > 1) throw new Error('Parts differ in the sides they show');

  const pos = [], nor = [], col = [], uv = [], index = [], e = [];
  for (const [node, prim] of parts) {
    const m = node.getWorldMatrix(), k = finishes.indexOf(prim.getMaterial()), base = pos.length / 3;
    const [p, q, c] = ['POSITION', 'NORMAL', 'COLOR_0'].map(s => prim.getAttribute(s));
    if (!p || !q || !c || prim.listAttributes().length !== 3) throw new Error(node.getName() + ': expected position, normal and colour only');
    // Normals need the inverse of the scale; no part is sheared.
    const s = [0, 4, 8].map(i => m[i] ** 2 + m[i + 1] ** 2 + m[i + 2] ** 2);
    if (m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]) <= 0) throw new Error(node.getName() + ': mirrored');
    for (let i = 0; i < p.getCount(); i++) {
      const [x, y, z] = p.getElement(i, e);
      for (let a = 0; a < 3; a++) pos.push(m[a] * x + m[4 + a] * y + m[8 + a] * z + m[12 + a]);
      const [nx, ny, nz] = q.getElement(i, e).map((v, a) => v / s[a]);
      const w = [0, 1, 2].map(a => m[a] * nx + m[4 + a] * ny + m[8 + a] * nz), l = Math.hypot(...w) || 1;
      nor.push(w[0] / l, w[1] / l, w[2] / l);
      col.push(...c.getElement(i, e).slice(0, 3));
      uv.push((k + .5) / n, .5);
    }
    const I = prim.getIndices();
    for (let i = 0; i < (I ? I.getCount() : p.getCount()); i++) index.push(base + (I ? I.getScalar(i) : i));
  }

  const image = pixel => {
    const png = new PNG({ width: n, height: 1 });
    finishes.forEach((m, i) => png.data.set([...pixel(m), 255], i * 4));
    return new Uint8Array(PNG.sync.write(png));
  };
  const finish = doc.createTexture('Finish').setMimeType('image/png')
    .setImage(image(m => [255, Math.round(m.getRoughnessFactor() * 255), Math.round(m.getMetallicFactor() * 255)]));
  const light = doc.createTexture('Night light').setMimeType('image/png').setImage(image(m => m.getEmissiveFactor().map(srgb)));
  // The names switch on the glazing highlight and the night lights; the extra keeps shadows on.
  const material = doc.createMaterial('Walls, glazing and night glow').setDoubleSided(finishes[0].getDoubleSided())
    .setRoughnessFactor(1).setMetallicFactor(1).setMetallicRoughnessTexture(finish)
    .setEmissiveFactor([1, 1, 1]).setEmissiveTexture(light).setExtras({ receiveShadow: true });
  for (const info of [material.getMetallicRoughnessTextureInfo(), material.getEmissiveTextureInfo()]) {
    info.setMagFilter(9728).setMinFilter(9728).setWrapS(33071).setWrapT(33071);
  }

  const buffer = root.listBuffers()[0], scene = root.getDefaultScene() || root.listScenes()[0];
  const attribute = (type, data) => doc.createAccessor().setType(type).setArray(new Float32Array(data)).setBuffer(buffer);
  const prim = doc.createPrimitive().setMaterial(material)
    .setAttribute('POSITION', attribute('VEC3', pos)).setAttribute('NORMAL', attribute('VEC3', nor))
    .setAttribute('COLOR_0', attribute('VEC3', col)).setAttribute('TEXCOORD_0', attribute('VEC2', uv))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(index)).setBuffer(buffer));
  for (const node of root.listNodes()) node.dispose();
  for (const old of root.listMeshes()) old.dispose();
  for (const m of finishes) m.dispose();
  scene.addChild(doc.createNode('Model glow').setMesh(doc.createMesh('Model').addPrimitive(prim)));
  return true;
}

// Puts the thinnest pieces last. The node extra `standardCount` tells the game
// where they start: past 420 m, where a 0.25 m rail is less than a pixel wide,
// it stops drawing there. `everyDevice` keeps them on phones close up.
export function detailLast(doc) {
  const [node] = doc.getRoot().listNodes(), [prim] = node.getMesh().listPrimitives();
  const p = prim.getAttribute('POSITION'), m = node.getWorldMatrix(), pos = [], e = [], order = [[], []];
  const index = [...prim.getIndices().getArray()];
  for (let i = 0; i < p.getCount(); i++) {
    p.getElement(i, e);
    for (let a = 0; a < 3; a++) pos.push(m[a] * e[0] + m[4 + a] * e[1] + m[8 + a] * e[2] + m[12 + a]);
  }
  const box = pieces(pos, index);
  for (let t = 0; t < index.length / 3; t++) {
    const b = box(t), size = [b[3] - b[0], b[4] - b[1], b[5] - b[2]].sort((a, z) => a - z);
    order[size[1] < THIN ? 1 : 0].push(index[t * 3], index[t * 3 + 1], index[t * 3 + 2]);
  }
  prim.getIndices().setArray(new Uint32Array(order.flat()));
  node.setExtras(order[0].length && order[1].length ? { standardCount: order[0].length, everyDevice: true } : {});
}
