// 아바타 부품의 일반 버전: 꼭짓점은 그대로 두고 삼각형 목록만 줄여 public/avatar-assets/lite.bin 하나에 모은다.
// 디테일 버전(원본 부품)은 한 사람 6,500 ~ 10,000개, 일반 버전은 5,000개 안팎이다. 얼굴 피부는 눈, 코 맞춤이 꼭짓점에 묶여 있어 그대로 둔다.
// 파일: [머리말 길이 u32][머리말 JSON {부품: [[시작, 개수], ...재질 순서]}][u16 삼각형 목록]. 다시 만들기: node scripts/bake-avatar-lite.mjs, 확인: --check
import fs from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';

const dir = new URL('../public/avatar-assets/', import.meta.url), out = new URL('lite.bin', dir);
// 남기는 몫: 손가락이 촘촘한 윗옷의 피부가 가장 많이 준다. err는 부품 크기에 대한 최대 오차
const HAIR = 1100; // 머리카락 한 벌의 위쪽 한도
const KEEP = { skin: .24, hair: .45, cloth: .58, err: .02 };
await S.ready;

function read(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
  const acc = i => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], c = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [size, get, max] = { 5120: [1, 'readInt8', 127], 5121: [1, 'readUInt8', 255], 5122: [2, 'readInt16LE', 32767], 5123: [2, 'readUInt16LE', 65535], 5126: [4, 'readFloatLE', 1] }[a.componentType];
    const r = new Float32Array(a.count * c), step = v.byteStride || size * c, o = (v.byteOffset || 0) + (a.byteOffset || 0);
    for (let k = 0; k < a.count; k++) for (let q = 0; q < c; q++) r[k * c + q] = bin[get](o + k * step + q * size) / (a.normalized ? max : 1);
    return r;
  };
  return j.meshes.flatMap(m => m.primitives).map(p => ({ name: j.materials[p.material].name, pos: acc(p.attributes.POSITION), nor: acc(p.attributes.NORMAL), idx: Uint32Array.from(acc(p.indices)) }));
}

const head = {}, data = []; let at = 0;
for (const f of fs.readdirSync(new URL('parts/', dir)).sort()) {
  const id = f.replace('.glb', ''), slot = id.split('-').pop();
  head[id] = read(new URL('parts/' + f, dir)).map(({ name, pos, nor, idx }) => {
    const skin = /skin/i.test(name), keep = slot === 'head' ? skin ? 1 : KEEP.hair : skin ? KEEP.skin : KEEP.cloth;
    let r = idx;
    if (keep < 1 && idx.length > 3 * 120) {
      // 면마다 따로 둔 꼭짓점을 자리로 묶어야 접을 수 있다. 법선은 게임이 자리마다 다시 고른다(avatar.js smoothNormals)
      const ids = new Map(), from = [], sum = [];
      const weld = idx.map(i => {
        const k = [0, 1, 2].map(c => Math.round(pos[i * 3 + c] * 1e4)).join();
        if (!ids.has(k)) { ids.set(k, from.length); from.push(i); sum.push([0, 0, 0]); }
        const v = ids.get(k); for (let c = 0; c < 3; c++) sum[v][c] += nor[i * 3 + c]; return v;
      });
      const P = Float32Array.from(from.flatMap(i => [0, 1, 2].map(c => pos[i * 3 + c]))), N = Float32Array.from(sum.flatMap(v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }));
      const w = slot === 'head' ? .5 : .25, goal = slot === 'head' ? Math.min(idx.length * keep, HAIR * 3) : idx.length * keep, [got] = S.simplifyWithAttributes(weld, P, 3, N, 3, [w, w, w], null, Math.floor(goal / 3) * 3, KEEP.err, ['LockBorder']);
      r = got.map(v => from[v]);
    }
    const e = [at, r.length]; at += r.length; data.push(Uint16Array.from(r)); return e;
  });
}
let h = Buffer.from(JSON.stringify(head)); h = Buffer.concat([h, Buffer.alloc((4 - h.length % 4) % 4, 32)]);
const n = Buffer.alloc(4); n.writeUInt32LE(h.length);
const file = Buffer.concat([n, h, ...data.map(d => Buffer.from(d.buffer))]);
if (process.argv.includes('--check')) {
  if (!fs.existsSync(out) || !file.equals(fs.readFileSync(out))) { console.error('avatar-assets/lite.bin is out of date: node scripts/bake-avatar-lite.mjs'); process.exit(1); }
} else fs.writeFileSync(out, file);
console.log(`lite.bin ${(file.length / 1024).toFixed(0)} KB, ${Object.keys(head).length} parts`);
if (process.argv.includes('--list')) for (const [id, l] of Object.entries(head)) console.log(id, l.map(q => q[1] / 3).join('/'));
