// Main gates (문주) and front doors of the new apartment estates of Seoul and Gwangmyeong.
//   Gates: public/data/estate-gates.json (scripts/add-estate-gates.mjs) says where a drive of the map enters an estate and how much
//   ground is free beside it. Three shapes: a roof slab on stone blocks, a frame with one heavy side, a free row of columns.
//   Each has a guard booth, barrier arms that rise for the player and the name of the estate.
//   Doors: every tower whose wall comes from the estate registry (collider est) has a stone porch before a glazed lobby, on its
//   longest side turned to the north, where the lifts are. One per 45 m of wall, none where a road or another building is in front.
//   Porch heights of 1.5 or 2 storeys, flat roofs and granite darker than the wall above follow a survey of 282 entrances in 23
//   estates of Dongtan (koreascience.kr JAKO200911764892195). Shapes, colours and all sizes of the single gate or porch are 추정.
//   Drawing: the shared street boxes (box-pool.js) and one mesh for the names within NAMES (+1 draw call). Piers, booths and porch walls are solid.
import { restCanvas, redraw } from '../lib/canvas-rest.js';
import { isBldg, pip } from './alley-life.js';
import { boxPool } from './box-pool.js';

export const GATES = 420, NAMES = 260, NEAR = 110, FAR = 320, STEP = 16, MAX_BOXES = 2600;
const CELL_W = 1024, CELL_H = 128, CELLS = 4, KEY = 'estate-gates';
const { abs, max, min, floor, round, hypot, atan2, PI } = Math;
const GRANITE = [.21, .205, .195], METAL = [.05, .053, .058], SOFFIT = [.2, .125, .07], WHITE = [.72, .73, .73], LETTERS = [.86, .82, .72], PAVING = [.2, .197, .19];
const STONES = { charcoal: [.07, .072, .076], bronze: [.084, .074, .064], navy: [.06, .068, .085] }, RED = [.62, .05, .035];
export const linear = hex => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

