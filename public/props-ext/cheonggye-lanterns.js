// Cheonggyecheon lantern festival (청계천 등불 축제): hanji lantern pieces standing in the stream and small lanterns along the walkways.
//   When: the 'lantern' festival window in public/data/news/events.json (KST month-day on the news clock). The real festival moved from
//   November to the turn of the year: the 2025 to 26 season ran Dec 12 to Jan 18, lit 18:00 to 22:00, from Cheonggye Plaza to Samilgyo
//   in four zones (Seoul city media hub, mediahub.seoul.go.kr/archives/2016499). The pieces stand unlit by day. ?lantern=1 forces the
//   window on (shots, tests), ?lantern=0 off.
//   Where: along the centre line of public/data/cheonggyecheon.json from the plaza head to the Samilgyo crossing (S0 to S1 m), not under
//   the road and foot bridges (cross intervals). Estimates, not a survey of any year's exhibition: the kinds of pieces (traditional
//   motifs only: moon, gate, carp, pagoda, lotus, cranes; no characters, brands or sponsors), their sizes, order and spacing, and the
//   walkway lanterns (red over blue silk lantern colours) and their pitch.
//   Drawing: one static merged mesh with vertex colours (+1 draw call, only within NEAR m and inside the view) and one unlit copy of
//   the paper parts shown while lit (+1, shaded a little by the surface direction so a lantern keeps its form), plus, off the phone
//   low tier, soft additive light pools on the water and the walkway under the lit lanterns (+1). No colliders: everything stands in the water or on the kerb line at the water's edge.
//   Memory: normals and colours in 16 bits, and the unlit copy is made when the lanterns light up, not by day.
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js), it follows the player by itself.
import { kstMD, inWindow } from './winter-festa.js';
import { every } from './season-tick.js';

export const NEAR = 650, S0 = 14, S1 = 788, PITCH = 26, ROW = 8, SEASON = ['1212', '0118'], HOURS = [18, 22];
export const KINDS = ['moon', 'gate', 'carp', 'pagoda', 'lotus', 'crane'];
const lin = c => c.map(v => v ** 2.2);
const PAPER = lin([.96, .9, .74]), GOLD = lin([.98, .74, .22]), RED = lin([.86, .16, .13]), BLUE = lin([.16, .32, .72]), PINK = lin([.95, .55, .66]);
const GREEN = lin([.3, .55, .3]), WHITE = lin([.95, .95, .92]), TEAL = lin([.14, .4, .38]), ORANGE = lin([.95, .45, .15]);
const FRAME = lin([.16, .16, .17]), DECK = lin([.2, .19, .18]), POOL = .5; // POOL: share of the lantern colour added at the middle of a light pool
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const forced = () => { try { const v = new URLSearchParams(globalThis.location?.search || '').get('lantern'); return v == null ? null : v !== '0'; } catch { return null; } };
export const litAt = h => h >= HOURS[0] && h < HOURS[1];

/** Point on the stream: s m from the plaza head, o m to the left of the direction of flow. Returns the frame and the water span there. */
export function frame(D, s) {
  const S = D.s, st = D.step || 5, f = Math.max(0, Math.min(S.length - 1.001, s / st)), i = f | 0, t = f - i, A = S[i], B = S[i + 1];
  const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz) || 1, m = k => A[k] + (B[k] - A[k]) * t;
  const hl = m(2) - D.walk, hr = m(3) - D.walk; // water edges left and right of the centre line
  return { x: m(0), z: m(1), ux: dx / L, uz: dz / L, nx: -dz / L, nz: dx / L, hl, hr, mid: (hl - hr) / 2, half: (hl + hr) / 2, water: m(4) - D.depth + .12, walk: m(4) - D.depth + .4 };
}
const under = (D, s, pad) => (D.cross || []).some(([a, b]) => s > a - pad && s < b + pad);

