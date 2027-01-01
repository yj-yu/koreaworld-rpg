// Where a flock stands or floats: the ground, the level of a lake or the sea. Lakes have a mesh of their own (name `water`, one for a ground tile, level all over),
// rivers and the sea are drawn on the ground itself. A place is looked at again as the player comes closer, because far ground is known only roughly.
const WATER = 3;
const FARM = 11;
const SOIL = 12;

/** Level of the lake that is drawn at a point, or null */
export function lakeAt(scene, x, z) {
  let level = null;
  const look = mesh => {
    const g = mesh.geometry;
    const ball = g?.boundingSphere;
    const P = g?.attributes?.position?.array;
    const I = g?.index?.array;
    if (!P || !I || (ball && Math.hypot(ball.center.x - x, ball.center.z - z) > ball.radius)) return;
    const side = (a, b) => (P[b] - P[a]) * (z - P[a + 2]) - (P[b + 2] - P[a + 2]) * (x - P[a]);
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3];
      const [u, v, w] = [side(a, b), side(b, c), side(c, a)];
      if ((u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0)) level = Math.max(level ?? -1e9, P[a + 1]);
    }
  };
  tilesOf(scene)?.children.forEach(o => { if (o.name === 'water') look(o); });
  return level;
}
// Each streamer adds its own tile group to its scene. A retired scene
// must not supply lake heights to a later game or be pinned by the cache.
const tileGroups = new WeakMap();
function tilesOf(scene) {
  const cached = tileGroups.get(scene);
  if (cached?.parent === scene) return cached;
  if (cached) tileGroups.delete(scene);
  let tiles = null;
  scene.traverse?.(o => { if (!tiles && o.name === 'water' && o.isMesh) tiles = o.parent; });
  if (tiles) tileGroups.set(scene, tiles);
  return tiles;
}

/** What a flock wants under its feet */
const suits = (cover, wet) => (wet ? cover === WATER : cover === FARM || cover === SOIL);

function surface(env, scene, [px, pz], wet) {
  const lake = wet ? lakeAt(scene, px, pz) : null;
  const height = (x, z, cover) => cover === WATER ? lake ?? Math.max(0, env.H(x, z)) : env.H(x, z);
  const level = height(px, pz, env.cover(px, pz));
  return {
    level, spots: [],
    fits: (x, z) => suits(env.cover(px + x, pz + z), wet),
    relative: (x, z) => height(px + x, pz + z, env.cover(px + x, pz + z)) - level,
  };
}

// The two ends of a flight share one horizontal offset in aGround.
// Check it at both ends before measuring either height. When the distant
// tile is missing, prefer the widest slot that suits at least one end.
const scales = [1, .7, .45, .25];
export function* settle(env, scene, places, slots, wet) {
  const ends = places.map((place, i) => surface(env, scene, place, wet[i]));
  const [a, b] = ends;
  for (const [i, [x, z]] of slots.entries()) {
    let scale = 1, best = 0;
    for (const k of scales) {
      const score = Number(a.fits(x * k, z * k)) + Number(b.fits(x * k, z * k));
      if (score > best) { scale = k; best = score; }
      if (score === 2) break;
    }
    const dx = x * scale, dz = z * scale;
    for (const end of ends) end.spots.push([dx, dz, end.relative(dx, dz)]);
    if (i % 8 === 7) yield;
  }
  return ends;
}
