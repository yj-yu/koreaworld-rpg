// Overhead wires of the alley poles: the spans from pole to pole and the service drops to the houses. src/street-poles.js places the
// poles, asks lay() for each of them while a chunk is laid out, and hands the shown ones to fill(). Everything is one line mesh.
// p: { x, y, z, yaw, tr, prev, at(x, z) = buildings near a point: { x0, z0, x1, z1, top, pts } }. The arm of a pole points along yaw.
// The pole is the 14 m one (see app-ext/road-models.js): 22.9 kV on the arm at 10.9 m, the low voltage rack at 7.9 to 8.4 m and the
// telecom bundles under it. Telecom cable must hang 5 m or more above an alley, and at least 0.6 m under the low voltage lines
// (KEPCO training centre, koreascience.kr/article/CFKO200703977435914.pdf, tables 4 and 5). Seoul had 62.2 % of its lines
// underground at the end of 2024 (mediahub.seoul.go.kr/archives/2012616); the alleys are most of the rest.
// A telecom line there is a bundle: a steel strand with cable upon cable lashed to it, some of them hanging loose. A screen line is one
// pixel wide and fades with distance (lib/thin-line.js), so a bundle is drawn as its cables, side by side: solid black from a few
// metres off, single cables close up. How many cables, where drops meet a wall and which house has one are estimates (추정).
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
function inside(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c;
  return c;
}
// Loops rather than .some, spreads or closures: lay() runs for every pole while the street tiles load.
function hit(p, x, y, z) {
  if (p.roof && y > -Infinity && y < p.roof(x, z)) return true; // no wire through the roof of a covered market street or under it
  const B = p.at(x, z);
  for (let i = 0; i < B.length; i++) { const b = B[i]; if (b.top > y && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && inside(x, z, b.pts)) return true; }
  return false;
}

// [along the arm, height, share of the sag]: earth wire, three phases, three low voltage lines. Places of the insulators of the model.
export const POWER = [[0, 11.77, .7], [-.8, 10.9, 1], [.8, 10.9, 1], [.4, 10.9, 1], [.24, 8.42, .8], [.24, 8.18, .9], [.24, 7.94, 1]];
// [along the arm, height, share of the sag, cables at least, and at most as many again]. The first cables carry the far view.
export const BUNDLES = [[.3, 6.35, .55, 9, 6], [-.27, 6.05, .4, 5, 5]];
const SAG = .03, SEG = 6, FAR = 4, NEAR = 130;

