// Rides that move, out of the bundle. This small part only measures the way to Magic Island in Seokchon Lake and fetches the rest when near.
export const ISLAND = [10754.93, 6359.88], SEE = 900;
export function createRides(ctx) {
  let live = null, asked = false, gone = false;
  return {
    get live() { return live; },
    update(dt, P, tod) {
      if (!P) return; const d = Math.hypot(P.x - ISLAND[0], P.z - ISLAND[1]);
      if (d < SEE && !asked) { asked = true; import('./magic-island.js').then(m => m.createIsland(ctx)).then(r => { if (gone) return r.dispose(); live = r; if (globalThis.__game) globalThis.__game.rides = r; }).catch(e => { console.warn('[rides]', e); }); }
      live?.update(dt, P, tod, d < SEE * 1.15);
    },
    dispose() { gone = true; live?.dispose(); live = null; },
  };
}
