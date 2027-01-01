// Railway tunnels of the NGII digital topographic map (class A0071213) and the mouths they belong to.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { boreAxis, project } from '../bore-axis.mjs';
const { hypot, abs, max, min } = Math;

export function readRailTunnels(file, O) {
  const { features } = JSON.parse(gunzipSync(readFileSync(file)));
  const out = [];
  for (const { properties: p, geometry } of features) {
    if (p.SCLS !== 'A0071213') continue;
    const shape = boreAxis(geometry.coordinates[0].map(([lon, lat]) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz]));
    out.push({ nm: p.NAME?.trim() || '', wide: p.WIDT || 0, high: p.HEIG || 0, shape });
  }
  return out;
}

// The two mouths of an outline: loose ends that lie on its axis close to either end and look into it. The map and OSM
// disagree by up to some tens of metres along the track (hood, cutting), hardly at all across it.
const ALONG = 135, ACROSS = 9; // the mouth is the outer of two track ends (mouths.mjs)
export function mouthsOf(shape, mouths) {
  const ends = [[], []], P = shape.axis;
  for (const m of mouths) {
    if (min(...[P[0], P.at(-1)].map(q => hypot(q[0] - m.x, q[1] - m.z))) > ALONG + 15) continue;
    const at = project(P, m.x, m.z), e = at.s < shape.length / 2 ? 0 : 1, q = e ? P.at(-1) : P[0], r = e ? P.at(-2) : P[1], l = hypot(r[0] - q[0], r[1] - q[1]) || 1;
    if (abs(at.off) > max(shape.width / 2, 3) + ACROSS || (m.ux * (r[0] - q[0]) + m.uz * (r[1] - q[1])) / l < .9) continue;
    const s = e ? shape.length - at.s : at.s;
    if (abs(s) < ALONG) ends[e].push({ m, d: abs(s) + 6 * abs(at.off) });
  }
  return ends.map(l => l.sort((a, b) => a.d - b.d)[0]?.m || null);
}
