/**
 * bay-fittings.mjs, keeps the wheel stops and parking hoops of public/data/seoul-community-props.json on the tarmac of their parking lot.
 * They are written as an offset from the stored ground (scripts/place-small-fittings.mjs), so they must follow when a lot is set on new ground.
 */
import fs from 'node:fs';
import { heightAt } from '../bake-props.mjs';

const FILE = new URL('../../public/data/seoul-community-props.json', import.meta.url), json = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
const LOT = 149, TARMAC = .05, SINK = .015, KINDS = ['W', 'C8', 'P'];

/** Sets every wheel stop and hoop on its lot in the baked rows and returns how many moved. The file is only written without `check`. */
export function seatBayFittings(rows, check = false) {
  const { lat, lon, kx, kz } = json('../../public/chunks/manifest.json').origin, meta = json('../../public/data/rooftop-props-meta.json'), sites = JSON.parse(fs.readFileSync(FILE, 'utf8')), lots = rows.filter(r => r[0] === LOT);
  let moved = 0;
  for (const site of sites) for (const k of KINDS) for (const e of site[k] || []) {
    const x = (e[1] - lon) * kx, z = (lat - e[0]) * kz, r = meta.cr[5 + meta.ck.indexOf(k)], c = Math.cos(e[2]) * r, s = Math.sin(e[2]) * r;
    const lot = lots.find(([, lx, , lz, yaw, sx = 1, , sz = 1]) => {
      const dx = x - lx, dz = z - lz, u = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / sx, v = Math.abs((dx * Math.sin(yaw) + dz * Math.cos(yaw)) / sz);
      return Math.abs(u) < 9.9 && (k === 'P' ? v > 3 && v < 4 : v > 6.5 && v < 7.7);
    });
    if (!lot) continue;
    const o = lot[2] + TARMAC - Math.min(heightAt(x, z), heightAt(x + c, z - s), heightAt(x - c, z + s)) + SINK;
    if (Math.abs(o - (e[3] || 0)) < .008) continue;
    e[3] = +o.toFixed(3); moved++;
  }
  if (moved && !check) fs.writeFileSync(FILE, JSON.stringify(sites));
  return moved;
}
