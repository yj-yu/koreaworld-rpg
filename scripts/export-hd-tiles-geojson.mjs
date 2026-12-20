#!/usr/bin/env node
// Decode the game's HDR1 road tiles (public/data/hd, built from the NGII HD
// map by build-hd-roads.mjs) into plain gzipped WGS84 GeoJSON per layer, so
// agents without the binary reader can use the surveyed lanes. Segments that
// meet end to end with the same attributes are chained back into polylines.
// This is what the game uses, not the raw survey: no heights, filtered kinds
// (see data/ngii/README.md). Usage:
//   node scripts/export-hd-tiles-geojson.mjs [--out=data/ngii/hd-tiles] [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const arg = k => process.argv.find(a => a.startsWith('--' + k + '='))?.split('=')[1];
const out = arg('out') || 'data/ngii/hd-tiles';
const check = process.argv.includes('--check');
const dir = 'public/data/hd';
const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json')).origin;
const names = ['stops', 'signals', 'bumps', 'crossings', 'links', 'lanes'];
const widths = [4, 3, 5, 5, 6, 6];
const r7 = v => Math.round(v * 1e7) / 1e7;
const ll = (x, z) => [r7(x / O.kx + O.lon), r7(O.lat - z / O.kz)];

const segs = { stops: [], links: [], lanes: [] };
const pts = { signals: [], bumps: [], crossings: [] };
const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json')));
for (const id of Object.keys(index).sort()) {
  const [ti, tj] = id.split('_').map(Number), ox = ti * 2000, oz = tj * 2000;
  const buf = fs.readFileSync(path.join(dir, id + '.bin'));
  if (buf.toString('ascii', 0, 4) !== 'HDR1') throw Error('bad tile ' + id);
  let o = 28;
  names.forEach((name, k) => {
    const n = buf.readUInt32LE(4 + 4 * k);
    for (let i = 0; i < n; i++) {
      const v = [];
      for (let j = 0; j < widths[k]; j++, o += 2) v.push(buf.readInt16LE(o));
      if (k === 1) pts.signals.push([ox + v[0] / 10, oz + v[1] / 10, v[2]]);
      else if (k === 2 || k === 3) pts[name].push([ox + v[0] / 10, oz + v[1] / 10, v[2] / 10000, v[3] / 5, v[4] / 5]);
      else segs[name].push([ox + v[0] / 10, oz + v[1] / 10, ox + v[2] / 10, oz + v[3] / 10, v[4] ?? 0, v[5] ?? 0]);
    }
  });
  if (o !== buf.length) throw Error('tile length ' + id);
}

// Chain segments whose end point equals the next start point (0.1 m grid)
// and whose attributes match, only where the joint is unambiguous.
function chain(list) {
  const key = (x, z) => Math.round(x * 10) + ',' + Math.round(z * 10);
  const starts = new Map(), endCount = new Map();
  list.forEach((s, i) => {
    const a = s[4] + ':' + s[5] + '@' + key(s[0], s[1]);
    (starts.get(a) || starts.set(a, []).get(a)).push(i);
    const b = s[4] + ':' + s[5] + '@' + key(s[2], s[3]);
    endCount.set(b, (endCount.get(b) || 0) + 1);
  });
  const used = new Uint8Array(list.length), lines = [];
  const nextOf = i => {
    const s = list[i], b = s[4] + ':' + s[5] + '@' + key(s[2], s[3]);
    const c = starts.get(b);
    return c && c.length === 1 && endCount.get(b) === 1 && !used[c[0]] ? c[0] : -1;
  };
  const isHead = i => {
    const s = list[i], a = s[4] + ':' + s[5] + '@' + key(s[0], s[1]);
    return endCount.get(a) !== 1 || starts.get(a).length !== 1;
  };
  for (const pass of [0, 1]) {
    for (let i = 0; i < list.length; i++) {
      if (used[i] || (!pass && !isHead(i))) continue;
      const s = list[i], coords = [ll(s[0], s[1]), ll(s[2], s[3])];
      used[i] = 1;
      for (let j = nextOf(i); j >= 0; j = nextOf(j)) { used[j] = 1; coords.push(ll(list[j][2], list[j][3])); }
      lines.push([coords, s[4], s[5]]);
    }
  }
  return lines;
}

