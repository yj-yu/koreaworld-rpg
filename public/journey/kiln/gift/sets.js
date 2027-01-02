import { commissions, location } from '../commissions.js';

export const briefs = [
  {
    name: ['새집 첫 식탁', 'A table for three'],
    text: ['새 집에 온 세 친구에게 서로 다른 빛깔의 그릇을 선물하세요.',
      'Three friends just moved in. Give each of them a different glaze.'],
    close: ['세 사람이 제 잔을 단번에 알아봅니다.', 'Everyone knows which cup is theirs.'],
    value: order => order.glaze,
  },
  {
    name: ['그림자 극장', 'Shadow play'],
    text: ['인형극 무대 뒤에서 키가 다른 세 그릇으로 지붕을 표현하세요.',
      'Create a skyline of three different heights for a puppet theatre.'],
    close: ['등잔을 켜자 담장 너머로 마을이 나타납니다.', 'Lamplight brings the village to life.'],
    value: order => order.form.height,
  },
  {
    name: ['세 폭 병풍', 'Three folding panels'],
    text: ['서로 다른 세 무늬를 모아 병풍 앞의 작은 전시를 완성하세요.',
      'Collect three different motifs for a display in front of a folding screen.'],
    close: ['세 폭의 비단이 그릇에 비쳐 하나로 이어집니다.', 'Reflected silk joins the three panels.'],
    value: order => order.sign,
  },
];

const distance = (a, b) => Math.round(Math.hypot(a.x - b.x, a.z - b.z));

// Use a small, stable neighbourhood around the selected venue. Duplicate
// distance ties must not change which orders are offered as the player moves.
export function neighbourhood(rows, origin) {
  const home = rows[origin];
  if (!home) return null;
  const stops = rows.map((row, index) => ({
    row, index, key: location(row), distance: distance(row, home),
  })).sort((a, b) => a.distance - b.distance || a.key.localeCompare(b.key));
  return stops.filter(stop => stop.index !== origin).slice(0, 6)
    .map(stop => ({ ...stop, orders: commissions(stop.row) }));
}

// Each stop supplies one of its three workshops' commissions. Pick one of
// each gear difficulty and visit three different venues. Return home after
// the third stop. Only abstract straight-line distances are used.
export function assignment(rows, origin, kind) {
  const brief = briefs[kind];
  const stops = neighbourhood(rows, origin);
  if (!brief || !stops || stops.length < 3) return null;
  const home = rows[origin];
  const catalogue = stops.flatMap((stop, site) => stop.orders.map((order, tier) => ({
    stop, order, site, tier, id: site * 3 + tier, value: brief.value(order),
  })));
  function assess(ids) {
    if (!Array.isArray(ids) || ids.length > 3 || new Set(ids).size !== ids.length ||
        !ids.every(id => Number.isInteger(id) && catalogue[id])) return null;
    const pieces = ids.map(id => catalogue[id]);
    const distinct = key => new Set(pieces.map(item => item[key])).size === ids.length;
    const route = [home, ...pieces.map(item => item.stop.row), home];
    const legs = route.slice(1).map((row, i) => distance(route[i], row));
    const length = legs.reduce((sum, d) => sum + d, 0);
    const site = distinct('site'), tier = distinct('tier'), value = distinct('value');
    return { pieces, route, legs, length, site, tier, value, valid: site && tier && value };
  }
  function options(prefix) {
    const routes = [];
    function walk(ids) {
      const plan = assess(ids);
      if (!plan?.valid) return;
      if (ids.length === 3) {
        routes.push({ ids, length: plan.length });
        return;
      }
      for (const item of catalogue) {
        if (ids.includes(item.id)) continue;
        if (plan.pieces.some(p => p.tier === item.tier || p.site === item.site || p.value === item.value)) continue;
        walk([...ids, item.id]);
      }
    }
    walk(prefix);
    return routes.sort((a, b) => a.length - b.length);
  }
  const solutions = options([]);
  if (!solutions.length) return null;
  const best = solutions[0].length;
  function hint(ids) {
    const plan = assess(ids);
    if (!plan) return null;
    const next = solutions.find(row => ids.every((id, i) => row.ids[i] === id));
    if (!next) return { type: 'remove' };
    if (ids.length === 3) return { type: 'ready', length: next.length };
    return { type: 'choose', id: next.ids[ids.length], length: next.length };
  }
  function pack(ids, hasPiece) {
    const plan = assess(ids);
    if (!plan?.valid || ids.length !== 3) return null;
    const progress = plan.pieces.map(item => !!hasPiece(item.stop.index, item.tier));
    const completed = progress.every(Boolean);
    const shortest = plan.length === best;
    return { progress, completed, shortest, extra: plan.length - best };
  }
  return { home, stops, brief, catalogue, assess, best, hint, pack, routes: solutions.length };
}
