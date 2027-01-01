#!/usr/bin/env node
// KAIST main campus (Daejeon) from the building code of yj-yu/kaist-rpg.
//
//   git clone https://github.com/yj-yu/kaist-rpg ../kaist-rpg
//   node scripts/gen-kaist-campus.mjs ../kaist-rpg
//   node scripts/regional-landmarks/register-reusable.mjs scripts/regional-landmarks/reusable/kaist-campus.json
//
// Runs the original facade scripts without a browser, one building at a time, and writes one GLB
// for the whole campus: a node for each building, all with the same material and pictures, so that
// public/app-ext/campus-draw.js can draw them together. The thin parts of a building (window
// recesses, bars, ledges) stand at the end of its index list and are drawn only from nearby.
// A third of the rooms light up at night. Lettering is left out.
//
// Buildings without a name in the survey (sheds, plant rooms, annexes) stand in the same file and only hide the map block below
// them: `annex` keeps them off the map pins and labels. Eight public lobbies get an open doorway and a bare shell here. What
// stands in them is written by scripts/gen-kaist-rooms.mjs.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization, KHRTextureTransform } from '@gltf-transform/extensions';
import { MeshoptEncoder } from 'meshoptimizer';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(process.argv[2] || '../kaist-rpg');
const HEROES = path.join(ROOT, 'public/models/heroes');
const SKIRT = 1.5;             // metres of plinth below the lowest ground at the walls
export const TILE = {                // metres covered by one repeat of the shared textures
  brick: [2.04, 1.44], stone: [4.6, 2.64], panel: [4.8, 2.4],
};
const FINISH = { brick: 0, stone: 128, panel: 255 };   // second value of TEXCOORD_1: which colour channel of the wall picture
const UV_SPAN = 64;           // wall picture repeats that 16 bits cover
const THIN = .16;             // metres: parts this narrow are under a pixel from about 150 m

// ---------- the original campus code ----------
function loadCampus() {
  const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');
  const pen = new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 10 }) : () => {}, set: () => true });
  const win = {
    console, URL, URLSearchParams, performance,
    location: { search: '', href: 'file:///' }, navigator: { userAgent: '' },
    addEventListener() {}, innerWidth: 1200, innerHeight: 800,
    document: { baseURI: 'file:///', addEventListener() {}, createElement: () => ({ getContext: () => pen, style: {} }) },
  };
  win.window = win.self = win.globalThis = win;
  vm.createContext(win);
  const index = read('index.html');
  const order = [...index.matchAll(/<script[^>]*src="([^"?]+)/g)].map(m => m[1]);
  const wanted = /^(three\.min|campus-water|campus-road-data|campus-grades|realism-(east|north|west|annex)|facade-observations|street-elevations|campus-realism)\.js$/;
  for (const f of order.filter(f => wanted.test(f))) vm.runInContext(read(f), win, { filename: f });
  return { win, data: JSON.parse(read('campus.json')) };
}

// ---------- shared textures ----------
async function writeTextures() {
  const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  const specs = {
    brick: { tile: [.255, .09], joint: [.011, .009], depth: .42, vary: .16, bond: true },
    stone: { tile: [1.15, .66], joint: [.012, .012], depth: .30, vary: .045 },
    panel: { tile: [2.4, 1.2], joint: [.016, .016], depth: .40, vary: .035 },
  };
  const S = 512, all = Buffer.alloc(S * S * 3);
  for (const [name, s] of Object.entries(specs)) {
    const px = Buffer.alloc(S * S), [W, H] = TILE[name];
    const cols = Math.round(W / s.tile[0]), rows = Math.round(H / s.tile[1]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const v = y / S * rows, r = Math.floor(v), u = x / S * cols + (s.bond ? .5 * (r % 2) : 0), c = Math.floor(u) % cols;
      const du = Math.min(u % 1, 1 - u % 1) * s.tile[0], dv = Math.min(v % 1, 1 - v % 1) * s.tile[1];
      let k = 1 - s.vary * hash(c, r) - .035 * hash(x, y);
      if (du < s.joint[0] / 2 || dv < s.joint[1] / 2) k *= 1 - s.depth;
      px[y * S + x] = Math.round(255 * k);
    }
    // One white texel block at the origin: plain faces sample it with a constant UV.
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) px[y * S + x] = 255;
    const channel = Object.keys(specs).indexOf(name);
    for (let i = 0; i < px.length; i++) all[i * 3 + channel] = px[i];
  }
  // Brick, stone and panel are grey, so they share one picture as its red, green and blue.
  await sharp(all, { raw: { width: S, height: S, channels: 3 } }).jpeg({ quality: 88, chromaSubsampling: '4:4:4' }).toFile(path.join(HEROES, 'tex/campus-walls.jpg'));
  // Four texels: wall, wall, dark room, lit room.
  const strip = (name, px) => sharp(Buffer.from(px), { raw: { width: 4, height: 1, channels: 3 } }).png().toFile(path.join(HEROES, `tex/${name}.png`));
  await strip('campus-rooms', [0, 0, 0, 0, 0, 0, 0, 0, 0, 255, 214, 150]);
  await strip('campus-gloss', [0, 219, 0, 0, 219, 0, 0, 56, 89, 0, 56, 89]);   // green roughness, blue metalness
}

// ---------- one building ----------
const KIND = k => k === 1 ? 'brick' : k === 2 ? 'stone' : k === 3 ? 'panel' : k >= 4 && k < 4.5 ? 'glass' : 'plain';

// A third of the rooms, the same share as the source.
export const lit = c => {
  const s = Math.sin(Math.floor(c[0] / 3.2) * 12.9898 + Math.floor(c[1] / 3.6) * 78.233 + Math.floor(c[2] / 3.2) * 37.719) * 43758.5453;
  return s - Math.floor(s) > .66;
};

