// Route number signs and green boards outside Seoul (public/data/road-signs/, scripts/bake-road-signs.mjs; OpenStreetMap, ODbL).
// route-shields.js asks for this module the first time the player stands outside the Seoul map, and fills its own mesh
// from here, so the provinces cost the one draw the Seoul route signs use. Tiles come and go with the player (tiles.js).
import { createSignTiles } from './tiles.js';
import { collectSigns, packSigns } from './codec.js';
import { board } from './boards.js';
import { kerbFoot } from '../sign-plates.js';

const R = 1000, CAP = 60;

export function createRegionalSigns() {
  const stop = new AbortController();
  const get = f => fetch(new URL('data/road-signs/' + f, document.baseURI), { signal: stop.signal }).then(r => r.ok ? r.json() : Promise.reject(Error(f)));
  const tiles = createSignTiles(get, Date.now, packSigns);
  return {
    get version() { return tiles.version; },
    // shield(B, G, heightAt, row) is the drawing of route-shields.js. Returns how many signs went in
    fill(B, G, heightAt, px, pz, shield) {
      const near = [];
      tiles.near(px, pz, R, (shields, boards) => {
        collectSigns(shields, px, pz, R, near);
        collectSigns(boards, px, pz, R, near);
      });
      // the densest place has under 30 signs in reach (tests/road-signs-bake.mjs). The cap holds the cost if the data grows
      if (near.length > CAP) near.sort((a, b) => a[0] - b[0]).length = CAP;
      const ground = (x, z) => G?.surfaceAt?.(x, z) ?? heightAt(x, z);
      const edge = (x, z, rx, rz, hw) => { const [ex, ez] = kerbFoot(G, heightAt, x, z, rx, rz, hw * .5, hw + 6, 0); return Math.hypot(ex - x, ez - z); };
      for (const [, row, isBoard] of near) if (isBoard) board(B, row, edge, ground, heightAt); else shield(B, G, heightAt, row);
      return near.length;
    },
    dispose() { stop.abort(); tiles.dispose(); },
  };
}
