#!/usr/bin/env node
/**
 * bake-zone-models.mjs — 캠퍼스 존 기념물을 GLB 로 굽는다 (데이터 단계, 런타임 JS 0 B).
 *
 * 존 JSON 의 기념물 중 model 과 plaza 가 있는 것을 scripts/lib/zone-plaza-model.mjs 로 지오메트리로 만들고,
 * 무늬 이미지 두 장(포장 타일, 아틀라스: 교표,콘크리트 판,담장 글씨)을 그려 public/<model> 에 GLB 한 파일로 쓴다.
 * 게임(src/zones.js 존 모델)은 이 파일을 읽어 지형 위에 얹기만 한다. 광장 모양을 바꾸려면 존 데이터를 고치고 다시 굽는다.
 *
 * GLB 규약 (src/zones.js 와 맞춘다):
 *   좌표 = [존 로컬 x, 지면 위 높이, 존 로컬 z]. 노드 extras.at [x, z] 가 있으면 그 점의 지형 높이로 통째로 올리고, 없으면 정점마다 지형 높이를 더한다.
 *   재질 이름 glow = 밤에만 켜지는 가산 혼합 빛(색 = baseColorFactor), recess = 지면보다 낮은 면(노드 extras.mouth = 개구부 세 점).
 *   재질 extras.off [factor, units] = polygonOffset. 법선은 굽지 않는다(런타임이 지형에 얹은 뒤 계산).
 *
 * 글씨는 굽는 기기의 sans-serif 글꼴로 그려진다(굽고 나면 모든 기기에서 같다). 이미지 처리는 sharp(@gltf-transform/cli 의존성)를 쓴다.
 *
 * Usage: node scripts/bake-zone-models.mjs [--check]   (--check: 존 데이터가 구운 뒤 바뀌었으면 exit 1)
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { buildPlazaMeshes, AW, SEAL_HEX, lin } from './lib/zone-plaza-model.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const VERSION = 1; // 굽는 방식이 바뀌면 올린다: --check 가 다시 굽게 한다.

const lcg = seed => () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;

// 최소 래스터: RGBA 8비트, 알파 합성(source-over). 좌표는 가장 가까운 픽셀로 맞춘다.
function raster(w, h) {
  const d = new Uint8Array(w * h * 4);
  const px = (x, y, [r, g, b, a = 1]) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = (y * w + x) * 4, A = d[i + 3] / 255, o = a + A * (1 - a);
    if (o <= 0) return;
    d[i] = (r * a + d[i] * A * (1 - a)) / o; d[i + 1] = (g * a + d[i + 1] * A * (1 - a)) / o; d[i + 2] = (b * a + d[i + 2] * A * (1 - a)) / o; d[i + 3] = o * 255;
  };
  const rect = (x, y, rw, rh, c) => { const x0 = Math.round(x), y0 = Math.round(y), x1 = Math.max(x0 + 1, Math.round(x + rw)), y1 = Math.max(y0 + 1, Math.round(y + rh)); for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) px(i, j, c); };
  const disc = (cx, cy, r, c) => { for (let j = Math.floor(cy - r); j <= cy + r; j++) for (let i = Math.floor(cx - r); i <= cx + r; i++) { const k = Math.min(1, Math.max(0, r + .5 - Math.hypot(i + .5 - cx, j + .5 - cy))); if (k > 0) px(i, j, [c[0], c[1], c[2], c[3] * k]); } };
  return { d, rect, disc, sharp: () => sharp(Buffer.from(d.buffer), { raw: { width: w, height: h, channels: 4 } }) };
}

// 포장 타일 256²: 엇갈린 4 × 4 판석과 잡티.
function paveImage() {
  const S = 256, g = raster(S, S), n = 4, w = S / n, rnd = lcg(71);
  g.rect(0, 0, S, S, [157, 155, 150]);
  for (let r = 0; r < n; r++) for (let x = -(r % 2) * w / 2; x < S; x += w) { const t = 196 + Math.floor(rnd() * 14); g.rect(x + 1, r * w + 1, w - 2, w - 2, [t, t - 2, t - 7]); }
  for (let i = 0; i < 2600; i++) g.rect(rnd() * S, rnd() * S, 1, 1, i % 2 ? [70, 66, 58, .1] : [255, 252, 240, .16]);
  return g.sharp().webp({ quality: 88 }).toBuffer();
}

// 아틀라스 1024²: 바닥 문양(왼쪽 위 768²), 단색 블록(오른쪽 위), 노출 콘크리트 거푸집 판 4종(160 px = 2 × 3 m), 담장 글씨 띠(아래 96 px, 바탕 투명).
async function atlasImage({ tex, color = SEAL_HEX } = {}, [big = '', small = ''] = []) {
  const g = raster(AW, AW), rnd = lcg(19);
  g.rect(896, 0, 128, 128, [255, 255, 255]);
  for (let k = 0; k < 4; k++) {
    const x = k * 160, y = 768, t = 214 + Math.floor(rnd() * 8);
    g.rect(x, y, 160, 160, [t, t - 1, t - 5]);
    for (let i = 0; i < 900; i++) g.rect(x + rnd() * 158, y + rnd() * 158, 1 + rnd() * 5, 1 + rnd() * 2, i % 2 ? [60, 58, 52, .07] : [255, 255, 250, .1]);                 // 얼룩
    for (let i = 0; i < 3; i++) g.rect(x + rnd() * 130, y + rnd() * 60, 4 + rnd() * 10, 60 + rnd() * 90, [70, 68, 62, .06]);                                             // 물자국
    for (const r of [[x, y, 1, 160], [x + 159, y, 1, 160], [x, y + 96, 160, 1]]) g.rect(...r, [70, 68, 62, .45]);                                                          // 판 이음, 타설 이음
    for (const hx of [40, 120]) for (const hy of [34, 70, 126]) { g.disc(x + hx, y + hy, 2.4, [60, 58, 54, .55]); g.rect(x + hx - 2, y + hy + 2, 4, 1, [255, 255, 250, .3]); } // 폼타이 구멍
  }
  const esc = s => s.replace(/[<>&]/g, c => `&#${c.charCodeAt(0)};`), FONT = `font-family="'Apple SD Gothic Neo','Noto Sans CJK KR','Noto Sans KR','Malgun Gothic',sans-serif" fill="#f7f7f4"`;
  const glyphs = [...big].map((ch, i) => `<text x="${16 + i * 68}" y="995" font-size="48" font-weight="400" ${FONT}>${esc(ch)}</text>`)
    .concat([...small].map((ch, i) => `<text x="${30 + big.length * 68 + i * 20.5}" y="991.5" font-size="27" font-weight="500" ${FONT}>${esc(ch)}</text>`));
  const layers = [{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${AW}" height="${AW}">${glyphs.join('')}</svg>`), left: 0, top: 0 }];
  if (tex) {
    // 문양 이미지는 알파 윤곽만 쓰고 석재 상감 색으로 칠한다 (출처는 docs/ASSETS.md).
    const { data, info } = await sharp(path.join(ROOT, tex)).resize({ height: 760 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const n = parseInt(color.slice(1), 16);
    for (let i = 0; i < data.length; i += 4) { data[i] = n >> 16; data[i + 1] = n >> 8 & 255; data[i + 2] = n & 255; }
    layers.push({ input: data, raw: { width: info.width, height: info.height, channels: 4 }, left: Math.round(384 - info.width / 2), top: 4 });
  }
  return g.sharp().composite(layers).webp({ quality: 90, alphaQuality: 100 }).toBuffer();
}

// GLB 쓰기: 메시마다 POSITION, TEXCOORD_0?, COLOR_0? (비색인 삼각형). 이미지는 WebP 로 넣는다(EXT_texture_webp).
function writeGlb(meshes, images, materials, extras) {
  const chunks = [], views = [], accessors = [];
  let len = 0;
  const view = (buf, target) => { const pad = (4 - len % 4) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); len += pad; } views.push({ buffer: 0, byteOffset: len, byteLength: buf.length, ...(target && { target }) }); chunks.push(buf); len += buf.length; return views.length - 1; };
  const acc = (arr, size, withBounds) => {
    const f = new Float32Array(arr), a = { bufferView: view(Buffer.from(f.buffer), 34962), componentType: 5126, count: f.length / size, type: `VEC${size}` };
    if (withBounds) { a.min = [1e9, 1e9, 1e9]; a.max = [-1e9, -1e9, -1e9]; for (let i = 0; i < f.length; i++) { const k = i % 3; a.min[k] = Math.min(a.min[k], f[i]); a.max[k] = Math.max(a.max[k], f[i]); } }
    accessors.push(a); return accessors.length - 1;
  };
  const mats = [], names = [];
  const gm = meshes.map(m => {
    const def = materials[m.name], attributes = { POSITION: acc(m.pos, 3, true) };
    // glTF 는 이미지 위쪽이 v = 0 이다. 무늬를 쓰는 메시만 v 를 뒤집고, uv 를 값으로 쓰는 메시(glow, recess)는 그대로 둔다.
    if (def.uv) attributes.TEXCOORD_0 = acc(def.flipV ? m.uv.map((t, i) => i % 2 ? 1 - t : t) : m.uv, 2);
    if (def.color) attributes.COLOR_0 = acc(m.col, 3);
    mats.push({ name: m.name, ...def.gltf }); names.push(m);
    return { name: m.name, primitives: [{ attributes, material: mats.length - 1 }] };
  });
  const imgs = images.map(buf => ({ bufferView: view(buf), mimeType: 'image/webp' }));
  const json = {
    asset: { version: '2.0', generator: 'seoulworld-rpg scripts/bake-zone-models.mjs', extras },
    extensionsUsed: ['EXT_texture_webp'], extensionsRequired: ['EXT_texture_webp'],
    scene: 0, scenes: [{ nodes: gm.map((_, i) => i) }],
    nodes: names.map((m, i) => ({ name: m.name, mesh: i, ...(m.extras && { extras: m.extras }) })),
    meshes: gm, materials: mats, accessors, bufferViews: views,
    images: imgs, samplers: [{ wrapS: 10497, wrapT: 10497 }, { wrapS: 33071, wrapT: 33071 }],
    textures: imgs.map((_, i) => ({ sampler: i, extensions: { EXT_texture_webp: { source: i } } })),
    buffers: [{ byteLength: len }],
  };
  const pad4 = (b, fill) => { const p = (4 - b.length % 4) % 4; return p ? Buffer.concat([b, Buffer.alloc(p, fill)]) : b; };
  const J = pad4(Buffer.from(JSON.stringify(json)), 0x20), B = pad4(Buffer.concat(chunks), 0), head = Buffer.alloc(12), hj = Buffer.alloc(8), hb = Buffer.alloc(8);
  head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + J.length + B.length, 8);
  hj.writeUInt32LE(J.length, 0); hj.writeUInt32LE(0x4E4F534A, 4); hb.writeUInt32LE(B.length, 0); hb.writeUInt32LE(0x004E4942, 4);
  return Buffer.concat([head, hj, J, hb, B]);
}

const hashOf = m => crypto.createHash('sha1').update(JSON.stringify([VERSION, m])).digest('hex').slice(0, 16);
const bakedHash = file => {
  if (!fs.existsSync(file)) return null;
  const b = fs.readFileSync(file);
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()).asset?.extras?.src ?? null;
};

let stale = 0, baked = 0;
for (const f of fs.readdirSync(path.join(ROOT, 'public/zones')).filter(n => n.endsWith('.json') && n !== 'index.json')) {
  const doc = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/zones', f), 'utf8'));
  for (const m of doc.monuments || []) {
    if (!m.model || !m.plaza) continue;
    const out = path.join(ROOT, 'public', m.model), src = hashOf(m);
    if (CHECK) { if (bakedHash(out) !== src) { stale++; console.log(`[bake-zone-models] ${m.model}: 존 데이터와 다름, 다시 구워야 함`); } continue; }
    const P = m.plaza, off = (f2, u) => ({ extras: { off: [f2, u] } });
    const materials = {
      pave: { uv: true, flipV: true, gltf: { pbrMetallicRoughness: { baseColorTexture: { index: 0 }, roughnessFactor: .92, metallicFactor: 0 }, ...off(-2, -4) } },
      atlas: { uv: true, flipV: true, color: true, gltf: { pbrMetallicRoughness: { baseColorTexture: { index: 1 }, roughnessFactor: .9, metallicFactor: 0 }, alphaMode: 'MASK', alphaCutoff: .5, doubleSided: true, ...off(-3, -6) } },
      recess: { uv: true, color: true, gltf: { pbrMetallicRoughness: { roughnessFactor: .85, metallicFactor: 0 }, doubleSided: true } },
      glow: { uv: true, gltf: { pbrMetallicRoughness: { baseColorFactor: [...lin(P.uplights?.color || '#ffd070'), 1] }, doubleSided: true, ...off(-2, -4) } },
      gate: { color: true, gltf: { pbrMetallicRoughness: { roughnessFactor: .62, metallicFactor: .14 } } },
    };
    const meshes = buildPlazaMeshes(m), glb = writeGlb(meshes, [await paveImage(), await atlasImage(P.seal, P.wall?.text)], materials, { src });
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, glb); baked++;
    console.log(`[bake-zone-models] ${m.model}: ${meshes.map(g => `${g.name} ${g.pos.length / 9}`).join(', ')} 삼각형, ${(glb.length / 1024).toFixed(1)} KB`);
  }
}
if (CHECK) { console.log(stale ? `[bake-zone-models] ${stale}개 다시 구워야 함: node scripts/bake-zone-models.mjs` : '[bake-zone-models] 구운 모델이 존 데이터와 같음'); process.exit(stale ? 1 : 0); }
console.log(`[bake-zone-models] ${baked}개 구움`);
