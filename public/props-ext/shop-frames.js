// Real parts on the shop fronts near the camera.
//   Windows: transom, middle post, side frames, base rails and lip.
//   Above them: the empty sign board as a box off the wall with a metal cap and a drip edge, lamps over some boards,
//   a small canopy over the door of a lobby. Below: a stone step at the door. A board with a real sign gets only cap and drip edge.
//   Fronts differ: about three wide windows in ten are folding glass (paired leaf posts with a dark joint, a kick panel
//   under each leaf). The others stand on a stone, tile, metal or wood plinth that comes 8 cm off the wall.
//   Which shop has what, the plinth colours and the leaf widths are estimates, not a survey.
//   The doors have their own frames and handles (public/props/shop-fronts.js), so the bars leave the door itself out.
//   The shop shader paints these parts flat on one quad per wall. This module reads the same quads (bay count, building seed)
//   and puts a thin box over each painted bar, so the front has edges that catch the light and move against the room behind.
//   Stair bays (stairOf): the way up to the other floors beside the shops. The shader paints the clad wall, the doorway, the stairs inside and
//   the floor board. Here come the steel frame, the board's edge and mailboxes. Which bay is one, its sizes and mailboxes are estimates.
//   The painted bars stay underneath. Beyond RANGE only they remain. Shuttered bays get no bars.
//   Estimates: bar depths are common aluminium shop front sizes, board depths and which boards carry lamps are guesses,
//   not a survey of each shop. The shutter boxes are drawn by public/props/shop-fronts.js.
//   Drawing: one instanced box mesh, one draw call. The layout numbers match the 'shop' section of data/streamer-shaders.json.
import { sample } from './facade-relief.js';
import { boxList, createBoxSet, partsOff } from './box-set.js';

export const RANGE = 46, HEIGHT = 4.2, MAX = 9000;
const STEP = 6, SHUT_DAY = .05, CLOSE = 26, LOBBY = .72;
// The painted board: height of its lower and upper edge, and the shader's side margin.
export const BOARD = [3.22, 4.06], margin = width => Math.max(.12, width * .026);
const smooth = v => v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);

// 5% of shops early in the evening, 22% from about 23:00 (estimate). The same curve as in the shader and src/shop-spill.js.
export const shutShare = rate => .22 - .17 * smooth((rate - .8) / .12);

// The same rule as shOcc and closed in the shader. rate = share of shops that are lit late.
export function shuttered(seed, bay, row, night, rate, open = false) {
  if (open) return false; // a convenience store
  const h = sample(seed, bay, 29);
  if (!(night > .85)) return h <= SHUT_DAY && h >= 0;
  const dusk = smooth((night - .2) / .72);
  return h <= shutShare(rate) || sample(seed, bay, row) > rate * (.26 + .74 * dusk * dusk);
}

// Shop quads of one chunk: [x, z, rx, rz, nx, nz, y0, height, bay width, first bay, bay step, bays, seed, row, place of the quad in the geometry, bay where the rooms of real shops start]
//   r points to the right as seen from the street. Four vertices per quad: two at the bottom, two at the top.
export function shopFronts(position, normal, uv, px, pz, range = RANGE) {
  const out = [];
  for (let i = 0, j = 0; i + 11 < position.length; i += 12, j += 8) {
    const ax = position[i], az = position[i + 2], bx = position[i + 3], bz = position[i + 5];
    if (Math.min(ax, bx) > px + range || Math.max(ax, bx) < px - range || Math.min(az, bz) > pz + range || Math.max(az, bz) < pz - range) continue;
    const n = Math.round(Math.abs(uv[j + 2] - uv[j])), len = Math.hypot(bx - ax, bz - az), k = Math.hypot(normal[i], normal[i + 2]);
    const block = Math.floor(uv[j + 1] / 512), height = position[i + 10] - position[i + 1];
    if (n < 1 || len < 2.6 || block < 1 || height < 1.8 || !(k > 0)) continue;
    const nx = normal[i] / k, nz = normal[i + 2] / k, rx = nz, rz = -nx;
    const forward = (bx - ax) * rx + (bz - az) * rz > 0, u = Math.round(uv[j]), v = Math.round(uv[j + 2]);
    // The last number is the bay where src/signs.js starts to count the rooms of real shops (putRoom).
    out.push([forward ? ax : bx, forward ? az : bz, rx, rz, nx, nz, position[i + 1], height, len / n,
      forward ? Math.min(u, v) === u ? u : u - 1 : Math.min(u, v) === v ? v : v - 1, (forward ? v > u : u > v) ? 1 : -1, n, (block - 1) >> 1, 0, i / 3, v > u ? u : Infinity]);
  }
  return out;
}

