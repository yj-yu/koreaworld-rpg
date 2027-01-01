// Stop signs, height bars, parking entrances and speed humps outside Seoul (public/data/road-furniture, OpenStreetMap, ODbL,
// scripts/bake-road-furniture.mjs). sign-extras.js loads this file the first time the player stands outside the Seoul tables.
//   The places come from the map, the shapes are the ones of Seoul (stop-signs.js, height-bars.js, parking-entrances.js) and
//   are estimates like there, as is the side a sign faces.
//   All three kinds share one mesh here, frames, signs and lettering together, so a town pays one draw, not five.
//   Humps are not drawn here: speed-humps.js asks scene.userData.mappedHumpRows for the mapped ones of a chunk.
import { careShapes } from './care-signs.js';
import { signPlates } from './sign-plates.js';
import { stopShapes } from './stop-signs.js';
import { barShapes } from './height-bars.js';
import { entranceShapes } from './parking-entrances.js';
import { createFurnitureTiles } from './road-furniture-tiles.js';

const R = 800, INK = [.05, .05, .06], PALE = [.97, .97, .95], WAY = [.05, .22, .6]; // the inks of the Seoul signs

const read = f => fetch(new URL('data/' + f, document.baseURI)).then(r => { if (!r.ok) throw Error(f + ' ' + r.status); return f.endsWith('.json') ? r.json() : r.arrayBuffer(); });

export function createRoadFurniture(deps, scene, heightAt, get = read) {
  const { atlas } = deps;
  let mesh = null, key = '', version = 1, dead = false, shown = true;
  const tiles = createFurnitureTiles(get, () => { version++; key = ''; });
  const clear = () => { mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; };

  function build(px, pz) {
    const G = globalThis.__game, near = kind => tiles.rows(kind, px - R, pz - R, px + R, pz + R) || [];
    const stops = near('stop'), bars = near('bar'), doors = near('entrance'), care = near('care');
    clear();
    if (!stops.length && !bars.length && !doors.length && !care.length) return;
    const B = signPlates(deps), F = { SP: [], SC: [], SI: [], P: [], U: [], I: [], words: [] };
    // the lettering of bars and entrances goes into the mesh of the stop signs
    const write = (ink, light) => ({ atlas, line: (a, uv, P, U, I, s, x, z, nx, nz, half, y, h) => B.text({ x, z, nx, nz }, y, 0, s, half, h, ink, light) });
    stopShapes(B, G, heightAt, stops, px, pz);
    barShapes(write(INK, 0), G, heightAt, bars.map(([x, z, h]) => [x, z, h / 10]), px, pz, F);
    entranceShapes(write(PALE, .25), G, heightAt, doors.flat(), px, pz, F);
    const blue = write(WAY, 0);
    for (const w of F.words) blue.line(null, null, null, null, null, ...w);
    if (care.length) careShapes(B, G, heightAt, care, px, pz);
    B.solid(F.SP, F.SC, F.SI);
    if (mesh = B.mesh('road-furniture')) { mesh.visible = shown; scene.add(mesh); }
  }

  const api = {
    update(px, pz) {
      const st = globalThis.__game?.streamer;
      if (dead || !st?.roadWaysAround) return;
      tiles.follow(px, pz);
      const k = Math.round(px / 120) + ',' + Math.round(pz / 120) + ',' + Math.round((st.committedCount || 0) / 4);
      if (k === key) return;
      key = k;
      build(px, pz);
    },
    // for measurements: the same scene with and without the signs
    show(on) { shown = on; if (mesh) mesh.visible = on; },
    get counts() { return { meshes: mesh ? 1 : 0, tiles: tiles.size }; },
    dispose() { dead = true; clearInterval(tick); clear(); tiles.dispose(); if (scene.userData.roadFurniture === api) { delete scene.userData.roadFurniture; delete scene.userData.mappedHumpRows; } },
  };
  // mapped humps of a 500 m chunk: rows, null while they are on their way
  scene.userData.mappedHumpRows = Object.assign((tx, tz) => tiles.rows('hump', tx * 500, tz * 500, tx * 500 + 500, tz * 500 + 500), { version: () => version });
  scene.userData.roadFurniture = api;
  const tick = setInterval(() => { const st = globalThis.__game?.st, P = st?.mode === 'drive' && st.car?.pos || st?.pos; if (P) api.update(P.x, P.z); }, 1000);
  return api;
}
