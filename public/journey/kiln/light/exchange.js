import { compatible, puzzle } from './grid.js';

const symbols = '?01';
const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// Three ternary cells per letter. Codes carry only the design, rotation
// and marks. Neither device history nor the other player's identity travels.
export function pack(marks) {
  let text = '';
  for (let i = 0; i < marks.length; i += 3) {
    const n = symbols.indexOf(marks[i]) * 9 + symbols.indexOf(marks[i + 1]) * 3 + symbols.indexOf(marks[i + 2]);
    text += alphabet[n];
  }
  return text;
}

export function expand(text) {
  if (typeof text !== 'string' || text.length !== 16) return null;
  let marks = '';
  for (const ch of text) {
    const n = alphabet.indexOf(ch);
    if (n < 0 || n >= 27) return null;
    marks += symbols[Math.floor(n / 9)] + symbols[Math.floor(n / 3) % 3] + symbols[n % 3];
  }
  return marks;
}

function check(raw) {
  let n = 0;
  for (const ch of raw) n = (n * 101 + ch.charCodeAt(0)) % 997;
  return String(n).padStart(3, '0');
}

export function ticket(game, marks) {
  if (!compatible(game, marks)) return null;
  const raw = 'LC1-' + game.id.slice(4) + '-' + game.turn + '-' + pack(marks).match(/.{4}/g).join('-');
  return raw + '-' + check(raw);
}

export function readTicket(value) {
  if (typeof value !== 'string' || value.length > 100) return null;
  const text = value.toUpperCase().replace(/\s/g, '');
  const parts = /^LC1-((?:[A-Z0-9]{4}-){5}[A-Z0-9]{4})-([0-7])-((?:[A-Z0-9]{4}-){3}[A-Z0-9]{4})-([0-9]{3})$/.exec(text);
  if (!parts || check(text.slice(0, -4)) !== parts[4]) return null;
  const game = puzzle('MW1-' + parts[1], Number(parts[2]));
  const marks = expand(parts[3].replaceAll('-', ''));
  if (!game || !compatible(game, marks)) return null;
  return { game, marks };
}

// Never infer correctness from a partner's mark. On disagreement only
// the player's explicit choices can overwrite the local pane.
export function compare(game, local, packet) {
  if (!packet || packet.game.id !== game.id || packet.game.turn !== game.turn ||
      !compatible(game, local) || !compatible(game, packet.marks)) return null;
  const additions = [], conflicts = [];
  const merged = [...local];
  for (const [i, value] of [...packet.marks].entries()) {
    if (value === '?' || value === local[i]) continue;
    if (local[i] === '?') {
      additions.push(i);
      merged[i] = value;
    } else conflicts.push(i);
  }
  return {
    additions, conflicts,
    resolve(choices) {
      if (!conflicts.every(i => ['mine', 'theirs', 'clear'].includes(choices.get(i)))) return null;
      const cells = merged.slice();
      for (const i of conflicts) {
        if (choices.get(i) === 'clear') cells[i] = '?';
        if (choices.get(i) === 'theirs') cells[i] = packet.marks[i];
      }
      return cells.join('');
    },
  };
}
