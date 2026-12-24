const { min: Mn, max: Mx, abs: Ma, round: Mr, hypot: Mh, sin: Ms, cos: Mc, tan: Mtan, atan: Matan, PI } = Math;

export const SHOT_CLR = 1.2;
export const SHOT_TRUNK = 2;
export const SHOT_STALL = 3;
export const SHOT_PAD = .5;
const SHOT_BOX = 12, SHOT_SKIP = /^traffic-|npc|crowd|walker|cyclist|bird|person|avatar|people|pedestrian-/i;
export const SHOT_FRONT = 4;
export const SHOT_RAIL = 3;
export const SHOT_DECK = 8, SHOT_VIEW = 6;
export const SHOT_SLAB = .3;
export const SHOT_NEAR = 2.5;

export function createShotChecks({ scene, streamer, camera, heightAt, coll, point }, clearance = SHOT_CLR) {
  // Wall checks use the eye height and a wider clearance than the walking collider.
  const shotBlocked = (x, z, eye) => {
    const y = heightAt(x, z) + eye;
    const hit = coll.push(point.set(x, y, z), clearance, y);
    return coll.roofAt(x, z, Infinity, .6, y) > y || !!(hit && !hit.b?._landmark);
  };
  // Tree trunks have no collider. Read the visible trunk instances directly.
  const shotTrunk = (x, z) => {
    const tm = streamer.mats?.trunk; if (!tm) return false;
    for (const c of streamer.root?.children || []) if (c.isInstancedMesh && c.material === tm) {
      const A = c.instanceMatrix.array;
      for (let i = 0; i < c.count; i++) if (Mh(A[i * 16 + 12] - x, A[i * 16 + 14] - z) < SHOT_TRUNK) return true;
    }
    return false;
  };
  // Parking stalls are supplied by the yard and apartment layers.
  const shotLot = (x, z) => {
    for (const L of scene.userData.aptStalls?.values() || []) for (const s of L) if (Mh(s.x - x, s.z - z) < SHOT_STALL) return true;
    return false;
  };
  // Collect world-space bounds for static props at eye height. Ignore hidden instances,
  // tree crowns and merged meshes wider than SHOT_BOX.
  const shotProps = (x, z, y, R = 40) => {
    const out = [], A = [0, 0, 0];
    scene.traverse(o => {
      if (!o.isInstancedMesh || !o.visible || !o.count || SHOT_SKIP.test(o.name || '') || o.material === streamer.mats?.tree0 || o.material === streamer.mats?.tree1) return;
      const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; if (!bb || bb.isEmpty()) return;
      const cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2, cz = (bb.min.z + bb.max.z) / 2, hx = (bb.max.x - bb.min.x) / 2, hy = (bb.max.y - bb.min.y) / 2, hz = (bb.max.z - bb.min.z) / 2;
      const W = o.matrixWorld.elements, I = o.instanceMatrix.array, wId = W[0] === 1 && W[5] === 1 && W[10] === 1 && !W[12] && !W[13] && !W[14] && !W[1] && !W[2] && !W[4] && !W[6] && !W[8] && !W[9];
      for (let i = 0; i < o.count; i++) {
        let e = I.subarray(i * 16, i * 16 + 16);
        if (!wId) { const m = new Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) m[c * 4 + r] = W[r] * e[c * 4] + W[4 + r] * e[c * 4 + 1] + W[8 + r] * e[c * 4 + 2] + W[12 + r] * e[c * 4 + 3]; e = m; }
        const px = e[12], py = e[13], pz = e[14];
        if (py < -1000 || (px - x) ** 2 + (pz - z) ** 2 > (R + SHOT_BOX) ** 2) continue;
        // centre and half extents of the transformed box
        for (let r = 0; r < 3; r++) A[r] = Ma(e[r]) * hx + Ma(e[4 + r]) * hy + Ma(e[8 + r]) * hz;
        if (A[0] + A[2] < 1e-3 || A[0] > SHOT_BOX / 2 || A[2] > SHOT_BOX / 2) continue;
        const qx = e[0] * cx + e[4] * cy + e[8] * cz + px, qy = e[1] * cx + e[5] * cy + e[9] * cz + py, qz = e[2] * cx + e[6] * cy + e[10] * cz + pz;
        if (qy - A[1] > y + .3 || qy + A[1] < y - .3 || (qx - x) ** 2 + (qz - z) ** 2 > R * R) continue;
        out.push([qx - A[0], qy - A[1], qz - A[2], qx + A[0], qy + A[1], qz + A[2]]);
      }
    });
    return out;
  };
  const shotStruct = (L, x, z) => L.some(b => x > b[0] - SHOT_PAD && x < b[3] + SHOT_PAD && z > b[2] - SHOT_PAD && z < b[5] + SHOT_PAD);
  const shotFront = (L, x, z, h) => { const fx = Ms(h), fz = -Mc(h); for (let d = .5; d <= SHOT_FRONT; d += .5) { const px = x + fx * d, pz = z + fz * d; if (L.some(b => px > b[0] && px < b[3] && pz > b[2] && pz < b[5])) return true; } return false; };
  // Check the track bed and bridge piers separately from the elevated deck.
  const shotRail = (x, z) => { const R = scene.userData.railNear; return !!R && (!!R.track(x, z, SHOT_RAIL) || R.piers(x, z, SHOT_RAIL).length > 0); };
  // A double-track bridge and its pier caps extend beyond the track itself.
  const shotDeck = (x, z) => !!scene.userData.railNear?.deck?.(x, z, SHOT_DECK);

  // Check the centre of the frame and 20 degrees to either side.
  function ahead(x, z, h, blocked) {
    for (const angle of [h - .35, h, h + .35]) {
      const dx = Ms(angle), dz = -Mc(angle);
      for (let d = .5; d <= SHOT_VIEW; d += .5) {
        if (blocked(x + dx * d, z + dz * d)) return true;
      }
    }
    return false;
  }
  const shotView = (x, z, eye, h) => {
    const y = heightAt(x, z) + eye;
    return ahead(x, z, h, (px, pz) => coll.roofAt(px, pz, Infinity, .6, y) > y);
  };
  const shotSlab = (x, z, eye, h) => {
    const slab = scene.userData.railNear?.slab;
    if (!slab) return false;
    const ground = heightAt(x, z), platform = slab(x, z);
    // A platform reports its slab and roof heights.
    if (platform && (platform[0] > ground + SHOT_SLAB || platform[1] > 0)) return true;
    return ahead(x, z, h, (px, pz) => slab(px, pz)?.[0] > ground + eye);
  };
  const shotClear = (x, z, eye, h, p = 0, fov = 65) => {
    const y = heightAt(x, z) + eye, hf = Matan(Mtan(fov * PI / 360) * camera.aspect), tp = Mtan(p);
    for (let k = -2; k <= 2; k++) {
      const a = h + k * hf * .5, fx = Ms(a), fz = -Mc(a);
      for (let d = 3; d <= 15; d += 3) { const px = x + fx * d, pz = z + fz * d, ry = y + d * tp; if (ry < heightAt(px, pz)) break; if (coll.roofAt(px, pz, Infinity, .6, ry) > ry) return false; }
    }
    return true;
  };
  // Near the camera, sample nine rays across the view and test the angular span of each prop.
  const shotNear = (L, x, z, eye, h, fov) => {
    const y = heightAt(x, z) + eye, hf = Matan(Mtan(fov * PI / 360) * camera.aspect);
    for (let k = -4; k <= 4; k++) { const a = h + k * hf * .245, fx = Ms(a), fz = -Mc(a); for (let d = .5; d <= SHOT_NEAR; d += .5) if (coll.roofAt(x + fx * d, z + fz * d, Infinity, .6, y) > y) return true; }
    for (const b of L) {
      const dx = Mx(b[0] - x, 0, x - b[3]), dz = Mx(b[2] - z, 0, z - b[5]);
      if (dx * dx + dz * dz > SHOT_NEAR * SHOT_NEAR) continue;
      if (!dx && !dz) return true;
      let lo = Infinity, hi = -Infinity;
      for (const [cx, cz] of [[b[0], b[2]], [b[3], b[2]], [b[0], b[5]], [b[3], b[5]]]) { let d = Math.atan2(cx - x, z - cz) - h; d -= Mr(d / (2 * PI)) * 2 * PI; lo = Mn(lo, d); hi = Mx(hi, d); }
      if (hi - lo < PI && hi > -hf && lo < hf) return true;
    }
    return false;
  };

  return {
    shotBlocked, shotClear, shotTrunk, shotLot, shotProps, shotStruct, shotFront,
    shotRail, shotDeck, shotView, shotNear, shotSlab,
  };
}

