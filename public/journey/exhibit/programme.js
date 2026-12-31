import {themes} from '../museum-directory-core.js';

// A venue's name suggests a starting theme. Nothing in the register
// attests to the loans, collections or visiting hours used by the game.
export const themeIds = themes.map(t => t[0]);
export const levels = [1, 2, 3];
export const stages = ['collection', 'transit', 'layout', 'audience'];

export function makeSites(rows, records) {
  const locations = new Map(records.map(([district, name, lat, lon]) =>
    [district + '\n' + name, {lat, lon}]));
  const ids = new Set();
  const sites = rows.map(row => {
    const {name, area, mask, x, z} = row;
    const location = locations.get(area.name + '\n' + name);
    if (!location) throw Error('Missing coordinates');
    const {lat, lon} = location;
    const id = Math.round(lat * 1e6) + '/' + Math.round(lon * 1e6);
    if (ids.has(id)) throw Error('Duplicate venue');
    ids.add(id);
    return {id, name, en: row.en, district: area.name, districtEn: area.en, mask, x, z, lat, lon};
  });
  return sites;
}

export function keyFor({venue, theme, level}) {
  return venue + '/' + theme + '/' + level;
}

export function hash(text) {
  let n = 17;
  for (const letter of text) n = (Math.imul(n, 31) + letter.codePointAt(0)) >>> 0;
  return n;
}

export function signature(sites) {
  // The directory is sorted by distance from the player. A return from
  // another neighbourhood must not invalidate a half-finished exhibition.
  return hash(sites.map(s => s.id + '/' + s.name).sort().join('|'));
}

export function seedFor(run) {
  return hash([run.seed, keyFor(run), stages[run.scores.length]].join('|'));
}

export function createRun(site, theme, level, seed, version) {
  if (!themeIds.includes(theme) || !levels.includes(level)) throw Error('Unknown programme');
  return {
    venue: site.id, theme, level, seed: seed >>> 0, version,
    scores: [], items: [], saved: null,
  };
}

export function advance(run, outcome, validItems) {
  const index = run.scores.length;
  if (index >= stages.length || !levels.includes(outcome?.stars)) return null;
  if (!index && !validItems(outcome.items, run.theme)) return null;
  return {
    ...run,
    scores: [...run.scores, outcome.stars],
    items: index ? run.items : [...outcome.items],
    saved: null,
  };
}

export function total(run) {
  return run.scores.reduce((sum, stars) => sum + stars, 0);
}

export function catalogue(history) {
  const venues = new Set();
  const themes = new Set();
  const districts = new Set();
  let best = 0;
  for (const entry of history) {
    venues.add(entry.venue);
    themes.add(entry.theme);
    districts.add(entry.district);
    best = Math.max(best, total(entry));
  }
  return {venues: venues.size, themes: themes.size, districts: districts.size, best};
}

// Among equally suitable museums favour an unvisited host, then the
// shortest straight-line leg. Stable ids also break ties on reload.
export function nextHosts(sites, host, history, theme) {
  const visits = new Set(history.map(entry => entry.venue));
  const themeBit = 1 << themeIds.indexOf(theme);
  const candidates = sites.filter(s => s.id !== host.id).map(site => ({
    site, seen: visits.has(site.id), match: !!(site.mask & themeBit),
    metres: Math.round(Math.hypot(site.x - host.x, site.z - host.z)),
  }));
  const near = (a,b) => a.metres - b.metres || a.site.id.localeCompare(b.site.id);
  candidates.sort((a,b) => Number(a.seen) - Number(b.seen) || near(a,b));
  const result = [];
  for (const condition of [
    candidate => candidate.match,
    candidate => candidate.site.district !== host.district,
    () => true,
  ]) {
    const pick = candidates.find(c => !result.includes(c) && condition(c));
    if (pick) result.push(pick);
  }
  return result.sort(near);
}

export function searchSites(sites, term, onlyNew, history) {
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s.,'’_-]+/gu, '');
  const terms = term.trim().split(/\s+/u).map(normalize).filter(Boolean);
  const seen = new Set(history.map(entry => entry.venue));
  return sites.filter(site => {
    if (onlyNew && seen.has(site.id)) return false;
    const names = [site.name, site.en, site.district, site.districtEn].map(normalize);
    return terms.every(t => names.some(n => n.includes(t)));
  });
}
