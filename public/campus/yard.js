// Sports courts and bicycle stands of the KAIST campus: painted lines, goals and nets, fences one cannot walk through.
//
// public/campus/yard.json (scripts/gen-kaist-yard.mjs) says what stands where; the shapes are made here from plain numbers. Whatever
// is near the eye is one opaque mesh and one of netting, so at most two draws, and nothing is kept of what is far away. Everything
// stands on the terrain as the game has it at that moment.
const { abs, ceil, cos, floor, hypot, max, min, PI, sin } = Math;
export const REACH = { bikes: 50, badminton: 130, fence: 150, lanes: 200, tennis: 170, futsal: 200, soccer: 230 };
const KEEP = 1.15, BODY = .28, LINE = .1, OVER = .085;
const linear = c => (c /= 255) < .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(linear);
const WHITE = rgb(0xe4e4de), POST = rgb(0xd8dad8), GREEN = rgb(0x2f5a45), STEEL = rgb(0x9da2a4), DARK = rgb(0x22252a), TAPE = rgb(0xd9d9d2);
const FRAMES = [0x8c2f2b, 0x2c4f7c, 0x3b3f45, 0xc9c6bb, 0x3f6b4a, 0xb98a2e, 0x6d7a84].map(rgb);
const chance = (a, b) => { const v = sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - floor(v); };

