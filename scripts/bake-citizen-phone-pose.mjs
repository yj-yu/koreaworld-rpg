#!/usr/bin/env node
// 시민 뼈 애니메이션(walk-bones.bin)에 "서서 통화" 4프레임을 아키타입마다 덧붙인다 (프레임 20~23).
// Blender 없이 기존 Idle 4프레임(16~19)을 바탕으로 왼팔만 돌린다:
//   1) 메시의 본 블렌드 구역(TEXCOORD_0 = b0*256+b1, w0)에서 어깨, 팔꿈치, 손목 관절과 머리 중심을 추정
//   2) 왼쪽 어깨를 축으로 위팔을 아래 앞쪽으로, 팔꿈치를 축으로 아래팔을 귀 쪽으로 돌린 스키닝 행렬을 만든다
// 원본 Walk/Idle 프레임은 그대로 두므로 걷기, 서 있기 모습은 바뀌지 않는다. 다시 돌려도 같은 결과(이미 24프레임이면 앞 20프레임만 읽음).
import fs from 'node:fs';
import crypto from 'node:crypto';

const MAN = 'public/models/citizens/manifest.json', BIN = 'public/models/citizens/walk-bones.bin';
const man = JSON.parse(fs.readFileSync(MAN, 'utf8')), ba = man.boneAnimation, Q = ba.quantScale, NB = 20, NA = man.archetypes.length;
const SRC_F = 20, OUT_F = 24, raw = new Int16Array(new Uint8Array(fs.readFileSync(BIN)).buffer);
const srcF = raw.length / (NA * NB * 12);
const mat = (a, f, b) => { const o = ((a * srcF + f) * NB + b) * 12; return Array.from(raw.subarray(o, o + 12), v => v / Q); };

