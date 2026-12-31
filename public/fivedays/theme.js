// The five-day markets as a theme of the countryside (public/countryside/index.js): on the days of a market its traders come before dawn, unfold their awnings along the
// side streets and on the open ground of the town, sell until the afternoon and pack up. On other days nothing of it is there.
//   calendar.js  days, hours, holidays, rain         kinds.js, goods.js, regions.js  what is sold, for how much, where it is known for
//   plan.js      who stands at which pitch           markets.js, format.js           the data of scripts/bake-fivedays.mjs
//   stalls/      the frame of a stall and the shapes, one file for each group of trades
//   live.js      what moves and what can be done there, fetched when the player comes near: people, steam, sounds, the bang, buying, closed streets
// The stalls join the one mesh of public/nature and cost no draw call. The nearest go first when there are more than fit into it.
import { moment } from '../lib/game-moment.js';
import { dayOf, isClosed, turnout } from './calendar.js';
import { WIDE, createMarkets, wake } from './markets.js';
import { hasLorry } from './plan.js';
import { buildLorry, buildStall } from './stalls/index.js';

export const id = 'fivedays';
export const R = 190;
export const FINE = 34;
/** A stall that is packed up is taken away */
export const follows = 'at:';
const LIVE = 60; // metres from the last stall at which people and sounds begin

export async function load(env) {
  const markets = createMarkets(await env.json('country/fivedays.json'), signal => env.json('country/fivedays-pitches.json', signal));
  return { markets, live: null, pending: null };
}

const game = () => globalThis.__game;

/** One site for every stall and lorry of a market. before: those of the last quarter of an hour, which go when the new ones are there */
function sitesOf(market, before) {
  const out = [];
  const was = new Map(before.map(s => [s.place, s]));
  const add = (place, look, more) => {
    const old = was.get(place);
    const k = `${follows}${market.no},${place},${look}`;
    out.push(old?.k === k ? old : { k, place, was: old?.k, r: 1.6, market, ...more });
  };
  market.traders.forEach((trader, i) => {
    const state = market.states[i];
    if (!state) return;
    const pitch = market.pitches[trader.no];
    add(trader.no, `${market.now.number}${state.phase}${state.goods}`, { x: pitch.x, z: pitch.z, pitch, trader, state });
  });
  const early = market.states.some(s => s && s.phase !== 'open');
  market.lorries.forEach((pitch, i) => {
    if (hasLorry(market, i)) add('l' + i, early ? 'full' : 'empty', { x: pitch.x, z: pitch.z, r: 2.7, pitch, full: early, seed: market.no * 7 + i });
  });
  return out;
}

export function sites(data, x, z, r, env) {
  const now = moment(game());
  const out = [];
  let here = null;
  // The road closure includes unloading and packing, not just selling.
  const day = dayOf(now), weather = game()?.weather?.mode;
  const active = isClosed(day.hour) && turnout(day, weather);
  if (!active) data.markets.away();
  else for (const m of data.markets.near(x, z, Math.max(r, WIDE), day.date)) {
    const { version } = m;
    wake(m, now, weather);
    if (m.version !== version && m.pitches) m.sites = sitesOf(m, m.sites || []);
    if (!m.traders.length) continue;
    const d = Math.hypot(m.x - x, m.z - z);
    if (d < WIDE + LIVE && (!here || d < here.d)) here = { m, d };
    for (const s of m.sites) if (Math.hypot(s.x - x, s.z - z) < r) out.push(s);
  }
  attend(data, here?.m || null, env);
  return out;
}

/** Fetches what lives at a market when one is near, and lets it go afterwards */
function attend(data, market, env) {
  const scene = game()?.scene;
  if (!scene || env.signal?.aborted) return;
  tellJourney(data, scene, env.signal);
  if (data.live) data.live.visit(market);
  else if (!market) data.pending = null;
  else if (!data.pending) {
    // Leaving and returning can start a second import before the first settles.
    const request = data.pending = import('./live.js');
    request.then(m => {
      if (data.pending !== request) return;
      data.pending = null;
      if (game()?.scene === scene && !env.signal?.aborted) data.live = m.createLive(env, scene);
    }, () => { if (data.pending === request) data.pending = null; });
  }
}

/** What public/journey asks: the market of a day near a place, and where its stalls stand open now */
function tellJourney(data, scene, signal) {
  const { markets } = data;
  if (scene.userData.fiveDays) return;
  const api = scene.userData.fiveDays = {
    tradingAt: markets.tradingAt,
    today: (x, z, date, r) => markets.onDate(x, z, date, r),
    /** [[x, z], ...], or null for a market this list does not have */
    open(name) {
      const m = markets.list.find(q => q.name === name);
      return m?.pitches ? m.traders.filter((t, i) => m.states[i]?.phase === 'open').map(t => [m.pitches[t.no].x, m.pitches[t.no].z]) : null;
    },
    /** A bargain struck at the stalls of a market: share off what is bought there today */
    bargain: null,
    /** Active market-road closures after the nearby traffic graph has been updated */
    roadClosures: () => data.live?.closures?.status || null,
  };
  // Journey queries remain available in Seoul until this nature layer retires.
  signal?.addEventListener('abort', () => {
    if (scene.userData.fiveDays === api) delete scene.userData.fiveDays;
  }, { once: true });
}

/** Back in Seoul or unloading this game. Other games may still have open stalls. */
export function away(own) {
  if (!own) return;
  own.live?.dispose();
  own.markets.away();
  own.live = null;
  own.pending = null;
}

export function* build(site, env, out) {
  yield* (site.trader ? buildStall : buildLorry)(site, env, out);
}
