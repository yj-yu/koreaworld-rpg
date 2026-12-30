import { visitor } from '../../lib/visitor.js';
import { layCommon } from './plan.js';
import { groundRange } from './forms.js';

// A tiny cache of approached, published builds. Release the directions with
// the collision array. Do not index all the boards in a village tile.
const plans = new WeakMap();
const G = () => globalThis.__game;
const RANGE = 2.5;
const compass = [
  ['북','북동','동','남동','남','남서','서','북서'],
  ['N','NE','E','SE','S','SW','W','NW'],
];
const labels = {
  entrance:['마을 입구', 'Village entrance'],
  platform:['평상', 'Wooden platform'],
  ring:['돌의자', 'Stone bench'],
  pavilion:['정자', 'Pavilion'],
  exercise:['운동 기구', 'Exercise equipment'],
  bins:['분리수거장', 'Recycling point'],
  town:['읍면 안내판', 'Town board'],
};

export function locate(site, coll, env) {
  let b = plans.get(coll);
  if (b) return b;
  // Use the fitted room, including its mirror and any omissions due to space.
  const pieces = layCommon(site.place, site.v, site.customs);
  const p = pieces.find(piece => piece.kind === 'board');
  if (!p) return;
  const { x, z, yaw } = p;
  const y = groundRange(env.H, x, z, .9).high;
  b = { x, y, z, s:Math.sin(yaw), c:Math.cos(yaw), pieces, town:site.town,
    gate:site.v.gate, key:'village:' + site.k, coll, version:site.version };
  plans.set(coll, b);
  return b;
}

function lines(b, game, lang) {
  const places = new Map();
  function add(kind, x, z) {
    const dx = x - b.x, dz = z - b.z;
    const d = Math.hypot(dx, dz);
    if (!(d >= 1 && d <= 8000) || places.get(kind)?.d <= d) return;
    const dir = compass[lang][(Math.round(Math.atan2(dx, -dz) * 4 / Math.PI) + 8) % 8];
    places.set(kind, { d, text:labels[kind][lang] + '  ' + dir + ' ' + Math.round(d) + ' m' });
  }
  add('entrance', b.gate.x, b.gate.z);
  for (const p of b.pieces) if (labels[p.kind]) add(p.kind, p.x, p.z);
  // Only on tap, only exact administrative matches. This is the town
  // survey's estimated site, not a promise of an open or visible service.
  const name = [b.town.sido,b.town.county,b.town.town].join('|');
  game.townBoards?.((id,x,z) => {
    if (id === name) add('town', x, z);
  });
  return [lang ? 'Estimated straight-line distances from this board' : '게시판 기준 예상 직선거리',
    ...[...places.values()].sort((a,b) => a.d - b.d).map(p => p.text)];
}

function distance(st, b) {
  if (!st.pos || st.mode !== 'walk' || st.stay || st.seat || st.bike || st.home?.active ||
      st.metro || !(Math.abs(st.pos.y - b.y) < .75)) return Infinity;
  const dx = st.pos.x - b.x, dz = st.pos.z - b.z;
  if (dx * b.s + dz * b.c < .35 || Math.abs(dx * b.c - dz * b.s) > 1.2) return Infinity;
  const built = G()?.scene?.userData?.nature?.built?.get(b.key);
  if (built?.coll !== b.coll || built.version !== b.version) return Infinity;
  return Math.hypot(dx, dz);
}

export function offer(provider, x, z, out) {
  const { data, env } = provider, game = G(), st = game.st;
  if (env.signal?.aborted || x !== st.pos.x || z !== st.pos.z) return;
  let best, d = RANGE;
  for (const b of data.boards) {
    const delta = distance(st, b);
    if (delta <= d) { best = b; d = delta; }
  }
  if (!best) return;
  const { interact } = game, visit = data.boardVisit;
  const current = visitor({ G, st, signal:env.signal });
  const lang = globalThis.__i18n?.on ? 1 : 0;
  out.push({ kind:'visit', x:best.x, z:best.z, d, r:RANGE, icon:'🪧',
    label:lang ? 'Read town board' : '마을 안내판 읽기',
    run() {
      if (!current() || game.interact !== interact || visit !== data.boardVisit ||
          provider.data !== data || data.provider !== provider ||
          !data.boards.includes(best) || !(distance(st, best) <= RANGE)) return;
      const { county, town } = best.town;
      const title = lang ? [county,town].map(s => globalThis.__i18n?.place?.(s) || s).join(' ') : county + ' ' + town;
      return game.interact.show(title, lines(best, game, lang), []);
    },
  });
}
