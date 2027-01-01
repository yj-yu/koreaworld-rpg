// The rows of trees along Seongbukcheon: cherry trees above, ginkgos below, between the coping and the street. The rule for street trees only
// knows main streets, these stand beside lanes. They join the trees the streamer places, so they bloom, lose their leaves and are lit like the
// others. They are drawn with the light tree of the hillsides (src/tree-distance.js, 9 triangles, no draw of its own), near the viewer with
// smaller ones round the stem as boughs: 534 trees of the full street model would cost several hundred thousand triangles beside the stream. Places: public/data/seongbukcheon-trees.json (scripts/build-seongbukcheon.mjs).
import { TREES } from './bomun-park.js';
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
export const unpack = d => { const o = []; for (let i = 0; i < d.trees.length; i += 3) o.push([d.trees[i] / 10, d.trees[i + 1] / 10, d.trees[i + 2]]); return o; };
// args: what the streamer hands its tree rule ({ cx, cz, R, heightAt }), list: the trees of the rule
export function more(spots, { cx, cz, R, heightAt }, list) {
  const near = spots.filter(([x, z]) => (x - cx) ** 2 + (z - cz) ** 2 < R * R); if (!near.length) return list;
  const out = [...list], old = list.filter(t => near.some(([x, z]) => Math.abs(t.x - x) < 5 && Math.abs(t.z - z) < 5));
  for (const [x, z, k] of near) {
    if (old.some(t => (t.x - x) ** 2 + (t.z - z) ** 2 < 20)) continue;
    const r = hash(x, z), y = heightAt(x, z); if (Number.isFinite(y)) out.push({ x, y: y + .2, z, yaw: r * 6.283, c: 4, k, h: (k === 4 ? 6 : k === 2 ? 7 : 7.6) + r * 2, rot: r * 6.283, lite(near) { return boughs(this, near); } });
  }
  return out;
}
// Main streets where the road view shows trees twice as close together as the common rule plants them: public/data/forest-street-trees.json.
// Full street trees with a plate, so near them they take the place of the rule's own. 4.19-ro in Suyu-dong, where the rule knows no pines, has a file of its own.
export const unpackRows = d => { const o = []; for (let i = 0; i < d.trees.length; i += 5) o.push([d.trees[i] / 10, d.trees[i + 1] / 10, d.trees[i + 2], d.trees[i + 3], d.trees[i + 4] / 10]); return o; };
const TALL = [8.8, 8.8, 7.5, 10.5, 5.8];
export function denser(rows, { cx, cz, R, heightAt, inTrafficLane, avoid = [] }, list) {
  const near = rows.filter(([x, z]) => (x - cx) ** 2 + (z - cz) ** 2 < R * R); if (!near.length) return list;
  const cell = v => Math.floor(v / 8), grid = new Map(); for (const t of near) { const k = cell(t[0]) + ',' + cell(t[1]); grid.has(k) ? grid.get(k).push(t) : grid.set(k, [t]); }
  const close = t => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (grid.get((cell(t.x) + i) + ',' + (cell(t.z) + j))?.some(([x, z]) => (t.x - x) ** 2 + (t.z - z) ** 2 < 64)) return true; return false; };
  const out = list.filter(t => t.lite || !close(t));
  for (const [x, z, k, c, wall] of near) {
    const r = hash(x, z), y = heightAt(x, z) + .235, h = TALL[k] + r * 2.2; if (!Number.isFinite(y) || avoid.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 33.64) || inTrafficLane?.(x, z, y, false)) continue;
    const w = Math.max(.5, wall / (.47 * h)); out.push({ x, y, z, yaw: r * 6.283, c, k, h, rot: r * 6.283, ...(c === 4 && { soil: 1 }), ...(w < 1 && { w }) });
  }
  return out;
}
const ask = file => fetch(new URL(file, document.baseURI)).then(r => r.ok ? r.json() : null);
const ROWS = [[() => ask('data/forest-street-trees.json'), -3200, 1950, 1600], [() => ask('data/sailgu-street-trees.json'), 2715, -8845, 900]]; // the file, its middle, how near before it is asked for
export const FORK = .34; // where the stem parts, in tree heights
/** What is drawn for one tree: itself and, near the viewer, five smaller ones that lean out of its fork as boughs (m: their matrix). Pure. */
export function boughs(t, near) {
  const o = [t]; if (!near) return o;
  for (let i = 0; i < 5; i++) {
    const a = t.rot + i * 1.2566 + .6 * hash(t.x + i, t.z), l = i & 1 ? .62 : .95, h = t.h * (.5 + .1 * hash(t.x, t.z + i)), w = h * .95, ca = Math.cos(a), sa = Math.sin(a), cl = Math.cos(l), sl = Math.sin(l);
    // up axis leaning l towards (ca, sa); the other two across it
    o.push({ ...t, h, m: [ca * cl * w, -sl * w, sa * cl * w, 0, ca * sl * h, cl * h, sa * sl * h, 0, -sa * w, 0, ca * w, 0, t.x + ca * sl * h * .1, t.y + t.h * FORK + cl * h * .1, t.z + sa * sl * h * .1, 1] });
  }
  return o;
}
export function createStreamTrees(scene) {
  let spots = null, dead = false, on = null, rows = null; const asked = new Set();
  fetch(new URL('data/seongbukcheon-trees.json', document.baseURI)).then(r => r.ok ? r.json() : null).then(d => { if (d && !dead) spots = [...unpack(d), ...TREES]; }, () => {});
  const fn = (args, list) => {
    for (const [load, x, z, reach] of ROWS) if (!asked.has(load) && Math.hypot(args.cx - x, args.cz - z) < reach) {
      asked.add(load); load().then(d => { if (d && !dead) { rows = [...rows || [], ...unpackRows(d)]; on?.setMoreTrees(fn); } }, () => { asked.delete(load); });
    }
  const l = more(spots, args, rows ? denser(rows, args, list) : list); scene.userData.streamTrees = l.filter(t => t.lite); return l; }, timer = setInterval(() => { const s = globalThis.__game?.streamer; if (spots && s?.setMoreTrees && on !== s) { on = s; s.setMoreTrees(fn); } }, 1000);
  return { dispose() { dead = true; clearInterval(timer); on?.setMoreTrees(null); delete scene.userData.streamTrees; } };
}
