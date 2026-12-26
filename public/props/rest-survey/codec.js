// public/props/rest-survey/tiles/<gx>_<gz>.bin (64 km squares): surveyed service areas and rest stops outside Seoul, laid out by
// scripts/build-rest-survey.mjs. Measured (NGII HD road map): outline, lanes, painted lines, name, direction, which facilities
// exist. Estimated: bays, buildings, what is paved inside a service area. Lengths are tenths of a metre from the site's origin.
//
// A site: { kind (1 service area, 2 rest stop), id (site of props/rest-areas.json or -1), name, toward, gas, lpg, ev, toilet,
//   x, z (point on the expressway beside it), ux, uz (heading of its traffic), hw (half width of the carriageway),
//   ring, lines: [{ yellow, P }], paths: [{ role: 'in' | 'through' | 'out', P }], ramps: [P], strips: [{ k, m, n0, n1 }],
//   runs: [{ kind, x, z, dx, dz, side, n }], buildings: [{ kind, x, z, hu, hn }] }, all points [x, z] in the world.
import { byteReader, byteWriter } from '../../lib/varint.js';

export const REST_MAGIC = 0x31545352, TILE = 64000; // 'RST1'
export const tileOf = (x, z) => Math.floor(x / TILE) + '_' + Math.floor(z / TILE);
const ROLES = ['in', 'through', 'out'], d = v => Math.round(v * 10);
const turn = (x, z) => Math.round((Math.atan2(x, z) / (2 * Math.PI) + 1) % 1 * 1e5) % 1e5;

export function encodeRests(sites) {
  const w = byteWriter(); let px = 0, pz = 0;
  for (let i = 0; i < 4; i++) w.out.push(REST_MAGIC >>> 8 * i & 255);
  w.u(sites.length);
  for (const s of sites) {
    const X = d(s.x), Z = d(s.z);
    const line = P => { let a = 0, b = 0; w.u(P.length); for (const p of P) { const x = d(p[0]) - X, z = d(p[1]) - Z; w.z(x - a); w.z(z - b); a = x; b = z; } };
    const list = (L, f) => { w.u(L.length); L.forEach(f); };
    w.z(X - px); w.z(Z - pz); px = X; pz = Z;
    w.u((s.kind === 2 ? 1 : 0) + (s.gas ? 2 : 0) + (s.lpg ? 4 : 0) + (s.ev ? 8 : 0) + (s.toilet ? 16 : 0)); w.u(s.id + 1); w.text(s.name); w.text(s.toward);
    w.u(turn(s.ux, s.uz)); w.u(d(s.hw)); line(s.ring);
    list(s.lines, l => { w.u(l.yellow ? 1 : 0); line(l.P); });
    list(s.paths, p => { w.u(ROLES.indexOf(p.role)); line(p.P); });
    list(s.ramps, line);
    let k = 0, n = 0; list(s.strips, q => { w.z(q.k - k); w.u(q.m); w.z(d(q.n0) - n); w.u(d(q.n1) - d(q.n0)); k = q.k; n = d(q.n0); });
    list(s.runs, r => { w.u(r.kind * 2 + (r.side > 0 ? 1 : 0)); w.z(d(r.x) - X); w.z(d(r.z) - Z); w.u(turn(r.dx, r.dz)); w.u(r.n); });
    list(s.buildings, b => { w.u(b.kind); w.z(d(b.x) - X); w.z(d(b.z) - Z); w.u(d(b.hu)); w.u(d(b.hn)); });
  }
  return Uint8Array.from(w.out);
}

export function decodeRests(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer), r = byteReader(bytes, 4), out = [];
  if ((bytes[0] | bytes[1] << 8 | bytes[2] << 16 | bytes[3] << 24) !== REST_MAGIC) throw Error('Not a rest area tile');
  let X = 0, Z = 0;
  const line = () => { let a = X, b = Z; return Array.from({ length: r.u() }, () => [(a += r.z()) / 10, (b += r.z()) / 10]); };
  const list = f => Array.from({ length: r.u() }, f), dir = () => { const a = r.u() / 1e5 * 2 * Math.PI; return [Math.sin(a), Math.cos(a)]; };
  for (let n = r.u(); n > 0; n--) {
    X += r.z(); Z += r.z();
    const f = r.u(), id = r.u() - 1, name = r.text(), toward = r.text(), [ux, uz] = dir(), hw = r.u() / 10;
    let k = 0, a = 0;
    out.push({ kind: f & 1 ? 2 : 1, gas: !!(f & 2), lpg: !!(f & 4), ev: !!(f & 8), toilet: !!(f & 16), id, name, toward, x: X / 10, z: Z / 10, ux, uz, hw, ring: line(),
      lines: list(() => ({ yellow: r.u() === 1, P: line() })), paths: list(() => ({ role: ROLES[r.u()], P: line() })), ramps: list(line),
      strips: list(() => { k += r.z(); const m = r.u(); a += r.z(); return { k, m, n0: a / 10, n1: (a + r.u()) / 10 }; }),
      runs: list(() => { const q = r.u(), x = (X + r.z()) / 10, z = (Z + r.z()) / 10, [dx, dz] = dir(); return { kind: q >> 1, side: q & 1 ? 1 : -1, x, z, dx, dz, n: r.u() }; }),
      buildings: list(() => ({ kind: r.u(), x: (X + r.z()) / 10, z: (Z + r.z()) / 10, hu: r.u() / 10, hn: r.u() / 10 })) });
  }
  if (r.at !== bytes.length) throw Error('Unexpected rest area data');
  return out;
}
