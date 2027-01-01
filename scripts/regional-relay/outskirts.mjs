import { metres } from './districts.mjs';
import { classify } from './stops.mjs';
import { select } from './circuits.mjs';

// Freeze the established deliveries first. Filling the outskirts of one
// municipality must never displace an existing stamp in a neighbouring one.
export function extendCoverage(groups, directory, packs, occupied) {
  const districts = new Map([...groups].map(([area, pool]) => [area.id, {area, pool}]));
  for (const region of directory) {
    const routes = packs.get(region.id);
    const pending = region.districts.map(row => {
      const {area, pool} = districts.get(row.id);
      const labels = new Set();
      for (const route of routes) {
        if (route.district !== row.id) continue;
        for (const [name] of route.stops) labels.add(classify(name).base);
      }
      return {area, row, pool:pool.filter(p => !labels.has(p.base))};
    });
    // One outlying cluster at a time, fewest assignments first. Bound the
    // new catalogues below the largest original province (105 deliveries).
    for (let round = 0; round < 4 && routes.length < 90; round++) {
      let added = 0;
      pending.sort((a,b) => a.row.count - b.row.count);
      for (const item of pending) {
        if (routes.length >= 90) break;
        item.pool = item.pool.filter(p => !occupied.some(q =>
          Math.abs(p.lat - q.lat) < .03 && Math.abs(p.lon - q.lon) < .04 && metres(p,q) < 2600));
        if (item.pool.length < 3) continue;
        const [route] = select(item.area, item.pool, occupied, 1);
        if (!route) continue;
        const used = new Set(route.stops.map(([name]) => classify(name).base));
        item.pool = item.pool.filter(p => !used.has(p.base));
        routes.push(route);
        item.row.count++;
        region.count++;
        added++;
      }
      if (!added) break;
    }
  }
}
