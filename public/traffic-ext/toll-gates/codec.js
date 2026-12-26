// public/data/toll-gates.bin: the surveyed toll plazas outside Seoul (scripts/build-toll-gates.mjs). Heads are read at once for the
// fee and the approach speed. What only the drawing needs (lanes, islands) stays packed until a plaza comes near.
//
// A gate: { name, x, z, angle, lo, hi, express, bridge, own (a landmark model stands there), was: 'x,z' of the mapped cluster it replaces or '', body }.
// Its body: { lanes: [{ o, v, dir, hipass, blue, path: [offset at each of SECTIONS or null] }],
//             islands: [{ a, b, back, front, booths: [lane index], measured }] }.
// The frame: v metres along the heading (sin angle, cos angle), offsets to the right of it. Tenths of a metre in the file.
import { byteReader, byteWriter } from '../../lib/varint.js';

export const TOLL_MAGIC = 0x31474c54; // 'TLG1'
export const SECTIONS = Array.from({ length: 13 }, (_, i) => (i - 6) * 10);
const d = v => Math.round(v * 10);

export function encodeGates(gates) {
  const w = byteWriter();
  for (let i = 0; i < 4; i++) w.out.push(TOLL_MAGIC >>> 8 * i & 255);
  w.u(gates.length);
  let px = 0, pz = 0;
  for (const g of gates) {
    const b = byteWriter(), x = d(g.x), z = d(g.z);
    b.u(g.lanes.length);
    let o = 0;
    for (const l of g.lanes) {
      b.u((l.dir > 0 ? 1 : 0) + (l.hipass ? 2 : 0) + (l.blue ? 4 : 0)); b.z(d(l.o) - o); b.z(d(l.v)); o = d(l.o);
      let p = 0; for (const s of l.path) if (s === null) b.u(0); else { const q = d(s) - o - p; b.u(1 + (q < 0 ? -2 * q - 1 : 2 * q)); p += q; }
    }
    b.u(g.islands.length);
    let a = 0;
    for (const s of g.islands) { b.z(d(s.a) - a); a = d(s.a); b.u(d(s.b) - a); b.u(d(s.back)); b.u(d(s.front)); b.u((s.measured ? 1 : 0) + 2 * s.booths.length); s.booths.forEach(i => b.u(i)); }
    w.text(g.name); w.z(x - px); w.z(z - pz); px = x; pz = z;
    w.u(Math.round((g.angle % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) * 1e4)); w.z(d(g.lo)); w.z(d(g.hi));
    w.u((g.express ? 1 : 0) + (g.bridge ? 2 : 0) + (g.was ? 4 : 0) + (g.own ? 8 : 0));
    if (g.was) { const [wx, wz] = g.was.split(',').map(Number); w.z(d(wx) - x); w.z(d(wz) - z); }
    w.u(b.out.length); for (const v of b.out) w.out.push(v);
  }
  return Uint8Array.from(w.out);
}

export function decodeGates(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer), r = byteReader(bytes, 4), out = [];
  if ((bytes[0] | bytes[1] << 8 | bytes[2] << 16 | bytes[3] << 24) !== TOLL_MAGIC) throw Error('Not a toll gate pack');
  let x = 0, z = 0;
  for (let n = r.u(); n > 0; n--) {
    const name = r.text(); x += r.z(); z += r.z();
    const angle = r.u() / 1e4, lo = r.z() / 10, hi = r.z() / 10, f = r.u(), was = f & 4 ? (x + r.z()) / 10 + ',' + (z + r.z()) / 10 : '', size = r.u(), at = r.at;
    out.push({ name, x: x / 10, z: z / 10, angle, lo, hi, express: !!(f & 1), bridge: !!(f & 2), own: !!(f & 8), was, body: () => gateBody(byteReader(bytes, at)) });
    r.skip(size);
  }
  if (r.at !== bytes.length) throw Error('Unexpected toll gate data');
  return out;
}
function gateBody(r) {
  const lanes = [], islands = [];
  let o = 0, a = 0;
  for (let n = r.u(); n > 0; n--) {
    const f = r.u(); o += r.z(); const v = r.z() / 10; let p = o;
    lanes.push({ o: o / 10, v, dir: f & 1 ? 1 : -1, hipass: !!(f & 2), blue: !!(f & 4), path: SECTIONS.map(() => { const q = r.u(); if (!q) return null; p += (q - 1) % 2 ? -q / 2 : (q - 1) / 2; return p / 10; }) });
  }
  for (let n = r.u(); n > 0; n--) { a += r.z(); const b = a + r.u(), back = r.u() / 10, front = r.u() / 10, f = r.u(); islands.push({ a: a / 10, b: b / 10, back, front, measured: !!(f & 1), booths: Array.from({ length: f >> 1 }, () => r.u()) }); }
  return { lanes, islands };
}
