import { kstDate } from '../../journey/sun-core.js';
import { friends, retrace } from './dawn-trail.js';

const stamp = parts => parts.map((n, i) => String(n).padStart(i ? 2 : 4, '0')).join('-');
const prefix = 'DAWN1-';
export const maxWish = 120;
const goodTime = t => Number.isSafeInteger(t) && t >= Date.UTC(2026, 11, 31, 15) && t < Date.UTC(9998, 0, 1);

export function anniversary(ms) {
  if (!goodTime(ms)) return null;
  const [year, month, day] = kstDate(ms);
  // A Feb 29 replay reopens on the last day of the following February.
  const next = Math.min(day, new Date(Date.UTC(year + 1, month, 0)).getUTCDate());
  return Date.UTC(year + 1, month - 1, next) - 9 * 3600000;
}

// Read only aggregate facts. s.b stores a lifetime count and most recent
// day per person, so it cannot yield a count of all the past year's wishes.
export function memories(saved, connected, friend) {
  const entry = friends[friend];
  if (!entry || !Number.isInteger(friend)) return null;
  const bonds = saved?.b;
  let helped = 0, shared = 0, last = null;
  if (bonds && typeof bonds === 'object' && !Array.isArray(bonds)) {
    for (const [id, row] of Object.entries(bonds)) {
      if (!Array.isArray(row) || !Number.isSafeInteger(row[0]) || row[0] <= 0 ||
          typeof row[1] !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(row[1])) continue;
      const day = Date.parse(row[1]);
      if (!Number.isFinite(day) || new Date(day).toISOString().slice(0, 10) !== row[1]) continue;
      if (row[1].startsWith('2026-')) helped++;
      if (entry.id === id) { shared = row[0]; last = row[1]; }
    }
  }
  return { helped, shared, last, connected: connected instanceof Set && connected.has(entry.id) };
}

function acceptable(note) {
  return typeof note === 'string' && note.length <= maxWish && note.trim().length > 0 &&
    !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(note) &&
    new TextDecoder().decode(new TextEncoder().encode(note)) === note;
}

// A portable text record for the owner, not encryption. No player
// identifier, arbitrary URLs, world log or caller-supplied unlock date.
function pack(row) {
  const bytes = new TextEncoder().encode(JSON.stringify(row));
  return prefix + btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function seal(friend, choices, note, now = Date.now()) {
  if (!goodTime(now) || !acceptable(note) || retrace(friend, choices)?.finish?.ending !== 'sunrise') return null;
  return pack([now, friend, choices, note.trim()]);
}

export function readLetter(code, now = Date.now()) {
  if (typeof code !== 'string' || code.length > 1024 || !code.startsWith(prefix) ||
      !/^[A-Za-z0-9_-]+$/.test(code) || !Number.isSafeInteger(now)) return null;
  let row;
  try {
    const raw = atob(code.slice(prefix.length).replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
    row = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch { return null; }
  if (!Array.isArray(row) || row.length !== 4) return null;
  const [written, friend, choices, note] = row;
  if (written > now || seal(friend, choices, note, written) !== code) return null;
  const unlock = anniversary(written);
  return {
    friend, choices, date: stamp(kstDate(written)), opens: stamp(kstDate(unlock)),
    note: now >= unlock ? note : null,
  };
}