// ---------- shapes ----------
// `drive(x, z)`: is that a carriageway? Streets are wider here than on the map, and no bicycle is parked on one.
export function shape(thing, ground, drive = () => false) {
  const solid = { pos: [], nor: [], col: [], idx: [] }, net = { pos: [], nor: [], uv: [], col: [], idx: [] };
  const [cx, cz] = thing.at, [c, s] = thing.dir || [1, 0];
  const to = (u, v) => [cx + u * c - v * s, cz + u * s + v * c];
  const high = (u, v) => ground(...to(u, v));
  const face = (g, P, n, color, uv) => {
    const i = g.pos.length / 3;
    P.forEach((p, k) => { g.pos.push(...p); g.nor.push(...n); g.col.push(...color); if (uv) g.uv.push(...uv[k]); });
    g.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  // A bar with four sides between two points.
  const bar = (a, b, thick, color) => {
    const d = b.map((v, k) => v - a[k]), L = hypot(...d) || 1, e = d.map(v => v / L), r = thick / 2;
    const p = abs(e[1]) > .9 ? [1, 0, 0] : [-e[2] / hypot(e[0], e[2]), 0, e[0] / hypot(e[0], e[2])];
    const q = [e[1] * p[2] - e[2] * p[1], e[2] * p[0] - e[0] * p[2], e[0] * p[1] - e[1] * p[0]];
    for (const [n, m, f] of [[p, q, 1], [p, q, -1], [q, p, 1], [q, p, -1]]) {
      const at = (o, w) => o.map((v, k) => v + n[k] * r * f + m[k] * r * w), P = [at(a, -1), at(a, 1), at(b, 1), at(b, -1)];
      const [x, y, z] = [0, 1, 2].map(k => P[1][k] - P[0][k]), t = [0, 1, 2].map(k => P[2][k] - P[1][k]);
      const way = (y * t[2] - z * t[1]) * n[0] + (z * t[0] - x * t[2]) * n[1] + (x * t[1] - y * t[0]) * n[2];
      face(solid, way * f > 0 ? P : P.reverse(), n.map(v => v * f), color);
    }
  };
  // A thin bar needs two crossed strips only.
  const rod = (a, b, thick, color, crossed = true) => {
    const d = b.map((v, k) => v - a[k]), L = hypot(...d) || 1, e = d.map(v => v / L), r = thick / 2;
    const p = abs(e[1]) > .9 ? [c, 0, s] : [-e[2] / hypot(e[0], e[2]), 0, e[0] / hypot(e[0], e[2])], q = [e[1] * p[2] - e[2] * p[1], e[2] * p[0] - e[0] * p[2], e[0] * p[1] - e[1] * p[0]];
    for (const [m, n] of crossed ? [[p, q], [q, p]] : [[q, p]]) face(solid, [a.map((v, k) => v - m[k] * r), a.map((v, k) => v + m[k] * r), b.map((v, k) => v + m[k] * r), b.map((v, k) => v - m[k] * r)], n[1] < -.01 ? n.map(v => -v) : n, color);
  };
  const post = (u, v, h, thick, color) => { const [x, z] = to(u, v), y = high(u, v); bar([x, y - .15, z], [x, y + h, z], thick, color); return [x, y + h, z]; };
  // Paint follows the ground, so it is cut into short pieces.
  const paint = (P, closed = false, w = LINE) => {
    const n = P.length - (closed ? 0 : 1);
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % P.length], L = hypot(b[0] - a[0], b[1] - a[1]); if (L < .01) continue;
      const nx = -(b[1] - a[1]) / L * w / 2, nz = (b[0] - a[0]) / L * w / 2, k = ceil(L / 3);
      for (let j = 0; j < k; j++) {
        const [p, q] = [j / k, (j + 1) / k].map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]), y0 = ground(...p) + OVER, y1 = ground(...q) + OVER;
        face(solid, [[p[0] - nx, y0, p[1] - nz], [p[0] + nx, y0, p[1] + nz], [q[0] + nx, y1, q[1] + nz], [q[0] - nx, y1, q[1] - nz]], [0, 1, 0], WHITE);
      }
    }
  };
  const line = (...P) => paint(P.map(p => to(...p)));
  const box = (l, w, o = 0) => paint([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => to(o + i * l / 2, j * w / 2)), true);
  const arc = (u, v, r, a, b, n = 24) => paint(Array.from({ length: n + 1 }, (_, i) => to(u + r * cos(a + (b - a) * i / n), v + r * sin(a + (b - a) * i / n))));
  // Netting between four corners. `mesh` is how wide a hole is.
  const web = (P, color, mesh, thin = 1) => {
    const [a, b, , d] = P, w = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / mesh, h = hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / mesh;
    face(net, P, [0, 1, 0], [...color, thin], [[0, 0], [w, 0], [w, h], [0, h]]);
  };
  const hold = []; // [x0, z0, x1, z1] one cannot walk through
  const { l, w } = thing;

  // Posts `across` apart, `tall` high, with the net of a goal behind them.
  const goal = (u, side, across, tall, deep) => {
    const thick = tall > 2.2 ? .12 : .08, a = post(u, -across / 2, tall, thick, POST), b = post(u, across / 2, tall, thick, POST);
    bar(a, b, thick, POST);
    const back = [-1, 1].map(j => { const [x, z] = to(u + side * deep, j * across / 2); return [x, high(u + side * deep, j * across / 2) + .03, z]; }), low = [a, b].map(p => [p[0], p[1] - tall, p[2]]);
    const top = [-1, 1].map((j, i) => { const [x, z] = to(u + side * deep * .4, j * across / 2); return [x, [a, b][i][1], z]; });
    top.forEach((p, i) => { bar([a, b][i], p, .04, STEEL); bar(p, back[i], .04, STEEL); });
    bar(...back, .04, STEEL); bar(...top, .03, STEEL);
    web([back[0], back[1], top[1], top[0]], WHITE, .24, .8); web([top[0], top[1], b, a], WHITE, .24, .8);
    [0, 1].forEach(i => { web([low[i], back[i], top[i], [a, b][i]], WHITE, .24, .8); hold.push([low[i][0], low[i][2], back[i][0], back[i][2]]); });
    hold.push([back[0][0], back[0][2], back[1][0], back[1][2]]);
  };
  // A net across the middle.
  const middle = (across, tall, sag, foot = 0) => {
    const a = post(0, -across / 2, tall, .07, GREEN), b = post(0, across / 2, tall, .07, GREEN), [x, z] = to(0, 0), m = [x, high(0, 0) + tall - sag, z];
    const under = p => [p[0], p[1] - tall + (p === m ? sag : 0) + foot, p[2]];
    for (const [p, q] of [[a, m], [m, b]]) { web([under(p), under(q), q, p], DARK, .16); bar(p, q, .06, TAPE); }
    hold.push([a[0], a[2], b[0], b[2]]);
  };

  if (thing.kind === 'tennis') { // 23.77 x 10.97 m; the mapped outline is the court itself, sometimes a little wider
    const L = min(23.77, l), W = min(10.97, w), one = W * .75, serve = L * .2692;
    box(L, W); line([-L / 2, -one / 2], [L / 2, -one / 2]); line([-L / 2, one / 2], [L / 2, one / 2]);
    for (const i of [-1, 1]) { line([i * serve, -one / 2], [i * serve, one / 2]); line([i * L / 2, 0], [i * (L / 2 - .25), 0]); }
    line([-serve, 0], [serve, 0]); middle(W + 1.8, 1.07, .156);
  } else if (thing.kind === 'badminton') {
    box(l, w); line([-l / 2, -w / 2 + .46], [l / 2, -w / 2 + .46]); line([-l / 2, w / 2 - .46], [l / 2, w / 2 - .46]);
    for (const i of [-1, 1]) { line([i * 1.98, -w / 2], [i * 1.98, w / 2]); line([i * (l / 2 - .76), -w / 2], [i * (l / 2 - .76), w / 2]); line([i * 1.98, 0], [i * l / 2, 0]); }
    middle(w, 1.55, .026, .79);
  } else if (thing.kind === 'soccer' || thing.kind === 'futsal') {
    const full = thing.kind === 'soccer', L = l - (full ? 3 : 1.2), W = w - (full ? 3 : 1.2), k = full ? min(1, W / 64) : 1;
    box(L, W); line([0, -W / 2], [0, W / 2]); arc(0, 0, full ? 9.15 * k : 3, 0, 2 * PI, full ? 40 : 20); arc(0, 0, .12, 0, 2 * PI, 6);
    for (const i of [-1, 1]) {
      if (full) {
        for (const [d, h] of [[16.5 * k, 20.16 * k], [5.5 * k, 9.16 * k]]) line([i * L / 2, -h], [i * (L / 2 - d), -h], [i * (L / 2 - d), h], [i * L / 2, h]);
        const a = Math.acos(5.5 / 9.15); arc(i * (L / 2 - 11 * k), 0, 9.15 * k, (i > 0 ? PI : 0) - a, (i > 0 ? PI : 0) + a, 12);
        goal(i * L / 2, i, 7.32, 2.44, 1.8);
      } else {
        for (const j of [-1, 1]) arc(i * L / 2, j * 1.5, 6, i > 0 ? PI : 0, (i > 0 ? PI : 0) - i * j * PI / 2, 10);
        line([i * (L / 2 - 6), -1.5], [i * (L / 2 - 6), 1.5]); goal(i * L / 2, i, 3, 2, .9);
      }
    }
  } else if (thing.kind === 'lanes') {
    for (const P of thing.lines) paint(P, true);
  } else if (thing.kind === 'fence') {
    // A gate in the middle of the longest side stands open.
    const R = thing.ring, H = thing.high, side = i => hypot(R[(i + 1) % 4][0] - R[i][0], R[(i + 1) % 4][1] - R[i][1]), gate = [0, 1, 2, 3].sort((a, b) => side(b) - side(a))[0];
    for (let i = 0; i < 4; i++) {
      const a = R[i], b = R[(i + 1) % 4], L = side(i), at = d => [a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L];
      for (const [d0, d1] of i === gate ? [[0, L / 2 - .9], [L / 2 + .9, L]] : [[0, L]]) {
        const n = ceil((d1 - d0) / 3), P = Array.from({ length: n + 1 }, (_, k) => { const [x, z] = at(d0 + (d1 - d0) * k / n); return [x, ground(x, z), z]; });
        P.forEach(([x, y, z], k) => {
          bar([x, y - .15, z], [x, y + H, z], .07, GREEN);
          if (!k) return;
          const [u, v, t] = P[k - 1], up = (q, h) => [q[0], q[1] + h, q[2]], q = [x, y, z], p = [u, v, t];
          bar(up(p, H), up(q, H), .05, GREEN); bar(up(p, .12), up(q, .12), .04, GREEN);
          web([up(p, .08), up(q, .08), up(q, H), up(p, H)], GREEN, .13);
        });
        hold.push([...at(d0), ...at(d1)]);
      }
    }
  } else if (thing.kind === 'bikes') {
    // Hoops at 1.3 m, a bicycle on either side of a hoop or none.
    const n = max(1, floor(l / 1.3)), seed = cx * .37 + cz * .73;
    for (let i = 0; i < n; i++) {
      const u = (i + .5 - n / 2) * l / n, v = 0; if ([-.9, 0, .9].some(d => drive(...to(u, d)))) continue;
      const y = high(u, v), p = (d, h) => { const [x, z] = to(u, v + d); return [x, y + h, z]; };
      rod(p(-.36, -.1), p(-.36, .74), .045, STEEL); rod(p(.36, -.1), p(.36, .74), .045, STEEL); rod(p(-.38, .74), p(.38, .74), .045, STEEL);
      for (const j of [-1, 1]) { const q = seed + i * 7.1 + j; if (chance(q, 1) < .42) bicycle(u + j * .27, v + (chance(q, 2) - .5) * .2, chance(q, 3) < .5 ? 1 : -1, FRAMES[floor(chance(q, 4) * FRAMES.length)], y); }
    }
  }

  function bicycle(u, v, way, color, y) {
    const p = (d, h, o = 0) => { const [x, z] = to(u + o, v + d * way); return [x, y + h, z]; };
    for (const d of [-.52, .52]) for (let i = 0; i < 8; i++) { // tyres, then a few spokes
      const [a, b] = [i, i + 1].map(k => 2 * PI * k / 8), at = (t, r) => p(d + r * cos(t), .335 + r * sin(t)), n = [c, 0, s];
      face(solid, [at(a, .335), at(b, .335), at(b, .29), at(a, .29)], n, DARK);
      if (i < 2) { const q = PI * i / 2, w = .008; face(solid, [at(q, .3), at(q + w * 3, .3), at(q + PI, .3), at(q + PI + w * 3, .3)], n, STEEL); }
    }
    const crank = p(-.08, .3), seat = p(-.22, .82), head = p(.36, .8), rear = p(-.52, .335), hub = p(.52, .335);
    for (const [a, b] of [[crank, head], [crank, seat], [p(-.2, .74), head], [crank, rear], [p(-.2, .72), rear], [head, hub]]) rod(a, b, .045, color, false);
    rod(head, p(.32, .98), .03, STEEL); rod(p(.32, .98, -.27), p(.32, .98, .27), .03, DARK); rod(p(-.36, .87), p(-.1, .87), .1, DARK);
  }
  return { solid, net, hold };
}

