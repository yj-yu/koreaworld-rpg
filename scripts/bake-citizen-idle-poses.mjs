#!/usr/bin/env node
// 시민 뼈 애니메이션(walk-bones.bin)에 대기 포즈를 아키타입마다 덧붙인다 (Blender 없이, 기존 Idle 4프레임 16~19를 바탕으로 본 행렬만 돌림).
//   프레임 20~23: 서서 통화 (왼손을 귀에)
//   프레임 24~27: 벤치에 앉기 (골반을 좌판 높이로 내리고 허벅지는 앞으로, 정강이는 아래로, 손은 무릎 위)
//   프레임 32~47: 달리기 (걷기 16프레임에서 다리, 팔 흔들림을 키우고 무릎,팔꿈치를 굽히고 몸을 앞으로 숙임, 낮은 발을 땅에 맞춤)
//   프레임 28~31: 손 흔들기 (왼팔을 어깨 위로 들고 아래팔을 좌우로 흔든다. 플레이어 인사, 거리 공연 손짓)
// 관절 위치는 메시의 본 블렌드 구역(TEXCOORD_0 = b0*256+b1, w0)에서 추정한다.
// 원본 Walk/Idle 프레임은 그대로 두므로 걷기, 서 있기 모습은 바뀌지 않는다. 다시 돌려도 같은 결과(앞 20프레임만 읽음).
import fs from 'node:fs';
import crypto from 'node:crypto';