// A span wire from q to p: x = ax + dx t, z = az + dz t, y = y0 + yd t + h + dy - c t (1 - t), in that order of sums.
function sy(w, t) { return w.y0 + w.yd * t + w.h + w.dy - w.c * t * (1 - t); }
// Scratch buffers the points are written into before they are copied out: [far, near]. Larger than any pole needs
// (a span: 540 and 900 numbers at most, the drops of a pole: 120 and 480).
const BUF = [new Float32Array(1024), new Float32Array(1024)], END = [0, 0];
function spanPut(o, w, n) {
  const a = BUF[o];
  let j = END[o];
  for (let k = 0; k < n * 2; k++) { const t = (k + 1 >> 1) / n; a[j++] = w.ax + w.dx * t; a[j++] = sy(w, t); a[j++] = w.az + w.dz * t; }
  END[o] = j;
}
const out = () => [BUF[0].slice(0, END[0]), BUF[1].slice(0, END[1])];
/** the wires from pole q to pole p: [seen from afar, more of them close up], or null when a building is in the way */
export function span(q, p) {
  const L = Math.hypot(p.x - q.x, p.z - q.z), turned = Math.cos(p.yaw - q.yaw) < 0;
  if (hit(p, (p.x + q.x) / 2, -Infinity, (p.z + q.z) / 2)) return null;
  END[0] = END[1] = 0;
  const cq = Math.cos(q.yaw), sq = Math.sin(q.yaw), cp = Math.cos(p.yaw), spy = Math.sin(p.yaw), yd = p.y - q.y;
  // Poles on opposite sides of a corner face each other: the outer phases change places rather than cross.
  const wire = (e, h, f, dx, dy) => {
    const g = turned && Math.abs(e) === .8 ? -e : e, ax = q.x + cq * (e + dx), az = q.z - sq * (e + dx), bx = p.x + cp * (g + dx), bz = p.z - spy * (g + dx);
    return { ax, dx: bx - ax, az, dz: bz - az, y0: q.y, yd, h, dy, c: 4 * SAG * L * f };
  };
  const free = w => { for (let k = 1; k < 12; k++) { const t = k / 12; if (hit(p, w.ax + w.dx * t, sy(w, t), w.az + w.dz * t)) return false; } return true; };
  for (let i = 0; i < POWER.length; i++) {
    const [e, h, f] = POWER[i], w = wire(e, h, f, 0, 0);
    if (free(w)) spanPut(0, w, SEG); else if (i < 3) return null; // the high voltage needs a clear way, or there is no line here
  }
  for (const [e, h, f, least, more] of BUNDLES) {
    if (!free(wire(e, h, f, 0, 0))) continue;
    const n = least + Math.floor(hash(q.x + p.x + e, q.z + p.z) * (more + 1));
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, r = .038 * Math.sqrt((i * .618 + .1) % 1), loose = i > FAR && i % 4 === 1 ? .1 + .3 * hash(p.x + i, p.z) : 0;
      spanPut(i < FAR ? 0 : 1, wire(e, h, f + loose * Math.min(1, 25 / L), Math.cos(a) * r, Math.sin(a) * r - loose * .1), SEG);
    }
  }
  return out();
}

// The wire is fixed to the wall like the real ones: to a bracket CORNER m from the end of a wall that faces the pole, level with a floor slab,
// where no window is. public/props-ext/drop-fittings.js draws the bracket and what hangs from it.
const CORNER = .12, ARM = .3;

// Test the four straight segments that are actually drawn, including
// Float32 rounding far from Seoul. Five samples on the ideal curve can
// miss a narrow building or a corner between them.
function throughBuilding(a, start, obstacles) {
  const end = start + 24;
  const x0 = Math.min(a[start], a[end - 3]), x1 = Math.max(a[start], a[end - 3]);
  const z0 = Math.min(a[start + 2], a[end - 1]), z1 = Math.max(a[start + 2], a[end - 1]);
  for (const b of obstacles) {
    if (x1 <= b.x0 || x0 >= b.x1 || z1 <= b.z0 || z0 >= b.z1) continue;
    const P = b.pts;
    for (let k = start; k < end; k += 6) {
      const x = a[k], y = a[k + 1], z = a[k + 2], X = a[k + 3], Y = a[k + 4], Z = a[k + 5];
      if (Math.min(y, Y) >= b.top || Math.max(x, X) <= b.x0 || Math.min(x, X) >= b.x1 ||
          Math.max(z, Z) <= b.z0 || Math.min(z, Z) >= b.z1) continue;
      // A wire can dip through a roof even when it clears both walls.
      if (Y < b.top && inside(X, Z, P) || k === start && y < b.top && inside(x, z, P)) return true;
      const dx = X - x, dz = Z - z;
      for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
        const ux = P[i] - P[j], uz = P[i + 1] - P[j + 1], det = dx * uz - dz * ux;
        if (!det) continue;
        const rx = P[j] - x, rz = P[j + 1] - z, t = (rx * uz - rz * ux) / det;
        if (t < 0 || t > 1 || y + (Y - y) * t >= b.top) continue;
        const u = (rx * dz - rz * dx) / det;
        if (u >= 0 && u <= 1) return true;
      }
    }
  }
  return false;
}

/** the drops from a pole to the nearest houses (five at most, within 18 m): power from the rack, telephone and cable from the bundle
 *  under it to the same bracket. Buildings over seven floors take their lines underground.
 *  p.ends: where they end: { x, y, z: foot of the bracket on the wall, ux, uz: along the wall away from its near end, nx, nz: out of it, L: length of the wall, b: the building }. */