/** Layout only (no THREE). shapes: [kind (0 box, 1 ball, 2 drum, 3 cone, 4 smooth ball), x, y, z, yaw, tilt, sx, sy, sz, rgb, paper (1 = glows while lit)],
 *  with y the centre of the shape; pieces: [s, kind name, x, z]; rows: walkway lantern feet [x, z, side];
 *  pools: light on the water or walkway [x, y, z, radius, rgb]. */
export function layout(D) {
  const shapes = [], pieces = [], rows = [], pools = [];
  let n = 0;
  for (let s = S0 + 8; s <= S1 - 6; s += PITCH) {
    const k = n++; let at = s + (hash(k, 3) - .5) * 6;
    if (under(D, at, 5)) { at = s + 9; if (under(D, at, 5)) continue; }
    const F = frame(D, at); if (F.half < 2) continue;
    const kind = KINDS[k % KINDS.length], yaw = Math.atan2(F.ux, F.uz), y0 = F.water;
    const cx = F.x + F.nx * F.mid, cz = F.z + F.nz * F.mid;
    // place a shape in the piece's own frame: a along the stream, b across (left +), y above the water
    const put = (kd, a, b, y, sx, sy, sz, rgb, paper = 1, tilt = 0, turn = 0) =>
      shapes.push([kd, cx + F.ux * a + F.nx * b, y0 + y, cz + F.uz * a + F.nz * b, yaw + turn, tilt, sx, sy, sz, rgb, paper]);
    const w = Math.min(1.5, F.half - .5);
    put(0, 0, 0, .12, w * 2, .24, 3.2, DECK, 0); // low float the piece stands on
    if (kind === 'moon') {
      put(2, 0, 0, .55, .25, .6, .25, FRAME, 0); put(4, 0, 0, 2.05, 2.5, 2.5, 2.5, PAPER);
      put(1, .9, .5, .5, 1.3, .5, .9, WHITE); put(1, -.9, -.4, .45, 1.1, .42, .8, WHITE);
    } else if (kind === 'gate') {
      for (const sd of [-1, 1]) put(2, 0, sd * Math.min(1.1, w - .25), 1.35, .3, 2.2, .3, RED);
      put(0, 0, 0, 2.6, w * 2 + .7, .3, 1.3, TEAL); put(0, 0, 0, 2.87, w * 2 + .2, .24, .9, TEAL); put(0, 0, 0, 2.3, w * 2, .16, .36, GOLD);
    } else if (kind === 'carp') {
      for (let j = 0; j < 3; j++) {
        const a = (j - 1) * .95, b = (j % 2 ? .5 : -.4) * Math.min(1, w), h = 1.1 + j * .45, c = j === 1 ? RED : GOLD;
        put(2, a, b, h / 2 + .24, .07, h, .07, FRAME, 0); put(4, a, b, h + .45, .62, .56, 1.5, c); put(3, a - .95, b, h + .45, .7, .6, .18, ORANGE, 1, Math.PI / 2);
      }
    } else if (kind === 'pagoda') {
      for (let j = 0; j < 5; j++) { const q = 1.5 - j * .22, y = .24 + j * .62; put(0, 0, 0, y + .26, q, .52, q, PAPER); put(0, 0, 0, y + .57, q + .34, .1, q + .34, RED); }
      put(3, 0, 0, 3.6, .3, .7, .3, GOLD);
    } else if (kind === 'lotus') {
      put(2, 0, 0, .3, 2.3, .12, 2.3, GREEN); put(4, 0, 0, .95, 1.9, 1.1, 1.9, PINK); put(4, 0, 0, 1.3, 1.1, 1.1, 1.1, PINK); put(1, 0, 0, 1.75, .5, .5, .5, GOLD);
    } else {
      for (const [a, b, h] of [[-.6, -.3, 1.5], [.6, .35, 1.2]]) {
        put(2, a, b, h / 2 + .2, .06, h, .06, FRAME, 0); put(4, a, b, h + .45, .6, .62, 1.25, WHITE);
        put(2, a + .62, b, h + .95, .12, .9, .12, WHITE, 1, -.5); put(1, a + .86, b, h + 1.36, .2, .2, .26, RED);
      }
    }
    // a few small lotus lamps floating beside the piece
    for (let j = 0; j < 4; j++) {
      const a = 2.6 + hash(k, 20 + j) * 4, b = (hash(k, 30 + j) - .5) * 2 * Math.max(0, F.half - .6);
      if (a + at < S1) put(1, j % 2 ? a : -a, b, .14, .42, .24, .42, j % 3 ? PINK : PAPER);
    }
    pools.push([cx, y0 + .03, cz, Math.min(4.2, F.half + 1.2), { moon: PAPER, gate: RED, carp: GOLD, pagoda: PAPER, lotus: PINK, crane: WHITE }[kind]]);
    pieces.push([+at.toFixed(1), kind, cx, cz]);
  }
  // walkway lanterns: a thin post on the kerb at the water's edge, a red over blue silk lantern at head height, sides alternating
  for (let s = S0, k = 0; s <= S1; s += ROW, k++) {
    if (under(D, s, 1)) continue;
    const F = frame(D, s), sd = k % 2 ? 1 : -1, o = sd > 0 ? F.hl + .12 : -(F.hr + .12), x = F.x + F.nx * o, z = F.z + F.nz * o, y = F.walk;
    shapes.push([0, x, y + 1.05, z, 0, 0, .05, 2.1, .05, FRAME, 0]);
    shapes.push([2, x, y + 2.0, z, 0, 0, .24, .17, .24, RED, 1], [2, x, y + 1.83, z, 0, 0, .24, .17, .24, BLUE, 1], [2, x, y + 2.11, z, 0, 0, .1, .05, .1, FRAME, 0]);
    pools.push([x - F.nx * sd * .35, y + .03, z - F.nz * sd * .35, .9, PAPER.map(v => v * .5)]); // a small silk lantern, a small dim pool
    rows.push([x, z, sd]);
  }
  return { shapes, pieces, rows, pools };
}

