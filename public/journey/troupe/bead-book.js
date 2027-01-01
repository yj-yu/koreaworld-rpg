import { cabinetPuzzle, inspectBox, shadowPattern, shiftBead } from './box-rays.js';
import { beadPlays } from './bead-plays.js';
import { search } from './deductions.js';

export function beadSession(box, initial = box.base) {
  if (!inspectBox(box, initial)) return null;
  const states = [initial];
  let cursor = 0;

  function put(at, value) {
    const next = shiftBead(box, states[cursor], at, value);
    if (!next) return false;
    states.splice(cursor + 1, states.length, next);
    cursor++;
    if (cursor > 256) {
      states.splice(1, 1);
      cursor--;
    }
    return true;
  }
  function go(step) {
    if (!Number.isInteger(step) || step < 0 || step >= states.length) return false;
    cursor = step;
    return true;
  }
  return {
    box, states, put, go,
    get cursor() { return cursor; },
    get state() { return states[cursor]; },
    get report() { return inspectBox(box, states[cursor]); },
  };
}

// Sharing a design transmits its clues, never the maker's answer.
export function printPuzzle(box) {
  return ['STQ1', box.width, box.count, box.pattern, box.base].join('/');
}

export function parsePuzzle(text) {
  if (typeof text !== 'string' || text.length > 220) return null;
  const [version, width, count, rays, pins] = text.split('/');
  if (version !== 'STQ1') return null;
  const box = cabinetPuzzle(Number(width), rays, Number(count), pins);
  if (!box || printPuzzle(box) !== text || !search(box, box.base, 1, 400).answers.length) return null;
  return box;
}

export function printStudy(box, state) {
  if (!inspectBox(box, state)) return null;
  return printPuzzle(box) + ':' + state;
}

export function parseStudy(text) {
  if (typeof text !== 'string' || text.length > 350) return null;
  const [clues, state, extra] = text.split(':');
  if (extra !== undefined) return null;
  const box = parsePuzzle(clues);
  if (!box || !inspectBox(box, state)) return null;
  return { box, state };
}

export function castPuzzle(width, state, style, blind, locks) {
  if (typeof state !== 'string' || /[^.ox]/.test(state) || !['number', 'shape'].includes(style)) return null;
  if (![-1, 0, 1, 2].includes(blind) || !Array.isArray(locks)) return null;
  const solid = state.replaceAll('.', 'x');
  const rays = shadowPattern(width, solid, style);
  if (!rays || locks.some(i => !Number.isInteger(i) || !solid[i])) return null;
  const pattern = [...rays].map((token, i) =>
    Math.floor(i / (width * width)) === blind ? '?' : token).join('');
  const pins = [...solid].map((value, i) => locks.includes(i) ? value : '.').join('');
  return cabinetPuzzle(width, pattern, solid.split('o').length - 1, pins);
}

const key = 'koop.shadow.beads.v1';
export function beadBook(storage) {
  const pages = new Map();
  const solved = new Map();
  let raw, readonly = false;
  function read(text) {
    if (typeof text !== 'string' || text.length > 5000) return false;
    const values = JSON.parse(text);
    if (!Array.isArray(values) || values.length !== beadPlays.length) return false;
    for (const [i, value] of values.entries()) {
      if (value === null) continue;
      if (!Array.isArray(value) || value.length !== 2) return false;
      const { box } = beadPlays[i];
      const [state, exhibit] = value;
      if (!inspectBox(box, state)) return false;
      pages.set(i, beadSession(box, state));
      if (exhibit !== null) {
        if (!inspectBox(box, exhibit)?.complete) return false;
        solved.set(i, exhibit);
      }
    }
    return true;
  }
  try {
    raw = storage.getItem(key);
    readonly = raw !== null && !read(raw);
  } catch {
    readonly = true;
  }
  if (readonly) {
    pages.clear();
    solved.clear();
  }

  function open(i) {
    if (!Number.isInteger(i) || !beadPlays[i]) return null;
    if (!pages.has(i)) pages.set(i, beadSession(beadPlays[i].box));
    return pages.get(i);
  }
  function save(i) {
    const page = pages.get(i);
    if (!page) return;
    if (page.report.complete) solved.set(i, page.state);
    if (readonly) return;
    try {
      if (raw !== storage.getItem(key)) {
        readonly = true;
        return;
      }
      const text = JSON.stringify(beadPlays.map((_, id) =>
        pages.has(id) ? [pages.get(id).state, solved.get(id) ?? null] : null));
      storage.setItem(key, text);
      raw = text;
    } catch {
      readonly = true;
    }
  }
  function reset(i) {
    if (!open(i)) return;
    pages.delete(i);
    open(i);
    save(i);
  }
  return {
    save, open, reset,
    get readonly() { return readonly; },
    get total() { return solved.size; },
    exhibit: i => solved.get(i),
  };
}
