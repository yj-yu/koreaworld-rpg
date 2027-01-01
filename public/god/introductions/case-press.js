import { workspace, validateDraft, publish, columnFor } from './case-code.js';
import { contradictions } from './evidence.js';
import { readCard } from './postcards.js';

function clue(col, op, value) {
  return { field: col.field, step: col.step, op, value };
}

function test(value, report) {
  if (report.op === '=') return value === report.value;
  return report.op === '<' ? value < report.value : value > report.value;
}

// Look for a compact group of statements that leaves the chosen trip
// with one disagreement and every other trip with at least two.
// A small bounded search can fail. Manual editing is always available.
export function propose(work, original, variant = 0) {
  if (!Number.isInteger(original) || !work.rows[original]) return null;
  let seed = (variant + 1) * 3109 + original + 7919 * work.request;
  function sample(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 4294967296 * n);
  }
  const all = work.rows.map((_, i) => i);
  const trueReports = [];
  const falseReports = [];
  for (const col of work.cols) {
    const actual = col.values[original];
    const pos = col.distinct.indexOf(actual);
    const suggestions = [clue(col, '=', actual)];
    if (col.ops.length > 1) {
      if (pos > 0) suggestions.push(clue(col, '>', col.distinct[pos - 1]));
      if (pos + 1 < col.distinct.length) suggestions.push(clue(col, '<', col.distinct[pos + 1]));
    }
    for (const report of suggestions) {
      const yes = Uint8Array.from(col.values, v => Number(test(v, report)));
      const support = yes.reduce((sum, v) => sum + v, 0);
      if (support > 1 && support < all.length) trueReports.push({ col, report, yes });
    }
    const nearby = [pos - 1, pos + 1, sample(col.distinct.length)];
    for (const i of new Set(nearby)) {
      if (i === pos || i < 0 || i >= col.distinct.length) continue;
      const report = clue(col, '=', col.distinct[i]);
      const yes = Uint8Array.from(col.values, v => Number(test(v, report)));
      if (yes.reduce((sum, v) => sum + v, 0) >= 2) falseReports.push({ col, report, yes });
    }
  }
  if (!trueReports.length || !falseReports.length) return null;
  for (let trial = 0; trial < 48; trial++) {
    const fault = falseReports[sample(falseReports.length)];
    const chosen = [fault];
    const used = new Set([fault.col]);
    const misses = Uint8Array.from(fault.yes, v => 1 - v);
    let unresolved = all.filter(i => i !== original);
    while (unresolved.length && chosen.length < 8) {
      let best, gain = 0;
      const offset = sample(trueReports.length);
      for (let k = 0; k < trueReports.length; k++) {
        const proposal = trueReports[(offset + k) % trueReports.length];
        if (used.has(proposal.col)) continue;
        let count = 0;
        for (const i of unresolved) if (!proposal.yes[i]) count += 1 + misses[i];
        if (!count) continue;
        const score = count * (55 + sample(46));
        if (score <= gain) continue;
        // Do not give away the typo with two mutually exclusive reports.
        if (!fault.yes.some((v, i) => v && proposal.yes[i])) continue;
        gain = score;
        best = proposal;
      }
      if (!best) break;
      used.add(best.col);
      chosen.push(best);
      unresolved = unresolved.filter(i => best.yes[i] || ++misses[i] < 2);
    }
    if (unresolved.length) continue;
    // Remove each dispensable true statement. A second disagreement
    // must remain for every trip except the one the author played.
    for (let j = chosen.length - 1; j > 0; j--) {
      const necessary = all.some(i => {
        if (i === original || chosen[j].yes[i]) return false;
        let wrong = 0;
        for (const p of chosen) if (!p.yes[i] && ++wrong > 2) return false;
        return true;
      });
      if (!necessary) chosen.splice(j, 1);
    }
    const claims = chosen.map(c => c.report);
    claims.splice(sample(claims.length), 0, claims.shift());
    if (validateDraft(work, claims, original).valid) return claims;
  }
  return null;
}

export function startPress(code, saved = null, strict = false) {
  const card = readCard(code);
  if (card?.mode !== 'solo') return null;
  const work = workspace(card.index);
  const original = work.rows.findIndex(row => row.path.every((leg, i) => {
    const saved = card.rows[0][i];
    return saved.who === leg.to && saved.ride === leg.ride && saved.talk === leg.talk;
  }));
  if (original < 0) return null;
  const source = work.rows[original];
  // Only the draft and undo stack survive closing the editor. The route
  // census and measurement columns are rebuilt on the next visit.
  const resume = saved?.code === card.code && Array.isArray(saved.history) &&
    saved.history.length > 0 && saved.history.length <= 51 &&
    Number.isInteger(saved.cursor) && saved.cursor >= 0 && saved.cursor < saved.history.length &&
    Number.isInteger(saved.variant) && saved.variant >= 0 &&
    saved.history.every(list => Array.isArray(list) && list.length <= 8 &&
      list.every(c => {
        const col = columnFor(work.cols, c);
        return col && col.ops.includes(c.op) && col.distinct.includes(c.value);
      }));
  if (strict && !resume) return null;
  let variant = resume ? saved.variant : 0;
  const history = resume ? structuredClone(saved.history) : [propose(work, original) || []];
  let cursor = resume ? saved.cursor : 0;
  const read = () => history[cursor];
  function write(claims) {
    history.splice(cursor + 1);
    history.push(claims);
    if (history.length > 51) history.shift();
    cursor = history.length - 1;
    return true;
  }
  function put(j, report) {
    if (!Number.isInteger(j) || j < 0 || j > read().length || j >= 8) return false;
    const col = columnFor(work.cols, report);
    if (!col || !col.ops.includes(report.op) || !col.distinct.includes(report.value)) return false;
    const next = read().slice();
    next[j] = clue(col, report.op, report.value);
    return write(next);
  }
  function remove(j) {
    if (!Number.isInteger(j) || !read()[j]) return false;
    return write(read().filter((_, i) => i !== j));
  }
  function swap(j, k) {
    if (!Number.isInteger(j) || !Number.isInteger(k) || !read()[j] || !read()[k] || j === k) return false;
    const next = read().slice();
    [next[j], next[k]] = [next[k], next[j]];
    return write(next);
  }
  function suggest() {
    const claims = propose(work, original, ++variant);
    return claims ? write(claims) : false;
  }
  // Selecting a field or typing a value redraws the editor before Apply.
  // The underlying history entry is immutable, so reuse its audit.
  let reviewed, cached;
  function snapshot() {
    if (read() !== reviewed) {
      reviewed = read();
      const result = validateDraft(work, reviewed, original);
      cached = {
        claims: reviewed, result, wrong: contradictions(source, reviewed),
        code: result.valid ? publish(work, reviewed, original) : null,
      };
    }
    return { ...structuredClone(cached), undo: cursor > 0, redo: cursor + 1 < history.length };
  }
  const columns = work.cols.map(({ field, step, ops, distinct, values }) => ({
    field, step, ops: [...ops], distinct: [...distinct], actual: values[original],
  }));
  return {
    snapshot, columns, put, swap, remove, suggest, request: card.index,
    save: () => ({ code: card.code, history: structuredClone(history), cursor, variant }),
    undo() { if (!cursor) return false; cursor--; return true; },
    redo() { if (cursor + 1 >= history.length) return false; cursor++; return true; },
  };
}
