import { ROUTES } from './tour-data.js';
import { KIND, loopLen } from './tour-core.js';

// Some older stops are tagged by activity (food, photography) or simply
// as landmarks. Show them under their venue type without changing save keys.
const venue = {
  m: /시장$/,
  g: /공원$/,
  h: /향교|서원|읍성|산성|장릉|고분군|석탑|공산성|경기전|유적|선사시대|관아|지석묘|불국사|첨성대/,
  b: /도서관$/,
  a: /박물관|미술관/,
};

// Keep a single decoded loop per game. Nearest-tour hints need only its first point.
export function tourCatalog(cities, toXZ) {
  let current;
  class Route {
    #row;
    constructor(row, city) {
      this.#row = row;
      this.id = row[0];
      this.city = city;
      [this.x, this.z] = toXZ(row[1] / 1e6, row[2] / 1e6);
    }
    get size() { return (this.#row.length - 1) / 4; }
    hasStop(name) {
      for (let i = 4; i < this.#row.length; i += 4)
        if (this.#row[i] === name) return true;
      return false;
    }
    matches(kind) {
      for (let i = 3; i < this.#row.length; i += 4) {
        if (this.#row[i] === kind || (kind === 'g' && this.#row[i] === 'tree') || venue[kind]?.test(this.#row[i+1])) return true;
      }
      return false;
    }
    // A saved route starts again after the most recent visited stop. Inspect
    // names in the packed row without expanding all routes when browsing.
    target(visited) {
      if (!visited?.length) return this;
      const row = this.#row;
      let last = -1;
      for (let i = visited.length - 1; i >= 0 && last < 0; i--)
        for (let j = 0; j < this.size; j++)
          if (row[4 + 4*j] === visited[i]) { last = j; break; }
      for (let k = 1; k <= this.size; k++) {
        const j = (last+k) % this.size;
        if (visited.includes(row[4 + 4*j])) continue;
        if (!j) return this;
        const [x,z] = toXZ(row[1 + 4*j]/1e6, row[2 + 4*j]/1e6);
        return { x,z };
      }
      return this;
    }
    get stops() {
      if (current?.id !== this.id) {
        const row = this.#row, stops = [];
        for (let i = 1; i < row.length; i += 4) {
          const [x, z] = i === 1 ? [this.x, this.z] : toXZ(row[i] / 1e6, row[i+1] / 1e6);
          const kind = row[i+2];
          stops.push({ name: row[i+3], kind, icon: KIND[kind], x, z });
        }
        current = { id: this.id, stops };
      }
      return current.stops;
    }
    get len() { return loopLen(this.stops); }
  }
  // Route instances must not keep the construction lookup alive.
  const names = new Map();
  for (const city of cities) names.set(city.id, city.name);
  const routes = [];
  for (const row of ROUTES) routes.push(new Route(row, names.get(row[0])));
  return routes;
}

export const label = t => t.city === '고성' || t.city === '광주' ? t.id.replace(/^district:(?:walk:)?/, '') : t.city;

export function distanceSquared(t, x, z, paused) {
  const p = paused?.[t.id]?.length ? t.target(paused[t.id]) : t;
  return (p.x-x)**2 + (p.z-z)**2;
}

export function nearestUnfinished(tours, done, x, z, paused) {
  let best, limit = Infinity;
  for (const t of tours) {
    if (done[t.id]) continue;
    const d = distanceSquared(t,x,z,paused);
    if (d < limit) { best = t; limit = d; }
  }
  return best;
}

export { tourMeals } from './food-data.js';