function collect(meshes, T) {
  const quads = [];     // { p: [[x,y,z] x3], n, c, kind, uv }
  const v = new T.Vector3(), n = new T.Vector3(), m = new T.Matrix4(), rgb = new T.Color();
  let panes = 0;
  for (const mesh of meshes) {
    const g = mesh.geometry, a = g.attributes, ix = g.index.array;
    if (mesh.name.startsWith('campus-walls')) {
      const pt = (A, k) => [A.getX(k), A.getY(k), A.getZ(k)];
      for (let i = 0; i < ix.length; i += 3) {
        const kind = KIND(a.surfaceKind.getX(ix[i])), start = ix[i];
        // A sheet of glass is one fan of two triangles. Cut it into rooms, so each is lit or dark as a whole.
        if (kind === 'glass' && ix[i + 3] === start && ix[i + 6] !== start) {
          const q = [ix[i], ix[i + 1], ix[i + 2], ix[i + 5]].map(k => pt(a.position, k)), len = (A, B) => Math.hypot(...A.map((x, k) => x - B[k]));
          const steep = (A, B) => Math.abs(A[1] - B[1]) > .7 * len(A, B), size = (A, B) => Math.max(1, Math.round(len(A, B) / (steep(A, B) ? 3.8 : 3.2)));
          const nu = size(q[0], q[1]), nv = size(q[1], q[2]), N = pt(a.normal, start), C = pt(a.color, start);
          const at = (u, w) => q[0].map((_, k) => (q[0][k] * (1 - u) + q[1][k] * u) * (1 - w) + (q[3][k] * (1 - u) + q[2][k] * u) * w);
          for (let u = 0; u < nu; u++) for (let w = 0; w < nv; w++) {
            const c = [at(u / nu, w / nv), at((u + 1) / nu, w / nv), at((u + 1) / nu, (w + 1) / nv), at(u / nu, (w + 1) / nv)], on = lit(at((u + .5) / nu, (w + .5) / nv));
            for (const t of [[0, 1, 2], [0, 2, 3]]) quads.push({ p: t.map(k => c[k]), n: [N, N, N], c: [C, C, C], uv: [[0, 0], [0, 0], [0, 0]], kind, on });
          }
          i += 3; continue;
        }
        const k = [ix[i], ix[i + 1], ix[i + 2]];
        quads.push({ p: k.map(j => pt(a.position, j)), n: k.map(j => pt(a.normal, j)), c: k.map(j => pt(a.color, j)), uv: k.map(j => [a.uv.getX(j), a.uv.getY(j)]), kind, on: false });
      }
    } else if (mesh.name.startsWith('campus-windows')) {
      const { glassStart, revealStart } = g.userData, sash = a.sash;
      for (let w = 0; w < mesh.count; w++) {
        mesh.getMatrixAt(w, m); mesh.getColorAt(w, rgb); panes++;
        const e = m.elements, width = Math.hypot(e[0], e[1], e[2]), height = e[5];
        const put = (pts, tint, kind) => {
          const q = pts.map(([x, y, z]) => v.set(x, y, z).applyMatrix4(m).toArray()), on = kind === 'glass' && lit([e[12], e[13], e[14]]);
          n.set(0, 0, 1).transformDirection(m);
          for (const tri of [[0, 1, 2], [0, 2, 3]]) quads.push({ p: tri.map(k => q[k]), n: tri.map(() => n.toArray()), c: tri.map(() => tint), uv: tri.map(() => [0, 0]), kind, on, fine: kind === 'plain' });
        };
        // The recess and sill of the original sash.
        for (let i = revealStart; i < glassStart; i += 3) {
          if (mesh.count > 1000 && a.surfaceKind.getX(ix[i]) === 5) continue;   // the 3 cm sill edge, on the largest dormitories
          const p = [], c = [];
          for (let j = 0; j < 3; j++) {
            const k = ix[i + j];
            let y = a.position.getY(k);
            if (a.surfaceKind.getX(k) === 5) y = -.5 + y / height;
            p.push(v.set(a.position.getX(k), y, a.position.getZ(k)).applyMatrix4(m).toArray());
            c.push([a.color.getX(k), a.color.getY(k), a.color.getZ(k)]);
          }
          const [A, B, C] = p.map(q => new T.Vector3(...q)), nn = B.sub(A).cross(C.sub(A)).normalize().toArray();
          quads.push({ p, n: [nn, nn, nn], c, uv: [[0, 0], [0, 0], [0, 0]], kind: 'plain', fine: true });
        }
        put([[-.5, -.5, -.146], [.5, -.5, -.146], [.5, .5, -.146], [-.5, .5, -.146]], [rgb.r, rgb.g, rgb.b], 'glass');
        // Uprights and toplight rail, 46 mm wide at any opening size.
        const bar = .035 / width, rail = .035 / height, z = -.10, metal = [.42, .46, .46], s = sash.getX(w);
        const ups = s === 3 ? [-1 / 6, 1 / 6] : s === 2 ? [] : [0];
        for (const x of ups) put([[x - bar, -.5, z], [x + bar, -.5, z], [x + bar, .5, z], [x - bar, .5, z]], metal, 'plain');
        if (s === 1) put([[-.5, .214 - rail, z], [.5, .214 - rail, z], [.5, .214 + rail, z], [-.5, .214 + rail, z]], metal, 'plain');
      }
    }
  }
  return { tris: quads, panes };
}

// Narrower than THIN: height of the triangle over its longest side.
function thin([a, b, c]) {
  const u = b.map((x, i) => x - a[i]), w = c.map((x, i) => x - a[i]);
  const area = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]);
  return area / Math.max(Math.hypot(...u), Math.hypot(...w), Math.hypot(...b.map((x, i) => x - c[i])), 1e-9) < THIN;
}

