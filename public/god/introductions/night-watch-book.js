import { fingerprint } from './city-chain.js';
import { watchOffers } from './night-watch.js';

// Paired play is pass-and-play: lock the queues, then hand the device
// to the caller. The caller sees the allocations but not the planner's
// forecast. A sealed round cannot be edited before a response arrives.
export function watchBook(planner,paired) {
  if (typeof paired !== 'boolean') return null;
  const moves = [];
  let advised = 0, revision = 0, phase = 'plan', hint = false, hints = 0;
  let status, menu, offers, draft;
  function load() {
    status = planner.replay(moves,paired);
    menu = status.done ? [] : planner.choices(moves,paired);
    offers = watchOffers(menu);
    draft = offers[0]?.text;
    hint = false;
  }
  load();
  function answer(index) {
    moves.push([draft,index]);
    revision++;
    load();
    phase = 'receipt';
    return true;
  }
  function ready(token,expected) {
    return token === revision && phase === expected;
  }
  return {
    snapshot() {
      const savedPhase = phase === 'call' ? 'pass' : phase;
      const text = ['plan','pass'].includes(savedPhase) ? draft : null;
      return { paired,phase:savedPhase,moves:structuredClone(moves),advised,text };
    },
    view() {
      const common = { phase,paired,revision,stage:status.stage };
      if (phase === 'pass') return common;
      if (phase === 'call') return { ...common,text:draft,delay:status.delay };
      if (phase === 'plan') {
        const decision = menu.find(r => r.text === draft);
        return { ...common,available:status.available,hold:status.hold,delay:status.delay,
          hints,text:draft,offers:structuredClone(offers),
          hint:hint ? { text:menu[0].text,cap:menu[0].cap } : null,
          forecast:decision.outcomes.map(({hold,carry}) => ({hold,carry})) };
      }
      if (phase === 'receipt') {
        const last = status.history.at(-1);
        // In paired play the other detective still has future choices.
        // Do not expose their best response or a downstream allocation.
        return { ...common,hold:status.hold,done:status.done,incident:last.incident,
          text:last.card.text,delay:last.delay,paid:last.card.outcomes[last.incident].hold,
          carry:status.delay };
      }
      return { ...common,hints,record:structuredClone(status),moves:structuredClone(moves),
        target:planner.optimum().cap };
    },
    select(token,text) {
      if (!ready(token,'plan') || !menu.some(r => r.text === text)) return false;
      draft = text;
      revision++;
      return true;
    },
    advice(token) {
      if (!ready(token,'plan') || hint || paired) return false;
      advised |= 1<<moves.length;
      hint = true;
      hints++;
      revision++;
      return true;
    },
    lock(token) {
      if (!ready(token,'plan')) return false;
      if (!paired) return answer(menu.find(r => r.text === draft).worst);
      revision++;
      phase = 'pass';
      return true;
    },
    reveal(token) {
      if (!ready(token,'pass')) return false;
      phase = 'call';
      revision++;
      return true;
    },
    cover() {
      if (phase !== 'call') return false;
      phase = 'pass';
      revision++;
      return true;
    },
    respond(token,incident) {
      if (!ready(token,'call') || !Number.isInteger(incident) || incident < 0 || incident >= 3) return false;
      return answer(incident);
    },
    next(token) {
      if (!ready(token,'receipt')) return false;
      phase = status.done ? 'end' : 'plan';
      revision++;
      return true;
    },
  };
}

export function watchCode(trip,view) {
  if (view.phase !== 'end') return null;
  const body = ['WATCH1',trip.stamp,Number(view.paired),
    ...view.moves.map(([text,incident]) => text+':'+incident)].join('/');
  return body+'/'+fingerprint(body).toString(36);
}

// Validate against the selected route and service, never a route
// supplied by the importing party. Scores and the computer response
// are derived again. A record carries no earned awards or hint count.
export function reviewWatch(trip,planner,text) {
  if (typeof text !== 'string' || text.length > 96) return null;
  const code = text.trim(), parts = code.split('/');
  if (parts.length !== 7 || parts[0] !== 'WATCH1' || parts[1] !== String(trip.stamp) ||
      !['0','1'].includes(parts[2]) || parts[6] !== fingerprint(parts.slice(0,6).join('/')).toString(36)) return null;
  const paired = parts[2] === '1';
  const moves = [];
  for (const token of parts.slice(3,6)) {
    if (!/^[0-3.]{4,5}:[012]$/.test(token)) return null;
    moves.push([token.slice(0,-2),Number(token.at(-1))]);
  }
  const record = planner.replay(moves,paired);
  if (!record?.done) return null;
  return { paired,record,target:planner.optimum().cap };
}

// Restore by applying the same transitions as the buttons. Never trust
// an encoded stage number, remaining resource, score or computer move.
export function resumeWatch(planner,saved) {
  if (!saved || !Array.isArray(saved.moves) || saved.moves.length > 3 ||
      !Number.isInteger(saved.advised) || saved.advised < 0 || saved.advised > 7 ||
      (saved.paired && saved.advised) || !['plan','pass','receipt','end'].includes(saved.phase)) return null;
  const book = watchBook(planner,saved.paired);
  if (!book) return null;
  function draft(i,text) {
    if ((saved.advised & (1<<i)) && !book.advice(book.view().revision)) return false;
    return book.select(book.view().revision,text);
  }
  for (const [i,move] of saved.moves.entries()) {
    if (!Array.isArray(move) || move.length !== 2 || !draft(i,move[0]) ||
        !book.lock(book.view().revision)) return null;
    if (saved.paired && (!book.reveal(book.view().revision) ||
        !book.respond(book.view().revision,move[1]))) return null;
    if (book.view().incident !== move[1]) return null;
    if (i+1 !== saved.moves.length || saved.phase !== 'receipt') {
      if (!book.next(book.view().revision)) return null;
    }
  }
  if (['plan','pass'].includes(saved.phase)) {
    if (!draft(saved.moves.length,saved.text)) return null;
    if (saved.phase === 'pass' && (!saved.paired || !book.lock(book.view().revision))) return null;
  }
  const rebuilt = book.snapshot();
  if (rebuilt.phase !== saved.phase || rebuilt.advised !== saved.advised || rebuilt.text !== saved.text) return null;
  return book;
}
