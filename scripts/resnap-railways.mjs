#!/usr/bin/env node
// Move the ground tracks, masts and platforms of public/rail and the fences, footbridges and stairs of road-structures.bin with the ground after a
// terrain step. They store an absolute height, and build-railways.mjs needs the raw Overture file, which is not in the repo.
// Only rows that stood on the old ground move, by the change of the ground below them. Viaducts and tunnels stay.
//   node scripts/resnap-railways.mjs --from=<git rev with the old terrain tiles>
// Run it once per terrain step.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const FROM = process.argv.find(a => a.startsWith('--from='))?.slice(7), ON = 2.5, MIN = .05;
if (!FROM) throw new Error('--from=<git rev> is required');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1e9 });
// Only tiles whose bytes changed can move anything.
const changed = new Map(git('diff', '--name-only', FROM, '--', 'public/chunks').toString().split('\n')
  .filter(f => /height_-?\d+_-?\d+\.bin$/.test(f)).map(f => [f.match(/height_(.+)\.bin/)[1], [git('show', `${FROM}:${f}`), fs.readFileSync(path.join(ROOT, f))]]));
function height(b, x, z, tx, tz) {
  const cell = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14);
  const u = (x-tx*1000)/cell+halo, v = (z-tz*1000)/cell+halo, i = Math.floor(u), j = Math.floor(v), f = u-i, g = v-j;
  const h = (i, j) => b.readInt16LE(16+(j*n+i)*2)/10;
  return (h(i, j)*(1-f)+h(i+1, j)*f)*(1-g)+(h(i, j+1)*(1-f)+h(i+1, j+1)*f)*g;
}
let moved = 0, most = 0;
// Change of the ground at a row that stood on it, metres.
function shift(x, y, z) {
  const tx = Math.floor(x/1000), tz = Math.floor(z/1000), t = changed.get(tx+'_'+tz);
  if (!t) return 0;
  const a = height(t[0], x, z, tx, tz), d = height(t[1], x, z, tx, tz)-a;
  if (Math.abs(d) < MIN || Math.abs(y-a) > ON || Math.abs(y-a-d) < Math.abs(y-a)) return 0;
  moved++; most = Math.max(most, Math.abs(d));
  return d;
}

const dir = path.join(ROOT, 'public/rail');
for (const f of fs.readdirSync(dir)) {
  const file = path.join(dir, f), j = JSON.parse(fs.readFileSync(file)), was = moved;
  for (const rows of Object.values(j.t)) for (const [, p] of rows) {
    let x = 0, z = 0, s = 0, out = 0;
    for (let i = 0; i < p.length; i += 3) {
      x += p[i]; z += p[i+1]; s += p[i+2];
      const n = (s&3) === 1 ? s : ((s>>2)+Math.round(shift(x/10, (s>>2)/10, z/10)*10))*4+(s&3);
      p[i+2] = n-out; out = n;
    }
  }
  for (const rows of Object.values(j.m || {})) for (const m of rows) m[2] = Math.round((m[2]+shift(m[0], m[2], m[1]))*10)/10;
  for (const rows of Object.values(j.p || {})) for (const q of rows) q[2] += Math.round(shift(q[0][0]/10, q[2]/10, q[0][1]/10)*10);
  if (moved > was) fs.writeFileSync(file, JSON.stringify(j));
}

// Type 6: fences and walls with a base height, x and z in decimetres.
const file = path.join(ROOT, 'public/data/road-structures.bin'), b = fs.readFileSync(file), was = moved;
for (let k = 0, o = 8, n = b.readUInt32LE(4); k < n; k++) {
  const type = b[o], m = b.readUInt16LE(o+2);
  o += 4;
  for (let i = 0; i < m; i++, o += 10) if (type === 6) {
    const y = b.readInt16LE(o+8);
    b.writeInt16LE(y+Math.round(shift(b.readInt32LE(o)/10, y/10, b.readInt32LE(o+4)/10)*10), o+8);
  }
}

