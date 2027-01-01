import { archive, check } from '../journal/archive.js';
import { commissions } from '../commissions.js';
import { showPlan, themes } from './selection.js';
import { layout, session } from '../sightlines/plan.js';

const capacity = 24;
const tag = (theme, keys) => theme + '/' + keys.join('/');
const mode = id => Number.isInteger(id) && id >= 0 && id < 3;
const validTheme = id => Number.isInteger(id) && !!themes[id];

export function exhibitionBook(items, storage) {
  // Catalogue order is stable even if the player moves to another museum.
  const anchor = items[0].row;
  const index = new Map(items.map(p => [p.key, p]));
  const rules = new Map();
  function read(theme, keys, requireFull) {
    check(validTheme(theme) && Array.isArray(keys) && keys.length <= 9);
    check(new Set(keys).size === keys.length);
    if (!keys.length && !requireFull) return [];
    if (!rules.has(theme)) rules.set(theme, showPlan(items, theme, () => false));
    const rule = rules.get(theme);
    check(keys.length <= rule.par);
    const pieces = keys.map(key => rule.pieces.find(p => p.key === key));
    check(pieces.every(Boolean));
    if (requireFull) check(rule.inspect(pieces).complete);
    return keys.map(key => index.get(key));
  }
  const codec = {
    fresh: () => ({ theme: 0, lines: themes.map(() => []), rounds: [] }),
    fits: data => data.rounds.length <= capacity,
    encode(data) {
      return {
        theme: data.theme,
        lines: data.lines.map(line => line.map(p => p.key)),
        rounds: data.rounds.map(r => [r.theme, r.keys, r.level, r.rotation, r.game.save()]),
      };
    },
    decode(_, value) {
      check(validTheme(value?.theme) && Array.isArray(value.lines) && value.lines.length === themes.length);
      check(Array.isArray(value.rounds) && value.rounds.length <= capacity);
      const lines = value.lines.map((keys, i) => read(i, keys, false));
      const seen = new Set();
      const rounds = value.rounds.map(fields => {
        check(Array.isArray(fields) && fields.length === 5);
        const [theme, keys, level, rotation, saved] = fields;
        check(mode(level) && Number.isInteger(rotation) && rotation >= 0 && rotation < 4);
        read(theme, keys, true);
        const key = tag(theme, keys);
        check(!seen.has(key + ':' + level));
        seen.add(key + ':' + level);
        const game = session(layout(key, level), saved);
        check(game && game.length);
        return { theme, keys, key, level, game, rotation };
      });
      return { theme: value.theme, lines, rounds };
    },
  };
  const record = archive(storage, { row: anchor, orders: commissions(anchor) }, 'shows', codec);
  const { data } = record;
  function find(theme, pieces, level) {
    const keys = pieces.map(p => p.key);
    const key = tag(theme, keys);
    const prior = data.rounds.find(r => r.key === key && (level === undefined || level === r.level));
    if (prior) return prior;
    level ??= 0;
    return { theme, keys, key, level, rotation: 0, game: session(layout(key, level)) };
  }
  function remember(round) {
    // Looking at a blank board must never evict a played one.
    if (!round.game.length) return record.mode;
    const i = data.rounds.indexOf(round);
    if (i >= 0) data.rounds.splice(i, 1);
    data.rounds.unshift(round);
    if (data.rounds.length > capacity) data.rounds.pop();
    return record.commit();
  }
  function recover(round) {
    if (!data.rounds.includes(round)) return false;
    data.theme = round.theme;
    data.lines[round.theme] = round.keys.map(k => index.get(k));
    return true;
  }
  return { data, find, remember, recover, commit: record.commit, get mode() { return record.mode; } };
}
