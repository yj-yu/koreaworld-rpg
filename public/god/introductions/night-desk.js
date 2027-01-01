import { fingerprint } from './city-chain.js';
import { nightTrip } from './night-network.js';
import { nightPlanner, replayNight, nightDispatch, roster } from './night-plan.js';

// Keep the draft separate from dispatched orders. Appending after
// a rewind discards obsolete downstream decisions, while a preview,
// a hint or a cancelled revision leaves redo intact.
export function nightDesk(trip,initial = [],resume = null) {
  if (!replayNight(trip,initial)) return null;
  const planner = nightPlanner(trip);
  let orders = initial.slice(), cursor = orders.length, revision = 0;
  let candidate, hints = 0, advice = null;
  let progress;
  function refresh() {
    const path = orders.slice(0,cursor);
    progress = planner.inspect(path);
    candidate = progress.choices[0] ?? null;
    advice = null;
    revision++;
  }
  if (resume != null) {
    if (!Number.isInteger(resume.cursor) || resume.cursor < 0 || resume.cursor > orders.length ||
        !Number.isSafeInteger(resume.hints) || resume.hints < 0 || typeof resume.advice !== 'boolean' ||
        (resume.advice && !resume.hints)) return null;
    cursor = resume.cursor;
    hints = resume.hints;
  }
  refresh();
  if (resume != null) {
    if (progress.state.done) {
      if (resume.text !== null || resume.advice) return null;
    } else {
      const row = nightDispatch(trip.boards[cursor],progress.state.delay,resume.text);
      if (!row || (row.help && !progress.state.available)) return null;
      candidate = row;
      if (resume.advice) advice = { text:progress.best.legs[cursor].text,hold:progress.best.hold };
    }
  }
  function propose(token,text) {
    if (token !== revision || progress.state.done) return false;
    const row = nightDispatch(trip.boards[cursor],progress.state.delay,text);
    if (!row || (!progress.state.available && row.help)) return false;
    candidate = row;
    revision++;
    return true;
  }
  function seek(token,index) {
    if (token !== revision || !Number.isInteger(index) || index < 0 ||
        index > orders.length || index === cursor) return false;
    cursor = index;
    refresh();
    return true;
  }
  function commit(token) {
    if (token !== revision || !candidate) return false;
    orders.splice(cursor,orders.length-cursor,candidate.text);
    cursor++;
    refresh();
    return true;
  }
  function hint(token) {
    if (token !== revision || progress.state.done || advice) return false;
    const best = progress.best;
    advice = { text:best.legs[cursor].text,hold:best.hold };
    hints++;
    revision++;
    return true;
  }
  return {
    propose,seek,commit,hint,
    snapshot() {
      return { orders:orders.slice(),cursor,hints,advice:!!advice,text:candidate?.text ?? null };
    },
    view() {
      const path = orders.slice(0,cursor);
      return structuredClone({
        path,cursor,revision,hints,redo:orders.length-cursor,
        advice:advice && {...advice},state:progress.state,
        choices:progress.choices.slice(),candidate,
        review:progress.state.done ? planner.review(path) : null,
      });
    },
  };
}

export function editRoster(text,id,g,pos,available) {
  const current = roster(text);
  if (!current || (!available && current.help) || !Number.isInteger(id) || id < 0 || id > 3 ||
      ![0,1,2].includes(g) || !Number.isInteger(pos) || pos < 0) return null;
  const next = current.groups.map(q => q.filter(n => n !== id));
  if (g === 2) {
    if (!available || id !== 1 || pos !== 0) return null;
  } else {
    if (pos > next[g].length) return null;
    next[g].splice(pos,0,id);
  }
  const updated = next.map(q => q.join('')).join('.');
  return updated === text ? null : updated;
}

export function nightCode(trip,orders) {
  const state = replayNight(trip,orders);
  if (!state?.done) return null;
  const body = ['NIGHT1',trip.route.stamp,trip.variant,trip.stamp,...orders].join('/');
  return body+'/'+fingerprint(body).toString(36);
}

export function readNight(graph,routes,text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const code = text.trim(), parts = code.split('/');
  if (parts.length !== 8 || parts[0] !== 'NIGHT1' ||
      fingerprint(parts.slice(0,7).join('/')).toString(36) !== parts[7]) return null;
  const matches = routes.filter(r => String(r.stamp) === parts[1]);
  if (matches.length !== 1) return null;
  const trip = nightTrip(graph,matches[0],Number(parts[2]));
  if (!trip || String(trip.stamp) !== parts[3]) return null;
  const orders = parts.slice(4,7);
  if (nightCode(trip,orders) !== code) return null;
  return { trip,orders,state:replayNight(trip,orders) };
}
