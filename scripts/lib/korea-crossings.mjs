import zlib from 'node:zlib';

export const XW_MAGIC = 0x4b525758; // XWRK
const TABLE_BYTES = 4 + 4097 * 4;

export function fitRegionalCrossings(rows, { toXZ, segsNear, excluded = () => false }) {
  const out = [], seen = new Map();
  const gk = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2);
  let skipTag = 0, offRoad = 0, atJunction = 0, duplicate = 0, excludedCount = 0;
  for (const [lat, lon, ...markings] of rows) {
    if (markings.some(marking => /^(?:no|unmarked)$/i.test(marking || ''))) { skipTag++; continue; }
    const [x, z] = toXZ(lon, lat), tx = Math.floor(x / 500), tz = Math.floor(z / 500);
    if (excluded(tx, tz)) { excludedCount++; continue; }
    let best = null;
    for (const s of segsNear(x, z, 45)) {
      const [ax, az, bx, bz, halfWidth, roadClass] = s;
      if (roadClass > 4 || halfWidth < 3) continue;
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      if (l2 < .01) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
      if (d <= halfWidth + 2 && (!best || d < best.d)) best = { d, px, pz, ux: dx / Math.sqrt(l2), uz: dz / Math.sqrt(l2), width: halfWidth * 2, roadClass, seg: s };
    }
    if (!best) { offRoad++; continue; }
    if (excluded(Math.floor(best.px / 500), Math.floor(best.pz / 500))) { excludedCount++; continue; }
    const nodes = new Map();
    for (const s of segsNear(best.px, best.pz, 32)) {
      for (const [nx, nz] of [[s[0], s[1]], [s[2], s[3]]]) {
        const k = gk(nx, nz); nodes.set(k, (nodes.get(k) || 0) + 1);
      }
    }
    let junction = false;
    for (const [k, degree] of nodes) if (degree >= 3) {
      const [nx, nz] = k.split(',').map(v => v / 2);
      if (Math.hypot(nx - best.px, nz - best.pz) < 30) { junction = true; break; }
    }
    if (junction) { atJunction++; continue; }
    const prev = seen.get(best.seg) || [];
    if (prev.some(([px, pz]) => Math.hypot(px - best.px, pz - best.pz) < 6)) { duplicate++; continue; }
    prev.push([best.px, best.pz]); seen.set(best.seg, prev);
    out.push(best);
  }
  out.sort((a, b) => Math.floor(a.px / 500) - Math.floor(b.px / 500) || Math.floor(a.pz / 500) - Math.floor(b.pz / 500) || a.px - b.px || a.pz - b.pz);
  return { rows: out, counts: { input: rows.length, fitted: out.length, skipTag, offRoad, atJunction, duplicate, excluded: excludedCount } };
}

export function encodeCrossingMacros(rows) {
  const slots = new Map();
  for (const row of rows) {
    const tx = Math.floor(row.px / 500), tz = Math.floor(row.pz / 500), gx = tx >> 5, gz = tz >> 5;
    const key = `${gx}_${gz}`, slot = ((tz & 31) << 5) | (tx & 31);
    let macro = slots.get(key); if (!macro) slots.set(key, macro = new Map());
    let list = macro.get(slot); if (!list) macro.set(slot, list = []);
    list.push(row);
  }
  const packed = new Map();
  for (const [key, macro] of slots) {
    const payload = [], starts = new Uint32Array(4097);
    for (let slot = 0; slot < 4096; slot++) {
      starts[slot] = TABLE_BYTES + payload.length;
      const list = macro.get(slot);
      if (list) {
        payload.push(list.length & 255, list.length >> 8);
        const tx = Number(key.split('_')[0]) * 32 + (slot & 31), tz = Number(key.split('_')[1]) * 32 + (slot >> 5);
        for (const row of list) {
          const vals = [Math.round((row.px - (tx * 500 + 250)) * 10), Math.round((row.pz - (tz * 500 + 250)) * 10),
            Math.round(row.ux * 1e4), Math.round(row.uz * 1e4)];
          for (const v of vals) { payload.push(v & 255, (v >> 8) & 255); }
          payload.push(Math.min(255, Math.round(row.width * 5)), row.roadClass & 255);
        }
      }
    }
    starts[4096] = TABLE_BYTES + payload.length;
    const raw = Buffer.alloc(TABLE_BYTES + payload.length);
    raw.writeUInt32LE(XW_MAGIC, 0);
    for (let i = 0; i <= 4096; i++) raw.writeUInt32LE(starts[i], 4 + i * 4);
    Buffer.from(payload).copy(raw, TABLE_BYTES);
    packed.set(`xw_${key}.bin`, zlib.deflateRawSync(raw, { level: 9 }));
  }
  return packed;
}

export function decodeCrossingSlot(raw, tx, tz) {
  const b = Buffer.from(raw);
  if (b.length < TABLE_BYTES || b.readUInt32LE(0) !== XW_MAGIC) throw new Error('Invalid XWRK macro');
  const slot = ((tz & 31) << 5) | (tx & 31), o0 = b.readUInt32LE(4 + slot * 4), o1 = b.readUInt32LE(8 + slot * 4);
  if (o1 === o0) return [];
  if (o0 < TABLE_BYTES || o1 > b.length || o1 < o0 + 2) throw new Error('Invalid XWRK slot offsets');
  const n = b.readUInt16LE(o0);
  if (o0 + 2 + n * 10 !== o1) throw new Error('Invalid XWRK record count');
  const out = [];
  for (let i = 0, p = o0 + 2; i < n; i++, p += 10) {
    const x = tx * 500 + 250 + b.readInt16LE(p) / 10, z = tz * 500 + 250 + b.readInt16LE(p + 2) / 10;
    const ux = b.readInt16LE(p + 4) / 1e4, uz = b.readInt16LE(p + 6) / 1e4;
    out.push(x - ux * 1.8, z - uz * 1.8, ux, uz, b[p + 8] / 10, b[p + 9]);
  }
  return out;
}
