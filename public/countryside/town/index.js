// The centres of the small towns outside Seoul, the eup and the myeon: what stands before the office, at the crossing of the main street, at the health post and on the
// open ground where rice is bought, by season, weekday and hour. A site module of public/countryside; one site for every place of towns.json.
//   Where: places.js and scripts/bake-country-towns.mjs. When: calendar.js, regions.js. What and how it is set out: plan.js. The ground: ground.js.
//   Shop fronts, flag poles and name plates of the offices, market days and bus shelters belong to public/props/town-fronts.js, civic-sites.js, public/journey and
//   public/props-ext/korea-stops.js.
import { visitor } from '../../lib/visitor.js';
import * as boards from './boards.js';
import { dateOf } from './calendar.js';
import * as clinic from './clinic.js';
import * as goods from './goods.js';
import { hand, survey } from './ground.js';
import * as monument from './monument.js';
import { boardLines, createPlaces } from './places.js';
import { layout, stateOf } from './plan.js';
import * as rental from './rental.js';
import { bindBenches } from './seats.js';
import * as shade from './shade.js';
import * as square from './square.js';
import { truck } from './truck.js';

export const id = 'town';
export const R = 170;
export const FINE = 38;
/** A site whose state of the day is over is taken away */
export const follows = 'at:';
export const SHAPES = { ...boards, ...clinic, ...goods, ...monument, ...rental, ...shade, ...square, truck };

export async function load(env) {
  const game = globalThis.__game;
  const data = createPlaces((await env.json('country/towns.json')).towns, 32);
  // Share just the packed board reader for this scene. away() also runs
  // on returning to Seoul, while the country survey itself stays loaded.
  if (game && game === globalThis.__game && env.signal && !env.signal.aborted) {
    const boards = data.boards;
    game.townBoards = boards;
    env.signal.addEventListener('abort', () => {
      if (game.townBoards === boards) delete game.townBoards;
    }, { once:true });
  }
  return data;
}
export function away(data) {
  detachBoard(data);
  data.clear();
}

// The nature pool owns marker lifetime. A planned layout alone cannot tell us
// whether uneven ground, another prop or a pending build hid the attraction.
function boardMarker(site, piece, h) {
  const { role } = site.place;
  const kind = role === 'notice' && piece.shape === 'mapBoard' ? 'board'
    : role === 'rental' && piece.shape === 'rentalSign' ? 'yard'
    : role === 'rest' && piece.shape === 'shelter' ? 'rest'
    : role === 'square' && piece.shape === 'flowerTower' ? 'flowers'
    : role === 'square' && ['lightTree', 'lightArch'].includes(piece.shape) ? 'lights'
    : role === 'lot' ? site.state.trade : null;
  if (kind) return { kind, x:h.x, y:h.y, z:h.z };
}

// The interaction registry lives as long as a city scene and has no remove
// method. Register at most once per scene, on the first visit. The idle slot
// has no references to the game, marker, terrain data or active environment.
const slots = new WeakMap();
function boardSlot(interact) {
  let slot = slots.get(interact);
  if (!slot) {
    slot = { reader:null, near(x, z, out) { this.reader?.near(x, z, out); } };
    interact.register(slot);
    slots.set(interact, slot);
  }
  return slot;
}

function detachBoard(data) {
  const active = data.board;
  if (!active) return;
  if (active.slot.reader === active) active.slot.reader = null;
  active.controller?.abort();
  active.nearby = null;
  data.board = null;
}

async function openSorter(reader, place, active, lang) {
  if (!active() || reader.pending || reader.current) return;
  reader.pending = true;
  try {
    const url = new URL('./postal-guide.js', import.meta.url);
    const { openParcels } = await import(url.href);
    if (!active()) return;
    reader.current = active;
    const controller = reader.controller = new AbortController();
    const release = () => {
      if (reader.controller !== controller) return;
      reader.current = reader.controller = null;
    };
    await openParcels({ place, active, signal:controller.signal, release });
  } catch {
    reader.controller?.abort();
    reader.current = reader.controller = null;
    if (active()) reader.interact.show(lang ? 'Parcel locker' : '무인택배함',
      [lang ? 'Could not load the sorting game.' : '분류 게임을 불러오지 못했습니다.'], []);
  } finally {
    reader.pending = false;
  }
}

