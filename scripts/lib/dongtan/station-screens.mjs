// Procedural cream screens. The crossed joints, backing and reflected
// light are painted here. No photo, sign or display content is sampled.
import { paint } from '../leveled-glass.mjs';
import { edge, GLASS } from '../leveled-kit.mjs';
import { ash, shadow, metal, panel, stone } from './glass.mjs';
import { doors } from './shopfronts.mjs';

export function screens(L) {
  const { day, night } = L;
  for (let v = 24; v < 76; v++) for (let u = 0; u < 193; u++) {
    // The repeat is 48 rows tall. The first and last texels here
    // provide a gutter, so the lobbies never bleed into the veil.
    const y = 74 - v, a = u + .5 * y, b = u - y;
    const seam = (k, n) => Math.abs(k - Math.round(k / n) * n) < .55;
    const cut = seam(a, 12) || seam(b, 16) || seam(u * 2 + y, 16);
    const light = .69 + .089 * Math.cos(u * Math.PI / 32) ** 6;
    const dot = (u + 3 * y) % 5 === 0;
    const k = (dot ? -17 : cut ? 18 : -7) + 4 * Math.cos(Math.PI * a / 6);
    paint(day, u, v, [232 + k, 220 + k, 205 + k]);
    paint(night, u, v, [204 + k, 175 + k, 133 + k].map(c => light * c * (dot ? .72 : .86)));
  }
  // Use the other 63 columns for two static glass ribbons at the
  // northeast corner. Draw the colours directly into the same maps.
  const colors = [[17, 62, 72], [41, 153, 162], [128, 202, 204], [214, 176, 105],
    [165, 83, 45], [228, 169, 91], [239, 224, 202]];
  const { sin, cos, abs, floor } = Math;
  for (let y = 24; y < 76; y++) for (let x = 193; x < 256; x++) {
    const u = (x - 193) / 62, v = (y - 24) / 52, grain = sin(x * 27 + 13 * y);
    const k = v + .15 * sin(6 * u + v) + .12 * cos(12 * u + 5 * v) + .052 * sin(x);
    const a = .55 * sin(k * 6) + .25 * sin(k * 31 + u * 10) + .12 * cos(k * 8 + u * 42);
    const idx = Math.min(6, Math.max(0, floor(3.4 + a * 3.7)));
    const tone = colors[idx].map(c => c + 7 * grain + 23 * sin(k * 18) + 46 * abs(cos(k * 69)) ** 24);
    paint(day, x, y, tone);
    paint(night, x, y, tone.map(c => c * .81));
  }
  // Milk glass and the pale green vestibules read differently from
  // the smoked glass around the lower shops. Preserve their mullions.
  for (const i of [3, 4, 5]) {
    for (let x = 0; x < 32; x++) for (let y = 4; y < 24; y++) {
      const bar = x % 8 < 1 || y === 16;
      const factor = bar ? .58 : .87 + .08 * cosShade(x, y);
      const rgb = i === 5 ? [140, 188, 187] : [205, 221, 223];
      paint(day, 32 * i + x, y, rgb.map(c => c * factor));
      const emission = i === 3 ? [241, 225, 184] : i === 4 ? [169, 192, 203] : [68, 97, 97];
      paint(night, 32 * i + x, y, emission.map(c => c * factor));
    }
  }
}

function cosShade(x, y) {
  return Math.cos(.51 * x) + Math.sin(.23 * y);
}

// Clay panels stand a little proud of the floor-to-floor windows.
export function veil(L, e, a, c, y, top, off = .8) {
  if (a >= c || y >= top) return;
  const { b, d } = L;
  const n = Math.ceil((c - a) / 30);
  for (let i = 0; i < n; i++) {
    const s = a + (c - a) * i / n, t = a + (c - a) * (i + 1) / n;
    for (let low = y; low < top; low += 8) {
      const high = Math.min(top, low + 8);
      if (!b.pushQuad(GLASS, ...panel(e, s, t, low, high, off), 0xffffff))
        throw Error('Collapsed panel');
      const u = 2 / 256, v = (2 + (t - s) * 6.2) / 256;
      const l = 74 / 256, h = (74 - (high - low) * 6) / 256;
      (b.buckets[GLASS].uv ??= []).push(u, l, u, h, v, h, v, l);
    }
  }
  e.quad(d, a, c, top - .28, top, off + .05, metal);
  for (const x of [a, c]) b.pushQuad(0, e.p(x, y), e.p(x, y, off), e.p(x, top, off), e.p(x, top), ash);
  b.pushQuad(0, e.p(a, y), e.p(a, y, off), e.p(c, y, off), e.p(c, y), shadow);
  b.pushQuad(0, e.p(a, top), e.p(a, top, off), e.p(c, top, off), e.p(c, top), metal);
}

