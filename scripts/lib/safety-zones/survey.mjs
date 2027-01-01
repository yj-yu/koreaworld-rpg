// The parts of the survey that a safety zone is checked against, read in one pass over the tiles.
import { rows, flat } from '../roundabouts/survey.mjs';
import { cellMap } from '../regional-decks/road-net.mjs';
import { ORDINARY } from '../regional-decks/survey-links.mjs';

const ZONE = '531', WALK = new Set(['5321', '533', '534']);

export function zoneLines(reader) {
  const { fields } = reader.index.layers.B2, kind = fields.indexOf('kind'), type = fields.indexOf('type'), out = [];
  for (const [id, meta] of Object.entries(reader.index.tiles)) if (meta.counts.B2) for (const { p, shape } of rows(reader, id, 'B2')) if (p[kind] === ZONE) for (const part of shape) { const P = flat(part); if (P.length > 1) out.push({ P, type: p[type] || '' }); }
  return out;
}

// Lane links as short segments [ax, az, bx, bz, ground] and crossings as polygons, both only near a zone.
export function surroundings(reader, zones, reach = 30) {
  const near = cellMap(60), links = cellMap(20), walks = cellMap(20), road = reader.index.layers.A2.fields.indexOf('roadtype'), kind = reader.index.layers.B3.fields.indexOf('kind');
  for (const z of zones) for (let i = 0; i < z.P.length; i++) { const [ax, az] = z.P[i], [bx, bz] = z.P[(i + 1) % z.P.length], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 40)); for (let k = 0; k < n; k++) near.add(ax + (bx - ax) * k / n, az + (bz - az) * k / n, 1); }
  for (const [id, meta] of Object.entries(reader.index.tiles)) {
    if (meta.counts.A2) for (const { p, shape } of rows(reader, id, 'A2')) for (const part of shape) {
      const P = flat(part), ground = Number(p[road]) === ORDINARY;
      for (let i = 1; i < P.length; i++) {
        const [ax, az] = P[i - 1], [bx, bz] = P[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 8));
        for (let k = 0; k < n; k++) { const s = [ax + (bx - ax) * k / n, az + (bz - az) * k / n, ax + (bx - ax) * (k + 1) / n, az + (bz - az) * (k + 1) / n, ground]; if (near.has(s[0], s[1], reach)) links.add((s[0] + s[2]) / 2, (s[1] + s[3]) / 2, s); }
      }
    }
    if (meta.counts.B3) for (const { p, shape } of rows(reader, id, 'B3')) if (WALK.has(p[kind])) for (const poly of shape) { const P = flat(poly[0]), [x, z] = P[0]; if (near.has(x, z, reach)) walks.add(x, z, P); }
  }
  return { links, walks };
}
