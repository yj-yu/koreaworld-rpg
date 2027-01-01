// SSIG v1. The second uint32 holds the count before OSM gap filling.
// Zero in a legacy city-only file means every row came from the workbook.
import fs from 'node:fs';
import path from 'node:path';
import { linksAround } from './approach-links.mjs';

export const DEFAULT_BIN = 'public/data/seoul-signals.bin';

export function citySignals(buf) {
  if (buf.length < 16 || buf.readUInt32BE(0) !== 0x53534947 || buf.readUInt16LE(4) !== 1)
    throw Error('Expected SSIG v1');
  const stepMm = buf.readUInt16LE(6), total = buf.readUInt32LE(8), count = buf.readUInt32LE(12) || total;
  if (!stepMm || !total || count > total || buf.length !== 16 + total * 6)
    throw Error('Invalid SSIG step, counts or size');
  const step = stepMm / 1000, records = [];
  for (let i = 0; i < count; i++) records.push({
    x: buf.readInt16LE(16+i*2) * step,
    z: buf.readInt16LE(16+total*2+i*2) * step,
    flags: buf[16+total*4+i],
    yawByte: buf[16+total*5+i],
  });
  return { stepMm, total, records };
}

export function encodeSignals(records, stepMm = 600, cityCount = 0) {
  const n = records.length, step = stepMm / 1000;
  if (!n || !Number.isInteger(stepMm) || stepMm <= 0 || stepMm > 65535 ||
      !Number.isInteger(cityCount) || cityCount < 0 || cityCount > n) throw Error('Invalid SSIG header');
  const buf = Buffer.alloc(16 + n * 6);
  buf.write('SSIG');
  buf.writeUInt16LE(1, 4);
  buf.writeUInt16LE(stepMm, 6);
  buf.writeUInt32LE(n, 8);
  buf.writeUInt32LE(cityCount, 12);
  for (const [i, { x, z, flags, yawByte }] of records.entries()) {
    if (![x, z].every(Number.isFinite) || ![flags, yawByte].every(Number.isInteger))
      throw Error('Invalid SSIG record ' + i);
    buf.writeInt16LE(Math.round(x / step), 16+i*2);
    buf.writeInt16LE(Math.round(z / step), 16+n*2+i*2);
    buf.writeUInt8(flags, 16+n*4+i);
    buf.writeUInt8(yawByte, 16+n*5+i);
  }
  return buf;
}

// Both inputs must be complete before replacing a live table. Keep the
// staging file beside the destination for a single filesystem rename.
export function publishSignals(out, buf, check) {
  if (check) {
    if (!fs.readFileSync(out).equals(buf)) throw Error('Stale SSIG file ' + out);
    return;
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const tmp = out + '.' + process.pid + '.tmp';
  const fd = fs.openSync(tmp, 'wx');
  try {
    try { fs.writeFileSync(fd, buf); } finally { fs.closeSync(fd); }
    fs.renameSync(tmp, out);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

// Estimate perpendicular axes from the A2 lane tangents and B2 stop lines.
// Integrate 1 - (distance / radius)^2 along each clipped segment. A split,
// a reversal or a bend sampled at short intervals must not win extra votes.
export function signalAxis(survey, x, z, fallback) {
  const radius = 24, r2 = radius * radius;
  let c = 0, s = 0, sum = 0, barC = 0, barS = 0, bars = 0;
  for (const link of linksAround(survey, x, z, radius)) {
    const { ux, uz, d } = link, dx = x-link.x, dz = z-link.z;
    const along = dx*ux + dz*uz, across = dx*uz - dz*ux;
    const span2 = r2 - across*across;
    if (span2 <= 0) continue;
    const span = Math.sqrt(span2), a = Math.max(-span, -along), b = Math.min(span, d-along);
    if (a >= b) continue;
    // A through lane contributes up to 32 weighted metres. Give a 3.2 m
    // stop bar across one lane the same vote as the corresponding path.
    const weight = (b-a) * (span2 - (a*a + a*b + b*b)/3) / r2 * (link.stop ? 10 : 1);
    const angle = Math.atan2(ux, uz) * 4;
    const vx = Math.cos(angle) * weight, vz = Math.sin(angle) * weight;
    if (link.stop) { barC += vx; barS += vz; bars += weight; }
    else { c += vx; s += vz; sum += weight; }
  }
  // Turning links can outnumber the straight approaches. Prefer the
  // approach at the stop line when the nearby bars agree on the axes.
  // These are model weights. Check against B3 with --fit.
  const gain = bars > 12 && Math.hypot(barC, barS) > .8 * bars ? 4 : 1;
  c += gain * barC;
  s += gain * barS;
  sum += gain * bars;
  // Keep the map estimate around sparse or conflicting paths. Preserve
  // the reference orientation by taking the nearer of the two axes.
  if (sum < 12 || Math.hypot(c, s) < .25 * sum) return fallback;
  const axis = Math.atan2(s, c) * .25, quarter = Math.PI / 2;
  return axis + Math.round((fallback-axis) / quarter) * quarter;
}

// Restored one-way roads arrive after the mapRoads grid was built. Use
// the nearest incoming end within the runtime's 28 m attachment radius,
// so a diagonal connector cannot pick the first green for a through road.
export function signalByte(survey, x, z, fallback, oneWayLinks = []) {
  let best = 28 ** 2;
  for (const road of oneWayLinks) {
    if (road.length < 6) continue;
    const ax = road.at(-2), az = road.at(-1), d2 = (ax-x)**2 + (az-z)**2;
    if (d2 >= best) continue;
    const dx = ax - road.at(-4), dz = az - road.at(-3);
    if (!dx && !dz) continue;
    best = d2;
    fallback = Math.atan2(dx, dz);
  }
  return Math.round(signalAxis(survey, x, z, fallback) / Math.PI * 256) & 255;
}
