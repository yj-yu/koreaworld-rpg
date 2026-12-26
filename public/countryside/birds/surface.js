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
let tiles = null;
/** The group of the ground tiles. Found once: it stays for the whole game */
function tilesOf(scene) {
  if (tiles?.parent) return tiles;
  tiles = null;
  scene.traverse?.(o => { if (!tiles && o.name === 'water' && o.isMesh) tiles = o.parent; });
  return tiles;
}

/** What a flock wants under its feet */
const suits = (cover, wet) => (wet ? cover === WATER : cover === FARM || cover === SOIL);

/**
 * Puts the birds of a flock down round a place [x, z]. slots: [[x, z], ...] of layout.js; wet: a place on the water.
 * A bird whose spot does not suit is drawn towards the middle of the flock, which the bake has checked.
 * Returns { level, spots: [[x, z, height over the level], ...] }
 */
export function* settle(env, scene, place, slots, wet) {
  const [px, pz] = place;
  const lake = wet ? lakeAt(scene, px, pz) : null;
  const height = (x, z) => (env.cover(x, z) === WATER ? lake ?? Math.max(0, env.H(x, z)) : env.H(x, z));
  const level = height(px, pz);
  const spots = [];
  for (const [i, [x, z]] of slots.entries()) {
    let at = [x, z];
    for (const k of [1, .7, .45, .25]) {
      at = [x * k, z * k];
      if (suits(env.cover(px + at[0], pz + at[1]), wet)) break;
    }
    spots.push([at[0], at[1], height(px + at[0], pz + at[1]) - level]);
    if (i % 16 === 15) yield;
  }
  return { level, spots };
}