// Thin parts that close a gap in the walls: without them the sky would sparkle through the building. The triangles are painted on
// sheets seen from sixteen sides, level and from a little above and below. A thin one that alone covers a spot between two covered
// ones (HOLE spots to either side) belongs to the standard part. Bars against the open sky may go.
const SPOT = .08, HOLE = 4;
// Calls row(first, last) for each row of spots that a triangle covers, until it returns true.
function paint(p, [ux, uz], [vx, vy, vz], [u0, v0], cols, rows, row) {
  const at = ([x, y, z]) => [(x * ux + z * uz - u0) / SPOT, (x * vx + y * vy + z * vz - v0) / SPOT], q = [at(p[0]), at(p[1]), at(p[2])];
  const top = Math.min(rows - 1, Math.max(q[0][1], q[1][1], q[2][1]));
  for (let y = Math.max(0, Math.ceil(Math.min(q[0][1], q[1][1], q[2][1]))); y <= top; y++) {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < 3; i++) {
      const P = q[i], Q = q[(i + 1) % 3];
      if (y < Math.min(P[1], Q[1]) || y > Math.max(P[1], Q[1])) continue;
      const x = P[1] === Q[1] ? P[0] : P[0] + (Q[0] - P[0]) * (y - P[1]) / (Q[1] - P[1]);
      lo = Math.min(lo, x, P[1] === Q[1] ? Q[0] : x); hi = Math.max(hi, x, P[1] === Q[1] ? Q[0] : x);
    }
    const from = Math.max(0, Math.ceil(lo - 1e-6)), to = Math.min(cols - 1, Math.floor(hi + 1e-6));
    if (from <= to && row(y * cols + from, y * cols + to)) return true;
  }
  return false;
}
function markFine(tris) {
  for (const t of tris) t.fine = !!t.fine || thin(t.p);
  for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8 + .1, up = [0, .2, -.12][k % 3], c = Math.cos(a), s = Math.sin(a), n = Math.hypot(1, up), U = [c, s], V = [-s * up / n, 1 / n, c * up / n];
    let [u0, v0, u1, v1] = [1e9, 1e9, -1e9, -1e9];
    for (const { p } of tris) for (const [x, y, z] of p) { const u = x * c + z * s, v = x * V[0] + y * V[1] + z * V[2]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const cols = Math.ceil((u1 - u0) / SPOT) + 1, rows = Math.ceil((v1 - v0) / SPOT) + 1, sheet = new Uint8Array(cols * rows);
    const cover = t => paint(t.p, U, V, [u0, v0], cols, rows, (i, j) => { sheet.fill(1, i, j + 1); });
    const plugs = (i, j) => {
      for (; i <= j; i++) if (!sheet[i] && (i % cols >= HOLE && i % cols < cols - HOLE && sheet[i - HOLE] && sheet[i + HOLE] || sheet[i - HOLE * cols] && sheet[i + HOLE * cols])) return true;
    };
    for (const t of tris) if (!t.fine) cover(t);
    for (const t of tris) if (t.fine && paint(t.p, U, V, [u0, v0], cols, rows, plugs)) { t.fine = false; cover(t); }
  }
}

export function startCampus(name = 'kaist-campus') {
  const doc = new Document(); doc.createBuffer();
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  const shared = f => doc.createTexture(f).setURI('tex/' + f).setMimeType(f.endsWith('png') ? 'image/png' : 'image/jpeg').setImage(fs.readFileSync(path.join(HEROES, 'tex', f)));
  // Lit windows make the game treat a mesh as a lamp. The extra keeps its sun shadow.
  const mat = doc.createMaterial('Campus').setDoubleSided(true).setExtras({ receiveShadow: true }).setBaseColorTexture(shared('campus-walls.jpg'))
    .setEmissiveFactor([1, 1, 1]).setEmissiveTexture(shared('campus-rooms.png')).setMetallicRoughnessTexture(shared('campus-gloss.png'));
  for (const i of [mat.getEmissiveTextureInfo(), mat.getMetallicRoughnessTextureInfo()]) i.setTexCoord(1).setMagFilter(9728).setMinFilter(9728).setWrapS(33071).setWrapT(33071);
  mat.getBaseColorTextureInfo().setExtension('KHR_texture_transform', doc.createExtension(KHRTextureTransform).createTransform().setScale([UV_SPAN, UV_SPAN]));
  return { doc, mat, scene: doc.createScene(name) };
}

