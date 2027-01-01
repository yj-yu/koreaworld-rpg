import { buskerOn, evening } from './busk-core.js';
import { kstDay } from './market-core.js';
import { releasePin, setPin } from './map-pins.js';

// The list is built on demand, not by the half-second world poll. Never
// probe terrain in an unloaded city. The host resolves the final few metres.
export function buskGuide(core, sites, game, busk, clock, wet, disabled) {
  let day, locations, pin, queue = [];
  const heard = new Set();
  function stop() {
    releasePin(pin);
    pin = null;
    queue = [];
  }
  function refresh(key) {
    if (day !== key) {
      stop();
      heard.clear();
      locations = null;
      day = key;
    }
    if (pin && (game.map !== pin.map || pin.map.dest !== pin.marker)) stop();
  }
  function venues(key) {
    const listing = new Map();
    for (const city of core.cities) {
      for (const spot of sites(city)) {
        if (!buskerOn(spot, key) || core.cityAt(spot.x, spot.z)?.id !== city.id) continue;
        const id = JSON.stringify([city.id, spot.name, spot.x, spot.z]);
        listing.set(id, { id, city: city.id, district: city.name, name: spot.name, x: spot.x, z: spot.z });
      }
    }
    return listing;
  }
  function catalogue() {
    return locations ||= venues(day);
  }
  function read(now = Date.now()) {
    refresh(kstDay(now).key);
    const p = game.st?.pos;
    const origin = Number.isFinite(p?.x) && Number.isFinite(p?.z) ? { x: p.x, z: p.z } : null;
    const hour = clock(now);
    return {
      day, hour, origin, route: queue.slice(), available: !!game.map,
      status: disabled() ? 'disabled' : !evening(hour) ? 'later' : wet() ? 'wet' : 'live',
      shows: Array.from(catalogue().values(), site => ({
        ...site, heard: heard.has(site.id), stamped: !!busk.saved.cities[site.city],
      })),
    };
  }
  function point() {
    const spot = locations.get(queue[0]);
    pin = setPin(game.map, pin, { x: spot.x, z: spot.z, label: '🎸 ' + spot.name });
  }
  function start(key, ids, now = Date.now()) {
    refresh(kstDay(now).key);
    if (!game.map || day !== key || !Array.isArray(ids) || !ids.length || ids.length > 8 ||
        new Set(ids).size !== ids.length || !ids.every(id => catalogue().has(id))) return false;
    queue = ids.slice();
    point();
    return true;
  }
  function poll(key, completed) {
    refresh(key);
    if (!completed) return;
    const { site, city } = completed;
    const id = JSON.stringify([city, site.name, site.x, site.z]);
    heard.add(id);
    if (!pin || queue[0] !== id) return;
    queue.shift();
    if (queue.length) point();
    else stop();
  }
  // Reconstruct an older programme without replacing the live route,
  // today's catalogue or the player's stamps.
  function archive(key) {
    const listing = key === day ? catalogue() : venues(key);
    return Array.from(listing.values(), s => ({ ...s }));
  }
  return { read, start, stop, poll, archive };
}
