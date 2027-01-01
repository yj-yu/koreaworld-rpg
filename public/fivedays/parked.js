// Cars leave the ground of a market the evening before. The bays of the open blocks (public/props/block-yards.js, scene.userData.aptStalls) are drawn by the parked
// vehicles of the traffic: the ones under a stall are taken out of the lists for the day and put back afterwards.
const CLEAR = 3.4; // metres from the middle of a stall to that of a bay

// Compile once per visit. Most loaded bays are well outside the market, and even
// in the square only a narrow strip of stalls can be within CLEAR metres.
function footprint(places, lorries) {
  const sorted = places.concat(lorries).sort((a, b) => a.x - b.x);
  let west = Infinity, east = -Infinity, north = Infinity, south = -Infinity;
  for (const p of sorted) {
    west = Math.min(west, p.x - CLEAR);
    east = Math.max(east, p.x + CLEAR);
    north = Math.min(north, p.z - CLEAR);
    south = Math.max(south, p.z + CLEAR);
  }
  return ({ x, z }) => {
    if (x < west || x > east || z < north || z > south) return false;
    let lo = 0, hi = sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (sorted[mid].x < x - CLEAR) lo = mid + 1;
      else hi = mid;
    }
    for (let i = lo; i < sorted.length && sorted[i].x <= x + CLEAR; i++) {
      const p = sorted[i];
      if (Math.hypot(p.x - x, p.z - z) < CLEAR) return true;
    }
    return false;
  };
}

export function createParked(scene) {
  const taken = new Map();
  let count = 0;
  let seen = null;
  let day = '';
  let covers = null;
  const tell = () => { scene.userData.aptStallsV = (scene.userData.aptStallsV | 0) + 1; seen = scene.userData.aptStallsV; };

  // Undo splices in reverse order. Appending would reshuffle the parked cars
  // on each return trip. Never write an old block's bays into its replacement.
  function release(lists, all) {
    let changed = false;
    for (const [key, { list, removed }] of taken) {
      const current = lists?.get(key) === list;
      if (current && !all) continue;
      for (let i = removed.length - 1; i >= 0; i--) {
        const { index, bay } = removed[i];
        list.splice(index, 0, bay);
      }
      count -= removed.length;
      taken.delete(key);
      if (current) changed = true;
    }
    return changed;
  }

  return {
    get count() { return count; },
    /** key changes with the pitches and lorries. An empty key gives the bays back. */
    update(places, key, lorries = []) {
      const { aptStalls: lists, aptStallsV } = scene.userData;
      if (key === day && seen === aptStallsV && lists) return;
      let changed = release(lists, key !== day);
      if (key !== day) covers = key ? footprint(places, lorries) : null;
      day = key;
      seen = lists ? aptStallsV : null;
      if (covers && lists) {
        for (const [block, list] of lists) {
          let entry = taken.get(block);
          for (let i = list.length - 1; i >= 0; i--) {
            if (!covers(list[i])) continue;
            if (!entry) {
              entry = { list, removed: [] };
              taken.set(block, entry);
            }
            entry.removed.push({ index: i, bay: list[i] });
            list.splice(i, 1);
            count++;
            changed = true;
          }
        }
      }
      if (changed) tell();
    },
    dispose() {
      if (release(scene.userData.aptStalls, true)) tell();
      day = '';
      covers = null;
    },
  };
}