// `more` goes into the extras of the node. Triangles marked `far` come first and are drawn only in the distance (nearStart).
export function addBuilding({ doc, mat, scene }, name, tris, skin, place, more = {}) {
  const buffer = doc.getRoot().listBuffers()[0];
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const t of tris) for (const p of t.p) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); }
  const mid = lo.map((a, i) => (a + hi[i]) / 2), half = Math.max(...lo.map((a, i) => (hi[i] - a) / 2)) * 1.0001;
  // The first UV set tiles the wall finish, the second picks wall, dark room or lit room from two
  // tiny pictures (gloss and night light) and the finish.
  const wall = t => t.kind === skin ? t.uv.map(([u, v]) => [u / TILE[skin][0], v / TILE[skin][1]]) : t.uv.map(() => [.004, .004]);
  const pos = [], nor = [], col = [], uv = [], room = [], idx = [], seen = new Map(), finish = FINISH[skin] ?? 0;
  const parts = [[], [], []];
  markFine(tris.filter(t => !t.far && !t.near));
  for (const t of tris) parts[t.far ? 0 : t.fine || t.near ? 2 : 1].push(t);
  let standard = 0, nearStart = 0;
  for (const part of parts) {
    for (const t of part) {
      const q = wall(t), du = Math.floor(Math.min(...q.map(a => a[0]))), dv = Math.floor(Math.min(...q.map(a => a[1])));
      const R = t.kind !== 'glass' ? 32 : t.on ? 223 : 128;
      const tri = t.p.map((p, j) => {
        const P = p.map((x, i) => Math.round((x - mid[i]) / half * 32767)), N = t.n[j].map(x => Math.round(x * 127));
        const C = t.c[j].map(x => Math.round(255 * Math.min(1, Math.max(0, x)))), U = [q[j][0] - du, q[j][1] - dv].map(x => Math.round(x / UV_SPAN * 65535));
        if (Math.max(...U) > 65535) throw new Error(`${name}: a wall repeats its picture more than ${UV_SPAN} times`);
        const key = P + '|' + N + '|' + C + '|' + R + '|' + U;
        let k = seen.get(key);
        if (k == null) { k = pos.length / 3; seen.set(key, k); pos.push(...P); nor.push(...N); col.push(...C); uv.push(...U); room.push(R, finish); }
        return k;
      });
      if (new Set(tri).size === 3) idx.push(...tri);
    }
    if (part === parts[0]) nearStart = idx.length;
    if (part === parts[1]) standard = idx.length;
  }
  const acc = (type, array, norm = false) => doc.createAccessor().setType(type).setArray(array).setNormalized(norm).setBuffer(buffer);
  const prim = doc.createPrimitive().setMaterial(mat)
    .setAttribute('POSITION', acc('VEC3', new Int16Array(pos), true)).setAttribute('NORMAL', acc('VEC3', new Int8Array(nor), true))
    .setAttribute('COLOR_0', acc('VEC3', new Uint8Array(col), true)).setAttribute('TEXCOORD_0', acc('VEC2', new Uint16Array(uv), true))
    .setAttribute('TEXCOORD_1', acc('VEC2', new Uint8Array(room), true))
    .setIndices(acc('SCALAR', pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx)));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)).setTranslation(mid.map((x, i) => x + place[i])).setScale([half, half, half])
    .setExtras({ ...(standard && standard < idx.length && { standardCount: standard }), ...(nearStart && { nearStart }), ...more }));
  return { triangles: (idx.length - nearStart) / 3, standard: standard / 3, vertices: pos.length / 3 };
}

// Meshopt without reordering: the thin parts must stay last. The shared pictures are left as files of their own.
export async function writeCampus({ doc }, file) {
  await MeshoptEncoder.ready;
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const io = new NodeIO().registerExtensions([KHRMeshQuantization, KHRTextureTransform, EXTMeshoptCompression]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  fs.writeFileSync(file, externalise(Buffer.from(await io.writeBinary(doc))));
  return fs.statSync(file).size;
}

// Drop the embedded copies of the shared textures and point at tex/ instead.
function externalise(glb) {
  const n = glb.readUInt32LE(12), json = JSON.parse(glb.toString('utf8', 20, 20 + n)), bin = glb.subarray(28 + n);
  const views = new Set(json.images.map(i => i.bufferView)), moved = new Map();
  json.images = json.images.map(i => ({ uri: 'tex/' + (i.name || json.textures.find(t => json.images[t.source] === i)?.name) }));
  const parts = []; let at = 0;
  json.bufferViews = json.bufferViews.filter((b, i) => {
    if (views.has(i)) return false;
    moved.set(i, moved.size);
    const c = b.extensions?.EXT_meshopt_compression || b;   // a packed view points at the file through its extension
    const data = bin.subarray(c.byteOffset || 0, (c.byteOffset || 0) + c.byteLength), pad = (4 - data.length % 4) % 4;
    c.byteOffset = at; parts.push(data, Buffer.alloc(pad)); at += data.length + pad; return true;
  });
  for (const a of json.accessors) a.bufferView = moved.get(a.bufferView);
  json.buffers = [{ byteLength: at }, ...json.buffers.slice(1)];
  let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]);
  const head = Buffer.alloc(20), mark = Buffer.alloc(8);
  head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + at, 8); head.writeUInt32LE(text.length, 12); head.write('JSON', 16);
  mark.writeUInt32LE(at, 0); mark.write('BIN\0', 4);
  return Buffer.concat([head, text, mark, ...parts]);
}

// ---------- names ----------
export const slug = s => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Company names on buildings stay out of the asset files. The map keeps a plain description.
const PLAIN = { '김병호\u00b7김삼열 IT융합 빌딩': ['김병호 김삼열 IT융합 빌딩', 'Kim Beang-Ho and Kim Sam-Youl ITC Building'],
  'LG세미콘홀': ['반도체동', 'Semiconductor Hall'], 'LOTTE-KAIST 디자인센터': ['디자인센터', 'Design Center'],
  '롯데-카이스트 R&D 센터': ['연구개발센터', 'R&D Center'], '크래프톤SoC빌딩': ['SoC빌딩', 'SoC Building'], '캘리포니아 베이커리&카페': ['베이커리 카페', 'Bakery Cafe'] };
const EN = { E2: 'Industrial Management Building', 'E2-1': 'Knowledge Service Engineering', '폐기물 처리장 및 냉각가스 보관소': 'Waste and Coolant Gas Storage' };

