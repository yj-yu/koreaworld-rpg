// Offline only. Each PBOT slot is one estimated boat, in decimetres.
// Repair in place so replacing one vessel does not reshuffle every later row.
import { onBeach } from './bathing-beaches.mjs';
import { PORTS } from '../../public/harbours/ports.js';

export const blockedBerth = (x, z, kind) => onBeach(x, z, kind ? 25 : 120);

export function beachRepair(bytes, blocked = blockedBerth, ports = PORTS) {
  if (bytes.length < 12 || bytes.readUInt32LE(0) !== 0x544f4250 ||
      bytes.readUInt16LE(4) !== 1 || !(bytes[6] & 1) ||
      bytes.length !== 12 + bytes.readUInt32LE(8) * 10) {
    throw Error('Expected an intact PBOT v1 file of estimated boats');
  }
  const slots = [], lost = [], fixed = [];
  for (let o = 12; o < bytes.length; o += 10) {
    const kind = bytes[o + 9];
    if (kind > 1) throw Error('Unknown PBOT vessel kind');
    const x = bytes.readInt32LE(o) / 10, z = bytes.readInt32LE(o + 4) / 10;
    if (!blocked(x, z, kind)) {
      slots.push(bytes.subarray(o, o + 10));
      fixed.push([x, z, kind ? 23 : 5.75]);
      continue;
    }
    // Passenger services use these exact coordinates as their boarding point.
    // A future conflict needs a new quay and route, not a silent relocation.
    if (kind && Object.values(ports).some(p => !p.ship && Math.hypot(p.at[0] - x, p.at[1] - z) < 1)) {
      throw Error('A passenger line uses the affected berth at ' + x + ',' + z);
    }
    lost.push({ x, z, kind, index: slots.length });
    slots.push(null);
  }

  function assignments(sites) {
    const jobs = new Map();
    for (const slot of lost) {
      // As in the original bake, a candidate lies within 700 m of the site.
      // Allow for the seaward offset and for rounding of the stored centre.
      let nearest, distance = 710;
      for (const site of sites) {
        if (site.k !== slot.kind) continue;
        const d = Math.hypot(site.x / site.n - slot.x, site.z / site.n - slot.z);
        if (d < distance) { distance = d; nearest = site; }
      }
      if (!nearest) continue;
      if (!jobs.has(nearest)) jobs.set(nearest, []);
      jobs.get(nearest).push(slot);
    }
    return jobs;
  }

  function replace(slot, x10, z10, yaw) {
    if (slots[slot.index] || blocked(x10 / 10, z10 / 10, slot.kind)) {
      throw Error('Invalid PBOT replacement');
    }
    const row = Buffer.alloc(10);
    row.writeInt32LE(x10, 0);
    row.writeInt32LE(z10, 4);
    row[8] = yaw;
    row[9] = slot.kind;
    slots[slot.index] = row;
  }

  function encode() {
    // No eligible water at the same port: omit that estimated boat rather
    // than placing it on land or borrowing a berth from another harbour.
    const rows = slots.filter(Boolean);
    const header = Buffer.from(bytes.subarray(0, 12));
    header.writeUInt32LE(rows.length, 8);
    return Buffer.concat([header, ...rows]);
  }
  return { fixed, lost, assignments, replace, encode };
}