// Try the closest ring first, starting due east on each ring. Keep the
// angular sampling order stable so saved shots still pick the same spot.
function rings(x, z, limit, step, clear) {
  for (let r = step; r <= limit; r += step) {
    const count = Math.max(8, Math.round(r / step * 3.2));
    for (let i = 0; i < count; i++) {
      const angle = i / count * Math.PI * 2;
      const px = x + Math.cos(angle) * r, pz = z + Math.sin(angle) * r;
      if (clear(px, pz)) return { x: px, z: pz };
    }
  }
  return null;
}

// Each pass runs after the previous position has settled. Keep the checks
// ordered, with the obstruction that triggered the search checked first.
export function createShotSearch({
  shotBlocked, shotClear, shotTrunk, shotLot, shotStruct, shotFront,
  shotRail, shotDeck, shotView, shotNear, shotSlab,
}, eye, { h, p }, fov) {
  const visible = (x, z) => !shotBlocked(x, z, eye) && shotClear(x, z, eye, h, p, fov);
  const ground = (x, z) => !shotTrunk(x, z) && !shotLot(x, z) && visible(x, z);
  const rail = (props, x, z) => !shotRail(x, z) && !shotStruct(props, x, z) && ground(x, z);
  const open = (x, z) => !shotDeck(x, z) && !shotView(x, z, eye, h);
  const near = (props, x, z) => !shotNear(props, x, z, eye, h, fov) && open(x, z) &&
    !shotRail(x, z) && !shotStruct(props, x, z) && !shotFront(props, x, z, h) && ground(x, z);

  return {
    wall: (x, z) => rings(x, z, 60, 2, visible),
    ground(x, z, snap, streamer) {
      if (snap && shotLot(x, z)) {
        const road = streamer.nearestRoad(x, z, 60);
        if (road && ground(road.x, road.z)) return { x: road.x, z: road.z };
      }
      return rings(x, z, 30, 2, ground);
    },
    props: (x, z, list) => rings(x, z, 30, 1, (a, b) =>
      !shotStruct(list, a, b) && !shotFront(list, a, b, h) && ground(a, b)),
    rail: (x, z, list) => rings(x, z, 30, 1, (a, b) => rail(list, a, b)),
    deck: (x, z, list) => rings(x, z, 40, 1, (a, b) => open(a, b) && rail(list, a, b)),
    near: (x, z, list) => rings(x, z, 30, 1, (a, b) => near(list, a, b)),
    slab: (x, z, list) => rings(x, z, 60, 1, (a, b) => !shotSlab(a, b, eye, h) && near(list, a, b)),
  };
}

