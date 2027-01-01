import { grounds, site } from './sites.js';
import { expedition, restore, summary } from './field.js';

const key = 'moonware.excavation.v1';

function get(storage) {
  try {
    const text = storage?.getItem(key);
    if (text && text.length < 12000) return JSON.parse(text);
  } catch { /* A missing or damaged file does not prevent play. */ }
  return null;
}

function better(next, prior) {
  if (!prior) return true;
  const a = summary(next.state), b = summary(prior.state);
  return a.stars > b.stars ||
    (a.stars === b.stars && (a.spent < b.spent || (a.spent === b.spent && a.empty < b.empty)));
}

export function archive(storage) {
  const initial = get(storage);
  const best = grounds.map((_, i) => {
    const record = restore(initial?.best?.[i]);
    if (!record?.state.finished) return null;
    const { index, variant } = record.state.place;
    return index === i && !variant ? record : null;
  });
  let game = restore(initial?.active) ?? expedition(site(0));
  let saved = true;
  function persist() {
    const { index, variant } = game.state.place;
    if (!variant && game.state.finished && better(game, best[index])) {
      best[index] = restore(game.code);
    }
    saved = false;
    if (!storage) return;
    try {
      storage.setItem(key, JSON.stringify({ active: game.code, best: best.map(row => row?.code ?? null) }));
      saved = true;
    } catch { /* Players can copy a portable log instead. */ }
  }
  function change(next) {
    if (!next) return false;
    game = next;
    persist();
    return true;
  }
  return {
    get game() { return game; },
    get saved() { return saved; },
    get records() { return best.map(record => record ? summary(record.state) : null); },
    get stars() { return best.reduce((sum, record) => sum + (record ? summary(record.state).stars : 0), 0); },
    start(index, variant) {
      const place = site(index, variant);
      return place && change(expedition(place));
    },
    load(code) { return change(restore(code)); },
    recall(index) { return !!best[index] && change(restore(best[index].code)); },
    code(index) { return best[index]?.code ?? null; },
    persist,
  };
}
