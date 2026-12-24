// [BLDG-B] Walls walked on top (lead request 2026-12-13, Suwon Hwaseong: 37.2870,127.0110 to 37.2880,127.0200, walkers on the wall top
// by day and evening). The wall is the landmark GLBs kr-hwaseong-wall-1 to -29. Their generator (scripts/gen-hwaseong-walls.mjs) keeps the
// line, the height of the walk and its edges in data/palaces/hwaseong-wall-line.json: this writes the middle line of the walk from there.
// Pieces end to end (JOIN m, heights within JOIN_DY m) are joined into lines; a slope over MAX_SLOPE breaks a line (stairs on the hill).
// Out: public/props-ext/wall-walks.json { v, est, walls: [{ id, lines: [[x, z, y, ...]] }] }, world metres (manifest origin).
// The lines follow the model (itself ESTIMATED, approxDims); whether the walk is open along all of them is not checked: ESTIMATED.
// Usage: node scripts/bake-wall-walks.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { walk as nodaeWalk } from './lib/dongbuk-nodae.mjs';
import { LINE, VP, VI } from './gen-hwaseong-walls.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// [id, landmark id prefix]
export const WALLS = [['hwaseong', 'kr-hwaseong-wall-']];
export const JOIN = 3.5, JOIN_DY = 1.2, MAX_SLOPE = 0.6, LINE_MIN = 20;
const OUT = path.join(ROOT, 'public/props-ext/wall-walks.json');
const J = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const r2 = v => Math.round(v * 100) / 100;

