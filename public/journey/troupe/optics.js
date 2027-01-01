// Cardinal ports are numbered clockwise from north. Each colour channel
// travels independently. A repeated (cell, port, channel) cannot change
// downstream light, even in a closed loop with splitters.
export const bearings = ['N', 'E', 'S', 'W'];
export const hues = [
  ['어둠', 'Dark'], ['빨강', 'Red'], ['초록', 'Green'], ['노랑', 'Yellow'],
  ['파랑', 'Blue'], ['자홍', 'Magenta'], ['청록', 'Cyan'], ['하양', 'White'],
];
export const swatches = ['#38334e', '#ff6961', '#83e692', '#ffe169', '#7cafff', '#ff89db', '#69ebe3', '#fff6de'];
export const symbols = ['○', 'R', 'G', 'Y', 'B', 'M', 'C', 'W'];

export const fixtures = {
  empty: ['빈칸', 'Empty'],
  wall: ['가림막', 'Baffle'],
  lamp: ['등불', 'Lantern'],
  window: ['창', 'Window'],
  mirror: ['거울', 'Mirror'],
  splitter: ['반투명 거울', 'Beam splitter'],
  gel: ['색 필터', 'Gel filter'],
  shutter: ['회전 틈새', 'Slit'],
  prism: ['삼색 분광기', 'Colour prism'],
  safety: ['암막 구역', 'Blackout zone'],
};

export const span = 7;
export const size = span * span;
export function cell(name) {
  if (typeof name !== 'string' || !/^[A-G][1-7]$/.test(name)) return -1;
  return (Number(name[1]) - 1) * span + name.charCodeAt(0) - 65;
}
export function location(at) {
  if (!Number.isInteger(at) || at < 0 || at >= size) return null;
  return String.fromCharCode(65 + at % span) + (1 + Math.floor(at / span));
}
export function neighbor(at, dir) {
  if (dir === 0) return at >= span ? at - span : -1;
  if (dir === 2) return at + span < size ? at + span : -1;
  if (dir === 1) return at % span === span - 1 ? -1 : at + 1;
  return at % span === 0 ? -1 : at - 1;
}

// A short, printable stage plot. Lowercase optics are locked.
// Example: A4L1R is an east-facing red lamp, D4M0 is a slash mirror.
const tags = {
  L: 'lamp', T: 'window', X: 'wall', D: 'safety',
  M: 'mirror', P: 'splitter', F: 'gel', S: 'shutter', B: 'prism',
};
export function fixture(token) {
  if (typeof token !== 'string' || !/^[A-G][1-7][LTXDMPFSBmpfsb][0-3]?[RGYBMCW]?$/.test(token)) return null;
  const [letter, digit, tag, fourth, fifth] = token;
  const type = tags[tag.toUpperCase()];
  const at = cell(letter + digit);
  const fixed = { at, type, count: 1, angle: 0, mask: 0 };
  if (type === 'wall' || type === 'safety') return token.length === 3 ? fixed : null;
  if (type === 'lamp') {
    const mask = symbols.indexOf(fifth);
    return mask > 0 ? { ...fixed, angle: Number(fourth), mask } : null;
  }
  if (type === 'window' || type === 'gel') {
    const mask = symbols.indexOf(fourth);
    if (mask < 1 || fifth) return null;
    if (tag === 'F') {
      // The wheel has three primary filters and one clear opening.
      const angle = [1, 2, 4, 7].indexOf(mask);
      return angle < 0 ? null : { ...fixed, angle, count: 4 };
    }
    return { ...fixed, mask };
  }
  if (!/^[01]$/.test(fourth) || fifth) return null;
  return { ...fixed, angle: Number(fourth), count: tag === tag.toUpperCase() ? 2 : 1 };
}

export function plot(text) {
  if (typeof text !== 'string' || !text.length || text.length > 300) return null;
  const board = Array.from({ length: size }, (_, at) => ({ at, type: 'empty', angle: 0, count: 1 }));
  const lamps = [], windows = [], knobs = [], guarded = [];
  let complexity = 1;
  for (const token of text.split(' ')) {
    const item = fixture(token);
    if (!item || board[item.at].type !== 'empty') return null;
    board[item.at] = item;
    if (item.type === 'lamp') lamps.push(item.at);
    if (item.type === 'window') windows.push(item.at);
    if (item.type === 'safety') guarded.push(item.at);
    if (item.count > 1) {
      complexity *= item.count;
      item.index = knobs.length;
      knobs.push(item.at);
    }
  }
  if (!lamps.length || !windows.length || lamps.length > 6 || windows.length > 8 ||
      !knobs.length || complexity > 4096) return null;
  const start = knobs.map(at => board[at].angle).join('');
  return { board, lamps, windows, knobs, guarded, start, complexity };
}

export function orientation(item, state) {
  return item.count === 1 ? item.angle : Number(state[item.index]);
}

export function channels(item, angle, dir, mask) {
  const reflected = dir ^ (angle ? 3 : 1);
  switch (item.type) {
    case 'wall': case 'lamp': case 'window': case 'safety': return [];
    case 'empty': return [[dir, mask]];
    case 'mirror': return [[reflected, mask]];
    case 'splitter': return [[dir, mask], [reflected, mask]];
    case 'gel': return [[dir, mask & (item.count > 1 ? [1, 2, 4, 7][angle] : item.mask)]];
    case 'shutter': return dir % 2 === angle ? [[dir, mask]] : [];
    case 'prism':
      return [[(dir + (angle ? 1 : 3)) % 4, mask & 1], [dir, mask & 2],
        [(dir + (angle ? 3 : 1)) % 4, mask & 4]];
    default: throw Error('Unknown optic');
  }
}

export function valid(plot, state) {
  return typeof state === 'string' && state.length === plot.knobs.length && /^[0-3]+$/.test(state) &&
    plot.knobs.every((at, i) => Number(state[i]) < plot.board[at].count);
}

export function shine(plan, state = plan.start, detail = true) {
  if (!valid(plan, state)) return null;
  const masks = new Uint8Array(size);
  const seen = new Uint8Array(size * 4);
  const rays = [];
  const queue = plan.lamps.map(at => {
    const lamp = plan.board[at];
    return { at, dir: lamp.angle, mask: lamp.mask, depth: 0 };
  });
  for (let i = 0; i < queue.length; i++) {
    const { at, dir, mask, depth } = queue[i];
    const port = at * 4 + dir;
    const fresh = mask & ~seen[port];
    if (!fresh) continue;
    seen[port] |= fresh;
    const next = neighbor(at, dir);
    if (next < 0) continue;
    if (detail) rays.push({ at, to: next, dir, mask: fresh, depth });
    masks[next] |= fresh;
    const part = plan.board[next];
    for (const [turn, light] of channels(part, orientation(part, state), dir, fresh)) {
      if (light) queue.push({ at: next, dir: turn, mask: light, depth: depth + 1 });
    }
  }
  const matched = plan.windows.filter(at => masks[at] === plan.board[at].mask);
  const leaks = plan.guarded.filter(at => !!masks[at]);
  return { rays, masks, matched, leaks, complete: matched.length === plan.windows.length && !leaks.length };
}

export function turn(plan, state, at) {
  const item = plan.board[at];
  if (!item || item.count === 1 || !valid(plan, state)) return null;
  const replacement = (orientation(item, state) + 1) % item.count;
  return state.slice(0, item.index) + replacement + state.slice(item.index + 1);
}
