// Desk time belongs to the exercise. Neither the clock nor the city news
// feed is written. A late correction is always possible, even with no stamps.
export const editionKey = story => 'editor-' + story.id;

export function assignment(story, stamps, run) {
  const seed = [...story.id].reduce((n, c) => n + c.charCodeAt(0), run % 6);
  const prepared = stamps.has(story.booth);
  return {
    story, prepared, seed,
    minutes: prepared ? 20 : 15,
    screen: 'tip',
    contact: null,
    quote: null,
    filed: [],
    calls: 0,
    retries: 0,
    extensions: 0,
    withdrawals: 0,
    mistakes: [],
    cursor: 0,
  };
}

export function contacts(state) {
  const entries = state.story.contacts;
  const order = entries.map((_, i) => (state.seed + i) % entries.length);
  return order.filter(i => !state.filed.includes(i));
}

export function evidence(state) {
  return state.filed.filter(i => state.story.contacts[i].origin !== 'tip');
}

export function verified(state) {
  const origins = evidence(state).map(i => state.story.contacts[i].origin);
  return new Set(origins).size >= 2;
}

export function category(state) {
  if (state.quote === 1) return 2;
  return state.story.contacts[state.contact].origin === 'tip' ? 1 : 0;
}

export function questionOrder(state) {
  const first = (state.seed + state.contact + state.calls) % 2;
  return [first, 1 - first];
}

export function titleOrder(state) {
  return state.story.headlines.map((_, i) => (state.seed + state.calls + i) % 3);
}

function desk(state) {
  state.screen = verified(state) || !state.minutes ? 'meeting' : 'contacts';
}

function extend(state) {
  state.minutes += 10;
  state.extensions++;
  desk(state);
}

export function edit(state, answer) {
  if (!Number.isInteger(answer) || answer < 0 || answer > 2) return;
  switch (state.screen) {
    case 'tip':
      if (answer === 1) return 'browse';
      if (answer === 0) state.screen = 'rules';
      break;
    case 'rules':
      if (answer === 0) desk(state);
      break;
    case 'contacts': {
      const i = contacts(state)[answer];
      if (i === undefined) return;
      state.contact = i;
      state.screen = 'question';
      break;
    }
    case 'question':
      if (answer === 2) desk(state);
      else {
        state.quote = questionOrder(state)[answer];
        state.calls++;
        state.minutes -= 5;
        state.screen = 'classify';
      }
      break;
    case 'classify':
      if (answer !== category(state)) {
        state.retries++;
        state.screen = 'retry';
      } else {
        if (answer !== 2) state.filed.push(state.contact);
        state.screen = 'filed';
      }
      break;
    case 'retry':
      if (answer === 0) state.screen = 'classify';
      break;
    case 'filed':
      if (answer === 0) desk(state);
      if (answer === 1) {
        state.cursor = 0;
        state.screen = 'notes';
      }
      break;
    case 'notes':
      if (answer === 0) desk(state);
      if (answer === 1 && state.cursor + 1 < evidence(state).length) state.cursor++;
      break;
    case 'meeting':
      if (answer === 0) {
        if (verified(state)) state.screen = 'headline';
        else extend(state);
      }
      if (answer === 1) {
        if (!verified(state)) state.screen = 'headline';
        else {
          state.cursor = 0;
          state.screen = 'notes';
        }
      }
      break;
    case 'headline': {
      const i = titleOrder(state)[answer];
      if (!verified(state)) {
        state.flash = i;
        state.screen = 'withdraw';
      } else if (i !== 0) {
        state.mistakes.push(i);
        state.screen = 'challenge';
      } else if (state.mistakes.length || state.withdrawals) {
        state.screen = 'reason';
      } else {
        state.screen = 'report';
        return 'publish';
      }
      break;
    }
    case 'withdraw':
      if (answer === 0) {
        state.withdrawals++;
        extend(state);
      }
      break;
    case 'challenge':
      if (answer === 0) state.screen = 'headline';
      if (answer === 1) {
        state.cursor = 0;
        state.screen = 'notes';
      }
      break;
    case 'reason':
      if (answer === 0) {
        state.screen = 'report';
        return 'publish';
      }
      break;
    case 'report':
      if (answer === 0) state.screen = 'outcome';
      break;
    case 'outcome':
      if (answer === 0) return 'browse';
      if (answer === 1) {
        state.cursor = 0;
        state.screen = 'archive';
      }
      break;
    case 'archive':
      if (answer === 0) state.screen = 'outcome';
      if (answer === 1 && state.cursor + 1 < evidence(state).length) state.cursor++;
  }
}
