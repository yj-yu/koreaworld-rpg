import { songInfo } from '../../journey/busk-core.js';
import { compile, maxClips } from './tape.js';
import { cut } from './tape-puzzle.js';

export const tapeLimit = 1800;
export const replyLimit = 3200;
export const maxAttempts = 48;
const row = (v, length) => Array.isArray(v) && v.length === length;

function calendar(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}

// Omit coordinates, player identifiers and audio. The public location
// names and day select the in-game tune even if the map origin changes.
export function writeTape(day, shelf, tape) {
  if (!calendar(day) || !compile(day, shelf, tape)) return null;
  const clips = tape.clips.map(c => {
    const site = shelf.get(c.id);
    return [site.city, site.name, c.from, c.bars, c.mask, c.shift];
  });
  const code = 'TAPE1' + JSON.stringify([day, tape.bpm, clips]);
  return code.length <= tapeLimit ? code : null;
}

export function readTape(input, guide) {
  if (typeof input !== 'string' || input.length > tapeLimit) return null;
  const code = input.trim();
  if (!code.startsWith('TAPE1[')) return null;
  let data;
  try { data = JSON.parse(code.slice(5)); } catch { return null; }
  if (!row(data, 3)) return null;
  const [day, bpm, rows] = data;
  if (!calendar(day) || !Array.isArray(rows) || !rows.length || rows.length > maxClips) return null;
  if (!rows.every(r => row(r, 6) && typeof r[0] === 'string' && typeof r[1] === 'string' &&
      r.slice(2).every(Number.isInteger))) return null;
  const venues = guide.archive(day);
  const shelf = new Map();
  const tape = { bpm, clips: [] };
  for (const [city, name, from, bars, mask, shift] of rows) {
    const site = venues.find(s => s.city === city && s.name === name);
    if (!site) return null;
    const info = songInfo(name + '|' + day);
    shelf.set(site.id, { ...site, ...info });
    tape.clips.push({ id: site.id, from, bars, mask, shift });
  }
  const score = compile(day, shelf, tape);
  if (!score || writeTape(day, shelf, tape) !== code) return null;
  return { code, day, shelf, score, tape };
}

// A reply contains the confirmed orders and hint requests. Undo and
// previews do not affect the result, so they never need to be shared.
export function replay(challenge, actions) {
  if (!challenge || !Array.isArray(actions) || actions.length > maxAttempts + challenge.size - 1) return null;
  const game = challenge.create(), steps = [];
  for (const value of actions) {
    if (game.solved || game.attempts >= maxAttempts) return null;
    if (value === null) {
      if (!game.hint()) return null;
      steps.push({ hint: true, locked: game.locked, order: game.order });
    } else {
      if (!row(value, challenge.size)) return null;
      if (!game.order.every((v, i) => value[i] === v)) return null;
      for (const i of value.slice(game.locked)) if (!game.choose(i)) return null;
      const result = game.check();
      if (!result) return null;
      steps.push({ hint: false, locked: game.locked, order: value.slice() });
    }
  }
  if (!game.solved) return null;
  return { steps, hints: game.hints, attempts: game.attempts };
}

export function writeReply(record, actions) {
  if (!replay(cut(record), actions)) return null;
  const code = 'CUT1' + JSON.stringify([record.code.slice(5), actions]);
  return code.length <= replyLimit ? code : null;
}

export function readMail(input, guide) {
  if (typeof input !== 'string' || input.length > replyLimit) return null;
  const code = input.trim();
  if (code.startsWith('TAPE1[')) {
    const record = readTape(code, guide);
    return record && { record, result: null };
  }
  if (!code.startsWith('CUT1[')) return null;
  let data;
  try { data = JSON.parse(code.slice(4)); } catch { return null; }
  if (!row(data, 2) || typeof data[0] !== 'string' || 'CUT1' + JSON.stringify(data) !== code) return null;
  const record = readTape('TAPE1' + data[0], guide);
  if (!record) return null;
  const result = replay(cut(record), data[1]);
  return result && { record, result };
}

export function compareReply(a, b) {
  return a.hints - b.hints || a.attempts - b.attempts;
}