// Boxes of one bay: [from, to, bottom, top, depth, tone] in metres. Tone 0 = frame colour, 1 = bright metal.
export function bayBars(width, odd) {
  const door = odd ? .325 : width - 1.275, end = door + .95, a = .205, b = width - .205, out = [];
  const bar = (x0, x1, y0, y1, d, tone = 0) => { if (x1 - x0 > .01) out.push([x0, x1, y0, y1, d, tone]); };
  // Everything beside the door, then the two posts above it.
  for (const [x0, x1] of [[a, door - .02], [end + .02, b]]) {
    if (x1 - x0 < .3) continue;
    bar(x0, x1, .295, .345, .06, .35);
    bar(x0 === a ? a : b - .045, x0 === a ? a + .045 : b, .345, 2.93, .045);
  }
  if (width >= 3.65) { const m = (width - 1.05) / 2 + (odd ? 1.05 : 0); bar(m - .025, m + .025, .345, 2.93, .045); }
  bar(door - .02, door + .02, 2.12, 2.93, .05); bar(end - .02, end + .02, 2.12, 2.93, .05);
  bar(a, b, 2.325, 2.385, .055, .35);
  bar(a, b, 2.93, 2.99, .07);
  return out;
}

// Share of folding fronts among bays wide enough for them (estimate).
export const FOLD = .3;
export const folds = (width, seed, bay) => width >= 3.65 && sample(seed, bay, 83) < FOLD;
const PLINTH = [[.24, .20, .195, .185], [.44, .085, .088, .092], [.58, .30, .285, .255], [.70, .15, .075, .05], [.82, .135, .085, .05], [.92, .06, .085, .075], [2, .36, .355, .34]];
const SEAM = [.012, .012, .013];
// The window beside the door: [from, to, bottom, top, depth, colour]. frame = colour of the bars. close: also joints and handles.
export function windowParts(width, odd, seed, bay, frame, close = true) {
  const door = odd ? .325 : width - 1.275, [x0, x1] = odd ? [door + .97, width - .205] : [.205, door - .02], out = [];
  if (x1 - x0 < .3) return out;
  if (!folds(width, seed, bay)) {
    const h = sample(seed, bay, 89), k = .88 + .24 * ((h * 23.7) % 1);
    return [[x0, x1, 0, .285, .08, PLINTH.find(c => h < c[0]).slice(1).map(v => v * k)]];
  }
  // An even number of leaves, so that one joint covers the middle post.
  const n = Math.max(2, 2 * Math.round((x1 - x0) / 1.4)), w = (x1 - x0) / n;
  out.push([x0, x1, 0, .065, .06, frame], [x0, x1, .235, .345, .06, frame], [x0, x1, 2.25, 2.385, .062, frame]);
  for (let i = 0; i <= n; i++) {
    const x = x0 + w * i, half = i && i < n ? .05 : .03, m = i === 0 ? x + half : i === n ? x - half : x;
    out.push([m - half, m + half, .065, 2.25, .056, frame]);
    if (close && i && i < n) out.push([x - .006, x + .006, .065, 2.25, .0575, SEAM]);
  }
  if (close) out.push([x0 + .06, x1 - .06, .065, .235, .024, frame.map(v => v * .72)], [x0 + w + .018, x0 + w + .036, .98, 1.14, .078, [.42, .42, .41]]);
  return out;
}