export async function bake() {
  const O = J('public/chunks/manifest.json').origin, meta = J('public/data/landmarks-meta.json').meta, ws = J('public/data/world-static.json');
  const dem = ws.landmarkDemY || {}, anchors = new Map();
  (function walk(o) { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (typeof o.id === 'string' && typeof o.lat === 'number' && typeof o.lon === 'number' && !anchors.has(o.id)) anchors.set(o.id, o); Object.values(o).forEach(walk); } })(ws);
  const walls = [];
  for (const [wid, pre] of WALLS) {
    const segs = [], data = J(LINE).sections;
    for (const [k, sec] of Object.entries(data)) {
      const h = anchors.get(pre + k), ax = (h.lon - O.lon) * O.kx, az = (O.lat - h.lat) * O.kz, v = (VP + VI) / 2;
      const Q = sec.st.map(([x, z, mx, mz, y]) => [ax + x + mx * v, az + z + mz * v, sec.dem + y]), gap = sec.st.map(q => q[9]);
      // points on a straight stretch (0.15 m in plan and height) are left out
      const flat = (i, j) => { for (let m = i + 1; m < j; m++) { const L = Math.hypot(Q[j][0] - Q[i][0], Q[j][1] - Q[i][1]) || 1, t = Math.hypot(Q[m][0] - Q[i][0], Q[m][1] - Q[i][1]) / L; if ([0, 1, 2].some(c => Math.abs(Q[i][c] + (Q[j][c] - Q[i][c]) * t - Q[m][c]) > .15)) return false; } return true; };
      for (let i = 0; i < Q.length - 1;) { if (gap[i] === 2) { i++; continue; } let j = i + 1; while (j < Q.length - 1 && gap[j] !== 2 && flat(i, j + 1)) j++; segs.push([Q[i], Q[j]]); i = j; }
    }
    // The tower replaces the short loop along the outside of the old
    // bastion. Follow its sloping inner landing between the two wall ends.
    const tower = 'suwon-seobuk-gongsimdon', a = anchors.get(tower);
    if (wid === 'hwaseong' && a) {
      const ry = meta.find(m => m.id === tower).ry, c = Math.cos(ry), s = Math.sin(ry);
      const path = [[6.82,3.91],[4.7,4.64],[1.28,5.08],[-.04,5.95]].map(([u,v]) => [
        (a.lon-O.lon)*O.kx + u*c + v*s, (O.lat-a.lat)*O.kz - u*s + v*c, dem[tower]+5.24+.065*(3.4-u)
      ]);
      for (let j = 1; j < path.length; j++) segs.push([path[j-1],path[j]]);
    }
    // Cross the inner platform below the beacon chimneys.
    const beacon = anchors.get('suwon-bongdon');
    if (wid === 'hwaseong' && beacon) {
      const yaw = meta.find(m => m.id === beacon.id).ry;
      const path = [[-9.55,-.45],[-6,1.1],[7,1.1],[10.78,-.42]].map(([u,v]) => [
        (beacon.lon-O.lon)*O.kx + u*Math.cos(yaw) + v*Math.sin(yaw),
        (O.lat-beacon.lat)*O.kz - u*Math.sin(yaw) + v*Math.cos(yaw), dem[beacon.id]+4.86
      ]);
      for (let j = 1; j < path.length; j++) segs.push([path[j-1], path[j]]);
    }
    const nodae = anchors.get('suwon-dongbuk-nodae');
    if (wid === 'hwaseong' && nodae) {
      const yaw = meta.find(m => m.id === nodae.id).ry;
      const path = nodaeWalk.map(([u,v,y]) => [
        (nodae.lon-O.lon)*O.kx + u*Math.cos(yaw) + v*Math.sin(yaw),
        (O.lat-nodae.lat)*O.kz - u*Math.sin(yaw) + v*Math.cos(yaw), dem[nodae.id]+y
      ]);
      for (let j = 1; j < path.length; j++) segs.push([path[j-1],path[j]]);
    }
    // join end to end
    const used = new Array(segs.length).fill(false), lines = [];
    const grow = (ln, atEnd) => {
      for (;;) {
        const p = atEnd ? ln.at(-1) : ln[0]; let best = null;
        segs.forEach((s, i) => { if (used[i]) return; for (const k of [0, 1]) { const d = Math.hypot(p[0] - s[k][0], p[1] - s[k][1]); if (d < JOIN && Math.abs(p[2] - s[k][2]) < JOIN_DY && (!best || d < best[0])) best = [d, i, k]; } });
        if (!best) return;
        used[best[1]] = true; const s = segs[best[1]], q = best[0] > .3 ? [s[best[2]], s[1 - best[2]]] : [s[1 - best[2]]]; // a bridge over a tower keeps its first point
        if (atEnd) ln.push(...q); else ln.unshift(...q.reverse());
      }
    };
    segs.forEach((s, i) => { if (used[i]) return; used[i] = true; const ln = [s[0], s[1]]; grow(ln, true); grow(ln, false); lines.push(ln); });
    // break at steep steps; keep LINE_MIN m and longer
    const out = [];
    for (const ln of lines) {
      let cur = [ln[0]];
      const put = () => { let l = 0; for (let i = 1; i < cur.length; i++) l += Math.hypot(cur[i][0] - cur[i - 1][0], cur[i][1] - cur[i - 1][1]); if (cur.length > 1 && l >= LINE_MIN) out.push(cur.flatMap(([x, z, y]) => [r2(x), r2(z), r2(y)])); };
      for (let i = 1; i < ln.length; i++) {
        const d = Math.hypot(ln[i][0] - ln[i - 1][0], ln[i][1] - ln[i - 1][1]);
        if (d > 0.05 && Math.abs(ln[i][2] - ln[i - 1][2]) / d > MAX_SLOPE) { put(); cur = []; }
        cur.push(ln[i]);
      }
      put();
    }
    out.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    walls.push({ id: wid, lines: out });
  }
  return { v: 1, est: 1, walls };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const d = await bake(), s = JSON.stringify(d) + '\n';
  for (const w of d.walls) { let L = 0; for (const q of w.lines) for (let i = 3; i < q.length; i += 3) L += Math.hypot(q[i] - q[i - 3], q[i + 1] - q[i - 2]); console.log(w.id, 'lines', w.lines.length, 'm', Math.round(L)); }
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== s) { console.error('wall-walks.json differs from the bake'); process.exit(1); }
    console.log('wall-walks.json matches');
  } else { fs.writeFileSync(OUT, s); console.log('wrote', path.relative(ROOT, OUT), s.length, 'bytes'); }
}