// Push a walker out of the lines he may not cross. `from` is where he stood a step ago.
export function push(hold, p, from) {
  let moved = false;
  for (const [x0, z0, x1, z1] of hold) {
    const dx = x1 - x0, dz = z1 - z0, L = hypot(dx, dz); if (L < .01) continue;
    const ex = dx / L, ez = dz / L, side = q => (q.z - z0) * ex - (q.x - x0) * ez, along = (p.x - x0) * ex + (p.z - z0) * ez;
    if (along < -BODY || along > L + BODY) continue;
    const was = side(from), is = side(p), way = was < 0 ? -1 : 1;
    if (is * way >= BODY || abs(was) > 3) continue;
    if (along < 0 || along > L) { // around a post
      const qx = along < 0 ? x0 : x1, qz = along < 0 ? z0 : z1, r = hypot(p.x - qx, p.z - qz);
      if (r >= BODY || r < 1e-6) continue;
      p.x = qx + (p.x - qx) / r * BODY; p.z = qz + (p.z - qz) / r * BODY;
    } else { p.x += -ez * (way * BODY - is); p.z += ex * (way * BODY - is); }
    moved = true;
  }
  return moved;
}

// ---------- in the world ----------
// A net of rhombs as a picture with smaller copies, so that it turns into a haze instead of flickering.
function weave(THREE) {
  const N = 32, px = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = min(abs((x + y) % N - N / 2), abs((x - y + N) % N - N / 2)), i = (y * N + x) * 4;
    px[i] = px[i + 1] = px[i + 2] = 255; px[i + 3] = d < 1.6 ? 255 : d < 2.6 ? 110 : 0;
  }
  const t = new THREE.DataTexture(px, N, N);
  t.wrapS = t.wrapT = 1000; t.magFilter = 1006; t.minFilter = 1008; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

