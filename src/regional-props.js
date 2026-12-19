// Keep mixed Seoul/regional layers eager. Include consumers of shared
// datasets here so they cannot pull a deferred module in through a side import.
export const regionalLayers = new Set([
  'downtown-lamps.js', 'regional-trees.js', 'school-yards.js', 'civic-sites.js',
  'market-arcades.js', 'regional-campuses.js', 'market-gates.js', 'ped-streets.js',
  'small-parks.js', 'hanok-lanes.js', 'market-streets.js', 'ktx-forecourts.js',
  'royal-tombs.js', 'wetlands.js', 'expo-site.js', 'skywalks.js',
  'civic-squares.js', 'terminal-bays.js', 'mountain-sites.js', 'jeju-harbour.js',
  'block-yards.js', 'open-lamps.js',
]);

// Vite supplies the site index. Unbundled tools can load all regional
// modules as before when they have no index.
const sites = typeof __PROP_BOUNDS__ === 'undefined' ? {} : __PROP_BOUNDS__;

export function regionalPreload(chunks, size, pending, bounds = sites) {
  let tx, tz;
  function outsideSeoul(x, z) {
    // Start common regional layers two chunks before the Seoul boundary.
    for (let i = x - 2; i <= x + 2; i++) {
      for (let j = z - 2; j <= z + 2; j++) {
        if (!chunks?.[i + ',' + j]) return true;
      }
    }
    return false;
  }
  return p => {
    if (!pending.size || !p) return;
    const x = Math.floor(p.x / size), z = Math.floor(p.z / size);
    if (x === tx && z === tz) return;
    tx = x;
    tz = z;
    if (!outsideSeoul(x, z)) return;
    // Test the entire current chunk, including jumps to its far edge.
    for (const [name, load] of pending) {
      const boxes = bounds[name];
      if (boxes && !boxes.some(([x0, z0, x1, z1]) =>
        x * size <= x1 && z * size <= z1 && (x + 1) * size >= x0 && (z + 1) * size >= z0)) continue;
      pending.delete(name);
      load();
    }
  };
}