function box([x, z, ang, w, h]) {
  const ux = Math.cos(ang), uz = Math.sin(ang), vx = -uz, vz = ux;
  // w lies along (ux,uz) after build-hd-roads swapped it to the long side.
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]
    .map(([p, q]) => ll(x + ux * w / 2 * p + vx * h / 2 * q, z + uz * w / 2 * p + vz * h / 2 * q));
  return [c];
}

const files = {
  lanes: chain(segs.lanes).map(([c, kind, type]) => ({ type: 'Feature', properties: { kind, type }, geometry: { type: 'LineString', coordinates: c } })),
  links: chain(segs.links).map(([c, laneno, maxspeed]) => ({ type: 'Feature', properties: { laneno, maxspeed }, geometry: { type: 'LineString', coordinates: c } })),
  stops: segs.stops.map(s => ({ type: 'Feature', properties: { kind: 530 }, geometry: { type: 'LineString', coordinates: [ll(s[0], s[1]), ll(s[2], s[3])] } })),
  signals: pts.signals.map(([x, z, type]) => ({ type: 'Feature', properties: { type }, geometry: { type: 'Point', coordinates: ll(x, z) } })),
  crossings: pts.crossings.map(p => ({ type: 'Feature', properties: { length_m: Math.round(p[3] * 10) / 10, depth_m: Math.round(p[4] * 10) / 10 }, geometry: { type: 'Polygon', coordinates: box(p) } })),
  bumps: pts.bumps.map(p => ({ type: 'Feature', properties: { length_m: Math.round(p[3] * 10) / 10, depth_m: Math.round(p[4] * 10) / 10 }, geometry: { type: 'Polygon', coordinates: box(p) } })),
};
const notes = {
  lanes: 'B2 surface lines kept by the game: kind 501 centre line, 503 lane line; type = NGII line type code (111 single solid, 112 single dashed, 121..124 double, 2xx = yellow or other colour variants, see README).',
  links: 'A2 lane links, roadtype 1 and linktype 1 or 6 only; laneno = lane number counted from the centre, maxspeed km/h.',
  stops: 'B2 kind 530 stop lines, 1 to 52 m pieces.',
  signals: 'C1 traffic light points; type = NGII signal type code. Point height is not road height.',
  crossings: 'B3 kind 5321 type 5 crosswalks as the minimum-area rectangle of the surveyed outline.',
  bumps: 'C4 speed bump areas as the minimum-area rectangle of the surveyed outline.',
};
let bad = 0;
for (const [name, features] of Object.entries(files)) {
  const fc = { type: 'FeatureCollection', name: 'hd-tiles-' + name,
    source: { file: 'public/data/hd (HDR1 tiles, sources.json lists the NGII inputs)', license: 'NGII HD Map via V-World WFS, KOGL Type 1' },
    crs_note: 'WGS84 lon/lat (1e-7 deg). Decoded from 0.1 m game tiles, so positions carry that rounding. No heights.',
    note: notes[name], features };
  const json = JSON.stringify(fc), file = path.join(out, name + '.geojson.gz');
  if (check) {
    const same = fs.existsSync(file) && zlib.gunzipSync(fs.readFileSync(file)).toString() === json;
    if (!same) { bad++; console.error(file + ': differs'); }
    continue;
  }
  fs.mkdirSync(out, { recursive: true });
  const gz = zlib.gzipSync(json, { level: 9, mtime: 0 });
  fs.writeFileSync(file, gz);
  console.log(`${file}: ${features.length} features, ${(gz.length / 1e6).toFixed(2)} MB`);
}
if (check) { if (bad) process.exit(1); console.log('hd-tiles export matches'); }
