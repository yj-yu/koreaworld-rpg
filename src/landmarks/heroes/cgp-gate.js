// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, cgp-gate ([JS-DIET-8] localFrame 재사용)
import { CGP_GATE_SPEC, localFrame } from '../index.js';
import { gridGround, orientedQuad } from '../shapes.js';

export function buildCgpGate(A) {
  const o = CGP_GATE_SPEC, ry = o.ry, ground = gridGround(o.gx, o.gz, o.gH), { P, V, box } = localFrame(A, ry);
  const minGround = (lx, lz, w, d) => Math.min(ground(lx - w / 2, lz - d / 2), ground(lx + w / 2, lz - d / 2), ground(lx + w / 2, lz + d / 2), ground(lx - w / 2, lz + d / 2));
  const fwd = [Math.sin(ry), 0, Math.cos(ry)];
  const vDisc = (bucket, lx, cy, lz, r, hex, f) => {
    const g = A.b[bucket], [cr, cg, cb] = A.rgb(hex, 1), n = [fwd[0] * f, 0, fwd[2] * f];
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * Math.PI * 2, a1 = ((i + 1) / 16) * Math.PI * 2;
      const p0 = V(lx, cy, lz), p1 = V(lx + Math.cos(a0) * r, cy + Math.sin(a0) * r, lz), p2 = V(lx + Math.cos(a1) * r, cy + Math.sin(a1) * r, lz);
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2], vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
      if ((uy * vz - uz * vy) * n[0] + (ux * vy - uy * vx) * n[2] >= 0) g.pushTri(...p0, ...p1, ...p2, cr, cg, cb);
      else g.pushTri(...p0, ...p2, ...p1, cr, cg, cb);
    }
  };
  const g = A.b.stone, NX = 8, NZ = 4;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    const x0 = -o.hw + (2 * o.hw) * i / NX, x1 = -o.hw + (2 * o.hw) * (i + 1) / NX;
    const z0 = -o.hd + (2 * o.hd) * j / NZ, z1 = -o.hd + (2 * o.hd) * (j + 1) / NZ;
    orientedQuad(g, V(x0, ground(x0, z0) + 0.06, z0), V(x1, ground(x1, z0) + 0.06, z0), V(x1, ground(x1, z1) + 0.06, z1), V(x0, ground(x0, z1) + 0.06, z1), [0, 1, 0], ...A.rgb((i + j) % 2 ? 0xbdb7ad : 0xc9c3b9, 1), 0.64, 0.68);
  }
  for (let i = 0; i < NX; i++) {
    const x0 = -o.hw + (2 * o.hw) * i / NX, x1 = -o.hw + (2 * o.hw) * (i + 1) / NX, xm = (x0 + x1) / 2;
    box('stone', xm, ground(xm, o.hd) - 0.9, o.hd - 0.2, x1 - x0, 1.05, 0.4, 0xa9a397);
  }
  const pd = o.pedestal, bands = [0xe2483d, 0xf2b632, 0x3aa655, 0x2f7fc1];
  for (const s of [-1, 1]) {
    const lx = s * o.footX, gMin = minGround(lx, 0, pd.w, pd.d) - 1;
    box('stone', lx, gMin, 0, pd.w, pd.top - gMin, pd.d, 0xd6d0c4);
    box('stone', lx, pd.top, 0, pd.w + 0.3, 0.22, pd.d + 0.3, 0xe6e0d5);
    bands.forEach((hex, k) => box('accent', lx, pd.top - 0.32 - k * 0.2, 0, pd.w + 0.06, 0.12, pd.d + 0.06, hex));
  }
  const k = o.crown / (o.footX * o.footX), archY = x => o.crown - k * x * x, SEG = 24, x0a = -Math.sqrt((o.crown - pd.top + 0.4) / k);
  const pts = Array.from({ length: SEG + 1 }, (_, i) => { const x = x0a + (-2 * x0a) * (i / SEG); return [x, archY(x)]; });
  for (const zr of [-o.ribZ, o.ribZ]) for (let i = 0; i < SEG; i++) {
    const [xa, ya] = pts[i], [xb, yb] = pts[i + 1], th = 0.32 + 0.16 * (Math.abs((xa + xb) / 2) / -x0a);
    A.beam('metal', ...V(xa, ya, zr), ...V(xb, yb, zr), th, 0xeef1f4);
    A.beam('glow', ...V(xa, ya - th * 0.95, zr), ...V(xb, yb - th * 0.95, zr), 0.05, 0xfff1d6);
  }
  for (let i = 2; i < SEG - 1; i += 2) A.beam('metal', ...V(pts[i][0], pts[i][1], -o.ribZ), ...V(pts[i][0], pts[i][1], o.ribZ), 0.12, 0xdfe3e8);
  const pY = archY(0) - 2.7;
  box('accent', 0, pY, 0, 7, 1.2, o.ribZ * 2 - 0.5, 0x1f6fb8);
  box('accent', 0, pY + 0.15, 0, 6.4, 0.9, o.ribZ * 2 - 0.42, 0xf6f3ea);
  for (const dy of [-0.07, 1.17]) box('glow', 0, pY + dy, 0, 7.1, 0.08, o.ribZ * 2 - 0.45, 0xffe2a8);
  for (const s of [-1, 1]) A.beam('metal', ...V(s * 3, pY + 1.2, 0), ...V(s * 3, archY(s * 3) - 0.3, 0), 0.05, 0xc8ced6);
  for (const f of [-1, 1]) [-2.25, -0.75, 0.75, 2.25].forEach((xx, i) => vDisc('accent', xx, pY + 0.6, f * (o.ribZ - 0.18), 0.3, bands[i], f));
  const canH = (u, v) => 6.5 + 0.9 * (1 - 4 * u * u) - 0.35 * (4 * v * v), CW = 14, CD = 9.2;
  A.curvedShell('accent', 0, 0, 0, CW, CD, 0.16, 10, 6, ry, canH, 0xf4f2ec);
  for (const xx of [-6, -3, 0, 3, 6]) for (const s of [-1, 1]) A.beam('metal', ...V(xx, archY(xx) - 0.3, s * o.ribZ), ...V(xx, canH(xx / CW, s * 0.5) - 0.02, s * CD / 2), 0.035, 0x9aa3ad);
  for (const xx of [-5, -1.7, 1.7, 5]) for (const zz of [-2.4, 2.4]) box('glow', xx, canH(xx / CW, zz / CD) - 0.3, zz, 0.42, 0.1, 0.42, 0xfff0d0);
  for (const s of [-1, 1]) {
    for (const tx of o.turnstileX) {
      const lx = s * tx, gy = ground(lx, o.turnstileZ);
      box('metal', lx, gy, o.turnstileZ, 0.32, 1, 1.1, 0xb7bec6);
      box('glow', lx, gy + 1, o.turnstileZ + 0.4, 0.2, 0.05, 0.2, 0x9cf0a8);
    }
    const kk = o.kiosk, lx = s * kk.x, gB = minGround(lx, kk.z, kk.w, kk.d), gT = ground(lx, kk.z);
    box('stone', lx, gB - 0.6, kk.z, kk.w + 0.2, gT + 0.35 - (gB - 0.6), kk.d + 0.2, 0xcbc5bb);
    box('glass', lx, gT + 0.35, kk.z, kk.w, kk.h - 0.35, kk.d, 0x9fc0d4);
    box('accent', lx, gT + kk.h, kk.z, kk.w + 0.7, 0.22, kk.d + 0.7, s < 0 ? 0xf2b632 : 0x2f7fc1);
    box('glow', lx, gT + kk.h - 0.18, kk.z + kk.d / 2 + 0.36, kk.w + 0.4, 0.08, 0.04, 0xfff0d0);
  }
  const pl = o.planter;
  for (const s of [-1, 1]) {
    const lx = s * (pl.x0 + pl.x1) / 2, w = pl.x1 - pl.x0, gB = minGround(lx, 0, w, pl.d) - 0.6, gT = ground(lx, 0);
    box('stone', lx, gB, 0, w, gT + pl.h - gB, pl.d, 0xc4beb2);
    box('dark', lx, gT + pl.h, 0, w - 0.3, 0.12, pl.d - 0.3, 0x3f5f2e);
    for (let i = 0; i < 4; i++) box('dark', lx, gT + pl.h + 0.1, -3.6 + i * 2.4, w - 0.6, 0.55 + (i % 2) * 0.2, 1.6, 0x4a7034);
  }
  for (const s of [-1, 1]) for (const lz of [o.hd - 0.8, -o.hd + 0.8]) {
    const lx = s * (o.hw - 0.7), gy = ground(lx, lz) - 0.3, [px, pz] = P(lx, lz);
    A.frustum('metal', px, gy, pz, 0.11, 0.11, 0.07, 0.07, 6.2, 8, ry, 0x4a5058, 0, 0, true, false);
    box('metal', lx, gy + 6.15, lz, 0.5, 0.16, 0.5, 0x4a5058);
    box('glow', lx, gy + 6, lz, 0.4, 0.14, 0.4, 0xffe6b8);
  }
}
