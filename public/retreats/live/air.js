// What rises over a retreat: steam from the foot bath, the mains and the roofs of bath houses, smoke from the flues of tents and cabins, flames in the fire bowls.
// One draw call for all of it, the instanced quads of ../../industry/air.js, and only while something rises. The shader moves them: a frame costs one number.
import { FIRE, GLOW, STEAM, createAir } from '../../industry/air.js';
import { airOf } from '../camp/pitch.js';
import { bathSteam } from '../guests.js';
import { inMain, steam } from '../vapour.js';

const MOST = 260; // quads
const REACH = 170; // metres
const LIT = .6; // night of the shader, 0 to 1: lanterns and lamps stand beside the steam, it never goes as dark as over a factory
const BATH_HOUSE = 45; // degrees of the warm, wet air a bath house blows out over its roof (ESTIMATED)

/** `n` puffs one after the other from a point: size in metres, density 0 to 1, seconds each lives */
export function puffs(list, x, y, z, size, density, n, seconds) {
  if (density > .02) for (let i = 0; i < n; i++) list.push([STEAM, x, y, z, size, density, i / n, seconds]);
}

/** Emitters of one piece in world metres. air: { celsius, humidity, wind } */
export function rising(p, state, air, H, list) {
  const { place, seed } = p;
  if (p.role === 'drain') {
    if (seed % 3) puffs(list, p.x, H(p.x, p.z) + .05, p.z, .22, .7 * steam(inMain(place.degrees), air.celsius, air), 5, 2.6);
  } else if (p.role === 'vent') {
    puffs(list, p.x, H(p.x, p.z) + p.high + .6, p.z, .9, .5 * steam(BATH_HOUSE, air.celsius, air), 6, 7);
  } else if (!p.spot) {
    return;
  } else if (p.role === 'bath' && state.startsWith('open')) {
    // small and short-lived: it clings to the water and is gone at the height of the eaves
    for (const u of [-1.9, -1.1, -.3, .5, 1.3, 2]) {
      const [x, z] = p.spot.point(u, u % .4 > 0 ? .15 : -.15);
      puffs(list, x, p.spot.y + .3, z, .17, 1.5 * bathSteam(place, air), 5, 1);
    }
  } else if (p.role === 'pitch' || p.role === 'deck') {
    for (const [what, u, y, v] of airOf(p, state, { deckOnly: p.role === 'deck', fire: place.fire })) {
      const [x, z] = p.spot.point(u, v);
      if (what === 'smoke') puffs(list, x, p.spot.y + y, z, .13, .28, 4, 3.4);
      else {
        for (let i = 0; i < 4; i++) list.push([FIRE, x, p.spot.y + y, z, .2, 1, i / 4, .6]);
        list.push([GLOW, x, p.spot.y + y + .2, z, 1.6, .5 / LIT, (seed % 97) / 97, 1]);
        puffs(list, x, p.spot.y + y + .5, z, .16, .14, 3, 3);
      }
    }
  } else if (p.role === 'cabin' && state.includes('cold')) {
    const [x, z] = p.spot.point(1.6, -.9);
    puffs(list, x, p.spot.y + 4.8, z, .18, .3, 5, 4);
  }
}

/** emit: what rises from a piece, as rising() above; name: of the mesh. Also used by public/workshops-kr */
export function createRising(THREE, scene, emit = rising, name = 'retreat-air') {
  let air = null;
  let sign = '';
  const drop = () => { air?.dispose(); air = null; sign = ''; };
  return {
    get count() { return air?.mesh.count || 0; },
    /** pieces near the player with their states; written again only when one of them or the weather changes */
    show(pieces, x, z, weather, H, night) {
      const near = pieces.filter(p => Math.hypot(p.x - x, p.z - z) < REACH);
      const now = near.map(p => p.x + p.state + (p.spot ? 1 : 0)).join() + Math.round(weather.celsius) + Math.round(weather.wind);
      if (now !== sign) {
        sign = now;
        const list = [];
        for (const p of near) emit(p, p.state, weather, H, list);
        if (!list.length) { drop(); sign = now; return; }
        if (!air) {
          air = createAir(THREE, MOST);
          air.mesh.name = name;
          air.mesh.onBeforeRender = () => { air.U.uAirT.value = performance.now() / 1000 % 7200; };
          scene.add(air.mesh);
        }
        const [ox, oy, oz] = [near[0].x, H(near[0].x, near[0].z), near[0].z];
        air.mesh.position.set(ox, oy, oz);
        air.mesh.updateMatrixWorld();
        const from = e => Math.hypot(e[1] - x, e[3] - z);
        list.sort((a, b) => from(a) - from(b));
        for (const e of list) { e[1] -= ox; e[2] -= oy; e[3] -= oz; }
        air.show(list);
      }
      if (!air) return;
      const a = (globalThis.__game?.weather?.liveData?.windDirDeg || 0) * Math.PI / 180;
      air.U.uAirWind.value.set(-Math.sin(a), Math.cos(a), Math.max(.3, weather.wind * .5)); // under trees and between tents the wind is about half
      air.U.uAirNight.value = night * LIT;
    },
    dispose: drop,
  };
}