// The same rules as hR, bc and h1 in the shader.
export const isLobby = (seed, bay) => { const at = sample(seed, -23, 37) + bay * .618034; return at - Math.floor(at) >= LOBBY; };
// Way up to the other floors, or null: [from, to] of the doorway, its height, of the solid wall, middle of the floor board, glass door or open.
//   The same rules as stair, leaf, wellW, wellH and wallTo in the shader. height = height of the wall.
export const STAIR = .80;
export function stairOf(width, seed, bay, height = HEIGHT) {
  const at = sample(seed, -23, 37) + bay * .618034;
  if (!(at - Math.floor(at) >= STAIR) || height <= 4.1) return null;
  const odd = ((bay % 2) + 2) % 2 === 1, leaf = sample(seed, bay, 97) <= .45, wide = leaf ? .95 : 1.3, solid = width < 3.8 ? width : 2.4;
  const span = (a, b) => odd ? [a, b] : [width - b, width - a];
  return { well: span(.325, .325 + wide), tall: leaf ? 2.12 : 2.42, solid: span(0, solid), window: solid < width ? span(solid, width - .205) : null, board: span(.735 + wide, .735 + wide)[0], leaf };
}
// A real shop stands in this bay: its sign has its middle there. Only the first ten bays of a wall are told to the shader.
export const taken = (middle, width, index) => index >= 0 && index < 10 && middle >= 0 && middle < width;
// Boxes of a stair bay: [from, to, bottom, top, start, depth, colour].
export function stairParts(width, seed, bay, stair, frame, close = true) {
  const out = [], box = (x0, x1, y0, y1, d0, d, c) => out.push([x0, x1, y0, y1, d0, d, c]), { well: [a, b], tall, window: w, board: m } = stair;
  if (w) {
    box(w[0], w[1], 0, .285, 0, .06, [.2, .195, .185]); box(w[0], w[1], .295, .345, 0, .06, frame); box(w[0], w[1], 2.325, 2.385, 0, .055, frame); box(w[0], w[1], 2.93, 2.99, 0, .07, frame);
    for (const x of [w[0], w[1] - .045]) box(x, x + .045, .345, 2.93, 0, .045, frame);
  }
  if (!stair.leaf) {
    const steel = [.075, .08, .085];
    box(a - .03, a + .03, 0, tall, 0, .05, steel); box(b - .03, b + .03, 0, tall, 0, .05, steel); box(a - .03, b + .03, tall - .03, tall + .03, 0, .05, steel);
  }
  if (!close) return out;
  const edge = sample(seed, bay, 19) < .55 ? [.30, .305, .31] : [.10, .105, .112];
  for (const x of [m - .27, m + .25]) box(x, x + .02, 1.3, 2.04, 0, .035, edge);
  for (const y of [1.3, 2.02]) box(m - .25, m + .25, y, y + .02, 0, .035, edge);
  // Letter boxes, two rows of three, on about six in ten.
  const h = sample(seed, bay, 101);
  if (h < .6) {
    const c = h < .3 ? [.40, .41, .41] : h < .45 ? [.33, .30, .24] : [.13, .17, .16];
    box(m - .27, m + .27, .72, 1.14, 0, .13, c.map(v => v * .6));
    for (let i = 0; i < 6; i++) {
      const x = m - .26 + (i % 3) * .176, y = .735 + (i > 2 ? .2 : 0);
      box(x, x + .168, y, y + .19, .13, .012, c); box(x + .025, x + .143, y + .135, y + .155, .142, .003, SEAM);
    }
  }
  return out;
}
const PAINT = [[.18, .042, .048, .058], [.33, .095, .058, .036], [.48, .032, .058, .102], [.61, .034, .082, .060], [.72, .125, .048, .040], [.81, .068, .080, .060], [.88, .115, .090, .064], [2, .42, .39, .34]];
export function boardColor(seed, bay) {
  const h = sample(seed, bay, 19), k = .9 + .2 * ((h * 19.3) % 1);
  return PAINT.find(c => h < c[0]).slice(1).map(v => v * k);
}
// How far the front of an empty board stands off the wall, 10 to 18 cm.
export const boardDepth = (seed, bay) => .10 + .08 * sample(seed, bay, 53);