export async function openYard(THREE, shell, { load = f => fetch(new URL('campus/' + f, document.baseURI)).then(q => { if (!q.ok) throw new Error(f); return q.json(); }), game = globalThis.__game } = {}) {
  const { things } = await load('yard.json'), group = new THREE.Group(), here = new THREE.Vector3();
  group.name = 'campus-yard';
  for (const t of things) {
    t.size = t.kind === 'fence' ? max(...t.ring.map(p => hypot(p[0] - t.at[0], p[1] - t.at[1]))) : t.kind === 'lanes' ? max(...t.lines[0].map(p => hypot(p[0] - t.at[0], p[1] - t.at[1]))) : hypot(t.l, t.w) / 2;
  }
  let dead = false, near = [], shown = '', busy = false, solid = null, net = null;
  const ready = () => { let top = shell; while (top?.parent) top = top.parent; if (!top?.isScene) return false; if (group.parent !== shell.parent) shell.parent.add(group); return true; };
  const origin = () => group.getWorldPosition(here);

  function join(parts, sizes) {
    const g = new THREE.BufferGeometry(), all = {}; let at = 0; const idx = [];
    for (const [k] of sizes) all[k] = new Float32Array(parts.reduce((n, p) => n + p[k].length, 0));
    const o = Object.fromEntries(sizes.map(([k]) => [k, 0]));
    for (const p of parts) { for (const [k] of sizes) { all[k].set(p[k], o[k]); o[k] += p[k].length; } for (const i of p.idx) idx.push(i + at); at += p.pos.length / 3; }
    for (const [k, n, name] of sizes) g.setAttribute(name, new THREE.BufferAttribute(all[k], n));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); g.computeBoundingSphere();
    return g;
  }
  async function build(set, name) {
    busy = true;
    try {
      const o = origin().clone(), parts = [];
      let t = performance.now();
      for (const q of set) {
        const s = shape(q, (x, z) => game.heightAt(x + o.x, z + o.z) - o.y, (x, z) => game.streamer?.collider?.roadAt?.(x + o.x, z + o.z) > -1e8); q.hold = s.hold; parts.push(s);
        if (performance.now() - t > 3) { await new Promise(go => setTimeout(go)); t = performance.now(); }
        if (dead) return;
      }
      wipe(); shown = name; near = set;
      const S = parts.map(p => p.solid), N = parts.map(p => p.net).filter(p => p.idx.length);
      // Paint lies a hand above the ground; the offset keeps it in front of it from afar.
      const mesh = (g, m, name) => { const q = new THREE.Mesh(g, m); q.name = name; q.castShadow = false; q.receiveShadow = true; group.add(q); return q; };
      if (S.length) solid = mesh(join(S, [['pos', 3, 'position'], ['nor', 3, 'normal'], ['col', 3, 'color']]), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 'yard-solid');
      if (N.length) net = mesh(join(N, [['pos', 3, 'position'], ['nor', 3, 'normal'], ['uv', 2, 'uv'], ['col', 4, 'color']]), new THREE.MeshLambertMaterial({ vertexColors: true, map: weave(THREE), transparent: true, depthWrite: false, side: THREE.DoubleSide }), 'yard-net');
    } finally { busy = false; }
  }
  function wipe() { for (const q of [solid, net]) if (q) { q.removeFromParent(); q.geometry.dispose(); q.material.map?.dispose(); q.material.dispose(); } solid = net = null; near = []; shown = ''; }
  // True while something is still on its way.
  function look() {
    const eye = (game ||= globalThis.__game)?.camera?.position; if (busy) return true; if (dead || !eye || !game.heightAt || !ready()) return false;
    if (game.streamer?.collider && game.streamer.collider.yard !== yard) game.streamer.collider.yard = yard;
    const o = origin(), set = things.filter(t => hypot(eye.x - o.x - t.at[0], eye.z - o.z - t.at[1], max(0, eye.y - o.y - 60)) - t.size < REACH[t.kind] * (near.includes(t) ? KEEP : 1)), name = set.map(t => things.indexOf(t)).join();
    if (name === shown) return false;
    if (!set.length) { wipe(); return false; }
    build(set, name).catch(e => { console.warn('campus yard', e); shown = name; });
    return true;
  }
  const timer = setInterval(look, 500); timer.unref?.();
  const yard = {
    things, group, look,
    get near() { return near; },
    // Every step on foot outside the lobbies. The ground stays the ground, so there is no height to return.
    walk(P, oldX, oldZ) {
      if (!near.length) return null;
      const o = origin(), p = { x: P.x - o.x, z: P.z - o.z }, from = { x: oldX - o.x, z: oldZ - o.z };
      for (const t of near) if (t.hold?.length && hypot(p.x - t.at[0], p.z - t.at[1]) < t.size + 4 && push(t.hold, p, from)) { P.x = p.x + o.x; P.z = p.z + o.z; }
      return null;
    },
    close() { dead = true; clearInterval(timer); wipe(); if (game?.streamer?.collider?.yard === yard) delete game.streamer.collider.yard; group.removeFromParent(); },
  };
  shell.geometry.addEventListener('dispose', yard.close);
  look();
  return yard;
}
