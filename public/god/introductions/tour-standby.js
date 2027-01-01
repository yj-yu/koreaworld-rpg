import { bounds, ticket } from './tour-coach.js';
import { coverage, journeys, shortlist } from './tour-cover.js';

export function planner(db, game) {
  const { job } = game;
  const original = game.picks;
  const fixed = job.crew.map(() => false);
  const required = job.crew.map(() => 0);
  let cushion = game.delay, priority = 'full', table, index = 0;
  function reset() {
    table = null;
    index = 0;
  }
  function view() {
    if (!table) table = coverage(db, job, {
      cushion, required, pins: original.map((ids, i) => fixed[i] ? ids : null),
    });
    const ranking = shortlist(table, job.budget, priority);
    const selected = ranking.affordable[index] || null;
    const impossible = table.lists.flatMap((offers, i) =>
      offers.some(c => (c.mask & required[i]) === required[i]) ? [] : [i]);
    return { ...ranking, index, selected, impossible };
  }
  function commit() {
    const { selected } = view();
    if (!selected) return false;
    const picks = selected.members.map(m => m.pass.ids);
    game.install(picks);
    game.protect(cushion);
    return true;
  }
  return {
    view, commit,
    get priority() { return priority; },
    get cushion() { return cushion; },
    get required() { return required.slice(); },
    get fixed() { return fixed.slice(); },
    get original() { return original.map(Boolean); },
    toggle(i) {
      if (!Number.isInteger(i) || !original[i]) return;
      fixed[i] = !fixed[i];
      reset();
    },
    holdAll(on) {
      original.forEach((p, i) => { fixed[i] = !!(p && on); });
      reset();
    },
    require(i, mask) {
      if (!Number.isInteger(i) || !job.crew[i] || ![0, 1, 2, 3].includes(mask)) return;
      required[i] = mask;
      reset();
    },
    protect(minutes) {
      if (!Number.isInteger(minutes) || minutes < 0 || minutes > 360) return;
      cushion = minutes;
      reset();
    },
    prefer(key) {
      if (!['out', 'back', 'full'].includes(key)) return;
      priority = key;
      index = 0;
    },
    choose(i) {
      if (Number.isInteger(i) && view().affordable[i]) index = i;
    },
    clear() {
      required.fill(0);
      fixed.fill(false);
      cushion = 0;
      reset();
    },
  };
}

// Each question concerns a single rider's envelope. Other passengers
// with the same cancelled service are accounted for in the group preview.
export function challenges(team) {
  const cards = [];
  for (const member of team.members) for (const side of ['go', 'ret']) {
    const dir = member[side];
    if (!dir.covered) continue;
    for (const [index, leg] of dir.route.legs.entries()) {
      cards.push({ member, side, index, leg, dir });
    }
  }
  return cards.sort((a, b) => a.leg.depart - b.leg.depart || a.member.pass.i - b.member.pass.i);
}

export function checkSwap(db, job, card, cushion, ids) {
  const { member, dir, index, side, leg } = card;
  const { pass } = member;
  if (!Array.isArray(ids) || ids.length > 2 || !ids.length) return 'route';
  if (index && ids[0] !== dir.route.ids[0]) return 'prefix';
  const replacement = db.byId.get(ids[index]);
  if (!replacement || replacement.from !== leg.from) return 'route';
  if (replacement.depart <= leg.depart) return 'gone';
  const revised = pass.ids.slice();
  revised[side === 'go' ? 1 : 2] = ids;
  const trip = ticket(db, job, pass.i, revised);
  if (!trip) return 'deadline';
  if (trip.margin < cushion) return 'slack';
  if (trip[side].cost > dir.need) return 'price';
  return 'ok';
}

export function choices(db, job, card, cushion) {
  const { leg, dir, side, index, member } = card;
  const { i, role } = member.pass;
  const { open, check, leave, close } = bounds(job, i, role);
  const home = job.crew[i].home;
  const routes = side === 'go' ? journeys(db, home, job.venue, open, check) :
    journeys(db, job.venue, home, leave, close);
  const rows = routes.filter(r => r.ids[index] && (!index || r.ids[0] === dir.route.ids[0]) &&
    r.ids[index] !== leg.id).map(route => ({ route, reason: checkSwap(db, job, card, cushion, route.ids) }));
  // Show the most tempting misses near the cutoff, then fill with
  // additional valid alternatives. No answer depends on a hidden grade.
  const near = r => Math.abs(r.route.legs[index].depart - leg.depart);
  rows.sort((a, b) => near(a) - near(b) || a.route.cost - b.route.cost);
  const picked = [];
  for (const key of ['ok', 'gone', 'price', 'slack']) {
    const candidate = rows.find(r => r.reason === key);
    if (candidate) picked.push(candidate);
  }
  const suggested = dir.alternate[index];
  const best = rows.find(r => r.route.ids.length === suggested.ids.length &&
    r.route.ids.every((v, k) => v === suggested.ids[k]));
  if (best && !picked.includes(best)) picked.push(best);
  for (const item of rows) {
    if (picked.length >= 5) break;
    if (!picked.includes(item)) picked.push(item);
  }
  return picked.sort((a, b) => a.route.legs[index].depart - b.route.legs[index].depart || a.route.cost - b.route.cost);
}

export function rehearsal(db, job, team, cushion) {
  const cards = challenges(team);
  const results = [];
  let failed = new Set();
  let row = null;
  function current() {
    if (results.length === cards.length) return null;
    const card = cards[results.length];
    if (!row) row = choices(db, job, card, cushion);
    return { card, options: row.map(r => r.route), rejected: new Set(failed) };
  }
  function pick(i) {
    const step = current();
    if (!step || !Number.isInteger(i) || !step.options[i] || failed.has(i)) return null;
    const reason = row[i].reason;
    if (reason === 'ok') {
      results.push({ card: step.card, route: row[i].route, mistakes: failed.size });
      failed = new Set();
      row = null;
    } else failed.add(i);
    return reason;
  }
  return {
    current, pick,
    get total() { return cards.length; },
    get results() { return results.slice(); },
    get firstTry() { return results.filter(r => !r.mistakes).length; },
  };
}