export function drops(p) {
  const around = new Set(), seen = [], hits = [], ends = p.ends = [], H = globalThis.__game?.heightAt;
  for (let i = 0; i < 9; i++) {
    const B = p.at(p.x + (i % 3 - 1) * 18, p.z + Math.floor(i / 3) * 18 - 18);
    if (seen.includes(B)) continue; // the same cell again: its buildings are in already
    seen.push(B);
    for (let k = 0; k < B.length; k++) {
      // A bracket is within 18 m, plus its arm and a rounding margin.
      const b = B[k];
      if (b.x0 <= p.x + 18.4 && b.x1 >= p.x - 18.4 && b.z0 <= p.z + 18.4 && b.z1 >= p.z - 18.4) around.add(b);
    }
  }
  for (const b of around) {
    const { pts, top } = b, n = pts.length;
    if (top <= p.y + 3 || top >= p.y + 24 || n < 6 || b.tank || b.ledge || b.bx !== undefined) continue;
    let s = 0;
    let spots;
    for (let i = 0, j = n - 2; i < n; j = i, i += 2) s += pts[j] * pts[i + 1] - pts[i] * pts[j + 1];
    for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
      const ex = pts[i] - pts[j], ez = pts[i + 1] - pts[j + 1], L = Math.hypot(ex, ez);
      if (L < 1.6) continue;
      const nx = (s < 0 ? -ez : ez) / L, nz = (s < 0 ? ex : -ex) / L;
      // the pole stands in front of this wall
      if ((p.x - pts[j]) * nx + (p.z - pts[j + 1]) * nz < 1) continue;
      for (let side = 0; side < 2; side++) {
        const k = side ? i : j, e = side ? -1 : 1;
        const ux = ex / L * e, uz = ez / L * e, x = pts[k] + ux * CORNER, z = pts[k + 1] + uz * CORNER;
        if (Math.abs(x - p.x) >= 18 || Math.abs(z - p.z) >= 18) continue;
        const d = Math.hypot(x - p.x, z - p.z);
        if (!(d < 18)) continue;
        const wx = x + nx * .3, wz = z + nz * .3, W = p.at(wx, wz);
        let wall = false;
        for (let m = 0; m < W.length; m++) { const q = W[m]; if (q !== b && wx > q.x0 && wx < q.x1 && wz > q.z0 && wz < q.z1 && inside(wx, wz, q.pts)) { wall = true; break; } }
        if (!wall) (spots ||= []).push([d, { x, z, y: 0, ux, uz, nx, nz, L, b }]);
      }
    }
    if (!spots) continue;
    // height of a slab between two rows of windows, 4 to 7 m above the street
    let g = H ? H((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) : p.y;
    if (!(g > -1e4)) g = p.y;
    const h = top - .9 - g, floors = Math.max(1, Math.round(h / 3.1)), fh = h / floors;
    // A mismatched terrain sample at or above roof level cannot
    // produce a positive floor height. Do not step down indefinitely.
    if (!(fh > 0)) continue;
    let up = top - .45;
    for (let i = 0, y = g + fh; i < floors && y < top - .8; i++, y += fh) if (y > p.y + 4 && y < p.y + 7) { up = y; break; }
    if (up < p.y + 2.6) continue;
    for (const q of spots) { q[1].y = Math.min(up, p.y + 7.2); hits.push(q); }
  }
  // A drop: x = p.x + dx t, z = p.z + dz t, y = y0 + h t - slack t (1 - t).
  let dx = 0, dz = 0, y0 = 0, dh = 0, slack = 0;
  const wire = (m, from, dy) => {
    dx = m.x + m.nx * ARM - p.x; dz = m.z + m.nz * ARM - p.z; dh = m.y + dy - p.y - from; slack = Math.min(1.6, Math.hypot(dx, dz) * .11); y0 = p.y + from;
  };
  const put = o => {
    const a = BUF[o];
    let j = END[o];
    for (let k = 0; k < 8; k++) { const t = (k + 1 >> 1) / 4; a[j++] = p.x + dx * t; a[j++] = y0 + dh * t - slack * t * (1 - t); a[j++] = p.z + dz * t; }
    if (throughBuilding(a, END[o], around)) return false;
    if (p.roof) for (let k = END[o]; k < j; k += 3) if (a[k + 1] < p.roof(a[k], a[k + 2])) return false;
    END[o] = j;
    return true;
  };
  hits.sort((a, b) => a[0] - b[0]);
  END[0] = END[1] = 0;
  for (const [, m] of hits) {
    if (ends.length === 5) break;
    // a house in between, higher than the wire
    let twice = false;
    for (let k = 0; k < ends.length; k++) if (ends[k].b === m.b) { twice = true; break; }
    if (twice) continue;
    wire(m, 7.94, .06);
    if (!put(0)) continue;
    ends.push(m);
    for (let i = 0, n = 2 + Math.floor(hash(m.z - p.z, m.x - p.x) * 3); i < n; i++) { wire(m, 6 + i * .05, -.1 - i * .03); put(1); }
  }
  return out();
}

