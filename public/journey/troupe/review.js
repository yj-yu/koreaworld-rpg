import { calls } from './prompts.js';
import { opening, decode, track, beatMs, encode } from './score.js';

export function scaffold(call) {
  const score = opening();
  score.cast = [...call.cast];
  const first = score.cues[0];
  score.cues = call.marks.map((mark, index) => {
    const next = call.marks[index + 1]?.beat ?? call.budget;
    return { ...structuredClone(first), set: call.start, prop: call.prop, beats: next - mark.beat };
  });
  return encode(score);
}

// Assess held positions at cue boundaries. Passing momentarily through the
// requested position during interpolation is not a deliberate stage cue.
export function assess(call, score) {
  const line = track(score);
  const beats = line.length / beatMs;
  const cast = call.cast.every((id, i) => id === score.cast[i]);
  const notes = call.marks.map(mark => {
    const index = line.marks.findIndex(span => span.start === mark.beat * beatMs);
    const cue = score.cues[index];
    const fields = [];
    function inspect(key, want, value, side) {
      fields.push({ key, want, value, side, met: value === want });
    }
    inspect('set', mark.set ?? call.start, cue?.set);
    inspect('prop', call.prop, cue?.prop);
    inspect('visible', mark.visible ?? 3, cue?.visible);
    if (mark.curve) inspect('curve', mark.curve, cue?.curve);
    if (mark.anchor != null) inspect('anchor', mark.anchor, cue?.anchor);
    for (const side of ['left', 'right']) {
      for (const [key, value] of Object.entries(mark[side] || {})) inspect(key, value, cue?.[side][key], side);
    }
    return {
      index, beat: mark.beat, text: mark.text, fields,
      passed: index >= 0 && fields.every(field => field.met),
    };
  });
  const matched = notes.filter(note => note.passed).length;
  const ready = cast && matched === notes.length && beats <= call.budget;
  const stars = !ready ? 0 : 1 + Number(beats === call.budget) + Number(score.cues.length === notes.length);
  return { cast, beats, matched, ready, stars, notes };
}

export function premiere(id, code) {
  const call = calls.find(item => item.id === id);
  const score = decode(code);
  if (!call || !score) return null;
  const report = assess(call, score);
  return report.ready ? { call, stars: report.stars, code, beats: report.beats } : null;
}

export const slotCount = 8;
export const boxKey = 'koop.shadow.reels.v1';
export function cabinet(storage) {
  let raw, undo, locked = false;
  const reels = Array(slotCount).fill(null);
  const awards = new Map();
  function restore(text) {
    const rows = text.split('|');
    if (rows.length < slotCount || rows.length > calls.length + slotCount) return false;
    const slots = rows.splice(0, slotCount);
    if (slots.some(row => row && !decode(row))) return false;
    const verified = [];
    for (const row of rows) {
      const [id, code, extra] = row.split(':');
      const result = premiere(id, code);
      if (extra !== undefined || !result || verified.some(entry => entry.call.id === id)) return false;
      verified.push(result);
    }
    slots.forEach((code, index) => { reels[index] = code || null; });
    awards.clear();
    for (const entry of verified) awards.set(entry.call.id, entry);
    return true;
  }
  try {
    raw = storage.getItem(boxKey);
    if (raw !== null && (typeof raw !== 'string' || raw.length > 23000 || !restore(raw))) locked = true;
  } catch {
    locked = true;
  }

  function snapshot() {
    return [...reels, ...Array.from(awards.values(), row => row.call.id + ':' + row.code)].join('|');
  }
  function persist() {
    if (locked) return;
    try {
      if (storage.getItem(boxKey) !== raw) {
        locked = true;
        return;
      }
      const text = snapshot();
      storage.setItem(boxKey, text);
      raw = text;
    } catch {
      locked = true;
    }
  }
  function record(index, code) {
    if (!Number.isInteger(index) || index < 0 || index >= slotCount ||
        (code !== null && !decode(code)) || reels[index] === code) return false;
    undo = { index, previous: reels[index] };
    reels[index] = code;
    persist();
    return true;
  }
  function revert() {
    if (!undo) return false;
    reels[undo.index] = undo.previous;
    undo = null;
    persist();
    return true;
  }
  function present(id, code) {
    const entry = premiere(id, code);
    if (!entry || awards.get(id)?.stars > entry.stars) return false;
    awards.set(id, entry);
    persist();
    return true;
  }
  return {
    record, revert, present,
    get slots() { return reels.slice(); },
    get awards() { return Array.from(awards.values(), row => ({ ...row })); },
    get locked() { return locked; },
    get canUndo() { return !!undo; },
  };
}