// How much higher the streamed elevation (Terrarium) reads here than the survey of the campus game: the middle of 200 points.
const DATUM = 3.7;
// The levelled ground on the 10 m terrain grid: [tile x, tile z, anchor cell, [[offset, rise in dm]], needs DEM, river bed, beach, height of the anchor].
function terrainPads(data, terrain, plans, KX, KZ, lobbies) {
  const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin, N = 105, EDGE = 13;
  const { n, v } = data.hm, [x0, z0, x1, z1] = data.bounds;
  const raw = (x, z) => {
    const c = (x - x0) / (x1 - x0) * (n - 1), r = (z - z0) / (z1 - z0) * (n - 1), i = Math.floor(c), j = Math.floor(r), a = c - i, b = r - j, k = j * n + i;
    return (v[k] * (1 - a) + v[k + 1] * a) * (1 - b) + (v[k + n] * (1 - a) + v[k + n + 1] * a) * b;
  };
  const near = (x, z) => plans.some(p => {
    let inside = false, best = 1e9;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, az] = p[j], [bx, bz] = p[i], dx = bx - ax, dz = bz - az;
      if (bz > z !== az > z && x < (ax - bx) * (z - bz) / (az - bz) + bx) inside = !inside;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
    }
    return inside || best < EDGE;
  });
  const local = (wx, wz) => [(O.lon + wx / O.kx - data.origin[0]) * KX, (data.origin[1] - O.lat + wz / O.kz) * KZ];
  const world = (x, z) => [(data.origin[0] + x / KX - O.lon) * O.kx, (O.lat - data.origin[1] + z / KZ) * O.kz];
  // Heights wanted at the grid corners (world metres / 10), the same for every tile that shares them.
  const wants = new Map();
  const [wx0, wz0] = world(x0, z0), [wx1, wz1] = world(x1, z1), out = [];
  for (let j = Math.ceil(wz0 / 10); j <= wz1 / 10; j++) for (let i = Math.ceil(wx0 / 10); i <= wx1 / 10; i++) {
    const [x, z] = local(i * 10, j * 10);
    if (x >= x0 + 1 && x <= x1 - 1 && z >= z0 + 1 && z <= z1 - 1 && near(x, z)) wants.set(i + ',' + j, terrain.hAt(x, z) + terrain.base);
  }
  underLobbies(lobbies, wants, world);
  for (let tz = Math.floor((wz0 - 20) / 1000); tz <= Math.floor((wz1 + 20) / 1000); tz++) for (let tx = Math.floor((wx0 - 20) / 1000); tx <= Math.floor((wx1 + 20) / 1000); tx++) {
    const cells = [], free = [];
    for (let q = 0; q < N * N; q++) {
      const [x, z] = local(tx * 1000 - 20 + q % N * 10, tz * 1000 - 20 + Math.floor(q / N) * 10);
      if (x < x0 + 1 || x > x1 - 1 || z < z0 + 1 || z > z1 - 1) continue;
      const h = raw(x, z), want = wants.get((tx * 100 - 2 + q % N) + ',' + (tz * 100 - 2 + Math.floor(q / N))) ?? terrain.hAt(x, z) + terrain.base;
      if (near(x, z)) cells.push([q, want]);
      else free.push([q, h, Math.abs(raw(x + 9, z) - raw(x - 9, z)) + Math.abs(raw(x, z + 9) - raw(x, z - 9)) + Math.abs(h - want)]);
    }
    if (!cells.length || !free.length) continue;
    const [anchor, y] = free.sort((a, b) => a[2] - b[2])[0];   // open, level and untouched ground
    out.push([tx, tz, anchor, cells.map(([q, h]) => [q - anchor, Math.round((h - y) * 10)]), 1, [], [], +(y + DATUM).toFixed(2)]);
  }
  return out;
}

// Up to which height nothing can be seen through the building, from any side. Its triangles are painted on a sheet in each of
// twelve directions; the sheet must be closed from the ground up over the whole width of the plan (src/horizon.js uses the result
// to leave out what stands behind). Open ground floors and passages give 0.
const CELL = .25;
export function closedHeight(tris, plan, ground, top) {
  const rows = Math.floor((top - ground) / CELL);
  let closed = rows;
  for (let k = 0; k < 12 && closed > 0; k++) {
    const c = Math.cos(k * Math.PI / 12), s = Math.sin(k * Math.PI / 12), u = plan.map(([x, z]) => x * c + z * s);
    const from = Math.min(...u) + CELL, cols = Math.floor((Math.max(...u) - CELL - from) / CELL);
    if (cols < 4) return 0;
    const sheet = new Uint8Array(cols * closed);
    for (const { p } of tris) {
      const q = p.map(([x, y, z]) => [(x * c + z * s - from) / CELL - .5, (y - ground) / CELL - .5]), [A, B, C] = q;
      const area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
      if (Math.abs(area) < 1e-6) continue;
      const lo = i => Math.max(0, Math.ceil(Math.min(A[i], B[i], C[i]) - 1e-3)), hi = (i, n) => Math.min(n - 1, Math.floor(Math.max(A[i], B[i], C[i]) + 1e-3));
      for (let y = lo(1); y <= hi(1, closed); y++) for (let x = lo(0); x <= hi(0, cols); x++) {
        const e = (P, Q) => ((Q[0] - P[0]) * (y - P[1]) - (x - P[0]) * (Q[1] - P[1])) / area;
        if (e(A, B) > -1e-3 && e(B, C) > -1e-3 && e(C, A) > -1e-3) sheet[y * cols + x] = 1;
      }
    }
    for (let y = 0; y < closed; y++) if (sheet.subarray(y * cols, (y + 1) * cols).includes(0)) { closed = y; break; }
  }
  return ground + closed * CELL;
}

// The bare lobby behind an open doorway, a hand wider than the furnished room (public/campus/rooms.js), which covers it nearby.
const GAP = .16;
function lobbyShell({ spec, at, dir: [nx, nz] }, T) {
  const tris = [], bands = spec.bands || [spec.room], H = spec.ceiling + GAP, y0 = -GAP;
  const put = (u, y, d) => [at[0] + nz * u - nx * d, at[1] + y, at[2] - nx * u - nz * d];
  const quad = (pts, hex, k) => {
    const p = pts.map(q => put(...q)), c = new T.Color(hex), C = [c.r * k, c.g * k, c.b * k];
    const [A, B, D] = [p[0], p[1], p[3]].map(q => new T.Vector3(...q)), n = B.sub(A).cross(D.sub(A)).normalize().toArray();
    for (const t of [[0, 1, 2], [0, 2, 3]]) tris.push({ p: t.map(i => p[i]), n: [n, n, n], c: [C, C, C], uv: [[0, 0], [0, 0], [0, 0]], kind: 'plain' });
  };
  const { wall = '#cfcac0', floor = '#a0988c', ceiling = '#e6e2d6' } = spec.colors || {};
  let from = 0;
  bands.forEach(([l, r, to], i) => {
    const a = l - GAP, b = r + GAP, z = i === bands.length - 1 ? to + GAP : to;
    quad([[a, y0, from], [b, y0, from], [b, y0, z], [a, y0, z]], floor, .5);
    quad([[a, H, from], [a, H, z], [b, H, z], [b, H, from]], ceiling, .42);
    for (const u of [a, b]) quad([[u, y0, from], [u, y0, z], [u, H, z], [u, H, from]], wall, .46);
    if (i) for (const [m, n] of [[bands[i - 1][0] - GAP, a], [b, bands[i - 1][1] + GAP]]) if (Math.abs(n - m) > .01) quad([[m, y0, from], [n, y0, from], [n, H, from], [m, H, from]], wall, .46);
    from = to;
    if (i === bands.length - 1) quad([[a, y0, z], [b, y0, z], [b, H, z], [a, H, z]], wall, .5);
  });
  return tris;
}

