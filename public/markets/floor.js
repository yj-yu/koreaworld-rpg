// Ground that a market has filled with its own stalls and shop fronts. What the map puts there by itself keeps off it: folding signs, motorbikes and
// crates (street-clutter.js), boards and trade words (src/signs.js, floor-signs.js), frames, doors, awnings and goods of the painted shops
// (storefronts.js hands it on to shop-frames.js, shop-fronts.js and shop-alley-dress.js), store fronts and canopies (rooftops.js), outdoor units (shop-ac.js).
//   const off = holdFloor(scene, (x, z, h) => boolean)   from the moment the stalls stand; off() when they go
//   h = height of the underside over the street in metres. A market that covers only the ground floor says no above its own boards.
// Everybody else asks globalThis.__marketFloor?.(x, z, h), and looks again when scene.userData.marketFloorTurn has changed.
export function holdFloor(scene, test) {
  const u = scene.userData, all = u.marketFloor ||= new Set(), G = () => globalThis.__game;
  const turn = hit => {
    u.marketFloorTurn = (u.marketFloorTurn || 0) + 1;
    globalThis.__marketFloor = all.size ? (x, z, h = 0, key) => { for (const t of all) if (t(x, z, h, key)) return true; return false; } : undefined;
    if (u.streetGoods) u.streetGoods.v++;
    for (const f of globalThis.__storefrontsChanged || []) f();
    for (const k of hit) G()?.streamer?.redoSigns?.(k);
  };
  // tiles with a board of the map in the way. They come back without it, and with it when the market has gone.
  const hit = new Set(), H = G()?.heightAt;
  for (const [k, e] of G()?.streamer?.relief?.tiles || []) if (e.signMesh?.userData.signInfo?.some(s => test(s[0], s[1], H ? s[2] - H(s[0], s[1]) : 0))) hit.add(k);
  // Tiles streamed in after the stalls opened have no old boards to scan.
  // Remember their keys too, including a tile with every board hidden.
  const covers = (x, z, h, key) => {
    if (!test(x, z, h)) return false;
    if (key != null) hit.add(key);
    return true;
  };
  all.add(covers); turn(hit);
  return () => { if (all.delete(covers)) turn(hit); };
}
/** The strip along a line: holdFloor(scene, strip([[x, z], ...], 5.5)). below: metres over the street up to which the market's own fronts reach */
export function strip(line, reach, below = 4.9) {
  const X = line.map(p => p[0]), Z = line.map(p => p[1]), x0 = Math.min(...X) - reach, x1 = Math.max(...X) + reach, z0 = Math.min(...Z) - reach, z1 = Math.max(...Z) + reach;
  return (x, z, h = 0) => {
    if (h > below || x < x0 || x > x1 || z < z0 || z > z1) return false;
    for (let k = 1; k < line.length; k++) { const [ax, az] = line[k - 1], dx = line[k][0] - ax, dz = line[k][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); if ((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2 < reach * reach) return true; }
    return false;
  };
}
/** Lanes of ../props-ext/market-lanes.js whose roof this market draws itself: ownRoof(scene, ['mangwon']) hides the shared roof, its posts and its crossings, from the
 *  moment your own stands; the light on the floor and the paving stay. Returns off(). */
export function ownRoof(scene, ids) {
  const u = scene.userData, all = u.marketRoofs ||= new Set(); for (const id of ids) all.add(id); u.marketRoofTurn = (u.marketRoofTurn || 0) + 1;
  return () => { for (const id of ids) all.delete(id); u.marketRoofTurn++; };
}
