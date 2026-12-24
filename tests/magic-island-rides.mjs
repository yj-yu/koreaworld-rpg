// The rides of Magic Island move without a jump, start and end at rest, pull no harder than a real ride, and stay clear of the island.
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { LENGTH, STAY, G, stage, drop, swing, bungee, chairs, pipe, fare, opened, raised, dropSpeed } from '../public/rides/ride-motion.js';

// ---- motion: values run on smoothly, and begin and end where the riders got on ----
const H = 1 / 240, whole = a => Math.abs(a / (2 * Math.PI) - Math.round(a / (2 * Math.PI))) < 1e-6;
const ways = {
  drop: [drop, { y: [27, 40], turn: [1, 2] }], swing: [swing, { a: [1, 2], turn: [2, 2] }], bungee: [bungee, { y: [14, 14] }],
  chairs: [chairs, { turn: [2, 2], lean: [1, 2] }], spin: [pipe, { u: [2, 2.5], turn: [2, 2] }],
};
for (const [kind, [f, limits]] of Object.entries(ways)) {
  const T = LENGTH[kind], a = f(0), b = f(T);
  for (const [k, [fast, hard]] of Object.entries(limits)) {
    const same = k === 'turn' ? whole(b[k] - a[k]) : Math.abs(b[k] - a[k]) < 1e-6;
    assert.ok(same, `${kind} ${k} ends where it began: ${a[k]} ${b[k]}`);
    assert.deepEqual([f(-5)[k], f(T + 5)[k]].map(v => +(v - (v > 1 && k === 'turn' ? b[k] : a[k])).toFixed(6)), [0, 0], `${kind} ${k} rests between runs`);
    let v0 = 0, p0 = a[k];
    for (let t = H; t < T + 1; t += H) {
      const p = f(t)[k], v = (p - p0) / H, pull = Math.abs(v - v0) / H;
      assert.ok(Math.abs(v) < fast, `${kind} ${k} at ${t.toFixed(2)} s: speed ${v.toFixed(2)}`);
      assert.ok(Math.abs(v - v0) < hard * .02 + hard * H * 3, `${kind} ${k} at ${t.toFixed(2)} s: jump in speed ${(v - v0).toFixed(3)} (${pull.toFixed(1)})`);
      p0 = p; v0 = v;
    }
  }
}
// the drop: over 90 km/h, and brakes a rider can stand
assert.ok(dropSpeed * 3.6 > 85 && dropSpeed * 3.6 < 100);
{ let worst = 0; for (let t = 1; t < LENGTH.drop; t += .01) worst = Math.max(worst, Math.abs(drop(t + .02).y - 2 * drop(t).y + drop(t - .02).y) / .0004); assert.ok(worst < 3.5 * G, `drop tower brakes at ${(worst / G).toFixed(1)} g`); }

// ---- timetable ----
for (const kind of Object.keys(LENGTH)) {
  let waits = 0; const D = LENGTH[kind] + STAY;
  for (let t = 0; t < D; t += .25) { const s = stage(kind, 1.8e9 + t); assert.ok(s.left > 0 && s.left <= D && s.t >= 0 && s.t <= LENGTH[kind]); waits += !s.on; }
  assert.ok(Math.abs(waits / 4 - STAY) < .6);
  // the shoulder bars are open while people change places, and closed whenever the ride moves
  for (let t = 0; t < D; t += .25) { const s = stage(kind, 1.8e9 + t), up = raised(s); if (s.on) assert.equal(up, 0); else if (s.left > 4 && s.left < STAY - 1.5) assert.equal(up, 1); }
}
assert.deepEqual([fare(30, 12), fare(15, 12), fare(8, 12), fare(30, 17)], [67000, 58000, 50000, 55000]);
assert.deepEqual([9.9, 10, 21.9, 22].map(opened), [false, true, true, false]);

// ---- the shapes ----
const buf = read('public/rides/magic-island.bin'), cut = buf.indexOf(10) + 1, head = JSON.parse(buf.subarray(0, cut)), { n, i, parts } = head;
assert.equal(buf.length, cut + n * 16 + i * 2);
assert.ok(buf.length < 310e3 && gzipSync(buf).length < 120e3 && i / 3 < 8100, `${i / 3} triangles, ${buf.length} bytes`);
assert.deepEqual(parts.map(p => p.name).sort(), ['bungee', 'bungee-bars', 'chairs', 'disc', 'disc-bars', 'drop', 'drop-bars', 'spin', 'spin-bars', 'swing', 'tent']);
const by = Object.fromEntries(parts.map(p => [p.name, p])), P = k => [0, 1, 2].map(a => buf.readInt16LE(cut + k * 8 + a * 2) / 100);
for (let k = 0; k < i; k++) assert.ok(buf.readUInt16LE(cut + n * 16 + k * 2) < n);
let last = 0; for (const p of [...parts].sort((a, b) => a.verts[0] - b.verts[0])) { assert.equal(p.verts[0], last); last = p.verts[1]; } assert.equal(last, n);
for (const [kind, count] of [['drop', 20], ['disc', 20], ['bungee', 4], ['chairs', 12], ['spin', 12]]) { const [r, , c] = by[kind].seats; assert.ok(c >= count && 2 * Math.PI * r / c > .55, `${kind} has ${c} seats at ${r} m`); }

// Bulbs that glow after dark: 20 round the tent, and some on the drop tower, the great swing and the turning disc.
{ const lamps = {}; for (const p of parts) for (let k = p.verts[0]; k < p.verts[1]; k++) if (buf[cut + n * 12 + k * 4 + 3] === 0) lamps[p.name] = (lamps[p.name] || 0) + 1; assert.deepEqual(Object.keys(lamps).sort(), ['disc', 'drop', 'spin', 'tent']); assert.ok(Object.values(lamps).every(v => v >= 60)); }
// Light on the ground after dark: the lamp posts of the model and its shop windows, all of them on the island.
assert.ok(head.lamps.length > 40 && head.shops.length > 120 && head.lamps.length + head.shops.length < 260); for (const [x, z, y] of [...head.lamps, ...head.shops]) assert.ok(Math.hypot(x, z) < 160 && y >= .9 && y < 11);
for (const s of head.shops) assert.ok(Math.abs(Math.hypot(s[3], s[4]) - 1) < .02);

// The swing passes clear of the ground at every angle.
{
  const { at, verts: [a, b] } = by.disc; let low = 1e9;
  for (let t = 0; t < LENGTH.swing; t += .2) { const s = swing(t).a, c = Math.cos(s), q = Math.abs(Math.sin(s)); for (let k = a; k < b; k += 5) { const [x, y, z] = P(k); low = Math.min(low, at[1] + y * c - Math.hypot(x, z) * q); } }
  assert.ok(low > 1, `the disc comes down to ${low.toFixed(2)} m, and the ground is at 1.0`);
}

// ---- words ----
const en = JSON.parse(read('public/i18n/en.json')), src = read('public/rides/magic-island.js', 'utf8');
const said = [...src.matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g)].map(m => m[1]); assert.ok(said.length > 15);
for (const s of said) assert.ok(en[s] && !/[가-힣]/.test(en[s]), 'English for ' + s);
console.log('magic-island-rides', i / 3, 'triangles', buf.length, 'bytes', Object.entries(LENGTH).map(([k, v]) => k + ' ' + v.toFixed(0) + ' s').join(', '));