// Loaded only for the developer camera. The normal game never needs to scan
// nearby instances or search for a clear photograph.
export async function correctShot({ scene, streamer, camera, heightAt, coll, teleport, settle, syncS }, ph, fov, snap) {
  let { x, z } = ph;
  const { eye, h, p } = ph;
  const checks = createShotChecks({ scene, streamer, camera, heightAt, coll, point: camera.position.clone() });
  const search = createShotSearch(checks, eye, ph, fov);
  let movedOut = 0, settled;
  async function relocate(free, refresh = true) {
    if (!free) return;
    movedOut += Mr(Mh(free.x - x, free.z - z));
    x = ph.x = free.x;
    z = ph.z = free.z;
    await teleport(x, z);
    syncS();
    if (refresh) settled = await settle();
  }
  if (checks.shotBlocked(x, z, eye) || (snap && !checks.shotClear(x, z, eye, h, p, fov))) {
    await relocate(search.wall(x, z), false);
  }
  // Trees and props appear as the scene settles. Refresh after each move
  // so the next pass checks the new surroundings.
  settled = await settle();
  const props = () => checks.shotProps(x, z, heightAt(x, z) + eye);
  if (checks.shotTrunk(x, z) || checks.shotLot(x, z)) await relocate(search.ground(x, z, snap, streamer));
  const structures = props();
  if (checks.shotStruct(structures, x, z) || checks.shotFront(structures, x, z, h)) {
    await relocate(search.props(x, z, structures));
  }
  if (checks.shotRail(x, z)) await relocate(search.rail(x, z, props()));
  if (checks.shotDeck(x, z) || checks.shotView(x, z, eye, h)) await relocate(search.deck(x, z, props()));
  const nearby = props();
  if (checks.shotNear(nearby, x, z, eye, h, fov)) await relocate(search.near(x, z, nearby));
  if (checks.shotSlab(x, z, eye, h)) await relocate(search.slab(x, z, props()));
  return { x: Mr(x), z: Mr(z), ground: +heightAt(x, z).toFixed(1), insideBuilding: checks.shotBlocked(x, z, eye), movedOut, settled: settled > 1 };
}
