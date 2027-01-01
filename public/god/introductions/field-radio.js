import { contactCode, replayContact, shortestContact } from './field-contact.js';

// A code contains only the public broadcasts. Each recipient reconstructs
// them in order. Private drafts, hints and local results never travel.
export function radioDesk(film) {
  let state = replayContact(film,[]);
  let draft = [0], done = false, mistake = null, attempts = 0;
  let recommendation = null, hints = 0, open = false, best = null;
  const optimum = shortestContact(film,state.pool).length;

  function apply(next) {
    state = next;
    draft = [0];
    mistake = null;
    recommendation = null;
    open = false;
  }

  function reveal() {
    if (done || !state.turn || open) return false;
    open = true;
    return true;
  }

  function cover() {
    open = false;
    recommendation = null;
  }

  function send(id) {
    if (!open || !state.turn) return false;
    const next = replayContact(film,[...state.ids,id]);
    if (!next) return false;
    apply(next);
    return true;
  }

  function advise() {
    if (!open || !state.turn) return null;
    if (recommendation === null) {
      recommendation = shortestContact(film,state.pool,state.turn.side)[0];
      hints++;
    }
    return recommendation;
  }

  function review(packet) {
    if (!packet || packet.film.index !== film.index || packet.film.stamp !== film.stamp ||
        !replayContact(film,packet.ids)) return 'other';
    const n = Math.min(packet.ids.length,state.ids.length);
    if (state.ids.slice(0,n).some((id,i) => packet.ids[i] !== id)) return 'fork';
    if (packet.ids.length < state.ids.length) return 'old';
    if (packet.ids.length === state.ids.length) return 'same';
    return 'extend';
  }

  function receive(packet) {
    if (review(packet) !== 'extend') return false;
    apply(replayContact(film,packet.ids));
    return true;
  }

  function place(n) {
    if (done || state.turn || draft.length >= film.level + 3 || !Number.isInteger(n) ||
        n <= 0 || n >= 6 || draft.includes(n)) return false;
    draft.push(n);
    mistake = null;
    return true;
  }

  function erase() {
    if (done || draft.length < 2) return false;
    draft.pop();
    mistake = null;
    return true;
  }

  function verify() {
    if (done || state.turn || mistake || draft.length !== film.level+3) return false;
    attempts++;
    const index = film.paths.findIndex(p => p.every((n,i) => draft[i] === n));
    for (const id of state.ids) {
      if (!film.cards[id].matches[index]) {
        mistake = { id };
        return false;
      }
    }
    done = true;
    if (!best || best.length > state.ids.length) best = state.ids.slice();
    return true;
  }

  function restart() {
    done = false;
    hints = attempts = 0;
    apply(replayContact(film,[]));
  }

  function view() {
    const side = state.turn?.side;
    const publicCards = state.history.map(row => ({ ...row, card:film.cards[row.id] }));
    const privateCards = open ? film.cards.filter(c => c.side === side && !state.ids.includes(c.id))
      .map(card => {
        const move = state.turn.options.find(o => o.id === card.id);
        return { card, count:move?.left.length ?? state.pool.length, useful:!!move };
      }) : [];
    return { side, publicCards, privateCards, recommendation, open, done, attempts, hints,
      remaining:state.pool.length, optimum, best:best?.length, draft:draft.slice(),
      mistake:mistake ? film.cards[mistake.id] : null, code:contactCode(film,state.ids) };
  }

  return { reveal, cover, send, advise, review, receive, place, erase, verify, restart, view };
}
