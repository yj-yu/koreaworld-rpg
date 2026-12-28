// Mountains outside Seoul: summits, their name stones and rocks, plants, shelters, the last stretch of the way up. This file is the only one that is
//   always there; tops.js and what it needs is fetched the first time the player is outside the area of Seoul's own hills. Two modules for the shared mesh
//   of public/nature/index.js (no draw call of its own), because the way up is drawn from closer by: TOPS and WAYS. createLife (life.js) adds what moves.
let heavy = null, asked = false;
const inSeoul = (x, z) => x > -19500 && x < 19500 && z > -17500 && z < 16500; // the box of public/chunks
/** tops.js once it is here, else null */
export function mountains(x, z) { if (inSeoul(x, z)) return null; if (!asked) { asked = true; import('./tops.js').then(m => heavy = m, () => { asked = false; }); } return heavy; }
const make = (id, R, FINE, kind) => ({ id, R, FINE, follows: 'p', sites: (d, x, z, r, env) => mountains(x, z)?.sites(kind, x, z, r, env) || [], build: (s, env, out) => heavy.build(s, env, out) });
export const TOPS = make('mountain-tops', 260, 55, 'tops'), WAYS = make('mountain-ways', 42, 3, 'trail');

/** Prompts, people and clouds of the summits: made near one, taken away after leaving it. tick(x, z) comes twice a second from public/nature/index.js */
export function createMountains(env, scene) {
  let mod = null, life = null, raf = 0, last = 0, asked = 0, joined = false; const G = () => globalThis.__game;
  const near = (x, z, out) => life?.near(x, z, out);
  const frame = now => { raf = 0; if (!life?.moving) return; life.step(Math.min(.1, (now - last) / 1e3)); last = now; raf = requestAnimationFrame(frame); };
  return {
    get life() { return life; },
    tick(x, z) {
      if (!mountains(x, z)) { if (life && mod && !mod.worth(x, z, 1100)) { life.dispose(); life = null; } return; }
      if (!mod) { if (!asked) { asked = 1; import('./life.js').then(m => { mod = m; }, () => { asked = 0; }); } return; }
      const on = mod.worth(x, z, life ? 1100 : 800, env.markers); if (!on) { if (life) { life.dispose(); life = null; } return; }
      life ||= mod.createLife({ THREE: env.THREE, env, scene }); if (!joined && G().interact?.register) { joined = true; G().interact.register({ near }); }
      life.tick(G().st.pos); if (life.moving && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    },
    dispose() { cancelAnimationFrame(raf); life?.dispose(); life = null; },
  };
}
