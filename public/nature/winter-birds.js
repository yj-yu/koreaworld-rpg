// Winter flocks of the provinces: finds the site near the player, reads the season and the clock, and tells the two drawings what to show.
// At most two draws and 20,000 triangles at any hour: feeding birds and lines are never up together.
import { SITES, feeding, lines, season, sunHours, teal } from './winter-birds-plan.js';
import { today } from './farmland.js';
import { fieldHour } from './tidal-flats.js';
import { gameDay } from '../lib/game-day.js';

const { hypot, max, min, ceil } = Math;

// The nearest water or field decides whether we need a drawing at all.
// A late import makes the code available. Only a tick still at the lake
// can attach anything to the scene or schedule field animation.
const SEEN = 5200;
let art, loading, retry = 0;
function load() {
  if (loading || Date.now() < retry) return;
  loading = Promise.all([import('./bird-flocks.js'), import('./field-birds.js')]).then(
    modules => { art = modules; },
    () => { loading = null; retry = Date.now() + 15000; }
  );
}

export function createWinterBirds(env, scene) {
  const stats = { site: '', teal: 0, lines: 0, fly: 0, fields: { birds: 0, groups: 0, flying: 0 } };
  let date, day, share, sun;
  let places, flocks, fields, dead = false;
  let fly = 0, last = 0;

  function leave() {
    if (!flocks) return;
    flocks.dispose();
    fields.dispose();
    flocks = fields = null;
    stats.site = '';
    stats.fly = stats.teal = stats.lines = fly = last = 0;
  }
  /** Metres of every site, once the origin of the world is known */
  function locate() {
    return SITES.map(site => {
      const [fx, fz] = env.xz(site.field[0], site.field[1]);
      const [x, z] = site.lake ? env.xz(site.lake[0], site.lake[1]) : [fx, fz - 3500]; // those of Cheorwon sleep further north
      return { site, lake: { x, z, r: site.lake?.[2] || 0 }, field: { x: fx, z: fz }, centre: [fx, fz] };
    });
  }
  const level = (p, up) => ({ x: p.x, y: (env.H(p.x, p.z) || 0) + up, z: p.z, r: p.r });

  return {
    stats,
    tick(px, pz, light, glow) {
      const game = globalThis.__game;
      if (dead || !game || game.st?.metro) return leave();
      // Use the same Korean date for migration, feeding sites and daylight.
      // The player may advance the clock, change saves or join online play.
      const key = gameDay();
      if (date !== key) {
        date = key;
        day = today(Date.parse(date));
        share = season(day);
        sun = null;
      }
      if (share < .03) return leave();
      places ||= locate();
      let p, best = Infinity;
      for (const q of places) {
        const d = min((q.lake.x - px) ** 2 + (q.lake.z - pz) ** 2,
          (q.field.x - px) ** 2 + (q.field.z - pz) ** 2);
        if (d < best) { p = q; best = d; }
      }
      if (best > SEEN * SEEN) return leave();
      if (!art) return load();
      const [{ LINES, createBirdFlocks, drawn }, { createFieldBirds }] = art;
      if (stats.site !== p.site.name) {
        leave();
        sun = null;
        flocks = createBirdFlocks(env, scene);
        fields = createFieldBirds(env, scene, stats.fields);
      }
      const { site } = p;
      const hour = fieldHour(game) ?? 12;
      sun ||= sunHours(site.field, Date.parse(date));
      const storm = game.weather?.mode === 'storm';
      const dim = max(.2, 1 - .8 * (glow || 0));
      stats.site = site.name;

      // teal. A boat among them sends them up at any hour
      const plan = teal(hour, sun);
      const boat = site.teal && hypot(p.lake.x - px, p.lake.z - pz) < p.lake.r + 90;
      const goal = boat ? 1 : plan.fly;
      const now = performance.now();
      const dt = min(1, (now - last) / 1000);
      last = now;
      fly += max(-dt / 14, min(dt / 9, goal - fly));
      stats.fly = fly;
      stats.teal = site.teal && plan.here && !storm ? drawn(site.teal, share, env.low) : 0;
      const way = storm ? 0 : lines(hour, sun);
      const lake = stats.teal || way ? level(p.lake, 0) : null;
      flocks.teal(stats.teal, lake, p.field, { fly, gone: plan.gone }, dim);

      // lines at dusk and dawn, birds on the paddies in between
      stats.lines = way ? ceil(LINES * share) : 0;
      const field = way ? level(p.field, 0) : null;
      const cranes = site.cranes[0] + site.cranes[1] + site.cranes[2];
      flocks.lines(stats.lines, way > 0 ? field : lake, way > 0 ? lake : field, cranes > .4 ? 1.9 : 1.6, dim);
      fields.tick(px, pz, !way && feeding(hour, sun) ? { site, centre: p.centre, day, share } : null, light);
    },
    dispose() {
      dead = true;
      leave();
    },
  };
}