// The station entrance has a two-storey opening, then a backlit veil
// rising to the parapet. The return around the corner is one tall lantern.
export function portal(L, e, deck, primary) {
  const { b, d } = L, { len: w } = e;
  const left = primary ? w * .57 : w * .1;
  const right = primary ? w - 16 : left + 24, head = primary ? 26 : 28;
  const start = primary ? 2.4 : 4.38;
  const bank = (s, t, lo, hi, type) => {
    const n = Math.max(1, Math.round((t - s) / 4));
    for (let j = 0; j < n; j++) {
      const x = s + (t - s) * j / n, y = s + (t - s) * (j + 1) / n;
      L.foyer(b, panel(e, x, y, lo, hi, .09), type, 0xadc9d2);
      e.quad(d, x, x + .14, lo, hi, .32, stone);
      if (type === 4) e.quad(d, x + .17, x + .35, lo, hi, .114, 0xb9d2d2);
      if (hi - lo > 10) e.bar(d, x - .09, x + .09, lo + .3, hi, .29, .66, metal);
    }
    for (let y = lo + 4.95; y < hi; y += 4.95) e.quad(d, s, t, y, y + .12, .26, shadow);
  };
  e.quad(b, 0, w, -9, deck, 0, 0x847a71);
  veil(L, e, start, left, -.7, head, 1.06);
  if (primary) {
    const s = w * .22;
    veil(L, e, start, s, head, deck, 1.09);
    veil(L, e, s, w - 3.6, head, deck, 1.86);
    veil(L, e, right, w - 3.6, 9.5, head, 1.86);
    e.bar(b, s, right, head - 1.3, head, .32, 1.24, shadow);
    L.light(b, panel(e, s, right, head - 1, head - .18, 1.29), 'lobby');
    e.bar(b, s - .76, s + .23, 0, head, .6, 1.27, stone);
    bank(right, w, -.6, 9.5, 6);
    bank(w - 3.6, w, 9.5, deck, 3);
    // Two display bands without wording or commercial imagery.
    for (let i = 0; i < 2; i++) {
      const y = 1.34 + i * 3.82;
      e.bar(b, right + .89, w, y, y + 3.56, .35, 1.73, shadow);
      const low = (i ? 48 : 73) / 256, hi = (i ? 26 : 51) / 256;
      if (!b.pushQuad(GLASS, ...panel(e, right + 1, w - .09, y + .09, y + 3.47, 1.82), 0xffffff))
        throw Error('Missing display');
      (b.buckets[GLASS].uv ??= []).push(.765, low, .765, hi, .99, hi, .99, low);
    }
  } else {
    veil(L, e, start, w, head, deck);
    veil(L, e, right, w, -.7, head);
    bank(0, start, -1.1, deck, 3);
    L.light(b, panel(e, left, right, head - .56, head, .35), 'white');
  }
  if (primary) bank(0, start, -.2, deck, 7);
  bank(left, right, -1.6, 10.12, 5);
  bank(left, right, 10.12, head - 1.3, 4);
  for (let i = 0; i <= 8; i++) {
    const x = left + i * (right - left) / 8;
    e.bar(b, x - .14, x + .14, 10.12, head - 1.28, .26, .91, stone);
    L.light(d, panel(e, x - .07, x + .07, 10.32, head - 1.3, .98), 'pearl');
  }
  const c = (left + right) / 2;
  doors(L, e, c - 6.1, c + 6.1, 0, 4.76, primary ? 4 : 2.62, metal);
}

export function atrium(L, deck) {
  const { b, d } = L;
  const e = edge([61.5, 32.6], [-28, 32.6]);
  e.quad(b, 0, e.len, 11.6, deck, 0, ash);
  for (const [s, t] of [[0, 15], [50, e.len]]) veil(L, e, s, t, 11.72, deck, .6);
  for (let i = 0; i < 10; i++) {
    const x = 15 + i * 3.5;
    L.foyer(b, panel(e, x, x + 3.5, 11.7, 31.4, .06), i % 4 === 0 ? 7 : 4, 0xb0c3c1);
    e.bar(d, x, x + .16, 11.8, 31.4, 0, .71, stone);
    e.quad(d, x, x + .14, 11.8, 31.4, .8, metal);
  }
  e.bar(b, 15, 50, 31.43, 31.87, 0, 2.1, metal);
  e.quad(b, 15, 50, 31.88, deck, .24, shadow);
  doors(L, e, 25, 37, 11.77, 4.27, 3.44, ash);
}
