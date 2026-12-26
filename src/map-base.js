// The map shares the tile, road and collision data used by the 3D scene.
// Only transfer plain XY pairs, never the meshes or the physics objects.
import { CHUNK_SIZE as S, TERRAIN_TILE_SIZE as T } from './chunk-format.js';
import { mkCv, getCachedT } from './streamer.js';
import { spent } from './spent.js';
import { paintStreets, streetInk } from './map-ink.js';

const { min, max, round, ceil, floor, abs } = Math;
const key = (i, j) => i * 100003 + j;
function cells(x0, z0, x1, z1, step, fn) {
  for (let i = floor(x0 / step); i <= floor(x1 / step); i++)
    for (let j = floor(z0 / step); j <= floor(z1 / step); j++) fn(i, j);
}

// Header: class (-1 lot, -2 landmark), width, payload length. Bounds
// let the painter reject off-map geometry before building a path.
// Sizes first: a growing list left 16 MB of garbage a second while driving.
function pack(list, kind) {
  const skip = b => (kind === -2 ? !b._landmark || b.low != null : kind === -1 && b.k == null && !b.vat) || !b.pts?.length;
  let n = 0;
  for (const b of list) if (!skip(b)) n += 7 + b.pts.length * (kind ? 1 : 2);
  const data = new Float32Array(n);
  let o = 0;
  for (const b of list) {
    if (skip(b)) continue;
    const p = b.pts;
    if (kind) {
      data[o] = kind;
      data[o + 2] = p.length + 4;
      data[o + 3] = b.x0;
      data[o + 4] = b.z0;
      data[o + 5] = b.x1;
      data[o + 6] = b.z1;
      data.set(p, o + 7);
      o += 7 + p.length;
      continue;
    }
    let x = Infinity,
      z = Infinity,
      u = -Infinity,
      v = -Infinity;
    for (let i = 0; i < p.length; i++) {
      const a = p[i][0],
        h = p[i][1];
      data[o + 7 + i * 2] = a;
      data[o + 8 + i * 2] = h;
      x = min(x, a);
      u = max(u, a);
      z = min(z, h);
      v = max(v, h);
    }
    data[o] = b.c;
    data[o + 1] = b.w;
    data[o + 2] = p.length * 2 + 4;
    data[o + 3] = x;
    data[o + 4] = z;
    data[o + 5] = u;
    data[o + 6] = v;
    o += 7 + p.length * 2;
  }
  return data;
}