// Parts of one gate in its own frame: +z into the estate, +x to the side where x = [cos, -sin] of the direction, y from the ground at the drive.
//   put(x, y0, z, sx, sy, sz, colour, { smooth, lamp, tilt }), solid(x, z, sx, sz, top)
export function gateParts({ look, dark, wall }, [, , , w, L, R], main, put, solid) {
  const stone = STONES[dark] || STONES.charcoal, pale = linear(wall || '#c8c8c4').map(v => v * .55), edge = w / 2 + .6, span = L + R, mid = (R - L) / 2;
  const block = (x, z, sx, sz, h, col) => { put(x, -.6, z, sx, h + .6, sz, col); solid(x, z, sx, sz, h); };
  const under = main ? 5.3 : 4.6, thick = main ? 1.15 : .8, deep = main ? 4.2 : 2.6;
  const roof = (x0, x1) => {
    const x = (x0 + x1) / 2, s = x1 - x0;
    put(x, under + .06, 0, s, thick, deep, pale, { smooth: 1 });
    put(x, under + thick + .06, 0, s + .16, .14, deep + .16, METAL, { smooth: 1 });
    put(x, under, 0, s - .3, .07, deep - .3, SOFFIT, { smooth: 1 });
    for (const z of main ? [-deep * .3, deep * .3] : [0]) put(x, under - .03, z, s - 1.2, .05, .09, WHITE, { lamp: .55 });
  };
  let sign;
  if (look === 'columns' && main) {
    // free columns about 10 m tall, lit from the foot
    for (const s of [-1, 1]) for (let x = edge + .5; x < (s < 0 ? L : R) - .4; x += 3.1) {
      block(s * x, 0, .85, .85, 10, pale);
      put(s * x, 0, -.62, .4, .1, .2, WHITE, { lamp: .6 });
    }
    const s = R > L ? 1 : -1, reach = max(L, R), c = (edge + reach) / 2;
    block(s * c, -1.35, reach - edge, .5, 1.7, stone);
    sign = { x: s * c, y: .95, z: -1.62, w: min(7, reach - edge - 1), h: .8 };
  } else if (look === 'frame' && main) {
    // the short side is one heavy block above the roof, the long side rests on slim posts and a low wall
    const s = R >= L ? 1 : -1, a = s > 0 ? L : R, b = s > 0 ? R : L, wide = min(2.6, a - edge);
    block(-s * (edge + wide / 2), 0, wide, deep + .5, 7.4, stone);
    const x0 = -s * (edge + wide - .3), x1 = s * b;
    roof(min(x0, x1), max(x0, x1));
    for (let x = edge + .2; x < b; x += max(3.4, (b - edge - .5) / 4)) for (const z of [-1.5, 1.5]) block(s * x, z, .32, .32, under, METAL);
    if (b - edge > 7) block(s * (b - 2), 0, 4, .6, 2.1, stone);
    sign = { x: 0, y: under + thick / 2 + .06, z: -deep / 2 - .02, w: min(9, span * .6), h: thick * .72 };
  } else {
    // a roof slab from end to end on stone blocks, long gates with a wall between them
    roof(-L, R);
    const t = main ? .9 : .7;
    for (const [s, reach] of [[-1, L], [1, R]]) {
      block(s * (edge + t / 2), 0, t, deep - .7, under, stone);
      if (reach - edge > 5) block(s * (reach - t / 2 - .15), 0, t, deep - .5, under, stone);
      if (reach > 16) {
        const from = edge + 6.5, len = reach - 1.4 - from;
        block(s * (from + len / 2), .6, len, .5, 2.7, GRANITE);
        put(s * (from + len / 2), 2.7, .6, len + .1, .1, .7, METAL, { smooth: 1 });
        for (let x = from; x < reach - 3; x += 8) block(s * x, -.9, .5, 1.1, under, stone);
      }
    }
    sign = { x: abs(mid) < 3 ? 0 : mid / 2, y: under + thick / 2 + .06, z: -deep / 2 - .02, w: min(main ? 10 : 5, span * .55), h: thick * .72 };
  }
  // the name stands on a dark panel
  if (look !== 'columns' || !main) put(sign.x, sign.y - thick * .43, sign.z + .03, sign.w + .5, thick * .86, .1, METAL, { smooth: 1 });
  sign.z -= look !== 'columns' || !main ? .03 : 0;
  // guard booth beside the drive
  const side = R >= L ? 1 : -1;
  if (main && max(L, R) > edge + 4.4) {
    const x = side * (edge + 2.6);
    put(x, -.4, 0, 2.3, .5, 1.9, GRANITE); put(x, .1, 0, 2.2, .85, 1.8, stone, { smooth: 1 });
    put(x, .95, 0, 2.12, 1.4, 1.72, [.05, .075, .09], { smooth: 1 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) put(x + a * 1.05, .95, b * .85, .1, 1.4, .1, METAL);
    put(x, 2.35, 0, 2.7, .2, 2.3, METAL, { smooth: 1 }); put(x, 2.3, 0, 1.5, .05, .3, WHITE, { lamp: .7 });
    solid(x, 0, 2.3, 1.9, 2.5);
  }
  return sign;
}
// Barrier arms, one from each side, raised or down
export function gateArms([, , , w], open, put) {
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + .3), len = w / 2 - .1, n = 5, lift = open ? 1.35 : 0;
    put(x, 0, 1.4, .32, 1.05, .32, [.5, .36, .05]);
    for (let i = 0; i < n; i++) {
      const d = len * (i + .5) / n;
      put(x - s * d * Math.cos(lift), .92 + d * Math.sin(lift), 1.4, len / n, .09, .05, i % 2 ? WHITE : RED, { tilt: -s * lift });
    }
  }
}
// One porch: +z away from the wall. h is the height of the roof, near false leaves the small parts out
export function doorParts(h, stone, near, put, solid, end = 5.55) {
  const w = 5, deep = 2.7;
  for (const s of [-1, 1]) { put(s * (w / 2 - .3), -.6, deep / 2 - .15, .6, h + .6, deep + .3, stone); if (near) solid(s * (w / 2 - .3), deep / 2 - .15, .6, deep + .3, h); }
  put(0, h - .75, deep / 2 + .1, w + .5, .9, deep + .8, GRANITE);
  put(0, -.35, deep / 2, w - 1.2, 3.35, .3, METAL);
  if (!near) return;
  put(0, h + .15, deep / 2 + .1, w + .64, .1, deep + .94, METAL, { smooth: 1 });
  // the wall behind stands at z = 0: hall front with a sliding pair of doors, a panel above it, lamps and paving
  put(0, 0, deep / 2 + .19, w - 1.3, 2.9, .0618, WHITE);
  put(0, 3, deep / 2 + .1, w - 1.2, max(.1, h - 3.75), .16, stone);
  put(0, h - .8, deep - .2, w - 1.6, .05, .1, WHITE, { lamp: .6 });
  // the paving ends where a way passes the door (end, metres from the wall): no loose piece beyond it
  put(0, -.45, (deep / 2 + end) / 2, w - .2, .5, end - deep / 2, PAVING);
}
// The walls of a tower that get a porch: [middle x, z, outward x, z]. free(x, z) says whether the ground there is open
export function doorSpots(P, free) {
  const n = P.length / 2, sides = [];
  let area = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  const turn = area < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, l = hypot(dx, dz);
    if (l < 6.4) continue;
    const nx = turn * dz / l, nz = -turn * dx / l, count = max(1, round(l / 45));
    for (let k = 0; k < count; k++) {
      const t = (k + .5) / count, x = ax + dx * t, z = az + dz * t;
      if ([-2.7, 0, 2.7].every(o => [.6, 3.4, 5].every(d => free(x + dx / l * o + nx * d, z + dz / l * o + nz * d)))) sides.push({ x, z, nx, nz, score: min(l, 30) / 30 - nz * 1.2 });
    }
  }
  sides.sort((a, b) => b.score - a.score);
  const out = [];
  for (const s of sides) if (out.length < 2 && s.score > sides[0].score - .5 && out.every(o => hypot(o.x - s.x, o.z - s.z) > 24)) out.push(s);
  return out;
}

