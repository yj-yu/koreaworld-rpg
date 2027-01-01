// Readers for the regional road and building tiles (public/korea/r_*.bin carriageways, public/korea/m_*.bin footprints), read only,
// the same formats src/korea-stream.js reads. Lifted from scripts/bake-regional-subway.mjs (which keeps its own copy) for bakes that
// place things on regional streets. createKoreaTiles(ROOT) -> { O, xz, segP, around, segsNear, inRoad, inBld, bldsNear }
//   segsNear entries [ax, az, bx, bz, half width, class]; bldsNear entries { P (polygon x, z, ...), x0, z0, x1, z1 }.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

export function createKoreaTiles(ROOT, { buildingQuant = 0 } = {}) {
  const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
  const xz = (lo, la) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
  const segP = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return [Math.hypot(x - ax - dx * t, z - az - dz * t), ax + dx * t, az + dz * t, dx, dz]; };

  // regional road tiles, the same reader as scripts/build-korea-railways.mjs (carriageways: class <= 5, not flagged)
  const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8')), rSet = new Set();
  for (let i = 0; i < atlas.rTiles.length; i += 2) rSet.add(atlas.rTiles[i] + '_' + atlas.rTiles[i + 1]);
  const rMac = new Map(), rGrid = new Map(), G = 20, gk = (x, z) => Math.floor(x / G) + ',' + Math.floor(z / G), slotDone = new Set();
  const loadRoads = (tx, tz) => {
    const sk = tx + '_' + tz; if (slotDone.has(sk)) return; slotDone.add(sk);
    const mk = (tx >> 5) + '_' + (tz >> 5); if (!rSet.has(mk)) return;
    if (!rMac.has(mk)) { const f = path.join(ROOT, `public/korea/r_${mk}.bin`); rMac.set(mk, fs.existsSync(f) ? new Uint8Array(zlib.inflateRawSync(fs.readFileSync(f))) : null); }
    const u8 = rMac.get(mk); if (!u8) return;
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), sl = ((tz & 31) << 5) | (tx & 31), o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
    if (o1 <= o0 + 2) return;
    let o = o0; const ox = tx * 500 + 250, oz = tz * 500 + 250, nr = dv.getUint16(o, true); o += 2;
    for (let k = 0; k < nr; k++) {
      const c = u8[o++], flags = u8[o++], w = dv.getUint16(o, true) * .1, np = dv.getUint16(o + 2, true); o += 4;
      const P = []; for (let i = 0; i < np; i++, o += 4) P.push(ox + dv.getInt16(o, true) * .1, oz + dv.getInt16(o + 2, true) * .1);
      if (c > 5 || (flags & 1)) continue;
      for (let i = 0; i + 3 < P.length; i += 2) {
        const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3], e = [ax, az, bx, bz, w / 2, c];
        for (let gx = Math.floor((Math.min(ax, bx) - w) / G); gx <= Math.floor((Math.max(ax, bx) + w) / G); gx++)
          for (let gz = Math.floor((Math.min(az, bz) - w) / G); gz <= Math.floor((Math.max(az, bz) + w) / G); gz++) { const kk = gx + ',' + gz; (rGrid.get(kk) || rGrid.set(kk, []).get(kk)).push(e); }
      }
    }
  };
  // regional building footprints (public/korea/m_*.bin, read only; the src/korea-stream.js readSlot format): polygons in a 20 m grid
  const mSet = new Set(); for (let i = 0; i < atlas.mTiles.length; i += 2) mSet.add(atlas.mTiles[i] + '_' + atlas.mTiles[i + 1]);
  const mMac = new Map(), bGrid = new Map(), bDone = new Set();
  // The streamer rounds the stored coordinates before rotating a
  // rectangular building. Multiply by the inverse scale as in the
  // streamer. Dividing here can change the last bit at a half tick.
  // Leave the source precision intact for surveys.
  const buildingCoord = buildingQuant
    ? (q, b) => Math.round((b - 250 + q / 64) * buildingQuant) * (1 / buildingQuant)
    : (q, b) => b - 250 + q / 64;
  const loadBlds = (tx, tz, visit) => {
    const sk = tx + '_' + tz;
    if (!visit) { if (bDone.has(sk)) return; bDone.add(sk); }
    const mk = (tx >> 5) + '_' + (tz >> 5); if (!mSet.has(mk)) return;
    if (!mMac.has(mk)) { const f = path.join(ROOT, `public/korea/m_${mk}.bin`); mMac.set(mk, fs.existsSync(f) ? new Uint8Array(zlib.inflateRawSync(fs.readFileSync(f))) : null); }
    const u8 = mMac.get(mk); if (!u8) return;
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); if (dv.getUint32(0, true) !== 0x42524b53) return;
    const sl = ((tz & 31) << 5) | (tx & 31), o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
    if (o1 <= o0 + 2) return;
    let o = o0; const cx0 = tx * 500, cz0 = tz * 500, dc = buildingCoord, nb = dv.getUint16(o, true); o += 2;
    for (let k = 0; k < nb; k++) {
      const hd = dv.getUint16(o, true), height = u8[o+2], ay = u8[o + 3], nv = hd & 15; o += 4;
      let P;
      if (!nv) {
        const cx = dc(dv.getUint16(o, true), cx0), cz = dc(dv.getUint16(o + 2, true), cz0), hw = u8[o + 4] * .25, hd2 = u8[o + 5] * .25, a = ay * Math.PI / 256;
        const ux = Math.cos(a) * hw, uz = Math.sin(a) * hw, nx = -Math.sin(a) * hd2, nz = Math.cos(a) * hd2; o += 6;
        P = [cx - ux - nx, cz - uz - nz, cx + ux - nx, cz + uz - nz, cx + ux + nx, cz + uz + nz, cx - ux + nx, cz - uz + nz];
      } else { P = []; for (let i = 0; i < nv; i++, o += 4) P.push(dc(dv.getUint16(o, true), cx0), dc(dv.getUint16(o + 2, true), cz0)); }
      if (visit) {
        visit(P, height <= 180 ? Math.max(3.5, height * .5) : 90 + (height - 180) * 5);
        continue;
      }
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
      const b = { P, x0, z0, x1, z1 };
      if (buildingQuant) { b.tx = tx; b.tz = tz; }
      for (let gx = Math.floor(x0 / G); gx <= Math.floor(x1 / G); gx++) for (let gz = Math.floor(z0 / G); gz <= Math.floor(z1 / G); gz++) { const kk = gx + ',' + gz; (bGrid.get(kk) || bGrid.set(kk, []).get(kk)).push(b); }
    }
  };
  const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
  const inBld = (x, z) => { for (const b of bGrid.get(gk(x, z)) || []) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pip(x, z, b.P)) return true; return false; };
  const roadsAround = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) loadRoads(Math.floor(x / 500) + i, Math.floor(z / 500) + j); };
  const around = (x, z) => { roadsAround(x, z); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) loadBlds(Math.floor(x / 500) + i, Math.floor(z / 500) + j); };
  const segsNear = (x, z, r) => { const o = new Set(); for (let i = Math.floor((x - r) / G); i <= Math.floor((x + r) / G); i++) for (let j = Math.floor((z - r) / G); j <= Math.floor((z + r) / G); j++) for (const e of rGrid.get(i + ',' + j) || []) o.add(e); return [...o]; };
  const inRoad = (x, z) => { for (const e of rGrid.get(gk(x, z)) || []) if (segP(x, z, e[0], e[1], e[2], e[3])[0] < e[4] + .3) return true; return false; };

  const bldsNear = (x, z, r) => { const o = new Set(); for (let i = Math.floor((x - r) / G); i <= Math.floor((x + r) / G); i++) for (let j = Math.floor((z - r) / G); j <= Math.floor((z + r) / G); j++) for (const b of bGrid.get(i + ',' + j) || []) o.add(b); return [...o]; };
  return { O, xz, segP, around, roadsAround, segsNear, inRoad, inBld, bldsNear, pip, loadBlds };
}