export function makeMiniBase(streamer, cfg, mkCov, inSeoul, refresh) {
  const grids = [new Map(), null, new Map()],
    country = [], // The nationwide roads are few but long: a list with [cells, way] instead of a grid of 100,000 cells.
    store = new WeakMap();
  let old = [],
    cur = [],
    worker,
    can = typeof OffscreenCanvas === 'function' && typeof Worker === 'function',
    nap,
    active,
    ready,
    image,
    buffer,
    marks,
    markBox,
    extraList,
    extraN,
    extraLast,
    px = 0,
    pz = 0,
    pt = 0,
    ax = 0,
    az = 0,
    sent = 0;
  // Landmarks of the extra list in its order, their bounds four by four (reading them from 10,000 objects takes
  // some milliseconds on a phone), and the list as it was when they were found
  const halls = [],
    spans = [],
    seen = [];
  const stop = () => {
    can = false;
    clearTimeout(nap);
    worker?.terminate();
    worker = active = null;
    old.length = 0;
  };
  // The painter leaves after 10 s without a new area. The next area starts it again while the last picture stays on the map.
  const rest = () => {
    if (active) return;
    worker?.terminate();
    worker = null;
  };
  const start = () => {
    try {
      worker = new Worker(new URL('./map-worker.js', import.meta.url), { type: 'module' });
      worker.onerror = stop;
      worker.onmessage = ({ data }) => {
        image?.close?.();
        image = data;
        ready = active;
        active = null;
        clearTimeout(nap);
        nap = setTimeout(rest, 1e4);
        nap.unref?.();
        refresh();
      };
    } catch {
      stop();
    }
  };
  if (can) start();

  // Keep separate networks so national-scale straight lines never replace
  // Seoul geometry when the peninsula atlas finishes loading.
  function index(ways, layer) {
    const grid = grids[layer];
    for (const r of ways) {
      let x = Infinity,
        z = Infinity,
        u = -Infinity,
        v = -Infinity;
      for (let i = 2; i < r.length; i += 2) {
        x = min(x, r[i]);
        u = max(u, r[i]);
        z = min(z, r[i + 1]);
        v = max(v, r[i + 1]);
      }
      if (max(u - x, v - z) > (layer === 1 ? 224000 : 28000)) continue;
      if (!grid) {
        country.push([floor(x / T), floor(z / T), floor(u / T), floor(v / T), r]);
        continue;
      }
      cells(x, z, u, v, T, (i, j) => {
        const k = key(i, j);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(r);
      });
    }
    old.length = 0;
  }

  // The long extra list (11,000 boxes and more) changes about twice a second while driving, nearly always by boxes the map
  // does not show. Boxes already seen are told by identity alone. Only new ones are looked into. Says if a landmark came or went.
  // A box in the list may be raised or lowered with the ground, which the map does not show. Its outline never changes.
  function survey(list) {
    let k = 0,
      n = 0,
      h = 0;
    for (let j = 0; j < seen.length; j++) {
      const b = seen[j],
        hall = b === halls[h];
      if (hall) h++;
      if (b !== list[k]) continue;
      if (k < j) seen[k] = b;
      k++;
      if (!hall) continue;
      if (n < h - 1) {
        halls[n] = b;
        for (let i = 0; i < 4; i++) spans[n * 4 + i] = spans[h * 4 - 4 + i];
      }
      n++;
    }
    halls.length = n;
    spans.length = n * 4;
    seen.length = k;
    h -= n;
    for (; k < list.length; k++) {
      const b = list[k];
      seen.push(b);
      if (!b._landmark) continue;
      h = halls.push(b);
      spans.push(b.x0, b.z0, b.x1, b.z1);
    }
    return h;
  }

  // The landmarks within r of x, z (a little more than the painter draws).
  // They are the same array as long as nothing about them changed, so the map is not painted again.
  function landmarks(list, x, z, r) {
    if (!list) return;
    const n = list.length,
      last = list[n - 1],
      box = x + ',' + z + ',' + r;
    // New boxes go to the end, so one taken out and one added also shows here.
    const news = (list !== extraList || n !== extraN || last !== extraLast) && survey(list);
    extraList = list;
    extraN = n;
    extraLast = last;
    if (!news && box === markBox) return marks;
    markBox = box;
    const near = [];
    for (let i = 0, j = 0; i < halls.length; i++, j += 4)
      if (!(spans[j] > x + r || spans[j + 1] > z + r || spans[j + 2] < x - r || spans[j + 3] < z - r)) near.push(halls[i]);
    const next = pack(near, -2);
    let i = marks?.length === next.length ? 0 : -1;
    while (i >= 0 && i < next.length) i = marks[i] === next[i] ? i + 1 : -1;
    // The worker already copied the last picture in postMessage.
    // Only the identity of ready.extra is compared after this point.
    // Never empty the road and lot arrays held in the tile cache.
    if (i < 0) {
      spent(marks);
      marks = next;
    } else spent(next);
    return marks;
  }

  function network(x, z, r, coarse) {
    const links = new Set(),
      overview = new Set();
    cells(x - r, z - r, x + r, z + r, T, (i, j) => {
      const k = key(i, j);
      for (const a of grids[2].get(k) || []) links.add(a);
      if (!coarse) return;
      if (inSeoul(i * T + T / 2, j * T + T / 2)) for (const a of grids[0].get(k) || []) overview.add(a);
      else for (const [x0, z0, x1, z1, a] of country) if (x0 <= i && i <= x1 && z0 <= j && j <= z1) overview.add(a);
    });
    return { links, overview };
  }

  function paint(ctx, x, z, ppm, rq, fly, overview, local) {
    // At 1000 km/h the map moves 94 pixels a second. The picture then reaches further and lies ahead of the player,
    // or it would run out before the next one is painted and every frame would draw the whole road net here.
    const now = performance.now(), dt = (now - pt) / 1e3, spare = fly ? 220 : 100;
    if (dt > .015) {
      const vx = (x - px) / dt, vz = (z - pz) / dt, slow = !fly || dt > 1 || max(abs(vx), abs(vz)) > 1500;
      ax = slow ? 0 : max(-110, min(110, vx * ppm * 1.2)) / ppm;
      az = slow ? 0 : max(-110, min(110, vz * ppm * 1.2)) / ppm;
      px = x; pz = z; pt = now;
    }
    const half = ceil(rq * ppm) + spare;
    const gap = (p) => max(abs(x - p.x), abs(z - p.z));
    const use = ready && ready.ppm === ppm && ready.half === half && gap(ready) * ppm < spare * .66;
    // New streets arrive all the time in a fast flight. They are gathered for a second, and then the picture moves ahead too.
    const wait = use && fly && now - sent < 1000, keep = use && (!fly || wait);
    const cx = keep ? ready.x : round((x + ax) * ppm) / ppm,
      cz = keep ? ready.z : round((z + az) * ppm) / ppm,
      r = half / ppm;
    const col = streamer?.collider;
    const cover = (t) => {
      if (t) ctx.drawImage(t.c, (t.x0 - x) * ppm, (t.z0 - z) * ppm, t.cw * t.step * ppm, t.ch * t.step * ppm);
    };
    cover(overview);
    cover(local);
    cells(x - rq, z - rq, x + rq, z + rq, T, (i, j) => {
      const t = getCachedT(i * T, j * T);
      if (t) {
        if (!store.has(t)) store.set(t, mkCov(t));
        cover(store.get(t));
      }
    });
    if (!active && !wait) {
      const extra = landmarks(col?.extra, cx, cz, r + 40);
      cur.length = 0;
      cells(cx - r - 100, cz - r - 100, cx + r + 100, cz + r + 100, S, (i, j) => {
        cur.push(streamer?.roadsOfChunk?.(i, j, true), col?.byChunk.get(i + ',' + j));
      });
      if (
        !use ||
        old.length !== cur.length ||
        cur.some((a, i) => old[i] !== a) ||
        extra !== ready.extra
      ) {
        sent = now;
        const tiles = [],
          holes = [];
        for (let i = 0; i < cur.length; i++) {
          const a = cur[i];
          if (a?.length) {
            if (!store.has(a)) store.set(a, pack(a, -(i % 2)));
            tiles.push(store.get(a));
          }
        }
        if (extra) tiles.push(extra);
        cells(cx - r, cz - r, cx + r, cz + r, S, (i, j) => {
          if (!streamer?.roadsOfChunk?.(i, j, true)) holes.push([i * S, j * S, S, S]);
        });
        [old, cur] = [cur, old];
        const state = { x: cx, z: cz, half, ppm },
          data = { ...state, tiles, holes, fly, ...network(cx, cz, r, holes.length) };
        if (can && !worker) start();
        if (worker) {
          active = { ...state, extra };
          worker.postMessage(data);
        } else {
          buffer ||= mkCv(1, 1)[1];
          paintStreets(buffer, data);
          image = buffer.canvas;
          ready = { ...state, extra };
        }
      }
    }
    if (ready && gap(ready) + rq <= ready.half / ready.ppm) {
      const side = (ready.half * ppm) / ready.ppm;
      ctx.drawImage(image, (ready.x - x) * ppm - side, (ready.z - z) * ppm - side, 2 * side, 2 * side);
    } else {
      // Never leave a blank map or reuse a stale image after a teleport.
      // The overview roads already use the live player projection.
      const { links, overview } = network(x, z, rq, true);
      ctx.lineCap = ctx.lineJoin = 'round';
      for (const a of [...overview, ...links]) {
        ctx.strokeStyle = streetInk[a[0]];
        ctx.lineWidth = max(2, (a[1] || cfg.rw[a[0]]) * ppm);
        ctx.beginPath();
        for (let j = 2; j < a.length; j += 2) ctx.lineTo((a[j] - x) * ppm, (a[j + 1] - z) * ppm);
        ctx.stroke();
      }
    }
  }
  return {
    index,
    paint,
    dispose() {
      stop();
      image?.close?.();
      for (const grid of grids) grid?.clear();
      country.length = 0;
      old.length = cur.length = 0;
      halls.length = spans.length = seen.length = 0;
      spent(marks);
      ready = image = buffer = marks = extraList = extraLast = null;
    },
  };
}
