// Probe the six people that crowd.js puts in a row, in the frame of
// the packed model. All positions are tested after decimetre rounding.
import { Box3, ShapeUtils, Triangle, Vector2, Vector3 } from 'three';

const { abs, cos, floor, hypot, max, min, PI, sin } = Math;
const SIDE = [0, .57, -.58, 1.15, -1.14, 1.72];
const FEET = SIDE.flatMap(x => [x - .23, x, x + .23]);
const ALL = (1 << FEET.length) - 1;
// Coats reach .23 m sideways, .12 m back and .28 m forward. Reserve
// 2 m above the stand, including the .34 m jump in moveCrowd.
const BODY = new Box3(new Vector3(min(...SIDE) - .23, .3, -.12), new Vector3(max(...SIDE) + .23, 2, .28));
const cell = (x, z) => x * 65536 + z;

// Exclude both the walking surface and the headroom above it. Two
// parallel faces suffice because the tested box is itself 1.7 m tall.
// Platforms are offsets along world axes. Undo the turn and model lift.
function withWalks(pos, { plat = [], yOff = 0 }, yaw) {
  if (!plat.length) return pos;
  const faces = pos.slice(), s = sin(yaw), c = cos(yaw);
  for (const { pts, h, slope, d } of plat) {
    if (d != null) continue; // the local terrain is not part of this model
    const [base, dz, tz, dx = 0, tx = 0, step = 0] = slope || [h, 0, 0];
    const points = pts.map(([x, z]) => {
      const rise = dz * (z + tz) + dx * (x + tx);
      const y = base + (step ? floor(rise / step) * step : rise) - yOff;
      return [c * x - s * z, y, s * x + c * z];
    });
    const triangles = ShapeUtils.triangulateShape(pts.map(([x, z]) => new Vector2(x, z)), []);
    for (const face of triangles) for (const lift of [0, 1.7]) for (const i of face) {
      const [x, y, z] = points[i];
      faces.push(x, y + lift, z);
    }
  }
  return faces;
}

// Even the end corner of BODY is within 2 m of the anchor. Group faces
// by 4 m cells, including vertical returns invisible in a view from above.
function bins(pos) {
  const boxes = new Map();
  for (let k = 0; k < pos.length; k += 9) {
    const x0 = floor((min(pos[k], pos[k + 3], pos[k + 6]) - 2) / 4);
    const x1 = floor((max(pos[k], pos[k + 3], pos[k + 6]) + 2) / 4);
    const z0 = floor((min(pos[k + 2], pos[k + 5], pos[k + 8]) - 2) / 4);
    const z1 = floor((max(pos[k + 2], pos[k + 5], pos[k + 8]) + 2) / 4);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const key = cell(x, z);
      if (!boxes.has(key)) boxes.set(key, []);
      boxes.get(key).push(k);
    }
  }
  return boxes;
}

// Count centre and both sides of each person. Different faces may hold
// up one row, but a rail, a gap or a steep bank cannot act as a seat.
function supportOf({ a, b, c }, support, grade) {
  const du = b.x - a.x, dv = b.z - a.z, eu = c.x - a.x, ev = c.z - a.z;
  const det = du * ev - dv * eu;
  const dh = b.y - a.y, eh = c.y - a.y;
  if (abs(det) < 1e-9 || hypot(dh * ev - dv * eh, du * eh - dh * eu) > grade * abs(det)) return support;
  for (let j = 0; j < FEET.length; j++) {
    if (support & (1 << j)) continue;
    const u = FEET[j] - a.x, v = -a.z;
    const p = (u * ev - v * eu) / det, q = (v * du - u * dv) / det;
    if (p >= -1e-7 && q >= -1e-7 && p + q <= 1.0000001 && abs(a.y + p * dh + q * eh) <= .15) support |= 1 << j;
  }
  return support;
}

export function rowFit(model, { at: [cx, , cz], dir = 0, kind }, meta = {}) {
  const pos = withWalks(model.pos, meta, meta.ry || 0);
  const boxes = bins(pos), tri = new Triangle();
  // Baseball spectators watch a point 18 m from home in site.js. The
  // broader stand survey looks 45 m out and has a different bearing.
  const d = dir * PI / 180, ahead = kind === 'baseball' ? 18 : 0;
  const mx = cx + ahead * cos(d), mz = cz + ahead * sin(d);
  const grade = kind === 'velodrome' ? .08 : .25;
  return ([x, y, z], used = []) => {
    const r = hypot(mx - x, mz - z);
    if (!r) return false;
    const sn = (mx - x) / r, cs = (mz - z) / r;
    // A refined sample must not fill a row or its immediate neighbour twice.
    if (used.some(([u, h, v]) => abs(h - y) < 1.7 && abs((u - x) * cs - (v - z) * sn) < 3.45 &&
        abs((u - x) * sn + (v - z) * cs) < .65)) return false;
    const point = (v, i) => {
      const u = pos[i] - x, w = pos[i + 2] - z;
      v.set(u * cs - w * sn, pos[i + 1] - y, u * sn + w * cs);
    };
    let support = 0;
    const { a, b, c } = tri;
    for (const k of boxes.get(cell(floor(x / 4), floor(z / 4))) || []) {
      point(a, k);
      point(b, k + 3);
      point(c, k + 6);
      const lo = min(a.y, b.y, c.y), hi = max(a.y, b.y, c.y);
      if (hi < -.15 || lo > 2) continue;
      if (hi > .3 && BODY.intersectsTriangle(tri)) return false;
      if (k < model.pos.length && lo <= .15 && support !== ALL) support = supportOf(tri, support, grade);
    }
    return support === ALL;
  };
}
