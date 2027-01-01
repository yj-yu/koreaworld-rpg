// Mannyeongyo, Yeongsan (Treasure 564): one stone arch of 1780, rebuilt 1892, over the stream below Namsan.
// Known (https://ko.wikipedia.org/wiki/창녕_영산_만년교 and heritage pages, recalled): about 13.5 m long, 3 m wide, arch span 11 m, 5 m high; ring of
// dressed granite, spandrels of round field stones, earth on the deck. Place and angle from an aerial view, look from
// public tourism photographs. Estimated: stone sizes. The game's ground has no stream bed here, so the arch stands
// 2.2 m into the ground and short earth ramps lead to the deck; the real deck meets the banks.
import { addBox, createLeveled, mulberry32 } from '../leveled-kit.mjs';
import { place, boxPts, tone } from './hanok.mjs';

const F = { ry: Math.atan2(-11.8, 4.5) }, S0 = -2.2, HL = 6.75, W = 1.5, R = 5.5, H = 5.0, RAMP = 2.7;
export const SITE = { lat: 35.453665, lon: 128.529822, near: 700, name: '창녕 영산 만년교', nameEn: 'Mannyeongyo Bridge, Changnyeong', gu: '경남 창녕군',
  notes: 'Length 13.5 m, width 3 m, arch span 11 m and height 5 m as given for Treasure 564 (recalled heritage figures); place and angle from an aerial view, look compared with public tourism photographs. Estimated: stone sizes. The arch is set 2.2 m into the ground with added earth ramps because the game terrain has no stream bed here.',
  note: '영산 만년교의 둥근 홍예와 울퉁불퉁한 자연석 옆면, 흙을 덮은 굽은 다리 윗면이 실제 방향대로 놓여 걸어서 건널 수 있습니다.' };