/** before a pole is shown: its drops and the span from the pole before it on the same road */
export function lay(p) { p.lines = [drops(p), p.prev && span(p.prev, p)]; }

/** Copy the wires of the shown poles into the line buffer, the nearest poles first, and return the count of numbers written.
 *  A row of poles ends where its road is cut (a crossing, the edge of a map tile). The line goes on in reality, so the last pole is
 *  tied to the nearest pole of another row that is not back along its own.
 *  mesh: the poles. Its second morph weight shows the outer two transformers of a bank of three. */
export function fill(placed, x, z, out, mesh) {
  const shown = new Set(placed), next = new Map(), tied = new Map(); let n = 0;
  const near = p => (p.x - x) ** 2 + (p.z - z) ** 2 < NEAR ** 2;
  const copy = (pair, close) => { for (const a of close ? pair : [pair[0]]) if (n + a.length <= out.length) { out.set(a, n); n += a.length; } };
  for (const p of placed) if (p.prev && shown.has(p.prev)) next.set(p.prev, p);
  const by = [...placed].sort((a, b) => (a.x - x) ** 2 + (a.z - z) ** 2 - (b.x - x) ** 2 - (b.z - z) ** 2);
  for (const p of by) {
    if (!p.lines) lay(p);
    const back = shown.has(p.prev) && p.lines[1] && p.prev, on = next.get(p), go = on && (on.lines || (lay(on), on.lines))[1] && on, close = near(p);
    if (back) copy(p.lines[1], close || near(back));
    if (!back || !go) { // the end of a row
      const mate = back || go, c = [];
      for (const q of placed) {
        const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
        if (q === p || q === mate || q === p.prev || q.prev === p || d < 12 || d > 46) continue;
        if (mate && dx * (mate.x - p.x) + dz * (mate.z - p.z) > .3 * d * Math.hypot(mate.x - p.x, mate.z - p.z)) continue;
        c.push([d, q]);
      }
      // Weak: poles are laid out anew while a street loads. Old ones kept by a tie would keep the poles they were tied to, and so on.
      const ties = p.ties ||= new WeakMap();
      for (const [, q] of c.sort((a, b) => a[0] - b[0]).slice(0, 3)) {
        if (tied.get(q) === p) break;
        if (!ties.has(q)) ties.set(q, span(q, p));
        if (ties.get(q)) { copy(ties.get(q), close || near(q)); tied.set(p, q); break; }
      }
    }
    copy(p.lines[0], close);
  }
  if (mesh?.morphTexture?.image.width === 3) placed.forEach((p, i) => { if (p.tr && hash(p.z, p.x) < BANK) mesh.setMorphAt(i, { morphTargetInfluences: [1, 1] }); });
  return n;
}
/** share of the poles with a transformer that carry three: single phase or a three phase bank (estimate) */
export const BANK = .45;