function boardReader(game, slot, board, marker, nearby, env) {
  const close = p => Math.abs(p.y - marker.y) < 4 && Math.hypot(p.x - marker.x, p.z - marker.z) <= 5;
  const active = p => game === globalThis.__game && slot.reader === reader && game.interact === reader.interact &&
    game.st.mode === 'walk' && !game.st.metro && !game.st.home?.active &&
    !env.signal?.aborted && close(p) && env.markers.get('town:' + board.k) === marker;
  const yard = marker.kind === 'yard';
  let lockerOwner;
  const reader = {
    game, slot, marker, nearby, interact:game.interact,
    near(x, z, out) {
      const p = game.st.pos;
      if (x !== p.x || z !== p.z || !active(p)) return;
      const lang = globalThis.__i18n?.on ? 1 : 0;
      if (yard) {
        const owns = visitor({ G:() => globalThis.__game, signal:env.signal });
        out.push({ kind:'visit', x:marker.x, z:marker.z, d:Math.hypot(p.x-marker.x, p.z-marker.z),
          r:5, icon:'🚜', label:lang ? 'Check farm equipment' : '농기계 기록 보기',
          async run() {
            if (!owns() || !active(game.st.pos) || reader.pending || reader.current) return;
            reader.pending = true;
            const current = () => owns() && active(game.st.pos);
            try {
              const url = new URL('./yard-guide.js', import.meta.url);
              const { openYard } = await import(url.href);
              if (!current()) return;
              const controller = reader.controller = new AbortController();
              reader.current = current;
              const release = () => {
                reader.current = null;
                reader.controller = null;
              };
              return await openYard({ place:board.place, active:current, signal:controller.signal, map:game.map, release });
            } catch {
              reader.controller?.abort();
              reader.current = reader.controller = null;
              if (current()) reader.interact.show(lang ? 'Farm equipment' : '농기계 보유 기록',
                [lang ? 'Could not load the records.' : '농기계 자료를 불러오지 못했습니다.'], []);
            } finally {
              reader.pending = false;
            }
          },
        });
        return;
      }
      if (marker.lockers && !lockerOwner?.()) lockerOwner = visitor({ G:() => globalThis.__game, signal:env.signal });
      const owner = lockerOwner;
      out.push({ kind:'visit', x:marker.x, z:marker.z, d:Math.hypot(p.x-marker.x, p.z-marker.z),
        r:5, icon:'🪧', label:lang ? 'Read town board' : '마을 안내판 읽기',
        run() {
          if (!active(game.st.pos)) return;
          const lines = boardLines(board, marker, reader.nearby, env.markers, lang);
          const town = board.place.town;
          const title = lang ? (globalThis.__i18n.place?.(town) || town) + ' today' : town + ' 오늘의 풍경';
          if (!owner) return reader.interact.show(title, lines, []);
          if (!owner()) return;
          const current = () => owner() && active(game.st.pos);
          return reader.interact.show(title, lines, [[
            lang ? 'Sort postcodes' : '택배함 우편번호 분류', null,
            () => { void openSorter(reader, board.place, current, lang); },
          ]]);
        },
      });
    },
  };
  return reader;
}

/** One site for every part of the layout. before: those of the last hour, which go when the new ones are there */
function sitesOf(place, state, before = []) {
  const parts = new Map();
  for (const piece of layout(place, state)) {
    const n = piece.part || 0;
    if (!parts.has(n)) parts.set(n, []);
    parts.get(n).push(piece);
  }
  return [...parts].map(([n, pieces]) => {
    const start = `${follows}${place.x},${place.z},${n},`;
    return { k: start + place.words, was: before.find(s => s.k.startsWith(start))?.k, x: place.x, z: place.z, r: Math.max(place.r, 1.6), place, state, pieces };
  });
}

export function sites(places, x, z, r, env) {
  bindBenches(env.townBenches, globalThis.__game?.interact);
  const now = { day: env.day, hour: Math.floor(env.hour), ...dateOf(env), wind: globalThis.__game?.weather?.mode === 'storm' };
  const stamp = `${now.day},${now.hour},${now.weekday},${now.holiday},${now.wind}`;
  const out = [];
  let board, marker, closest = 10;
  for (const place of places.near(x, z, r)) {
    if (place.stamp !== stamp) { // looked up once an hour
      place.stamp = stamp;
      const state = stateOf(place, now);
      const words = Object.values(state).join();
      if (place.words !== words) {
        place.words = words;
        place.sites = sitesOf(place, state, place.sites);
      }
    }
    out.push(...place.sites);
    if ((place.role !== 'notice' && place.role !== 'rental') || !env.markers ||
        Math.abs(place.x-x) > 16 || Math.abs(place.z-z) > 16) continue;
    const site = place.sites[0], at = env.markers.get('town:' + site.k);
    if (at?.kind !== (place.role === 'rental' ? 'yard' : 'board')) continue;
    const d = Math.hypot(at.x-x, at.z-z);
    if (d < closest) { closest = d; marker = at; board = site; }
  }
  const game = globalThis.__game;
  if (places.board && (places.board.game !== game || places.board.interact !== game?.interact || places.board.marker !== marker ||
      (places.board.current && !places.board.current()) || env.signal?.aborted)) detachBoard(places);
  if (board && game?.st && game.interact?.register && !env.signal?.aborted) {
    const reader = places.board ||= boardReader(game, boardSlot(game.interact), board, marker, out, env);
    reader.nearby = marker.kind === 'yard' ? null : out;
    reader.slot.reader = reader;
  }
  return out;
}

export function* build(site, env, out) {
  const grid = yield* survey(site.place, env);
  for (const piece of site.pieces) {
    const h = hand(site.place, grid, piece, env, out);
    if (h) {
      SHAPES[piece.shape](h, piece);
      out.marker ||= boardMarker(site, piece, h);
      // A planned locker can be culled by the local terrain or collision test.
      // The board is drawn first. Offer sorting only when both pieces exist.
      if (piece.shape === 'lockers' && out.marker?.kind === 'board') out.marker.lockers = true;
    }
    yield;
  }
}