export const POLY = [[-9.6, -7], [9.6, -7], [9.6, 7], [-9.6, 7]].map(([a, c]) => [a * Math.cos(F.ry) + c * .35 * Math.sin(F.ry), -a * Math.sin(F.ry) + c * .35 * Math.cos(F.ry)].map(v => +v.toFixed(1)));
const deck = x => { const a = Math.abs(x); return a <= HL ? 3.6 - 1.75 * (a / HL) ** 2 : Math.max(.12, 1.85 - (a - HL) * .64); };
const intr = x => Math.abs(x) >= R ? null : S0 + H * Math.sqrt(1 - (x / R) ** 2), ring = (a, t = 0) => [Math.cos(a) * (R + t), S0 + Math.sin(a) * (H + t)];

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .9, metal: 0 } }), { b, d } = L, rng = mulberry32(1780), ST = [0x8a7361, 0x7d6a5b, 0x93806d, 0x75675c, 0x9a8773, 0x84776a], pick = () => tone(ST[rng() * 6 | 0], .85 + rng() * .3);
  place(L, F, () => {
    const end = HL + RAMP;
    for (const s of [-1, 1]) {
      const z = s * W, n = [0, 0, s];
      // backing sheet between the ring and the deck, then the field stones on it
      const N = 26; for (let i = 0; i < N; i++) { const [x, u] = [-end + 2 * end * i / N, -end + 2 * end * (i + 1) / N], lo = v => intr(v) ?? -2.6; const cut = [x, u]; if ((Math.abs(x) - R) * (Math.abs(u) - R) < 0) cut.splice(1, 0, Math.sign(x + u) * R);
        for (let k = 0; k + 1 < cut.length; k++) { const [p, q] = [cut[k], cut[k + 1]], m = (p + q) / 2, f = v => Math.abs(m) > R ? -2.6 : Math.abs(v) >= R - 1e-6 ? S0 : lo(v); b.pushQuad(0, [p, f(p), z], [q, f(q), z], [q, deck(q), z], [p, deck(p), z], 0x6a5d51, n); } }
      const rows = 21, h = .29; for (let r = 0; r < rows; r++) { const y = -2 + r * h; let x = -end + rng() * .3;
        while (x < end) { const w = .24 + rng() * .42, c = x + w / 2, y1 = y + h, top = Math.min(deck(x + .04), deck(x + w)), rr = Math.hypot(c / (R + .62), (y + h / 2 - S0) / (H + .62)), inside = y + h * .8 > S0 && rr < 1.03;
          if (!inside && top > y + .1 && y > -1.5) { const t = Math.min(y1, top), g = .02, j = () => (rng() - .5) * .16, o = z + s * (.05 + rng() * .06), near = r > 2; const v = [[x + g, y + g + j() * .5], [x + w * .5, y + g * .6], [x + w - g, y + g + j() * .5], [x + w - g * .6, (y + t) / 2], [x + w - g - .03, t - g], [x + w * .5, t - g * .5], [x + g + .03, t - g + j() * .3], [x + g * .6, (y + t) / 2]], col = pick(); const B = b;
            const a = v.map(p => [p[0], p[1], o]); if (B === b) b.pushQuad(0, a[0], a[2], a[4], a[6], col, n); }
          x += w; } }
      // dressed ring stones
      const M = 25; for (let i = 0; i < M; i++) { const a0 = Math.PI * i / M, a1 = Math.PI * (i + 1) / M, g = .006, P = (a, t, o) => { const [x, y] = ring(a, t); return [x, y, s * (W + o)]; }, c = tone(0xa08d7a, .86 + rng() * .26), t = .5 + rng() * .1;
        b.pushQuad(0, P(a0 + g, 0, .1), P(a1 - g, 0, .1), P(a1 - g, t, .1), P(a0 + g, t, .1), c, n); d.pushQuad(0, P(a0 + g, t, .1), P(a1 - g, t, .1), P(a1 - g, t, 0), P(a0 + g, t, 0), tone(c, .8), [0, 1, 0]); }
      // edge stones along the deck
      for (let x = -end; x < end - .2;) { const w = Math.min(end - x, .45 + rng() * .45), hh = .1 + rng() * .16, y = deck(x + w / 2), c = pick(); b.pushQuad(0, [x + .02, deck(x) - .1, z + s * .12], [x + w - .02, deck(x + w) - .1, z + s * .12], [x + w - .06, deck(x + w) + hh, z + s * .06], [x + .06, deck(x) + hh, z + s * .06], c, [0, .3, s]); b.pushQuad(0, [x + .06, deck(x) + hh, z + s * .06], [x + w - .06, deck(x + w) + hh, z + s * .06], [x + w - .04, deck(x + w) + hh * .8, z - s * .22], [x + .04, deck(x) + hh * .8, z - s * .22], tone(c, 1.12), [0, 1, 0]); d.pushQuad(0, [x + .04, deck(x) + hh * .8, z - s * .22], [x + w - .04, deck(x + w) + hh * .8, z - s * .22], [x + w, deck(x + w), z - s * .28], [x, deck(x), z - s * .28], tone(c, .85), [0, 0, -s]); x += w; }
    }
    // barrel of the vault in long blocks
    const M = 25; for (let i = 0; i < M; i++) for (let k = 0; k < 3; k++) { const a0 = Math.PI * i / M, a1 = Math.PI * (i + 1) / M, z0 = -W - .1 + (2 * W + .2) * k / 3, z1 = z0 + (2 * W + .2) / 3, [p, q] = [ring(a0), ring(a1)]; b.pushQuad(0, [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1], tone(0x94836f, .8 + rng() * .3), [-p[0], -p[1] - .01, 0]); }
    // earth and pebbles on the deck
    const N = 26; for (let i = 0; i < N; i++) { const [x, u] = [-end + 2 * end * i / N, -end + 2 * end * (i + 1) / N], mid = v => deck(v) + .06; for (const s of [-1, 1]) b.pushQuad(0, [x, deck(x), s * W], [u, deck(u), s * W], [u, mid(u), 0], [x, mid(x), 0], tone(0x9c8a70, .94 + rng() * .12), [0, 1, 0]); }
    for (let i = 0; i < 90; i++) { const x = (rng() - .5) * 2 * (HL + 3), z = (rng() - .5) * 2.4, r = .05 + rng() * .1, y = deck(x) + .075, c = pick(); d.pushQuad(0, [x - r, y, z], [x, y, z - r], [x + r, y, z], [x, y, z + r], c, [0, 1, 0]); }
    addBox(b, end - .3, end + .2, -1.5, .35, 2.5, 3.1, 0xa59d90); addBox(b, end - .22, end + .12, .35, 1.75, 2.62, 2.98, 0x8d877d);
    for (let i = 0; i < 3; i++) d.pushQuad(0, [end - .15, 1.35 - i * .36, 2.99], [end + .05, 1.35 - i * .36, 2.99], [end + .05, 1.6 - i * .36, 2.99], [end - .15, 1.6 - i * .36, 2.99], 0x6a655d, [0, 0, 1]);
  });
  return L;
}
// The deck is walkable: short blocks at each step height, none under the arch.
export const COLL = () => { const o = []; for (let x = -HL - RAMP; x < HL + RAMP; x += .6) { const m = x + .3, u = intr(m); if (deck(m) < .35) continue; o.push({ pts: boxPts(F, x, x + .6, -W, W), h: +deck(m).toFixed(2) }); } return o; };
