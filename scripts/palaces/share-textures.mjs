// 히어로 GLB 공유 텍스처 분리: 모든 궁궐, 한옥, 성곽, 성당 GLB가 같은 아틀라스 JPEG를 각자 담고 있어
// (palace-atlas 189 KB x 92개 등, 합계 약 20 MB) 받을 때마다 다시 디코딩하고 GPU에 따로 올렸다.
// 같은 이름과 같은 바이트의 이미지는 public/models/heroes/tex/<이름>.jpg 하나로 빼고 GLB 이미지는 uri로 가리킨다 (glTF 표준 외부 이미지).
// 런타임(src/landmarks/index.js shareTex 플러그인)은 uri가 tex/인 텍스처를 한 번만 읽고 모든 GLB가 같은 GPU 텍스처를 쓴다.
// 플러그인이 없어도 GLTFLoader 기본 경로로 같은 그림이 나온다. 멱등: 이미 uri인 이미지는 건너뛴다.
// 사용: node scripts/palaces/share-textures.mjs [--check]
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DIR = path.resolve(import.meta.dirname, '../../public/models/heroes');
const TEX = path.join(DIR, 'tex');
const SHARED = new Set(['palace-atlas', 'palace-giwa', 'palace-royal', 'palace-royal-glow', 'palace-giwa-n', 'hanyang-wall-stone', 'church-atlas']);
const check = process.argv.includes('--check');
const md5 = b => crypto.createHash('md5').update(b).digest('hex');

function readGlb(buf) {
  const jl = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jl).toString());
  const off = 20 + jl;
  const bin = off < buf.length ? buf.subarray(off + 8, off + 8 + buf.readUInt32LE(off)) : Buffer.alloc(0);
  return { json, bin };
}
function writeGlb(json, bin) {
  let js = Buffer.from(JSON.stringify(json));
  if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
  const parts = [Buffer.alloc(12), Buffer.alloc(8), js];
  if (bin.length) parts.push(Buffer.alloc(8), bin);
  const out = Buffer.concat(parts);
  out.write('glTF', 0); out.writeUInt32LE(2, 4); out.writeUInt32LE(out.length, 8);
  out.writeUInt32LE(js.length, 12); out.write('JSON', 16);
  if (bin.length) { out.writeUInt32LE(bin.length, 20 + js.length); out.write('BIN\0', 24 + js.length); }
  return out;
}

const canon = {};
for (const f of fs.existsSync(TEX) ? fs.readdirSync(TEX) : []) canon[f.replace(/\.jpg$/, '')] = md5(fs.readFileSync(path.join(TEX, f)));
let files = 0, saved = 0, pending = 0;
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.glb')).sort()) {
  const p = path.join(DIR, f), buf = fs.readFileSync(p);
  const { json, bin } = readGlb(buf);
  // Meshopt GLBs keep their texture: the repack below knows only one buffer, and
  // their compressed views point into buffer 0 from a fallback buffer.
  if (json.extensionsUsed?.includes('EXT_meshopt_compression')) continue;
  const drop = new Set();
  for (const im of json.images || []) {
    if (im.uri || im.bufferView == null || !SHARED.has(im.name) || im.mimeType !== 'image/jpeg') continue;
    const v = json.bufferViews[im.bufferView], data = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), h = md5(data);
    if (!canon[im.name]) {
      if (check) { pending++; continue; }
      fs.mkdirSync(TEX, { recursive: true });
      fs.writeFileSync(path.join(TEX, im.name + '.jpg'), data);
      canon[im.name] = h;
    }
    if (canon[im.name] !== h) { console.warn('[share-textures] 다른 바이트, 그대로 둠:', f, im.name); continue; }
    drop.add(im.bufferView);
    im.uri = 'tex/' + im.name + '.jpg';
    delete im.bufferView;
  }
  if (!drop.size) continue;
  if (check) { pending++; continue; }
  // BIN 다시 묶기: 뺀 bufferView를 지우고 나머지를 4바이트 정렬로 이어 붙인 뒤 참조 번호를 고친다
  const map = new Map(), views = [], chunks = [];
  let o = 0;
  json.bufferViews.forEach((v, i) => {
    if (drop.has(i)) return;
    const d = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const pad = (4 - o % 4) % 4;
    if (pad) { chunks.push(Buffer.alloc(pad)); o += pad; }
    map.set(i, views.length);
    views.push({ ...v, byteOffset: o });
    chunks.push(d); o += d.length;
  });
  if (o % 4) chunks.push(Buffer.alloc(4 - o % 4));
  const nb = Buffer.concat(chunks);
  json.bufferViews = views;
  json.buffers = [{ byteLength: nb.length }];
  for (const a of json.accessors || []) if (a.bufferView != null) a.bufferView = map.get(a.bufferView);
  for (const im of json.images || []) if (im.bufferView != null) im.bufferView = map.get(im.bufferView);
  const out = writeGlb(json, nb);
  saved += buf.length - out.length; files++;
  fs.writeFileSync(p, out);
}
if (check) {
  if (pending) { console.error(`[share-textures] ${pending}개 GLB에 공유 텍스처가 아직 들어 있음: node scripts/palaces/share-textures.mjs`); process.exit(1); }
  console.log('[share-textures] OK');
} else console.log(`[share-textures] ${files}개 GLB, ${(saved / 1e6).toFixed(1)} MB 줄임, 공유 텍스처 ${Object.keys(canon).length}개`);
