// The turn restrictions of the street graph outside Seoul: the tiles under a new graph are asked for when it is built and its
// forbidden turns go into graph.tb, the set the cars, the dispatcher and the player's autopilot already ask in Seoul
// (carjack/street-traffic.js fills that part). Nothing waits for a tile: until it is in, the junctions are as before.
import { decodeTurns, TILE } from './codec.js';
import { resolveTurns, PAIR, REACH } from './resolve.js';
import { createTurnGuide } from './guidance.js';

const KEEP = 4; // tiles in memory. A graph reaches 1.7 km and a tile is 16 km, so four meet at a corner at most

// A unique visit token still guards late replies when fetch cannot be cancelled.
const visit = () => typeof AbortController === 'function' ? new AbortController() : {};

// Cars choose their next road up to 150 m ahead, some before the rules were in. Those choose again, except within SETTLED m of
// the junction, where a car is already in its lane and signalling.
const SETTLED = 30;
export function chooseAgain(agents, banned) {
  let n = 0;
  for (const a of agents) {
    const e = a.edge;
    if (!a.active || !e || a.cv) continue;
    if (a.nx && a.n2 && a.n2e === a.nx && banned(a.nx, a.n2)) { a.n2 = a.n2e = null; n++; }
    if (a.nf === e && a.nx && banned(e, a.nx) && e.L - a.motion[0] > SETTLED) { a.nf = a.nx = a.n2 = a.n2e = a.rc = null; a.turn = 0; n++; }
  }
  return n;
}

// get(file, signal): ArrayBuffer or JSON of public/data/regional-turns, null when it cannot be had
export function createTurnRules(graph, get, agents = []) {
  const tiles = new Map();
  let index, request, turn = 0, own = [], loading = false, listedTiles, detached = false;
  function listed() {
    if (index) return index;
    const controller = request = visit();
    return index = Promise.resolve().then(() => get('index.json', controller.signal)).then(j => {
      if (!Array.isArray(j?.tiles)) throw Error('Missing turn index');
      const names = new Set(j.tiles);
      if (request === controller) listedTiles = names;
      return names;
    }).catch(error => {
      if (request === controller) request = index = null;
      throw error;
    });
  }
  async function load(id, entry) {
    try {
      const set = listedTiles || await listed();
      if (!set.has(id) || tiles.get(id) !== entry) {
        entry.ready = [];
        return entry.ready;
      }
      const data = await get(id + '.bin', (request ||= visit()).signal);
      entry.ready = tiles.get(id) === entry ? decodeTurns(id, data) : [];
      return entry.ready;
    } catch {
      if (tiles.get(id) === entry) tiles.delete(id);
      return [];
    }
  }
  // The rules of a tile. An unlisted tile has none. A failed request is forgotten, so the next graph asks again.
  function rulesOf(id) {
    let entry = tiles.get(id);
    if (!entry) {
      entry = {};
      tiles.set(id, entry);
      entry.rules = load(id, entry);
    } else {
      tiles.delete(id); tiles.set(id, entry); // last used
    }
    return entry.ready || entry.rules;
  }
  // One signal per visit. Keep it while any pending neighbour is
  // shared with the incoming graph. Detached entries cannot update the cache.
  function prune(ids) {
    let shared = false;
    for (const [id, entry] of tiles) {
      if (entry.ready) continue;
      if (ids.includes(id)) shared = true;
      else {
        tiles.delete(id);
        detached = true;
      }
    }
    if (!shared && request) {
      request.abort?.();
      request = null;
      if (!listedTiles) index = null;
    }
    if (!shared) detached = false;
  }
  // Forget the turns of the graph that goes. Its edge ids are used again.
  function clear() {
    turn++;
    for (const k of own) graph.tb?.delete(k);
    own.length = 0;
  }
  const guide = createTurnGuide(graph);
  return {
    // Rank legal exits using surveyed restrictions plus any temporary detours.
    guide,
    // A new graph outside Seoul: its edges and nodes begin at these indices. Resolves to the number of forbidden turns.
    async enter(fromEdge, fromNode) {
      clear();
      const now = turn, { nodes } = graph, ids = [];
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = fromNode; i < nodes.length; i++) { const [x, z] = nodes[i]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      // A surveyed turn may lie across the tile boundary from its graph node.
      x0 -= REACH; x1 += REACH; z0 -= REACH; z1 += REACH;
      const c = v => Math.floor(v / TILE);
      for (let i = c(x0); i <= c(x1); i++) for (let j = c(z0); j <= c(z1); j++) ids.push(i + '_' + j);
      if (loading) prune(ids);
      loading = true;
      const rules = [];
      let pending;
      function apply() {
        pending = null;
        if (now !== turn) return;
        // Two tiles can name the same junction. Recheck ways in and out together:
        // a later tile can invalidate a ban that was safe on its own.
        let fixed;
        if (graph.tb?.size > own.length) {
          const provisional = own.length ? new Set(own) : null;
          fixed = key => graph.tb.has(key) && !provisional?.has(key);
        }
        const { pairs } = resolveTurns(rules, graph, fromEdge, fromNode, fixed);
        graph.tb ||= new Set();
        // Only remove restrictions added here, even when another source
        // already banned the same turn before the first tile arrived.
        let keep = 0;
        for (const k of own) {
          if (pairs.has(k)) own[keep++] = k;
          else graph.tb.delete(k);
        }
        own.length = keep;
        const before = graph.tb.size;
        for (const k of pairs) if (!graph.tb.has(k)) {
          graph.tb.add(k);
          own.push(k);
        }
        if (graph.tb.size > before) chooseAgain(agents, (e, f) => graph.tb.has(e.id * PAIR + f.id));
      }
      function collect(pack) {
        for (const r of pack) {
          if (r.x >= x0 && r.x <= x1 && r.z >= z0 && r.z <= z1) rules.push(r);
        }
      }
      function receive(pack) {
        if (now !== turn) return;
        const before = rules.length;
        collect(pack);
        if (rules.length > before) return pending ||= Promise.resolve().then(apply);
      }
      // Apply all cached neighbours in one pass. Wait only for uncached tiles.
      let reads;
      for (const id of ids) {
        const pack = rulesOf(id);
        if (Array.isArray(pack)) collect(pack);
        else (reads ??= []).push(pack.then(receive));
      }
      while (tiles.size > KEEP) tiles.delete(tiles.keys().next().value);
      if (reads) {
        if (rules.length) pending = Promise.resolve().then(apply);
        await Promise.all(reads);
      } else {
        // A same-step departure must still cancel an entirely cached visit.
        await Promise.resolve();
        if (rules.length) apply();
      }
      if (now !== turn) return 0;
      loading = false;
      // The last shared neighbour finished. Stop any abandoned reads that
      // were still using its signal, even if the new graph stays for hours.
      if (detached) prune([]);
      else request = null;
      return own.length;
    },
    leave() {
      clear();
      // Retiring and replacing a graph in one step can reuse the same requests.
      if (!loading && !request) return;
      const retired = turn;
      queueMicrotask(() => { if (retired === turn) prune([]); });
    },
    get size() { return own.length; },
  };
}