export function createCheonggyeLanterns({ THREE: T0 }, scene) {
  let D = null, F = null, built = null, dead = 0, lit = -1, timer = null, checkAt = 0, mid = null;
  const G = () => window.__game;
  fetch(new URL('../data/news/events.json', import.meta.url)).then(r => r.json()).then(j => { F = (j?.fest || []).find(f => f.id === 'lantern') || null; }, () => {});
  fetch(new URL('../data/cheonggyecheon.json', import.meta.url)).then(r => r.json()).then(j => { if (j?.s?.length) { D = j; const f = frame(j, (S0 + S1) / 2); mid = [f.x, f.z]; } }, () => {});
  const on = () => { const f = forced(); return f != null ? f : inWindow(kstMD(G()?.news?.now?.() ?? Date.now()), F?.d || null); };
  const hour = () => { const g = G(); return g?.online?.hour ?? g?.hour ?? g?.clockH?.() ?? 12; };
  function clear() {
    if (!built) return;
    for (const m of built.meshes) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }
    built = null; lit = -1; if (scene.userData) delete scene.userData.cheonggyeLanterns;
  }
  function build(paper = false) {
    const THREE = G()?.THREE || T0; // the full namespace (the bundle passes a trimmed one)
    const L = layout(D), prim = [new THREE.BoxGeometry(1, 1, 1), new THREE.SphereGeometry(.5, 8, 6), new THREE.CylinderGeometry(.5, .5, 1, 8), new THREE.CylinderGeometry(0, .5, 1, 8), new THREE.SphereGeometry(.5, 16, 10)].map(g => g.toNonIndexed());
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), Sc = new THREE.Vector3(), N3 = new THREE.Matrix3();
    const mk = (list, grow, mat, shade = 0) => {
      const tot = list.reduce((n, s) => n + prim[s[0]].attributes.position.count, 0), P = new Float32Array(tot * 3), Nn = shade ? null : new Int16Array(tot * 4), C = new Uint16Array(tot * 4);
      let o = 0, q = 0;
      for (const [kd, x, y, z, yaw, tilt, sx, sy, sz, rgb] of list) {
        const g = prim[kd], p = g.attributes.position, nr = g.attributes.normal;
        M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(tilt, yaw, 0)), Sc.set(sx * grow, sy * grow, sz * grow)); N3.getNormalMatrix(M4);
        for (let i = 0; i < p.count; i++, o += 3, q += 4) {
          V.fromBufferAttribute(p, i).applyMatrix4(M4); P[o] = V.x; P[o + 1] = V.y; P[o + 2] = V.z;
          V.fromBufferAttribute(nr, i).applyMatrix3(N3).normalize(); if (Nn) { Nn[q] = Math.round(V.x * 32767); Nn[q + 1] = Math.round(V.y * 32767); Nn[q + 2] = Math.round(V.z * 32767); }
          const k = 65535 * (1 - shade * (.5 - .5 * V.y)); C[q] = Math.round(rgb[0] * k); C[q + 1] = Math.round(rgb[1] * k); C[q + 2] = Math.round(rgb[2] * k); C[q + 3] = 65535;
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (Nn) g.setAttribute('normal', new THREE.BufferAttribute(Nn, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
      g.computeBoundingSphere();
      return new THREE.Mesh(g, mat);
    };
    if (paper) { // the unlit copy, first needed when the lanterns light up
      const glow = mk(L.shapes.filter(s => s[10]), 1.03, new THREE.MeshBasicMaterial({ vertexColors: true }), .3);
      glow.material.color.setScalar(1.7); // lit paper is brighter than its daylight colour
      glow.name = 'cheonggye-lanterns-lit'; prim.forEach(g => g.dispose());
      scene.add(glow); built.meshes.push(glow);
      return glow;
    }
    const body = mk(L.shapes, 1, new THREE.MeshLambertMaterial({ vertexColors: true }));
    // light pools: flat fans, bright in the middle and black at the rim, added to what is under them
    let pool = null;
    if (!G()?.mobile?.lowSpecActive) {
      const SEG = 14, P = [], C = [];
      for (const [x, y, z, r, c] of L.pools) for (let i = 0; i < SEG; i++) {
        const a0 = i / SEG * Math.PI * 2, a1 = (i + 1) / SEG * Math.PI * 2;
        P.push(x, y, z, x + Math.sin(a0) * r, y, z + Math.cos(a0) * r, x + Math.sin(a1) * r, y, z + Math.cos(a1) * r); // facing up
        C.push(c[0] * POOL, c[1] * POOL, c[2] * POOL, 0, 0, 0, 0, 0, 0);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere();
      pool = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      pool.name = 'cheonggye-lanterns-pool'; pool.renderOrder = 2; pool.visible = false; scene.add(pool);
    }
    prim.forEach(g => g.dispose());
    body.name = 'cheonggye-lanterns'; body.castShadow = body.receiveShadow = true;
    scene.add(body);
    built = { meshes: pool ? [body, pool] : [body], glow: null, pool, pieces: L.pieces.length, rows: L.rows.length };
  }
  const api = {
    get built() { return built; },
    update(px, pz) {
      if (dead || !D) return;
      const now = performance.now();
      if (now >= checkAt) {
        checkAt = now + 5000;
        const want = Math.hypot(px - mid[0], pz - mid[1]) < NEAR + (S1 - S0) / 2 && (F || forced() != null) && on();
        if (want && !built) { try { build(); } catch (e) { checkAt = now + 60000; console.warn('[cheonggye-lanterns] build failed', e?.message || e); } } else if (!want && built) clear();
      }
      if (built) {
        const l = litAt(hour()) ? 1 : 0;
        if (l !== lit) { if (l) built.glow ??= build(true); if (built.glow) built.glow.visible = !!l; if (built.pool) built.pool.visible = !!l; lit = l; }
        scene.userData.cheonggyeLanterns = { lit: !!l, pieces: built.pieces, rows: built.rows };
      }
    },
    dispose() { dead = 1; timer?.(); clear(); },
  };
  timer = every(500, () => { const p = G()?.st?.pos; if (p) api.update(p.x, p.z); });
  return api;
}
