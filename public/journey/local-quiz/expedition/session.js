// The trip stays independent of the wallet and city rewards. Review is
// practice only, even when it ends with every mistake corrected.
export function startSession(stops, saved = null) {
  if (!stops.length) throw Error('Empty expedition');
  const items = [];
  for (const [stopIndex, stop] of stops.entries()) {
    for (const [step, card] of stop.cards.entries()) {
      items.push({stop, stopIndex, step, card});
    }
  }
  const responses = [];
  let pending = false;
  let phase = 'trip';
  let order = items.map((_, i) => i);
  let cursor = 0;
  let reviewAnswers = [];

  function current() {
    const i = order[cursor];
    if (i == null) return null;
    const selected = phase === 'trip' ? responses[i] : reviewAnswers[cursor];
    return {...items[i], selected, index: cursor, total: order.length, phase};
  }

  function answer(option) {
    const item = current();
    if (!item || pending || !Number.isInteger(option) || option < 0 || option >= item.card.options.length) return false;
    if (phase === 'trip') responses.push(option);
    else reviewAnswers.push(option);
    pending = true;
    return true;
  }

  function advance() {
    if (!pending) return false;
    pending = false;
    cursor++;
    return true;
  }

  function review() {
    if (current()) return false;
    const results = phase === 'trip' ? responses : reviewAnswers;
    const missed = order.filter((i, offset) => items[i].card.answer !== results[offset]);
    if (!missed.length) return false;
    order = missed;
    cursor = 0;
    phase = 'review';
    reviewAnswers = [];
    return true;
  }

  function summary() {
    const visits = stops.map(stop => ({stop, correct: 0, answered: 0}));
    let correct = 0;
    for (const [i, value] of responses.entries()) {
      const {stopIndex, card} = items[i];
      visits[stopIndex].answered++;
      if (value === card.answer) {
        correct++;
        visits[stopIndex].correct++;
      }
    }
    const latest = phase === 'trip' ? responses : reviewAnswers;
    const missed = latest.filter((value, offset) => items[order[offset]].card.answer !== value).length;
    return {correct, total: items.length, answered: responses.length, missed, visits, phase};
  }

  function snapshot() {
    return {
      keys: stops.map(s => s.key),
      sizes: stops.map(s => s.cards.length),
      answers: responses.slice(),
      pending: phase === 'trip' && pending,
    };
  }

  if (saved) {
    if (saved.keys.length !== stops.length ||
        stops.some((s, i) => s.key !== saved.keys[i] || s.cards.length !== saved.sizes[i]) ||
        saved.answers.length > items.length || (saved.pending && !saved.answers.length))
      throw Error('Changed itinerary');
    for (const [i, option] of saved.answers.entries()) {
      if (!answer(option)) throw Error('Invalid answer');
      if (i + 1 < saved.answers.length || !saved.pending) advance();
    }
  }
  return {current, answer, advance, summary, review, snapshot};
}