export function createEstateGates({ THREE }, scene) {
  const G = () => globalThis.__game, doors = new WeakMap(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), FRONT = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), S = new THREE.Vector3();
  let list = null, dead = false, boxes = null, BM = null, BC = null, count = 0, solids = [], names = null, cells = '', key = '', px = NaN, pz = NaN, tris = 0;
  fetch(new URL('data/estate-gates.json', document.baseURI)).then(r => r.json()).then(j => {
    list = j.gates.flatMap(e => e.at.map((at, i) => ({ ...e, at, main: !i })));
  }, () => {});
  const night = () => G()?.streamer?.relief?.night?.value || 0;
  const ground = (x, z) => { const y = G().streamer.collider.sidewalkAt?.(x, z); return y > -1e8 ? y : G().heightAt(x, z); };
  // Boxes and solids in the frame of a thing at x, y, z turned by yaw
  const frame = (x, y, z, yaw, dark) => {
    const s = Math.sin(yaw), c = Math.cos(yaw), wx = (a, b) => x + a * c + b * s, wz = (a, b) => z - a * s + b * c;
    return {
      put(a, y0, b, sx, sy, sz, col, { smooth, lamp, tilt } = {}) {
        if (count >= MAX_BOXES) return;
        Q.setFromAxisAngle(UP, yaw);
        if (smooth || tilt) Q.multiply(T.setFromAxisAngle(FRONT, smooth ? PI : tilt));
        M4.compose(V.set(wx(a, b), y + (tilt === undefined ? y0 + sy / 2 : y0), wz(a, b)), Q, S.set(sx, sy, sz)).toArray(BM, count * 16);
        BC.set(lamp && dark > .3 ? [4 + 4 * lamp, .6, .5] : col, count * 3); count++;
      },
      solid(a, b, sx, sz, top) {
        const pts = new Float32Array(8);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q], k) => { pts[k * 2] = wx(a + p * sx / 2, b + q * sz / 2); pts[k * 2 + 1] = wz(a + p * sx / 2, b + q * sz / 2); });
        const X = [0, 2, 4, 6].map(i => pts[i]), Z = [1, 3, 5, 7].map(i => pts[i]);
        solids.push({ pts, x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), top: y + top, egate: 1 });
      },
    };
  };
  // one picture with the names of the nearest gates, one mesh of two triangles a name
  function letters(signs) {
    const id = signs.map(s => s.n).join('|');
    if (!signs.length) { if (names) names.visible = false; return; }
    if (!names) {
      const cv = document.createElement('canvas'); cv.width = CELL_W; cv.height = CELL_H * CELLS;
      const map = restCanvas(new THREE.CanvasTexture(cv)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
      names = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0, alphaTest: .45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      names.name = 'estate-gate-names'; scene.add(names);
    }
    const map = names.material.map;
    if (id !== cells) {
      cells = id; redraw(map);
      const c = map.image.getContext('2d');
      c.clearRect(0, 0, CELL_W, CELL_H * CELLS); c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = `rgb(${LETTERS.map(v => round(v ** (1 / 2.2) * 255))})`;
      c.font = '700 88px "Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
      signs.forEach((s, i) => { c.fillText(s.n, CELL_W / 2, CELL_H * (i + .5) + 5, CELL_W - 30); s.long = min(CELL_W, c.measureText(s.n).width + 30); });
      names.userData.long = signs.map(s => s.long); map.needsUpdate = true;
    }
    const pos = [], uv = [], nor = [], idx = [];
    signs.forEach((s, i) => {
      const u = names.userData.long[i] / CELL_W / 2, high = min(s.h * 1.25, s.w * CELL_H / CELL_W / (u * 2)), wide = high * CELL_W * u * 2 / CELL_H, sn = Math.sin(s.yaw), c = Math.cos(s.yaw), o = pos.length / 3;
      // read from outside, looking into the estate: the text runs towards -x of the gate
      for (const [a, b] of [[1, -1], [-1, -1], [-1, 1], [1, 1]]) {
        const x = s.x + a * wide / 2;
        pos.push(s.gx + x * c + s.z * sn, s.gy + s.y + b * high / 2, s.gz - x * sn + s.z * c); nor.push(-sn, 0, -c);
        uv.push(.5 - a * u, 1 - (i + .5 - b * .5) / CELLS);
      }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    const g = names.geometry; g.dispose();
    names.geometry = new THREE.BufferGeometry();
    names.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); names.geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); names.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    names.geometry.setIndex(idx); names.geometry.computeBoundingSphere(); names.visible = true;
  }
  function towerDoors(b, coll, roads) {
    if (doors.has(b)) return doors.get(b);
    const free = (x, z) => {
      for (const o of coll.byChunk.get(floor(x / 500) + ',' + floor(z / 500)) || []) if (o !== b && isBldg(o) && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && pip(x, z, o.pts)) return false;
      // the same rule as in scripts/add-estate-paths.mjs, which leads a path to every porch
      return !roads?.(x, z, 12)?.some(q => {
        const dx = q.bx - q.ax, dz = q.bz - q.az, t = max(0, min(1, ((x - q.ax) * dx + (z - q.az) * dz) / (dx * dx + dz * dz || 1)));
        return hypot(q.ax + dx * t - x, q.az + dz * t - z) < q.w / 2 + 1;
      });
    };
    const at = doorSpots(b.pts, free);
    for (const d of at) {
      const ways = roads?.(d.x, d.z, 14, 7) || [];
      for (d.end = 1.8; d.end < 5.5; d.end += .15) if ([-2.2, 0, 2.2].some(o => {
        const x = d.x + d.nx * d.end + d.nz * o, z = d.z + d.nz * d.end - d.nx * o;
        return ways.some(q => { const dx = q.bx - q.ax, dz = q.bz - q.az, l = hypot(dx, dz) || 1, t = ((x - q.ax) * dx + (z - q.az) * dz) / l; return t > 0 && t < l && abs((x - q.ax) * dz - (z - q.az) * dx) / l < q.w / 2; });
      })) break;
    }
    for (const d of at) { d.y = max(...[1.6, 3.4].map(k => ground(d.x + d.nx * k, d.z + d.nz * k))); d.yaw = atan2(d.nx, d.nz); d.h = (round(b.x0 / 450) + round(b.z0 / 450)) % 2 ? 4.5 : 5.8; }
    doors.set(b, at);
    return at;
  }
  function rebuild(P) {
    scene.userData.estateEntries = [];
    const st = G().streamer, coll = st.collider, dark = night(), signs = [], old = solids;
    const near = list.map(g => [hypot(g.at[0] - P.x, g.at[1] - P.z), g]).filter(([d, g]) => d < GATES && st.isChunkLoaded?.(floor(g.at[0] / 500), floor(g.at[1] / 500))).sort((a, b) => a[0] - b[0]);
    const towers = [];
    for (let tx = floor((P.x - FAR) / 500); tx <= floor((P.x + FAR) / 500); tx++) for (let tz = floor((P.z - FAR) / 500); tz <= floor((P.z + FAR) / 500); tz++)
      for (const b of coll.byChunk.get(tx + ',' + tz) || []) if (b.est && isBldg(b)) { const d = hypot(max(b.x0 - P.x, 0, P.x - b.x1), max(b.z0 - P.z, 0, P.z - b.z1)); if (d < FAR) towers.push([d, b]); }
    solids = []; count = 0;
    if (near.length || towers.length) {
      boxes ||= boxPool(THREE, scene); BM ||= new Float32Array(MAX_BOXES * 16); BC ||= new Float32Array(MAX_BOXES * 3);
      for (const [d, g] of near) {
        const [x, z, yaw] = g.at, y = ground(x, z), f = frame(x, y, z, yaw, dark), s = gateParts(g, g.at, g.main, f.put, f.solid);
        if (d < 200) gateArms(g.at, g.at[6] || d < 15, f.put);
        if (d < NAMES && signs.length < CELLS) signs.push({ ...s, n: g.n, gx: x, gy: y, gz: z, yaw });
      }
      towers.sort((a, b) => a[0] - b[0]);
      for (const [d, b] of towers) for (const q of towerDoors(b, coll, st.roadSegsAround?.bind(st))) { scene.userData.estateEntries.push(q); const f = frame(q.x, q.y, q.z, q.yaw, dark); doorParts(q.h, STONES[b.est] || STONES.charcoal, d < NEAR, f.put, f.solid, q.end); }
    }
    if (old.length) coll.removeExtra(old);
    if (solids.length) coll.addExtra(solids);
    boxes?.set(KEY, BM, BC, count); letters(signs); tris = count * 12 + signs.length * 2;
    if (names) names.material.emissiveIntensity = .9 * dark;
  }
  const tick = setInterval(() => {
    const st = G()?.st, P = st?.mode === 'drive' && st.car?.pos || st?.pos;
    if (dead || !list || !P || !G().streamer?.collider?.byChunk || !G().heightAt) return;
    // an arm rises when the player comes close, so a gate at hand asks for its own check
    const open = list.findIndex(g => hypot(g.at[0] - P.x, g.at[1] - P.z) < 15), k = open + ',' + round(night() * 4) + ',' + (G().streamer.committedCount >> 2);
    if (k === key && hypot(P.x - px, P.z - pz) < STEP) return;
    key = k; px = P.x; pz = P.z; rebuild(P);
  }, 400);
  return {
    get stats() { return { boxes: count, tris, solids: solids.length, names: cells }; },
    dispose() {
      delete scene.userData.estateEntries;
      dead = true; clearInterval(tick); if (solids.length) G()?.streamer?.collider?.removeExtra(solids);
      boxes?.clear(KEY); boxes?.release();
      if (names) { names.removeFromParent(); names.geometry.dispose(); names.material.map.dispose(); names.material.dispose(); }
    },
  };
}
