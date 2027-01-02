import { beatMoves, conduct, conductor, downbeat, reviewBeats } from './baton.js';
import { cueBooks } from './cue-books.js';
import { roster } from './ensemble.js';
import { bills, stageRevue } from './revues.js';
import { lookup } from './venues.js';

export function prepareConcert(state, call, cast) {
  const token = [call.id, ...cast].join('.');
  const event = stageRevue(state, token);
  if (event.error) return event;
  const show = conductor(state, roster(state).members, call, cast, cueBooks[call.id]);
  return { show, token, event };
}

function encodeMove(move) {
  return String(move.lead) + (move.helper < 0 ? 'x' : move.helper) + move.style;
}
function parseMove(text) {
  if (!/^[0-3][x0-3][012]$/.test(text)) return null;
  return { lead: Number(text[0]), helper: text[1] === 'x' ? -1 : Number(text[1]), style: Number(text[2]) };
}
export function notation(session) {
  return session.history.map(encodeMove).join('');
}

export function rehearsal(show, tape = '') {
  if (typeof tape !== 'string' || tape.length % 3 || tape.length > show.notes.length * 3) return null;
  const beats = [downbeat(show)];
  let index = 0;
  function play(move) {
    const after = conduct(show, beats[index], move);
    if (!after) return false;
    beats.splice(++index, beats.length, after);
    return true;
  }
  function seek(target) {
    if (!Number.isInteger(target) || !beats[target]) return false;
    index = target;
    return true;
  }
  for (let i = 0; i < tape.length; i += 3) {
    const move = parseMove(tape.slice(i, i + 3));
    if (!move || !play(move)) return null;
  }
  return {
    play, seek, show,
    get current() { return beats[index]; },
    get index() { return index; },
    get length() { return beats.length; },
    get tape() { return notation(beats[index]); },
    get report() { return reviewBeats(show, beats[index]); },
  };
}

// At most four actors and three techniques. Consider one future cue
// when suggesting a move, including the effects of reserved energy,
// the previous lead, and a cheer earned at a streak of three.
function priorities(result, strategy) {
  const rest = result.energy.reduce((n, value) => n + value, 0);
  if (strategy === 'reserve') return 10 * Number(result.hit) + rest + result.points * .2;
  if (strategy === 'exact') return 100 * Number(result.perfect) + result.points;
  return result.points + result.cheers * .5 + rest * .03;
}
export function batonOptions(show, session, strategy = 'chain') {
  const candidates = beatMoves(show, session);
  for (const item of candidates) {
    const after = conduct(show, session, item.move);
    const next = beatMoves(show, after);
    const best = next.reduce((a, b) => !a || priorities(a.result, strategy) < priorities(b.result, strategy) ? b : a, null);
    item.follow = best?.move;
    item.rating = priorities(item.result, strategy) + (best ? priorities(best.result, strategy) * .85 : 0);
  }
  return candidates.sort((a, b) => b.rating - a.rating);
}

export function performanceEntry(state, text) {
  if (typeof text !== 'string' || text.length > 96) return null;
  const [token, tape, extra] = text.split('~');
  if (extra !== undefined || !tape) return null;
  const [id, ...cast] = token.split('.');
  const call = bills.get(id);
  if (!call) return null;
  const prepared = prepareConcert(state, call, cast);
  if (prepared.error) return null;
  const run = rehearsal(prepared.show, tape);
  if (!run?.report.complete || run.tape !== tape) return null;
  return { ...prepared, run };
}

export function concert(state, text) {
  const result = performanceEntry(state, text);
  if (!result) return { error: 'unfinished' };
  const { event, run } = result;
  const { stars, points, hits, perfect, total, extra } = run.report;
  const penalty = total - hits;
  const guests = Math.min(lookup.get(state.at).seats, Math.max(2, event.guests + extra - penalty * 3));
  return {
    ...event,
    crew: { ...event.crew, stars, concert: { points, hits, total, perfect } },
    guests, income: event.income + guests - event.guests,
    show: { ...event.show, guests, stars },
    fame: event.fame ? stars : 0,
  };
}

export function concertHistory(state) {
  return state.log.filter(entry => entry.crew?.concert).map(entry => ({
    ...entry.crew.concert, at: entry.from, day: entry.day,
    id: entry.crew.id, cast: entry.crew.cast, stars: entry.crew.stars,
  }));
}