// Boxes above and below the window of one bay: [from, to, bottom, top, start, depth, colour]. start = gap to the wall.
//   signs: [from, to, bottom, top] of the real signs on this bay. They keep the space in front of the painted board.
//   close: also the small parts. porch: a modelled main entrance stands here.
export function boardParts(width, seed, bay, signs = [], close = true, porch = false, stair = null) {
  const out = [], pad = margin(width), a = pad - .03, b = width - pad + .03, [low, high] = BOARD;
  const box = (x0, x1, y0, y1, d0, d, c) => { if (x1 - x0 > .01) out.push([x0, x1, y0, y1, d0, d, c]); };
  const odd = ((bay % 2) + 2) % 2 === 1, door = odd ? .325 : width - 1.275, h1 = sample(seed, bay, 7);
  if (stair) box(stair.well[0] - .08, stair.well[1] + .08, -.12, .02, 0, .30, [.27, .262, .245]);
  else if (close && !porch) box(door - .1, door + 1.05, -.12, .035, 0, .30, [.27, .262, .245]);
  if (!signs.length && isLobby(seed, bay)) {
    const stone = [[.19, .35], [.185, .33], [.172, .293]].map(([p, q]) => p + (q - p) * h1);
    box(0, width, 4.09, 4.2, 0, .09, stone);
    box(0, width, 3.06, 3.12, 0, .06, stone.map(v => v * .8));
    if (stair) box(Math.max(.05, stair.well[0] - .2), Math.min(width - .05, stair.well[1] + .2), 2.985, 3.06, 0, .6, [.17, .175, .18]);
    else if (!porch) box(Math.max(.05, door - .3), Math.min(width - .05, door + 1.25), 2.985, 3.06, 0, .8, [.17, .175, .18]);
    return out;
  }
  const depth = signs.length ? .17 : boardDepth(seed, bay), metal = h1 < .45 ? [.30, .305, .31] : h1 < .8 ? [.10, .105, .112] : [.23, .19, .145];
  const top = Math.max(high, ...signs.map(s => s[3] + .01)), bottom = Math.min(low, ...signs.map(s => s[2] - .01));
  if (top < 4.17) box(a, b, top, top + .035, 0, depth + .035, metal);
  if (bottom > 3.05) box(a, b, bottom - .035, bottom, 0, depth + .02, metal);
  if (signs.length) return out;
  const paint = boardColor(seed, bay);
  box(pad, width - pad, low, high, 0, depth, paint);
  const lamp = sample(seed, bay, 47), black = [.035, .036, .038], room = b - a;
  if (!close || room < 1.8 || sample(seed, bay, 19) >= .88 || lamp >= .45) return out;
  if (lamp < .22) {
    const w = room * .36, m = width / 2;
    for (const x of [m - w * .7, m + w * .7]) box(x - .014, x + .014, 4.125, 4.153, 0, .44, black);
    box(m - w, m + w, 4.085, 4.135, .39, .07, black);
  } else {
    const n = Math.max(2, Math.round(room / 1.4));
    for (let i = 0; i < n; i++) {
      const x = a + room * (i + .5) / n;
      box(x - .013, x + .013, 4.15, 4.176, 0, .47, black);
      box(x - .085, x + .085, 4.075, 4.15, .36, .17, black);
    }
  }
  return out;
}