// Nothing of the outer building crosses a lobby: what lies inside the room is cut away.
function clearLobby(tris, { spec, at, dir: [nx, nz] }) {
  const room = ([x, y, z]) => { const a = x - at[0], c = z - at[2]; return [a * nz - c * nx, y - at[1], -(a * nx + c * nz)]; };
  const mix = (a, b, t) => ({ q: a.q.map((v, i) => v + (b.q[i] - v) * t), p: a.p.map((v, i) => v + (b.p[i] - v) * t), n: a.n, c: a.c, uv: a.uv.map((v, i) => v + (b.uv[i] - v) * t) });
  const cut = (poly, axis, at) => { // [below, above]
    const out = [[], []];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], d = a.q[axis] - at, e = b.q[axis] - at;
      out[+(d > 0)].push(a);
      if (d > 0 !== e > 0) { const m = mix(a, b, d / (d - e)); out[0].push(m); out[1].push(m); }
    });
    return out;
  };
  let from = .3;
  for (const [l, r, to] of spec.bands || [spec.room]) {
    const box = [[l, r], [-.05, spec.ceiling], [from, to]], next = [];
    for (const t of tris) {
      let poly = t.p.map((p, i) => ({ p, q: room(p), n: t.n[i], c: t.c[i], uv: t.uv[i] }));
      if (box.some(([a, b], k) => poly.every(v => v.q[k] <= a + .01) || poly.every(v => v.q[k] >= b - .01))) { next.push(t); continue; }
      const kept = [];
      for (let k = 0; k < 3 && poly.length; k++) {
        const [low, rest] = cut(poly, k, box[k][0]), [mid, high] = rest.length ? cut(rest, k, box[k][1]) : [[], []];
        kept.push(low, high); poly = mid;
      }
      if (poly.length < 3) { next.push(t); continue; }
      for (const f of kept) for (let i = 2; i < f.length; i++) { const v = [f[0], f[i - 1], f[i]]; next.push({ ...t, p: v.map(a => a.p), n: v.map(a => a.n), c: v.map(a => a.c), uv: v.map(a => a.uv) }); }
    }
    tris = next; from = to;
  }
  return tris;
}

// The ground stays under the floor of a lobby. Grid corners around it are lowered, by as little as it takes.
function underLobbies(lobbies, want, local) {
  const spots = [];
  for (const { spec, at, dir: [nx, nz], ground } of lobbies) {
    let from = 0;
    for (const [l, r, to] of spec.bands || [spec.room]) { for (let u = l; u <= r + .01; u += .5) for (let d = from; d <= to + .01; d += .5) spots.push([...local(at[0] + nz * u - nx * d, at[2] - nx * u - nz * d), ground - .2]); from = to; }
  }
  for (let k = 0, worst = 1; k < 400 && worst > .02; k++) {
    worst = 0;
    for (const [x, z, top] of spots) {
      const i = Math.floor(x / 10), j = Math.floor(z / 10), a = x / 10 - i, b = z / 10 - j, W = [[i, j, (1 - a) * (1 - b)], [i + 1, j, a * (1 - b)], [i, j + 1, (1 - a) * b], [i + 1, j + 1, a * b]];
      const over = W.reduce((s, [p, q, w]) => s + w * (want.get(p + ',' + q) ?? -1e3), 0) - top;
      if (over <= 0) continue;
      worst = Math.max(worst, over);
      const sum = W.reduce((s, w) => s + w[2] ** 2, 0);
      for (const [p, q, w] of W) if (want.has(p + ',' + q)) want.set(p + ',' + q, want.get(p + ',' + q) - over * w / sum);
    }
  }
}

