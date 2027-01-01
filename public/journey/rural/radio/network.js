// Each regional producer has three features in the running order. One
// listener from each edition calls back. Which story did they hear?
export function calls(editions) {
  if (editions.length !== 4) return [];
  return editions.map(({ desk, order, date }, i) => {
    const previous = editions[(i + 3) % 4];
    const source = order[(date + previous.desk + i) % order.length];
    // Choices are in alphabetical ID order, independent of the selection.
    return { desk, source, choices: order.slice().sort() };
  });
}

export function result(state) {
  const show = state.show;
  if (!show || show.round !== 4) return null;
  const firstTakes = Object.values(state.stories).filter(row => !row.mistakes).length;
  if (!show.retries && firstTakes === 24) return 'scoop';
  if (show.retries) return 'reunion';
  return 'corrections';
}

export function broadcastSummary(state) {
  const stories = Object.values(state?.stories || {});
  const show = state?.show || { round: 0, retries: 0 };
  return {
    published: stories.filter(row => row?.date != null).length,
    corrections: stories.filter(row => row?.mistakes > 0).length,
    editions: state?.editions?.length || 0,
    calls: show.round,
    retries: show.retries,
    ending: result(state),
  };
}

export function validShow(show, count) {
  if (show === undefined) return true;
  return count === 4 && show !== null && typeof show === 'object' && !Array.isArray(show) &&
    Object.keys(show).length === 2 && Number.isInteger(show.round) && show.round >= 0 &&
    show.round <= 4 && Number.isInteger(show.retries) && show.retries >= 0 && show.retries <= 99 &&
    (show.retries > 0 || show.round > 0);
}

export function connect(state, cmd) {
  const programme = calls(state.editions);
  const { round, retries } = state.show || { round: 0, retries: 0 };
  const call = programme[round];
  if (!call || cmd.round !== round || !call.choices.includes(cmd.id)) return { error: 'stale' };
  const found = call.source === cmd.id;
  const show = found ? { round: round + 1, retries } : { round, retries: Math.min(99, retries + 1) };
  return { state: { ...state, rev: state.rev + 1, show },
    event: !found ? 'retry' : show.round === 4 ? 'finale' : 'connected' };
}