export function createShopFrames({ THREE }, scene) {
  const Q = new URLSearchParams(globalThis.location?.search), game = () => globalThis.__game;
  if (Q.get('relief') === '0') return { dispose() {} };
  const stats = globalThis.__shopFrames = { bays: 0, bars: 0, boards: 0, budget: 1.5, longest: 0, busy: false };
  const set = createBoxSet(THREE, scene, 'shop-frames', MAX, { roughness: .42, metalness: .35 });
  let job = null, key = '', raf = 0, dead = false, wait = 0;

  // shop walls of the loaded chunks around the camera. A chunk being replaced still shows its old walls.
  function walls(tiles, x, z) {
    const out = [];
    for (const e of tiles.values()) {
      if (Math.abs(x - (e.tx + .5) * 500) > 300 + RANGE || Math.abs(z - (e.tz + .5) * 500) > 300 + RANGE) continue;
      const g = (e.waiting ? e.back : e)?.group?.userData.shopGeo;
      if (g) out.push(g);
    }
    return out;
  }
  // Signs near the camera, in the layout of the street signs' userData.rects, and the main entrances.
  function signsNear(tiles, x, z) {
    const rects = [], porches = [];
    let rev = '';
    for (const e of tiles.values()) {
      if (Math.abs(x - (e.tx + .5) * 500) > 300 + RANGE || Math.abs(z - (e.tz + .5) * 500) > 300 + RANGE) continue;
      const r = e.signMesh?.userData.rects;
      rev += '|' + (e.signMesh?.id || 0) + ':' + (r?.length || 0);
      if (r) rects.push(r);
      const blds = game().streamer.collider?.byChunk?.get(e.tx + ',' + e.tz);
      if (blds) porches.push(blds);
    }
    return { rects, porches, rev };
  }
  function* build(px, pz, geos, night, rate, { rects, porches }) {
    const bays = [], signs = [], doors = [], reach = RANGE + 12;
    for (const r of rects) {
      for (let i = 0; i < r.length; i += 7) if (Math.abs(r[i] - px) < reach && Math.abs(r[i + 1] - pz) < reach) signs.push(r.slice(i, i + 7));
      yield;
    }
    for (const blds of porches) {
      for (const { porch: p } of blds) if (p && Math.abs(p[0] - px) < reach && Math.abs(p[1] - pz) < reach) doors.push(p);
      yield;
    }
    for (const g of geos) {
      const { position, normal, uv } = g.attributes, open = g.userData?.open; // convenience stores, see putRoom in src/signs.js
      if (!position?.array?.length || !normal?.array?.length || !uv?.array?.length) continue;
      for (const f of shopFronts(position.array, normal.array, uv.array, px, pz)) {
        // fronts that face away are hidden by their own building
        if ((px - f[0]) * f[4] + (pz - f[1]) * f[5] < -STEP) continue;
        for (let i = 0; i < f[11]; i++) {
          const mid = (i + .5) * f[8], d = Math.hypot(f[0] + f[2] * mid - px, f[1] + f[3] * mid - pz);
          if (d < RANGE) bays.push([d, f, i, open]);
        }
      }
      yield;
    }
    bays.sort((a, b) => a[0] - b[0]);
    const list = boxList();
    let count = 0, boards = 0;
    for (const [d, f, i, open] of bays) {
      const [x, z, rx, rz, nx, nz, y, height, width, first, dir, bays0, seed, row, quad, start] = f, bay = first + i * dir;
      const ky = height / HEIGHT, light = sample(seed, bay, 31) >= .61, s = i * width, own = [];
      let real = false;
      for (const r of signs) {
        const dx = r[0] - x, dz = r[1] - z, t = dx * rx + dz * rz - s;
        if (t + r[4] < .1 || t - r[4] > width - .1 || Math.abs(dx * nx + dz * nz) > 1.2 || r[5] * nx + r[6] * nz < .9) continue;
        const y0 = (r[2] - y) / ky, y1 = (r[3] - y) / ky;
        if (y1 > 3.1 && y0 < 4.15) { own.push([t - r[4], t + r[4], y0, y1]); real ||= taken(t, width, bay - start); }
      }
      const cx = x + rx * (s + width / 2), cz = z + rz * (s + width / 2), porch = doors.some(p => Math.hypot(p[0] - cx, p[1] - cz) < p[2] + width / 2);
      const stair = porch || real ? null : stairOf(width, seed, bay, height), metal = light ? [.30, .29, .27] : [.052, .058, .064];
      const parts = boardParts(width, seed, bay, own, d < CLOSE, porch, stair);
      if (stair) parts.push(...stairParts(width, seed, bay, stair, metal, d < CLOSE));
      if (list.count + parts.length > MAX) break;
      for (const [x0, x1, y0, y1, d0, depth, [r, g, b]] of parts) {
        const t = s + (x0 + x1) / 2;
        list.add(x + rx * t + nx * d0, y + (y0 + y1) / 2 * ky, z + rz * t + nz * d0, rx, rz, nx, nz, x1 - x0, (y1 - y0) * ky, depth, r, g, b);
      }
      boards++;
      if (stair) { count++; continue; }
      if (shuttered(seed, bay, row, night, rate, open?.has(quad * 4 + (dir > 0 ? i : bays0 - 1 - i)))) continue;
      const bars = bayBars(width, ((bay % 2) + 2) % 2 === 1);
      if (list.count + bars.length > MAX) break;
      for (const [x0, x1, y0, y1, depth, tone] of bars) {
        const t = s + (x0 + x1) / 2, [r, g, b] = (light ? [.30, .29, .27] : [.052, .058, .064]).map(v => v + (.42 - v) * tone);
        list.add(x + rx * t, y + (y0 + y1) / 2 * ky, z + rz * t, rx, rz, nx, nz, x1 - x0, (y1 - y0) * ky, depth, r, g, b);
      }
      const glass = windowParts(width, ((bay % 2) + 2) % 2 === 1, seed, bay, metal, d < CLOSE);
      if (list.count + glass.length > MAX) break;
      for (const [x0, x1, y0, y1, depth, [r, g, b]] of glass) {
        const t = s + (x0 + x1) / 2;
        list.add(x + rx * t, y + (y0 + y1) / 2 * ky, z + rz * t, rx, rz, nx, nz, x1 - x0, (y1 - y0) * ky, depth, r, g, b);
      }
      if (!(++count & 7)) yield;
    }
    return { list, count, boards };
  }
  function tick(budget = stats.budget) {
    const g = game(), st = g?.streamer;
    if (dead || !st?.relief || !g.camera) return;
    if (partsOff(g, Q.get('relief'))) { set.hide(); key = ''; job = null; return; }
    const { x, z } = g.camera.position;
    if (!job && ++wait >= 10) {
      wait = 0;
      const dark = st.relief.night?.value ?? 0, rate = st.windowRates?.[3] ?? 1, geos = walls(st.relief.tiles, x, z), near = signsNear(st.relief.tiles, x, z);
      const k = [Math.round(x / STEP), Math.round(z / STEP), dark > .85 ? rate.toFixed(2) + dark.toFixed(1) : 0, near.rev, ...geos.map(o => o.id)].join();
      if (k !== key) { key = k; stats.longest = 0; job = build(x, z, geos, dark, rate, near); }
    }
    stats.busy = !!job;
    if (!job) return;
    const t0 = performance.now();
    do { const r = job.next(); if (r.done) { set.show(r.value.list); stats.bays = r.value.count; stats.boards = r.value.boards; stats.bars = r.value.list.count; job = null; stats.busy = false; break; } } while (performance.now() - t0 < budget);
    stats.longest = Math.max(stats.longest, performance.now() - t0);
  }
  stats.tick = tick;
  const loop = () => { if (dead) return; raf = requestAnimationFrame(loop); tick(); };
  if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(loop);
  return { tick, dispose() { dead = true; cancelAnimationFrame?.(raf); set.dispose(); } };
}
