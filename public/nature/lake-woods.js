// The belt of trees round Seokchon Lake: cherries along the lakeside walks, zelkovas and pines behind them. Places come from
//   public/data/nature/lake-woods.json (scripts/nature/lake-woods.mjs) and are ESTIMATES. The trees stand in the shared pools of the streets and
//   parks (streamer.addTrees), so they blossom, turn, drop their leaves, sway and take snow like those. Full trees only within NEAR metres,
//   beyond that the light distant ones; a weak device plants two in five, always the same.
import { hash } from './kit.js';
const { floor, hypot, max, min, round } = Math, SEEN = 1100, SEEN_LOW = 500, NEAR = 30, CELL = 125;
/** x moved by at most 6 cm so that the shared crown shader takes the tree for a cherry, or not (markCherry of src/tree-wind.js) */
export const mark = (x, cherry) => (round(x * 8 + .03 - (cherry ? .08 : .6)) + (cherry ? .08 : .6) - .03) / 8;
/** A list of trees [x, y, z, height] as { m: matrices, ball } for streamer.addTrees */
export function stand(L) {
  const m = new Float32Array(L.length * 16), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  L.forEach(([x, y, z, h], i) => {
    const r = hash(round(x * 10), round(z * 10)) * 20, c = Math.cos(r) * h, s = Math.sin(r) * h; m.set([c, 0, -s, 0, 0, h, 0, 0, s, 0, c, 0, x, y, z, 1], i * 16);
    [x, y, z].forEach((v, j) => { lo[j] = min(lo[j], v); hi[j] = max(hi[j], j === 1 ? v + h : v); });
  });
  return { m, ball: [...lo.map((v, j) => (v + hi[j]) / 2), hypot(...lo.map((v, j) => hi[j] - v)) / 2 + 5] };
}
/** Trees of one wood in squares of 125 m: [{ kind, m, ball }]. low: fewer trees */
export function stands(w, low) {
  const by = new Map();
  for (let i = 0; i < w.t.length; i += 5) {
    const [a, b, y, h, kind] = w.t.slice(i, i + 5); if (low && hash(a, b) > .4) continue;
    const x = mark(w.x + a / 100, kind === 0), z = w.z + b / 100, k = (kind === 1) + ',' + floor(x / CELL) + ',' + floor(z / CELL);
    by.has(k) ? by.get(k).push([x, y / 100, z, h / 10]) : by.set(k, [[x, y / 100, z, h / 10]]);
  }
  return [...by].map(([k, L]) => ({ kind: k.startsWith('true') ? 'pine' : 'zelk', ...stand(L) }));
}
export function createLakeWoods(env, scene) {
  let D = null, state = 0, dead = 0; const up = new Map();
  // Distance to the nearest of these trees: street-trees.js draws its costly branches closer in there, as in the river parks.
  scene.userData.lakeTree = (x, z) => { let q = Infinity; for (const w of up.keys()) if (hypot(x - w.x, z - w.z) < w.r + 60) for (let i = 0; i < w.t.length; i += 5) q = min(q, (w.x + w.t[i] / 100 - x) ** 2 + (w.z + w.t[i + 1] / 100 - z) ** 2); return Math.sqrt(q); };
  const drop = w => { for (const f of up.get(w).free) f(); up.delete(w); };
  return {
    up,
    /** called twice a second with the player's place; plants up to three squares a call, the nearest first */
    tick(x, z) {
      if (!state) { state = 1; env.json('nature/lake-woods.json').then(d => { if (!dead) D = d.woods; }, () => { state = 0; }); }
      for (const w of D || []) {
        const d = hypot(x - w.x, z - w.z) - w.r, see = env.low ? SEEN_LOW : SEEN, u = up.get(w), st = globalThis.__game?.streamer;
        if (u && d > max(see, u.see) + 150) drop(w);
        else if (!u && d < see && st?.addTrees) { const todo = stands(w, env.low); todo.sort((a, b) => hypot(b.ball[0] - x, b.ball[2] - z) - hypot(a.ball[0] - x, a.ball[2] - z)); up.set(w, { free: [], todo, see }); }
        else for (let i = 0; i < 3 && u?.todo.length; i++) { const s = u.todo.pop(); u.free.push(st.addTrees(s.kind, s.m, s.ball, NEAR)); }
      }
    },
    dispose() { dead = 1; delete scene.userData.lakeTree; for (const w of [...up.keys()]) drop(w); },
  };
}
