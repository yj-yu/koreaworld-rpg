// The two elevations are published design figures, never a live gauge. Only the
// rain and the walk belong to the simulation. No changes to gates or water.
import { visitor } from '../lib/visitor.js';
import { rainOf } from './rules.js';

const gap = w => Math.round((w.full - w.limit) * 100) / 100;
// Only boards with both published levels and a crest fallback. Keep this
// itinerary separate from the allocation game and stable across data updates.
const route = new Set(['chungju', 'hoengseong', 'hwacheon', 'uiam', 'goesan']);
export function walkSites(dams) {
  return dams.filter(w => route.has(w.id) && !w.body && Number.isFinite(w.full) && Number.isFinite(w.limit) && gap(w) > 0);
}

const distance = rain => rain === 1 ? 6 : rain ? 9 : 12;
const weather = (K, rain) => rain === 1 ? K.L('폭우') : rain ? K.L('비') : '0';
const journal = () => globalThis.__god?.s?.visit?.damWalks;

// Suggest a contrasting pair of elevations. Any unvisited board can count,
// including when terrain prevents a board from being placed at the suggestion.
function nextStop(sites, notes, rain) {
  const remaining = sites.filter(w => !notes[w.id]?.done);
  remaining.sort((a, b) => rain ? gap(b) - gap(a) : gap(a) - gap(b));
  return remaining[0];
}

export function fieldWalk(K, work, sites) {
  const { id } = work;
  const rain = () => rainOf(K.G().weather?.mode);
  let previous, pending;

  function save(note) {
    const state = globalThis.__god.s;
    state.visit ||= {};
    (state.visit.damWalks ||= {})[id] = note;
    K.save();
  }

  function directions(note) {
    return note.back ? K.L('안내판 읽기') : `${K.L('걷기')} ${Math.ceil(distance(note.rain) - note.walked)} m ↩ ${K.L('안내판')}`;
  }

  // Called on the existing half-second landscape check. Require a continuous
  // walk near the board. Count detours, but discard jumps and rides.
  function step(d) {
    const note = journal()?.[id];
    if (!note || note.done || note.back || !K.onFoot() || K.G().st.bike || d > 24) {
      previous = null;
      return;
    }
    const { x, z } = K.G().st.pos;
    const stride = previous && Math.hypot(x - previous.x, z - previous.z);
    if (!previous || !previous.here() || stride > 6) {
      previous = { x, z, walked: note.walked, here: visitor(K) };
      return;
    }
    previous.x = x;
    previous.z = z;
    previous.walked += stride;
    const goal = distance(note.rain);
    if (previous.walked < goal) {
      // Checkpoints at thirds avoid writing the whole save on each step.
      if (Math.floor(3 * previous.walked / goal) > Math.floor(3 * note.walked / goal)) {
        save({ ...note, walked: previous.walked });
      }
      return;
    }
    save({ ...note, walked: goal, back: true, second: rain() });
    K.say(`${K.L(work.name)} ↩ ${K.L('안내판 읽기')}`);
  }

  function summary(note) {
    const notes = journal();
    const count = sites.filter(w => notes[w.id]?.done).length;
    const next = nextStop(sites, notes, note.second);
    const route = next ? `${K.L('다음')} ${K.L(next.name)} (${gap(next)} m)` : K.L('일정 완료');
    const sky = `${weather(K, note.rain)} → ${weather(K, note.second)}`;
    return `${K.L('강수')} (${K.L('모형')}) ${sky} / ${K.L('차이')} ${gap(work)} m / ${count}/${sites.length} ${route}`;
  }

  function readLimit(fact) {
    let note = journal()?.[id];
    if (!note && globalThis.__god?.s) {
      note = { rain: rain(), walked: 0 };
      save(note);
      const { x, z } = K.G().st.pos;
      previous = { x, z, walked: 0, here: visitor(K) };
    }
    if (!note) return fact;
    if (note.done) return `${fact} / ${summary(note)}`;
    return `${fact} / ${K.L('차이')} ${gap(work)} m / ${directions(note)}`;
  }

  // K.reward does not report failure. Keep the return leg open until the
  // quest manager accepts the XP. A stale visit cannot collect for a new one.
  async function collect(note) {
    const current = visitor(K);
    const quests = await K.G().ensureQuests?.().catch(() => null);
    if (!current() || journal()?.[id] !== note) return;
    const count = sites.filter(w => journal()[w.id]?.done).length + 1;
    const xp = count === sites.length ? 25 : count === 3 ? 15 : 5;
    if (!quests?.addXp?.(xp)) return K.say(K.L('다시 시도'));
    const result = { ...note, done: true };
    save(result);
    K.say(summary(result));
    globalThis.__koopSfx?.cue?.('reward', .4);
  }

  function finish() {
    const note = journal()?.[id];
    if (!note?.back || note.done) return false;
    pending ||= collect(note).finally(() => { pending = null; });
    return pending;
  }

  function readFull(fact) {
    const sky = weather(K, rain());
    return `${fact} / ${K.L('지금')} ${K.L('강수')} (${K.L('모형')}) ${sky}`;
  }

  return { step, readFull, readLimit, finish };
}
