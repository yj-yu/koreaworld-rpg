// People who stand and look at something here. They come from the same source as the visitors of city events (news.gather), so they
// are ordinary citizens with ordinary bodies, only on pavement and in free places. rows() answers [{ i, x, z, y, q, ph, ac }].
export function gatherPeople(rows) {
  let live = true, news = null, mine = null, before = null;
  return {
    /** call now and then: the news module may arrive later than this one */
    hook() {
      const n = globalThis.__game?.news; if (!live || !n?.gather || n === news) return; news = n; before = n.gather;
      n.gather = mine = (x, z) => { const a = before.call(n, x, z); if (live) try { const b = rows(x, z); if (b?.length) return b.concat(a || []); } catch (e) { console.warn('[site] people', e); } return a; };
    },
    dispose() { live = false; if (news && news.gather === mine) news.gather = before; },
  };
}
export const today = (now = Date.now()) => { const d = new Date(now + 9 * 36e5); return { m: d.getUTCMonth() + 1, d: d.getUTCDate(), y: d.getUTCFullYear(), week: d.getUTCDay(), key: d.toISOString().slice(0, 10) }; };
/** building in slices: await breathe() between two parts gives the frame back once 5 ms are used */
export const slices = () => { let t = performance.now(); return () => performance.now() - t < 5 ? null : new Promise(r => requestAnimationFrame(() => { t = performance.now(); r(); })); };
/** a shape turned on the lathe (LatheGeometry is not in the game's build): pts [[radius, height]] from the bottom, open between the angles left out; 0 is the front (+z) */
export function turned(THREE, pts, sides = 12, from = 0, span = Math.PI * 2) {
  const P = [], N = [], U = [], I = [], n = pts.length;
  for (let i = 0; i <= sides; i++) { const a = from + span * i / sides, x = Math.sin(a), z = Math.cos(a); pts.forEach(([r, h], j) => { const p = pts[Math.max(0, j - 1)], q = pts[Math.min(n - 1, j + 1)], dr = q[0] - p[0], dh = q[1] - p[1], l = Math.hypot(dr, dh) || 1; P.push(x * r, h, z * r); N.push(x * dh / l, -dr / l, z * dh / l); U.push(i / sides, j / (n - 1)); }); }
  for (let i = 0; i < sides; i++) for (let j = 0; j + 1 < n; j++) { const a = i * n + j, b = a + n; I.push(a, b, b + 1, a, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); for (const [k, v, w] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), w)); g.setIndex(I); return g;
}
