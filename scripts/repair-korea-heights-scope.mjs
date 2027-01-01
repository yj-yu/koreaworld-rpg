#!/usr/bin/env node
// public/korea/m_*.bin: undo scripts/fill-korea-heights.py (80c0ff142) where it went outside the Overture patch scope.
//   Seoul-listed chunks (public/chunks/manifest.json) and chunks whose centre is outside the South Korea region rule
//   (data/overture-korea-cores.json, makeInRegion in scripts/patch-korea-buildings-overture.mjs) get back their slot bytes from
//   PRE_REV (80c0ff142^, the tiles before the fill): no fill height, no hdr bit 12 there (tests/korea-overture-buildings.mjs,
//   tests/korea-overture-nationwide.mjs). Slots inside the scope (the fill's real work) are left as they are.
// Idempotent: a slot that already equals PRE_REV is untouched and a tile is written only when one of its slots changed,
//   so it can be rerun at merge time and after the fill script reruns (the fill script now skips these slots itself).
// Usage: node scripts/repair-korea-heights-scope.mjs [--check]   (--check: exit 1 when a tile would change; needs git history)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { SKRB_MAGIC, CHUNK, toLL, makeInRegion } from './patch-korea-buildings-overture.mjs';
import { clearSlot } from './lib/regional-estates.mjs'; // houses cleared for new estates stay away

export const PRE_REV = '488bb3b6d';
const ROOT = path.resolve(import.meta.dirname, '..'), KD = path.join(ROOT, 'public/korea'), CHECK = process.argv.includes('--check');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
try { git('cat-file', '-e', `${PRE_REV}^{commit}`); } catch { console.error(`[korea-heights-scope] ${PRE_REV} not in git history`); process.exit(2); }
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const inR = makeInRegion(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/overture-korea-cores.json'), 'utf8')).region);
const outOfScope = (tx, tz) => { if (manifest.chunks?.[`${tx},${tz}`]) return true; const [la, lo] = toLL((tx + 0.5) * CHUNK, (tz + 0.5) * CHUNK); return !inR(lo, la); };
const HDR = 4 + 1025 * 4;
const slots = u8 => { const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); assert(dv.getUint32(0, true) === SKRB_MAGIC, 'magic'); const o = []; for (let i = 0; i <= 1024; i++) o.push(dv.getUint32(4 + i * 4, true)); return o; };
function assert(c, m) { if (!c) throw new Error(m); }
let tiles = 0, written = 0, restored = 0;
for (const f of fs.readdirSync(KD).filter(n => /^m_-?\d+_-?\d+\.bin$/.test(n)).sort()) {
  const [gx, gz] = f.slice(2, -4).split('_').map(Number);
  // only tiles with an out-of-scope slot
  let any = false;
  for (let sl = 0; sl < 1024 && !any; sl++) any = outOfScope(gx * 32 + (sl & 31), gz * 32 + (sl >> 5));
  if (!any) continue;
  tiles++;
  const cur = zlib.inflateRawSync(fs.readFileSync(path.join(KD, f)));
  let pre;
  try { pre = zlib.inflateRawSync(git('show', `${PRE_REV}:public/korea/${f}`)); } catch { continue; }
  const oc = slots(cur), op = slots(pre), parts = [];
  let changed = false;
  for (let sl = 0; sl < 1024; sl++) {
    const a = cur.subarray(oc[sl], oc[sl + 1]);
    if (outOfScope(gx * 32 + (sl & 31), gz * 32 + (sl >> 5))) {
      const b = clearSlot(pre.subarray(op[sl], op[sl + 1]), gx * 32 + (sl & 31), gz * 32 + (sl >> 5));
      if (Buffer.compare(a, b) !== 0) { changed = true; restored++; parts.push(b); continue; }
    }
    parts.push(a);
  }
  if (!changed) continue;
  written++;
  if (CHECK) continue;
  // header (magic, 1025 slot offsets) + slot bytes + anything after the last slot as before
  const tail = cur.subarray(oc[1024]), body = Buffer.concat(parts), out = Buffer.alloc(HDR + body.length + tail.length), dv = new DataView(out.buffer, out.byteOffset, out.byteLength);
  dv.setUint32(0, SKRB_MAGIC, true);
  let o = HDR;
  for (let sl = 0; sl < 1024; sl++) { dv.setUint32(4 + sl * 4, o, true); o += parts[sl].length; }
  dv.setUint32(4 + 1024 * 4, o, true);
  body.copy(out, HDR); tail.copy(out, HDR + body.length);
  assert(oc[0] === HDR, `${f} header size`);
  fs.writeFileSync(path.join(KD, f), zlib.deflateRawSync(out, { level: 9, memLevel: 9 }));
}
console.log(`[korea-heights-scope] tiles with out-of-scope slots ${tiles}, slots restored ${restored}, tiles ${CHECK ? 'to write' : 'written'} ${written}`);
if (CHECK && written) process.exit(1);
