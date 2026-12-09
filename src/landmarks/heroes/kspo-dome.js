// [A19] 올림픽체조경기장 KSPO DOME ([JS-DIET-8] 스펙 ops·링 테이블 활용)
import { KSPO_DOME_SPEC, localFrame } from '../index.js';

export function buildKspoDome(A) {
  const o = KSPO_DOME_SPEC, N = o.segs, SK = o.skirt, PI2 = Math.PI * 2;
  const ptR = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  A.run(o.baseOps);
  for (let k = 0; k < 8; k++) {
    const { box, stairs } = localFrame(A, (k / 8) * PI2), hw = k % 2 === 0 ? 7.2 : 4.8;
    const run = stairs(-hw, hw, o.plinthR - 0.2, 1, o.plinthY, -2, 0.42, 0xd2cbc0);
    for (const s of [-1, 1]) for (let t = 0; t < 4; t++) {
      box('stone', s * (hw + 0.38), SK, o.plinthR - 0.1 + run * (t + 0.5) / 4, 0.72, o.plinthY + 0.22 - t * 1.12 - SK, run / 4 + 0.08, 0xc4bdb0);
    }
    box('glow', 0, o.plinthY + 0.04, o.plinthR + 0.2, hw * 1.9, 0.14, 0.22, 0xffe0a4);
  }
  A.run(o.foyerOps);
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * PI2, a1 = ((i + 1) / N) * PI2, am = (a0 + a1) * 0.5;
    A.beam('metal', ...ptR(63.7, a0, 11.38), ...ptR(63.05, am, 13.85), 0.16, 0x8693a0);
    A.beam('metal', ...ptR(63.05, am, 13.85), ...ptR(63.7, a1, 11.38), 0.16, 0x8693a0);
  }
  const NV = 24, dV = PI2 / NV;
  for (let i = 0; i < NV; i++) {
    const a = (i + 0.5) * dV, base = ptR(65.4, a, o.plinthY + 0.45), [bx, , bz] = base;
    A.box('stone', bx, o.plinthY - 0.1, bz, 1.5, 0.72, 1.5, -a, 0xcac3b6);
    A.beam('metal', ...base, ...ptR(63.4, a - dV * 0.44, 13.55), 0.3, 0xd8dfe6);
    A.beam('metal', ...base, ...ptR(63.4, a + dV * 0.44, 13.55), 0.3, 0xd8dfe6);
    A.beam('metal', ...ptR(64.4, a, 7.8), ...ptR(o.foyerR + 0.3, a, 7.8), 0.22, 0x8e9aa6);
    A.box('glow', bx * 0.992, o.plinthY + 0.62, bz * 0.992, 0.62, 0.24, 0.62, -a, 0xffdca0);
  }
  const rings = o.rings, gAcc = A.b.accent;
  const domePt = (r, y, i, amp) => { const a = (i / N) * PI2; return [Math.cos(a) * r, y + (i & 1 ? -0.45 : 1) * amp, Math.sin(a) * r]; };
  for (let j = 0; j < rings.length - 1; j++) {
    const [r0v, y0v, c0] = rings[j], [r1v, y1v, c1] = rings[j + 1];
    const amp0 = j === 0 ? 0.14 : 0.36, amp1 = j === rings.length - 2 ? 0.12 : 0.36, stepDrop = j > 0 ? 0.45 : 0;
    const [r0, g0, b0] = A.rgb(c0, 0.95), [r1, g1, b1] = A.rgb(c1, 1.02);
    for (let i = 0; i < N; i++) {
      const i1 = (i + 1) % N, sh = i & 1 ? 0.94 : 1.02;
      gAcc.pushQuad(...domePt(r0v, y0v + stepDrop, i1, amp0), ...domePt(r0v, y0v + stepDrop, i, amp0), ...domePt(r1v, y1v, i, amp1), ...domePt(r1v, y1v, i1, amp1),
        ((r0 + r1) * 0.5) * sh, ((g0 + g1) * 0.5) * sh, ((b0 + b1) * 0.5) * sh, 1, 1);
    }
  }
  for (let j = 1; j <= 3; j++) {
    const [rr, yy] = rings[j];
    A.ringShell('metal', 0, yy - 0.08, 0, rr - 0.55, rr + 0.55, rr - 0.55, rr + 0.55, 0.56, N, 1, 0, 0x8d9aa7);
    A.ringShell('glow', 0, yy + 0.06, 0, rr + 0.42, rr + 0.72, rr + 0.42, rr + 0.72, 0.28, N, 1, 0, j === 2 ? 0xbfe2ff : 0xdcf0ff);
  }
  for (let i = 0; i < N; i += 2) for (let j = 0; j < rings.length - 1; j++) {
    const [r0v, y0v] = rings[j], [r1v, y1v] = rings[j + 1];
    const a0 = domePt(r0v, y0v + (j > 0 ? 0.45 : 0) + 0.16, i, j === 0 ? 0.14 : 0.36);
    const a1 = domePt(r1v, y1v + 0.16, i, j === rings.length - 2 ? 0.12 : 0.36);
    A.beam('metal', ...a0, ...a1, 0.2, 0x9aa7b4);
    if (i % 4 === 0) A.beam('glow', a0[0], a0[1] + 0.14, a0[2], a1[0], a1[1] + 0.14, a1[2], 0.1, 0xcce8ff);
  }
  A.run(o.topOps);
}
