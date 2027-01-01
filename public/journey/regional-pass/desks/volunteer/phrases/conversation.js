// Corrected copies never earn duplicate points. Keep the first draft for
// feedback, separate from the message that actually reaches the listener.
export function begin(script, variation) {
  return {
    script,
    variation,
    stage: 'interview',
    asked: [],
    draft: [],
    repairs: [],
    reviewed: false,
    missedCheck: false,
    mismatch: null,
  };
}

export function breakdown(state) {
  const questions = state.asked.length;
  const ask = state.asked.includes(0) ? [0, 5, 2, 0][questions] : 0;
  const field = state.draft.filter(i => i === 0).length * 6;
  const check = state.stage === 'done' && !state.missedCheck
    ? 8 - (state.reviewed ? 2 : 0)
    : 0;
  return { ask, field, check, total: ask + field + check };
}

function checkMessage(state) {
  // A listener can repeat a mistake from the first draft. On a perfect
  // draft, vary whether either field has been misunderstood.
  const errors = state.draft.flatMap((choice, i) => choice === 1 ? [i] : []);
  state.mismatch = errors.length ? errors[state.variation % errors.length] : (state.variation % 3) - 1;
  state.stage = 'check';
}

export function advance(state, choice) {
  if (!Number.isInteger(choice) || choice < 0 || choice > 2) return;
  switch (state.stage) {
    case 'interview':
      if (state.asked.includes(choice)) return;
      state.asked.push(choice);
      if (choice === 0) state.stage = 'write';
      break;
    case 'write':
      if (choice > 1) return;
      state.draft.push(choice);
      if (state.draft.length === 2) {
        if (state.draft.includes(1)) state.stage = 'repair';
        else checkMessage(state);
      }
      break;
    case 'repair':
      if (choice > 1 || state.repairs.includes(choice)) return;
      if (state.draft[choice] !== 1) {
        state.stage = 'explain';
        break;
      }
      state.repairs.push(choice);
      state.stage = 'rewrite';
      break;
    case 'explain':
      if (choice === 0) state.stage = 'repair';
      break;
    case 'rewrite':
      if (choice !== 0) return;
      if (state.draft.some((x, i) => x && !state.repairs.includes(i))) state.stage = 'repair';
      else checkMessage(state);
      break;
    case 'check':
      if (choice === state.mismatch + 1) state.stage = 'done';
      else {
        state.missedCheck = true;
        state.stage = 'rehearse';
      }
      break;
    case 'rehearse':
      if (choice === 0) state.stage = 'check';
      break;
  }
}

export function written(state, i) {
  const value = state.repairs.includes(i) ? 0 : state.draft[i];
  return state.script.fields[i].options[value];
}

export function heard(state, i) {
  return state.script.fields[i].readback[state.mismatch === i ? 1 : 0];
}

// Identical ordering in both locales without touching simulation randomness.
export function order(state, count, offset) {
  const start = (state.variation + offset) % count;
  return Array.from({ length: count }, (_, i) => (start + i) % count);
}