// Types 0 and 1: footbridges and their stairs. A deck keeps its room over the highest street below it, a stair stretches between.
const lift = (x, z) => {
  const tx = Math.floor(x/1000), tz = Math.floor(z/1000), t = changed.get(tx+'_'+tz);
  return t ? height(t[1], x, z, tx, tz)-height(t[0], x, z, tx, tz) : 0;
};
const items = [];
for (let k = 0, o = 8, n = b.readUInt32LE(4); k < n; k++) {
  const type = b[o], m = b.readUInt16LE(o+2), P = [];
  o += 4;
  for (let i = 0; i < m; i++, o += 10) if (type < 2) P.push({ x:b.readInt32LE(o)/10, z:b.readInt32LE(o+4)/10, y:b.readInt16LE(o+8)/10, o });
  if (type < 2 && P.length > 1) items.push({ type, P });
}
const spans = items.filter(i => i.type === 0);
for (const s of spans) {
  s.d = -Infinity;
  for (let i = 1; i < s.P.length; i++) {
    const a = s.P[i-1], c = s.P[i], n = Math.ceil(Math.hypot(c.x-a.x, c.z-a.z)/4) || 1;
    for (let q = 0; q <= n; q++) s.d = Math.max(s.d, lift(a.x+(c.x-a.x)*q/n, a.z+(c.z-a.z)*q/n));
  }
}
// Decks that touch move together.
for (let again = true; again;) {
  again = false;
  for (const s of spans) for (const q of spans) if (q.d < s.d && s.P.some(p => q.P.some(r => Math.hypot(p.x-r.x, p.z-r.z) < 1.5 && Math.abs(p.y-r.y) < 1))) { q.d = s.d; again = true; }
}
let bridges = 0, uneven = 0, longer = 0;
const STEEP = .8, ground = (x, z, k = 1) => { const tx = Math.floor(x/1000), tz = Math.floor(z/1000), t = changed.get(tx+'_'+tz); return t ? height(t[k], x, z, tx, tz) : null; };
const put = (p, d) => { if (Math.abs(d) >= .05) { b.writeInt16LE(Math.round((p.y+d)*10), p.o+8); bridges++; } };
for (const { type, P, d } of items) {
  if (type === 0) { for (const p of P) put(p, d); continue; }
  const top = P[0].y > P.at(-1).y ? P[0] : P.at(-1), foot = top === P[0] ? P.at(-1) : P[0];
  let up = null, near = 4;
  for (const s of spans) for (let i = 1; i < s.P.length; i++) {
    const a = s.P[i-1], c = s.P[i], ux = c.x-a.x, uz = c.z-a.z, t = Math.max(0, Math.min(1, ((top.x-a.x)*ux+(top.z-a.z)*uz)/(ux*ux+uz*uz || 1))), r = Math.hypot(top.x-a.x-ux*t, top.z-a.z-uz*t);
    if (r < near && Math.abs(top.y-a.y) < 1.5) { near = r; up = s.d; }
  }
  const low = lift(foot.x, foot.z), high = up ?? lift(top.x, top.z), rise = top.y-foot.y || 1;
  if (Math.abs(high-low) > 1.6) uneven++;
  // A stair that would climb steeper than STEEP grows away from the deck until it does not. Its foot stands on the ground there.
  const pitch = P.slice(1).reduce((s, p, i) => { const r = Math.hypot(p.x-P[i].x, p.z-P[i].z); return r > .3 ? Math.max(s, Math.abs(p.y-P[i].y)/r) : s; }, 0), grow = 1+(high-low)/rise, k = pitch*grow/STEEP;
  let fall = low;
  if (grow > 1 && k > 1) {
    let g = k;
    for (let q = 0; q < 4; q++) {
      const x = top.x+(foot.x-top.x)*g, z = top.z+(foot.z-top.z)*g, y = ground(x, z);
      if (y == null) break;
      fall = y+foot.y-ground(foot.x, foot.z, 0)-foot.y;
      g = Math.max(1, pitch*(1+(high-fall)/rise)/STEEP);
    }
    for (const p of P) { b.writeInt32LE(Math.round((top.x+(p.x-top.x)*g)*10), p.o); b.writeInt32LE(Math.round((top.z+(p.z-top.z)*g)*10), p.o+4); }
    longer++; console.log(`[resnap-railways] stair at ${foot.x},${foot.z} ${g.toFixed(2)} times as long`);
  }
  for (const p of P) put(p, fall+(high-fall)*(p.y-foot.y)/rise);
}
if (moved > was || bridges) fs.writeFileSync(file, b);
if (bridges) console.log(`[resnap-railways] ${bridges} points of footbridges and stairs, ${uneven} stairs stretched by more than 1.6 m, ${longer} made longer`);
console.log(`[resnap-railways] ${moved} points moved with the ground, at most ${most.toFixed(1)} m`);
