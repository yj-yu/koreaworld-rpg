// Things that stand still on the Han river (piers, their buildings, the floating buildings) in one mesh: one draw call, whatever their number.
// Only what lies near the player is in it, with rails and other thin parts nearer still, so neither triangles nor GPU memory grow with the river.
// Used by ./han-water.js and ./float-houses.js. The mesh is filled again when something comes into reach or leaves it.
import { bytes } from './fleet-mesh.js';
const { hypot, max } = Math;
export const REACH = 2600, NEAR = 250, SHADE = 50, CAST = 150, AHEAD = 120; // casts a shadow while the player is within SHADE of a wall; what lies within CAST is in it

export function createPack({ THREE, scene, material, name, shade = () => true }) {
  const L = []; let mesh = null, key = '', last = null, casts = [], shown = true, todo = [], stale = false;
  const load = ({ p, n, c, s, i }) => [[new Float32Array(p), bytes(n, Int8Array, 127), bytes(c, Uint8Array, 255), new Float32Array(s)], new Uint32Array(i)];
  /** o: { x, z, reach, G: arrays p, n, c, s, i in world axes, or make: a function that gives them, cast: its half length if it casts a shadow }
      What comes from a function is made shortly before it comes into reach, one a frame, and let go when it leaves: most of the river is far away.
      release lets the maker drop related data when the pack lets go of that part. */
  const add = ({ x, z, reach, cast = 0, make, release, G }) => {
    const [a, i] = make ? [] : load(G);
    L.push({ x, z, reach, cast, on: false, dark: false, make, release, a, i });
    last = null;
  };
  // load owns fresh copies for each part. fill copies those again, so a
  // part can leave reach even while the previous mesh is still on screen.
  function drop(o) {
    if (!o.a) return;
    for (const a of o.a) a.buffer.transfer?.(0);
    o.i.buffer.transfer?.(0);
    o.a = o.i = undefined;
    o.release?.();
  }
  function retire(g) {
    globalThis.__koopRest?.discard?.(g);
    g.dispose();
  }
  function fill() {
    const S = [...L.filter(o => o.on && o.dark), ...L.filter(o => o.on && !o.dark)], nv = S.reduce((k, o) => k + o.a[0].length / 3, 0), ni = S.reduce((k, o) => k + o.i.length, 0), W = [3, 4, 4, 2], A = [Float32Array, Int8Array, Uint8Array, Float32Array].map((T, k) => new T(nv * W[k])), I = new Uint32Array(ni); let v = 0, w = 0;
    for (const o of S) { o.a.forEach((a, k) => A[k].set(a, v * W[k])); for (let k = 0; k < o.i.length; k++) I[w + k] = o.i[k] + v; v += o.a[0].length / 3; w += o.i.length; }
    const g = new THREE.BufferGeometry(); ['position', 'normal', 'color', 'surf'].forEach((k, j) => g.setAttribute(k, new THREE.BufferAttribute(A[j], W[j], j === 1 || j === 2))); g.setIndex(new THREE.BufferAttribute(I, 1));
    if (nv) g.computeBoundingSphere();
    if (mesh) {
      const old = mesh.geometry;
      mesh.geometry = g;
      retire(old);
    } else {
      mesh = new THREE.Mesh(g, typeof material === 'function' ? material() : material);
      mesh.name = name; mesh.receiveShadow = true; scene.add(mesh);
    }
    if (nv > 0 !== shown) mesh.visible = shown = nv > 0; // ./han-far.js hides it as well
    const dark = S.reduce((k, o) => k + (o.dark ? o.i.length : 0), 0); mesh.onBeforeShadow = () => g.setDrawRange(0, dark); mesh.onAfterShadow = () => g.setDrawRange(0, Infinity); casts = S.filter(o => o.dark);
  }
  const lit = P => { if (mesh) mesh.castShadow = shade() && casts.some(o => hypot(o.x - P.x, o.z - P.z) - o.cast < SHADE); };
  return {
    get mesh() { return mesh; }, get parts() { return L; }, add,
    update(P) {
      if (!P || !L.length) return;
      if (todo.length) { const o = todo.shift(); [o.a, o.i] = load(o.make()); }
      if (stale && !todo.some(o => o.on)) { stale = false; fill(); lit(P); } // the mesh stays as it was until all it needs is made
      if (last && hypot(P.x - last.x, P.z - last.z) < 20 && Math.abs(P.y - last.y) < 30) return; last = { x: P.x, y: P.y, z: P.z }; todo = [];
      // seen from high up they stay in the picture for longer
      const up = max(0, P.y - 60) * 6; let k = ''; for (const o of L) { const d = hypot(o.x - P.x, o.z - P.z), r = o.reach + (o.reach >= 1000 ? up : 0); o.on = d < (o.on ? r * 1.1 : r); o.dark = !!o.cast && d - o.cast < CAST; k += o.on ? o.dark ? 2 : 1 : 0; if (o.make) { if (d > r * 1.1 + 2 * AHEAD) drop(o); else if (!o.a && (o.on || d < r + AHEAD)) { todo.push(o); o.d = o.on ? d - 1e5 : d; } } }
      todo.sort((a, b) => a.d - b.d);
      if (k !== key) { key = k; stale = true; if (!todo.some(o => o.on)) { stale = false; fill(); } }
      lit(P);
    },
    dispose() {
      if (mesh) { scene.remove(mesh); retire(mesh.geometry); mesh = null; }
      for (const o of L) drop(o);
      L.length = todo.length = casts.length = 0;
      shown = true; stale = false; key = ''; last = null;
    },
  };
}