async function main() {
  const { win, data } = loadCampus(), T = win.THREE;
  // kaist-rpg levels the ground under each building. Its models are cut to that ground, so the same
  // levelling goes into the terrain pads of this map (cfg.pads in korea-atlas.json).
  const terrain = win.KaistTerrainGrades(data), BASE = terrain.base, hAt = terrain.hAt;
  const sha = execFileSync('git', ['-C', SRC, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  await writeTextures();
  const [lon0, lat0] = data.origin, KX = 111320 * Math.cos(lat0 * Math.PI / 180), KZ = 110574;
  const lonlat = (x, z) => [lon0 + x / KX, lat0 - z / KZ];
  const used = new Map(), ids = new Set(), landmarks = [], archetypes = [], built = [], lobbies = [];
  let annexes = 0;
  const plans = [];
  for (const b of data.b) {
    if (!b.in) continue;
    if (!b.n) {
      // Most have no height in the survey. The usual two storeys would make a tower of a shed.
      const size = Math.abs(T.ShapeUtils.area(b.p.map(q => new T.Vector2(...q))));
      if (b.hs === 'default' && size < 160) Object.assign(b, { h: size < 45 ? 3.1 : 4.4, fl: 1 });
    }
    if (b.d === 'E1') continue; // the gatehouse stands in models/heroes/daejeon-kaist-main-gate.glb
    const K = { hAt, tier: 'mid', scene: { background: new T.Color('#bcd7ee'), add() {} }, renderer: { shadowMap: { enabled: false } }, onFrame() {}, buildings: [] };
    const doorways = [];
    K.interiors = { entries: [], add: (_, spec, at, out) => doorways.push({ spec, at, out }), floorAt: (x, z, y) => y, blocksFootprint: () => null };
    const F = win.KaistCampusFacades(K), fp = F.footprint(b);
    const p = (fp?.outer || b.p).slice(), holes = (fp?.holes || b.holes || []).map(h => h.slice());
    const area = r => T.ShapeUtils.area(r.map(q => new T.Vector2(...q)));
    if (area(p) < 0) p.reverse();
    for (const h of holes) if (area(h) > 0) h.reverse();
    const grades = p.flatMap((a, i) => {
      const c = p[(i + 1) % p.length], m = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 4));
      return Array.from({ length: m }, (_, j) => hAt(a[0] + (c[0] - a[0]) * j / m, a[1] + (c[1] - a[1]) * j / m));
    }), low = Math.min(...grades), y0 = low - .5;
    plans.push(p);
    const top = F.add(b, p, y0, holes);
    let { tris, panes } = collect(F.finish(), T);
    const xs = p.map(q => q[0]), zs = p.map(q => q[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, g0 = hAt(cx, cz);
    // Plinth, so a wall never floats where the streamed terrain is lower than the survey.
    const tint = [.36, .35, .32];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], c = p[(i + 1) % p.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < .05) continue;
      const nn = [(c[1] - a[1]) / L, 0, -(c[0] - a[0]) / L], q = [[a[0], low - SKIRT, a[1]], [c[0], low - SKIRT, c[1]], [c[0], y0 + .02, c[1]], [a[0], y0 + .02, a[1]]];
      for (const t of [[0, 1, 2], [0, 2, 3]]) tris.push({ p: t.map(k => q[k]), n: [nn, nn, nn], c: [tint, tint, tint], uv: [[0, 0], [0, 0], [0, 0]], kind: 'plain' });
    }
    const mine = doorways.map(({ spec, at, out }) => {
      const nx = out[0] - at[0], nz = out[2] - at[2], l = Math.hypot(nx, nz);
      // A door set back under the building: the way to it crosses the outline, which is a wall elsewhere.
      let back = 0;
      const within = (x, z) => p.reduce((odd, [ax, az], i) => { const [bx, bz] = p[(i + 1) % p.length]; return az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax ? !odd : odd; }, false);
      for (let d = .1; d < 14; d += .1) if (within(at[0] + nx / l * d, at[2] + nz / l * d)) back = d;
      return { spec, at, reach: Math.max(spec.approach || .35, back && back + .5), dir: [nx / l, nz / l], ground: at[1] + BASE, own: [at[0] - cx, at[1] - g0, at[2] - cz] };
    });
    for (const e of mine) tris = clearLobby(tris, e);
    for (const e of mine) for (const t of lobbyShell(e, T)) tris.push(t);
    for (const t of tris) t.p = t.p.map(([x, y, z]) => [x - cx, y - g0, z - cz]);
    // The finish that covers most wall area gets the texture.
    const cover = {};
    for (const t of tris) if (TILE[t.kind]) {
      const [A, B, C] = t.p.map(q => new T.Vector3(...q)); cover[t.kind] = (cover[t.kind] || 0) + B.sub(A).cross(C.sub(A)).length() / 2;
    }
    const skin = Object.entries(cover).sort((a, c) => c[1] - a[1])[0]?.[0] || null;
    if (!b.n) annexes++;
    const [plainKo, plainEn] = b.n ? PLAIN[b.n] || [b.n, EN[b.d] || EN[b.n] || b.en || b.d] : [`부속동 ${annexes}`, `Annex ${annexes}`];
    const code = b.d ? ` (${b.d})` : '';
    let ko = '카이스트 ' + plainKo.replace(/^KAIST /, '') + code;
    let en = 'KAIST ' + String(plainEn).replace(/Matarials/, 'Materials').replace(/ELECTRINICS B\/D/, 'Electronics Building').replace(/Energe/, 'Energy').replace(/^KAIST /, '').replace(/\s*\((E3|W13|N29)\)/, '') + code;
    const nth = (used.get(ko) || 0) + 1; used.set(ko, nth);
    if (nth > 1) { ko += ` ${nth}동`; en += `, Block ${nth}`; }
    let id = 'kaist-' + slug(b.d ? b.d : String(plainEn).replace(/KAIST/g, '').replace(/\(E3\)/, 'e3'));
    if (ids.has(id)) { let k = 2; while (ids.has(`${id}-b${k}`)) k++; id += `-b${k}`; }
    ids.add(id);
    const h = +(top - g0).toFixed(1), r = Math.ceil(Math.max(...p.map(q => Math.hypot(q[0] - cx, q[1] - cz)))) + 1;
    const [lon, lat] = lonlat(cx, cz), at = q => { const [lo, la] = lonlat(...q); return [+la.toFixed(7), +lo.toFixed(7)]; };
    const site = { lat: +lat.toFixed(7), lon: +lon.toFixed(7) }, ground = +(g0 + BASE).toFixed(2);
    landmarks.push({
      hero: { id, name: ko, gu: '대전 유성구', ...site, h, exclusionRadius: r, exclusionPoly: p.map(at), kr: 1, est: 1, ...(!b.n && { annex: 1 }) },
      demY: ground,
      // Only the middle of the plan: street trees beside a long wing stay.
      treeClear: [site.lat, site.lon, Math.max(3, Math.round(Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2)), ko],
      i18n: { [ko]: en, '대전 유성구': 'Yuseong-gu, Daejeon' },
    });
    const solid = !(tris.length && !F.blocksWalk(b, cx, cz));
    const own = p.map(q => [q[0] - cx, q[1] - cz]), level = low - g0, closed = solid && !mine.length ? closedHeight(tris, own, level, h) : level;
    built.push({ closed: closed > level + 3 ? closed : 0, id, osm: b.osm, tris, skin, panes, ground, h, r, site, wall: solid && own });
    for (const e of mine) lobbies.push({ ...e, id, name: ko });
  }
  // The whole campus is one landmark at the building nearest to its middle. Its model and walls stand around that point.
  const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
  const span = k => { const v = built.map(b => b.site[k]); return (Math.min(...v) + Math.max(...v)) / 2; }, midLat = span('lat'), midLon = span('lon');
  const off = (b, c) => [(b.site.lon - c.lon) * O.kx, -(b.site.lat - c.lat) * O.kz], far = b => Math.hypot(...off(b, { lat: midLat, lon: midLon }));
  const heart = built.reduce((a, b) => far(b) < far(a) ? b : a), campus = startCampus(), coll = [];
  let total = 0, standard = 0, reach = 0;
  for (const b of built) {
    const [dx, dz] = off(b, heart.site), dy = b.ground - heart.ground;
    const stat = addBuilding(campus, b.id, b.tris, b.skin, [dx, dy, dz]);
    total += stat.triangles; standard += stat.standard; reach = Math.max(reach, Math.hypot(dx, dz) + b.r);
    if (b.wall) coll.push({ pts: b.wall.map(([x, z]) => [+(x + dx).toFixed(2), +(z + dz).toFixed(2)]), h: +(dy + b.h).toFixed(1), ...(b.closed && { solid: Math.floor((dy + b.closed) * 10) / 10 }) });
    archetypes.push({ id: b.id, osm: b.osm, ...stat, panes: b.panes, skin: b.skin });
  }
  const place = ({ id, name, spec, own, dir, reach }) => {
    const b = built.find(b => b.id === id), [dx, dz] = off(b, heart.site);
    return { building: id, name, at: [own[0] + dx, own[1] + b.ground - heart.ground, own[2] + dz].map(v => +v.toFixed(3)), dir: dir.map(v => +v.toFixed(6)), reach: +reach.toFixed(2), spec };
  };
  const ID = 'kaist-campus', NAME = '카이스트 본원', { lat, lon } = heart.site, glbFile = `models/heroes/${ID}.glb`;
  const bytes = await writeCampus(campus, path.join(ROOT, 'public', glbFile)), e = 1e-5;
  landmarks.unshift({
    hero: { id: ID, name: NAME, gu: '대전 유성구', lat, lon, h: Math.ceil(Math.max(...built.map(b => b.ground - heart.ground + b.h))), exclusionRadius: 1,
      exclusionPoly: [[e, e], [-e, e], [-e, -e], [e, -e]].map(([a, b]) => [+(lat + a).toFixed(7), +(lon + b).toFixed(7)]), kr: 1, est: 1 },
    demY: heart.ground,
    meta: { id: ID, r: Math.ceil(reach), far: false, near: Math.ceil(reach) + 900, pre: 250, ev: 500, approxFacade: true, approxDims: true, emissiveNight: .9, glb: glbFile, ry: 0, coll },
    i18n: { [NAME]: 'KAIST Main Campus' },
  });
  const pads = terrainPads(data, terrain, plans, KX, KZ, lobbies);
  const atlasFile = path.join(ROOT, 'public/data/korea-atlas.json'), atlas = JSON.parse(fs.readFileSync(atlasFile, 'utf8'));
  const mine = new Set(pads.map(q => q[0] + ',' + q[1]));
  atlas.cfg.pads = [...atlas.cfg.pads.filter(q => !mine.has(q[0] + ',' + q[1])), ...pads];
  fs.writeFileSync(atlasFile, JSON.stringify(atlas) + (fs.readFileSync(atlasFile, 'utf8').endsWith('\n') ? '\n' : ''));
  console.log(`${pads.length} terrain tiles levelled, ${pads.reduce((k, q) => k + q[3].length, 0)} cells`);
  fs.writeFileSync(path.join(ROOT, 'scripts/regional-landmarks/reusable/kaist-campus.json'), JSON.stringify({
    catalog: 'kaist-campus', batch: 'kaist-campus', // The per-model limits of contributions/assets are for one building. This is a whole campus: tests/kaist-campus.mjs keeps its own.
    source: { repo: 'https://github.com/yj-yu/kaist-rpg', commit: sha, license: 'CC-BY-SA-4.0', attribution: 'KAIST RPG (yj-yu/kaist-rpg) and KO-OP (yj-yu/koreaworld-rpg)', ownWork: true, noBrands: true, aiAssisted: true,
      notes: 'Exteriors converted from the procedural building code of the campus game. Outlines: OpenStreetMap contributors (ODbL), way numbers under archetypes. Heights, facade depths and colours are estimates read by eye. No photographs, lettering or logos are embedded.' },
    testFile: 'tests/kaist-campus.mjs', lobbies: lobbies.map(place), archetypes, landmarks }, null, 1) + '\n');
  console.log(`${built.length} buildings, ${total} triangles (${standard} from afar), ${(bytes / 1048576).toFixed(1)} MB, ${annexes} of them annexes, ${lobbies.length} lobbies, ${coll.filter(c => c.solid).length} hide what is behind them`);
  if (process.env.DEBUG) console.log(built.map(b => `${b.id} ${b.h} ${b.closed} ${!!b.wall}`).join('\n'));
  console.table(archetypes.sort((a, b) => b.triangles - a.triangles).slice(0, 12).map(a => ({ id: a.id, tris: a.triangles, afar: a.standard, panes: a.panes, skin: a.skin })));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e); process.exit(1); });