const MAN = 'public/models/citizens/manifest.json', BIN = 'public/models/citizens/walk-bones.bin';
const man = JSON.parse(fs.readFileSync(MAN, 'utf8')), ba = man.boneAnimation, Q = ba.quantScale, NB = 20, NA = man.archetypes.length;
const SRC_F = 20, OUT_F = 48, SEAT = .44, raw = new Int16Array(new Uint8Array(fs.readFileSync(BIN)).buffer);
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
  // 앉기: 골반(양 고관절 가운데)을 좌판 높이 SEAT로 내리고 조금 뒤로, 허벅지는 앞으로 눕히고 정강이는 아래로 세운다.
  // 소품(가방, 지팡이)을 든 팔은 손목 아래 소품이 세로로 남도록 아래팔을 수직으로 두고, 빈 손은 무릎 위에 올린다.
  const ext = b => { let lo = 9, hi = -9; for (let m = 0; m < P.length; m++) for (let i = 0; i < P[m].length / 3; i++) if (Math.round(U[m][i * 2]) >> 8 === b) { lo = Math.min(lo, P[m][i * 3 + 1]); hi = Math.max(hi, P[m][i * 3 + 1]); } return hi - lo; };
  const legs = [[14, 15, 16], [17, 18, 19]].map(([ul, ll, ft]) => [ul, ll, ft, J(0, ul), J(ul, ll), J(ll, ft)]);
  const arms = [[6, 7, 8, 9], [10, 11, 12, 13]].map(([s0, ua, la, w]) => [ua, la, w, J(s0, ua), J(ua, la), ext(w) > .3]);
  for (let k = 0; k < 4; k++) {
    const M = Array.from({ length: NB }, (_, b) => mat(a, 16 + k, b));
    const hip = mul(add(xf(M[14], legs[0][3]), xf(M[17], legs[1][3])), .5), T = [0, SEAT - hip[1], -.08 - hip[2]];
    for (let b = 0; b < NB; b++) { M[b] = M[b].slice(); M[b][3] += T[0]; M[b][7] += T[1]; M[b][11] += T[2]; }
    for (const [ul, ll, ft, hj, kj, aj] of legs) {
      const s0 = xf(M[ul], hj), R1 = rotTo(sub(xf(M[ul], kj), s0), [0, -.06, 1]);
      for (const b of [ul, ll, ft]) M[b] = around(M[b], R1, s0);
      const k0 = xf(M[ul], kj), R2 = rotTo(sub(xf(M[ll], aj), k0), [0, -1, .08]);
      for (const b of [ll, ft]) M[b] = around(M[b], R2, k0);
    }
    for (const [ua, la, w, sj, ej, prop] of arms) {
      const s0 = xf(M[ua], sj), R1 = rotTo(sub(xf(M[ua], ej), s0), [0, -1, prop ? .2 : .42]);
      for (const b of [ua, la, w]) M[b] = around(M[b], R1, s0);
      const e0 = xf(M[ua], ej), R2 = rotTo(sub(xf(M[la], J(la, w)), e0), prop ? [0, -1, 0] : [0, -.45, 1]);
      for (const b of [la, w]) M[b] = around(M[b], R2, e0);
    }
    if (!k) report.push([arch.id + ':sit', +(-T[1]).toFixed(3), arms.map(r => +r[5])]);
    for (let b = 0; b < NB; b++) out.set(M[b].map(v => Math.round(v * Q)), ((a * OUT_F + 24 + k) * NB + b) * 12);
  }
  // 손 흔들기: 위팔은 옆 위로, 아래팔은 위로 세우고 프레임마다 좌우로 흔든다 (sin 한 주기 4프레임)
  for (let k = 0; k < 4; k++) {
    const M = Array.from({ length: NB }, (_, b) => mat(a, 16 + k, b)), sw = Math.sin(k / 4 * Math.PI * 2) * .5;
    const s0 = xf(M[UA], sh), R1 = rotTo(sub(xf(M[UA], el), s0), [side * .62, .72, .18]);
    for (const b of [UA, LA, WR]) M[b] = around(M[b], R1, s0);
    const e0 = xf(M[UA], el), R2 = rotTo(sub(xf(M[LA], wr), e0), [side * (.12 + sw), 1, .12]);
    for (const b of [LA, WR]) M[b] = around(M[b], R2, e0);
    for (let b = 0; b < NB; b++) out.set(M[b].map(v => Math.round(v * Q)), ((a * OUT_F + 28 + k) * NB + b) * 12);
  }
  // 달리기: 시상면(y,z) 흔들림 각을 키운다. rx(v, t): x축 회전 (t>0이면 아래 방향 벡터가 뒤(-z)로)
  const rx = (v, t) => [v[0], v[1] * Math.cos(t) - v[2] * Math.sin(t), v[1] * Math.sin(t) + v[2] * Math.cos(t)];
  const swing = (M, s0j, e0j, bs, pb, gain, extra) => {
    const s0 = xf(M[pb], s0j), d = sub(xf(M[pb], e0j), s0), t = Math.atan2(d[2], -d[1]), L = len(d);
    const nd = [d[0], -Math.cos(t * gain + extra) * Math.hypot(d[1], d[2]), Math.sin(t * gain + extra) * Math.hypot(d[1], d[2])], R = rotTo(d, nd);
    for (const b of bs) M[b] = around(M[b], R, s0);
    return t;
  };
  const ank0 = Math.min(legs[0][5][1], legs[1][5][1]);
  for (let f = 0; f < 16; f++) {
    const M = Array.from({ length: NB }, (_, b) => mat(a, f, b)), hc0 = mul(add(xf(M[14], legs[0][3]), xf(M[17], legs[1][3])), .5);
    // 상체 앞으로 0.16rad
    const RL = rotTo([0, 1, 0], [0, Math.cos(.16), Math.sin(.16)]);
    for (let b = 1; b <= 13; b++) M[b] = around(M[b], RL, hc0);
    for (const [ul, ll, ft, hj, kj, aj] of legs) {
      const t = swing(M, hj, kj, [ul, ll, ft], ul, 1.35, .04);
      const k0 = xf(M[ul], kj), sd = sub(xf(M[ll], aj), k0), flex = .3 + Math.min(1.2, Math.max(0, -Math.sin(t * 1.35) * 3)), R = rotTo(sd, rx(sd, flex));
      for (const b of [ll, ft]) M[b] = around(M[b], R, k0);
    }
    for (const [ua, la, w, sj, ej, prop] of arms) {
      swing(M, sj, ej, [ua, la, w], ua, prop ? 1.1 : 1.5, 0);
      if (prop) continue; // 가방, 지팡이 든 손은 팔꿈치를 굽히지 않는다
      const e0 = xf(M[ua], ej), ud = sub(e0, xf(M[ua], sj)), fd = sub(xf(M[la], J(la, w)), e0), R = rotTo(fd, rx(nrm(ud), -1.35));
      for (const b of [la, w]) M[b] = around(M[b], R, e0);
    }
    // 낮은 발목을 원래 높이에 맞추고 체공 들썩임
    const low = Math.min(...legs.map(([, ll, , , , aj]) => xf(M[ll], aj)[1])), dy = ank0 - low + .03 * Math.abs(Math.sin(f / 16 * Math.PI * 2));
    for (let b = 0; b < NB; b++) { M[b] = M[b].slice(); M[b][7] += dy; }
    for (let b = 0; b < NB; b++) out.set(M[b].map(v => Math.round(v * Q)), ((a * OUT_F + 32 + f) * NB + b) * 12);
  }
});
const buf = Buffer.from(out.buffer);
fs.writeFileSync(BIN, buf);
Object.assign(ba, { framesPerArchetype: OUT_F, phoneFrames: 4, sitFrames: 4, waveFrames: 4, runFrames: 16, texHeight: NA * OUT_F, bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex'), poseGenerator: 'scripts/bake-citizen-idle-poses.mjs' });
fs.writeFileSync(MAN, JSON.stringify(man, null, 2) + '\n');
console.log('idle pose frames baked', buf.length, 'bytes; [archetype, upperArmLen, wristToEarGap]:', JSON.stringify(report));