function glb(file) {
  const b = fs.readFileSync(file), jl = b.readUInt32LE(12), J = JSON.parse(b.slice(20, 20 + jl).toString()), bin = b.slice(20 + jl + 8);
  const acc = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], n = { VEC3: 3, VEC2: 2, SCALAR: 1 }[a.type];
    return new Float32Array(bin.buffer.slice(bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0), bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0) + a.count * n * 4)); };
  const P = [], U = [];
  for (const m of J.meshes) for (const p of m.primitives) { P.push(acc(p.attributes.POSITION)); U.push(acc(p.attributes.TEXCOORD_0)); }
  return { P, U };
}
const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, s) => a.map(v => v * s);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.sqrt(dot(a, a)), nrm = a => mul(a, 1 / (len(a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const xf = (M, p) => [0, 1, 2].map(r => M[r * 4] * p[0] + M[r * 4 + 1] * p[1] + M[r * 4 + 2] * p[2] + M[r * 4 + 3]);
// u를 v로 보내는 회전 행렬(3x3)
function rotTo(u, v) {
  u = nrm(u); v = nrm(v); const c = dot(u, v), k = cross(u, v), s = len(k);
  if (s < 1e-6) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const [x, y, z] = mul(k, 1 / s), t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
}
// 피벗 c를 축으로 회전 R을 스키닝 행렬 M(3x4)의 왼쪽에 곱한다
function around(M, R, c) {
  const o = new Array(12);
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 3; k++) o[r * 4 + k] = R[r * 3] * M[k] + R[r * 3 + 1] * M[4 + k] + R[r * 3 + 2] * M[8 + k];
    o[r * 4 + 3] = R[r * 3] * (M[3] - c[0]) + R[r * 3 + 1] * (M[7] - c[1]) + R[r * 3 + 2] * (M[11] - c[2]) + c[r];
  }
  return o;
}

// 왼팔을 쓴다: 오른손에 가방, 지팡이를 든 아키타입이 있어서(손목 본 정점 높이 폭 0.33~0.88m) 오른팔을 들면 소품이 머리 위로 솟는다.
const SH = 6, UA = 7, LA = 8, WR = 9, HEAD = 5, out = new Int16Array(NA * OUT_F * NB * 12), report = [];
man.archetypes.forEach((arch, a) => {
  const { P, U } = glb('public/' + arch.file);
  const pairs = new Map(), cen = new Map();
  for (let m = 0; m < P.length; m++) for (let i = 0; i < P[m].length / 3; i++) {
    const u = Math.round(U[m][i * 2]), b0 = u >> 8, b1 = u & 255, w0 = U[m][i * 2 + 1], p = [P[m][i * 3], P[m][i * 3 + 1], P[m][i * 3 + 2]];
    const c = cen.get(b0) || cen.set(b0, [[0, 0, 0], 0]).get(b0); c[0] = add(c[0], p); c[1]++;
    if (b0 !== b1 && w0 > .25 && w0 < .75) { const k = Math.min(b0, b1) * 32 + Math.max(b0, b1), e = pairs.get(k) || pairs.set(k, [[0, 0, 0], 0]).get(k); e[0] = add(e[0], p); e[1]++; }
  }
  const C = b => mul(cen.get(b)[0], 1 / cen.get(b)[1]);
  const J = (x, y) => { const e = pairs.get(Math.min(x, y) * 32 + Math.max(x, y)); return e && e[1] >= 3 ? mul(e[0], 1 / e[1]) : mul(add(C(x), C(y)), .5); };
  const sh = J(SH, UA), el = J(UA, LA), wr = J(LA, WR), hc = C(HEAD), side = Math.sign(sh[0] - hc[0]) || -1;
  let hw = 0; for (let m = 0; m < P.length; m++) for (let i = 0; i < P[m].length / 3; i++) if (Math.round(U[m][i * 2]) >> 8 === HEAD) hw = Math.max(hw, Math.abs(P[m][i * 3] - hc[0]));
  for (let f = 0; f < SRC_F; f++) for (let b = 0; b < NB; b++) out.set(mat(a, f, b).map(v => Math.round(v * Q)), ((a * OUT_F + f) * NB + b) * 12);
  for (let k = 0; k < 4; k++) {
    const M = Array.from({ length: NB }, (_, b) => mat(a, 16 + k, b));
    const s = xf(M[UA], sh), e = xf(M[UA], el), w = xf(M[LA], wr), h = xf(M[HEAD], hc), L1 = len(sub(e, s));
    // 위팔: 아래로 늘어진 채 앞,바깥쪽으로 약간 / 아래팔: 귀 옆으로
    const eT = add(s, mul(nrm([side * .32, -.72, .62]), L1)), R1 = rotTo(sub(e, s), sub(eT, s));
    for (const b of [UA, LA, WR]) M[b] = around(M[b], R1, s);
    const w1 = xf(M[LA], wr), ear = add(h, [side * hw * 1.05, -hw * .35, hw * .1]), R2 = rotTo(sub(w1, eT), sub(ear, eT));
    for (const b of [LA, WR]) M[b] = around(M[b], R2, eT);
    if (!k) report.push([arch.id, +L1.toFixed(3), +len(sub(xf(M[LA], wr), ear)).toFixed(3)]);
    for (let b = 0; b < NB; b++) out.set(M[b].map(v => Math.round(v * Q)), ((a * OUT_F + 20 + k) * NB + b) * 12);
  }
});
const buf = Buffer.from(out.buffer);
fs.writeFileSync(BIN, buf);
Object.assign(ba, { framesPerArchetype: OUT_F, phoneFrames: 4, texHeight: NA * OUT_F, bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex'), phoneGenerator: 'scripts/bake-citizen-phone-pose.mjs' });
fs.writeFileSync(MAN, JSON.stringify(man, null, 2) + '\n');
console.log('phone pose frames baked', buf.length, 'bytes; [archetype, upperArmLen, wristToEarGap]:', JSON.stringify(report));
