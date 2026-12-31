// The side streets of a market are closed to cars while its stalls stand there. The street graph of the game marks a street without cars with `cf`
// (public/traffic-ext/car-free.js): no car turns into it and none starts there, buses keep their route. The marks set here are taken back in the evening.
import { isClosed } from './calendar.js';

const NEAR = 6;    // metres an edge may lie beside the closed line
const HALF = .5;   // share of an edge that has to run along it

function besideLine(x, z, [ax, az, bx, bz]) {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z) < NEAR;
}

/** Share of an edge, [x0, z0, x1, z1, ...], that lies along one of the lines */
export function shareAlong(pts, lines) {
  let all = 0;
  let along = 0;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const [ax, az, bx, bz] = pts.slice(i, i + 4);
    const l = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(l / 8));
    for (let k = 0; k < n; k++) {
      const [x, z] = [ax + (bx - ax) * (k + .5) / n, az + (bz - az) * (k + .5) / n];
      all += l / n;
      if (lines.some(q => besideLine(x, z, q) && Math.abs((bx - ax) * (q[2] - q[0]) + (bz - az) * (q[3] - q[1])) > .85 * l * Math.hypot(q[2] - q[0], q[3] - q[1]))) along += l / n;
    }
  }
  return all ? along / all : 0;
}

function edgeLength({ pts }) {
  let total = 0;
  for (let i = 0; i + 3 < pts.length; i += 2) total += Math.hypot(pts[i + 2] - pts[i], pts[i + 3] - pts[i + 1]);
  return total;
}

function isMarketEdge(e, market) {
  return e.kr && !e.dead && !e.cf && e.c >= 3 &&
    Math.hypot(e.mx - market.x, e.mz - market.z) <= 400 &&
    shareAlong(e.pts, market.closed) >= HALF;
}

export function createClosures(traffic) {
  let mine = [];
  const inactive = Object.freeze({ active: false, market: null, edges: 0, metres: 0 });
  let status = inactive;
  let graph = null, tail = null, size = 0;
  let done = '';
  function open() {
    for (const e of mine) e.cf = 0;
    mine = [];
    status = inactive;
    graph = tail = null;
    size = 0;
    done = '';
  }
  return {
    get closed() { return mine; },
    /** market: a market with its state, or null. Looks through the street graph only when that or the market has changed */
    update(market) {
      const edges = traffic()?.edges;
      const on = market?.traders.length && isClosed(market.now?.hour);
      if (!on || !edges) {
        if (status !== inactive) open();
        return;
      }
      const key = String(market.no);
      const last = edges[edges.length - 1];
      if (key === done && graph === edges && tail === last && size === edges.length) return;
      open();
      done = key;
      graph = edges;
      tail = last;
      size = edges.length;
      for (const e of edges) {
        if (!isMarketEdge(e, market)) continue;
        e.cf = 1;
        mine.push(e);
      }
      status = Object.freeze({
        active: true,
        market: market.name ?? market.no,
        edges: mine.length,
        metres: Math.round(mine.reduce((sum, e) => sum + edgeLength(e), 0) * 10) / 10,
      });
    },
    get status() { return status; },
    dispose() { open(); },
  };
}
