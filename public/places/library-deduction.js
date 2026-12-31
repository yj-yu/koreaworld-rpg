// Three binary observations describe four possible outcomes. The third is
// the parity of the first two, so any two observations identify exactly one.
// Keep the assignment independent of translations and of the path taken.
export const profiles = [
  [0, 0, 0],
  [0, 1, 1],
  [1, 0, 1],
  [1, 1, 0],
];

export const rewardKey = chapter => 'mystery-' + chapter.id;

export function readCount(K, chapter) {
  const n = K.times(rewardKey(chapter));
  return Number.isSafeInteger(n) && n >= 0 ? n : 0;
}

export function newCase(chapter, count) {
  // Every four consecutive readings see all four outcomes. Vary the first
  // one too so "always the first button" does not solve a new anthology.
  const start = [...chapter.id].reduce((n, ch) => n + ch.charCodeAt(0), 0);
  return {
    chapter,
    target: (start + count % 4) % 4,
    notes: [],
    screen: 'cover',
    lead: null,
    pair: 0,
    rejected: null,
  };
}

export function traits(chapter, index) {
  return chapter.leads.map((lead, i) => lead.choices[profiles[index][i]]);
}

export function remaining(state) {
  return state.chapter.leads.map((_, i) => i).filter(i => !state.notes.includes(i));
}

export function conflicts(state, candidate) {
  return state.notes.filter(i => profiles[state.target][i] !== profiles[candidate][i]);
}

// state is local to this visit, never a save or a source of truth for XP.
// Keep an unanswered page intact on timeout. A rejected guess or inference
// must not erase a correct note, count as a solution or rotate the puzzle.
export function choose(state, i) {
  if (!Number.isInteger(i) || i < 0 || i > 2) return;
  const { screen, lead, notes, pair, target } = state;
  switch (screen) {
    case 'cover':
      if (i === 1) return 'shelf';
      if (i === 0) state.screen = 'search';
      break;
    case 'search': {
      const next = remaining(state)[i];
      if (next === undefined) return;
      state.lead = next;
      state.screen = 'puzzle';
      break;
    }
    case 'puzzle':
      if (i === 2) {
        state.screen = notes.length >= 2 ? 'desk' : 'search';
      } else if (i === profiles[target][lead]) {
        if (!notes.includes(lead)) notes.push(lead);
        state.screen = notes.length >= 2 ? 'desk' : 'search';
      } else {
        state.screen = 'hint';
      }
      break;
    case 'hint':
      if (i === 0) state.screen = 'puzzle';
      if (i === 1) state.screen = notes.length >= 2 ? 'desk' : 'search';
      break;
    case 'desk':
      if (i === 0) state.screen = 'pairs';
      if (i === 1 && notes.length === 2) {
        state.lead = remaining(state)[0];
        state.screen = 'puzzle';
      }
      break;
    case 'pairs':
      if (i === 2) state.screen = 'desk';
      else {
        state.pair = i;
        state.screen = 'verdict';
      }
      break;
    case 'verdict': {
      if (i === 2) {
        state.pair = 1 - pair;
        break;
      }
      const candidate = 2 * pair + i;
      if (candidate !== target) {
        state.rejected = candidate;
        state.screen = 'contradiction';
        break;
      }
      state.screen = 'ending';
      return 'solved';
    }
    case 'contradiction':
      if (i === 0) state.screen = 'pairs';
      if (i === 1) state.screen = 'desk';
      break;
    case 'ending':
      if (i === 0) return 'shelf';
      if (i === 1) return 'again';
  }
}
