// The same historical survey can answer several different questions.
// Counts, shares and amendment years refer to rows, never catch or revenue.
import { districtNotes } from './records.js';

export const topics = ['balance', 'share', 'years', 'samples'];
export const roundsPerTopic = 6;

export function catalogue(data, en) {
  return Object.keys(data.districts).sort().map(area => {
    const notes = districtNotes(data,area,en);
    const [kinds,years,examples] = data.districts[area];
    const named = examples.reduce((n,pair) => n + pair[1],0);
    return {
      area, total:notes.count, kinds, years, named,
      distinct:examples.length,
      lead:kinds.indexOf(notes.categories[0].n)
    };
  });
}

// A route begins at the current district, then visits five different
// districts. Rotate the starting offset to avoid a repeated pair.
function rotate(rows, home, edition) {
  const start = rows.findIndex(row => row.area === home);
  if (start < 0) throw Error('Unknown survey district');
  const others = rows.slice(start+1).concat(rows.slice(0,start));
  const offset = edition * 5 % others.length;
  return [rows[start], ...others.slice(offset), ...others.slice(0,offset)];
}

function options(value, alternatives, index) {
  const values = new Set();
  for (const n of alternatives) {
    if (n !== value && n >= 0 && Number.isInteger(n)) values.add(n);
    if (values.size === 2) break;
  }
  if (values.size !== 2) throw Error('Missing distinct alternatives');
  const result = [...values];
  result.splice(index,0,value);
  return result;
}

function restoreColumn(row, slot) {
  const column = slot % 2 ? 'kinds' : 'years';
  const cells = row[column];
  const present = cells.flatMap((n,i) => n ? [i] : []);
  const hidden = present[slot % present.length];
  const value = cells[hidden];
  const rest = row.total - value;
  const choices = options(value, [rest, Math.abs(rest-value), value-1, value+1, value+2],slot%3);
  return { topic:'balance', row, column, hidden, choices, answer:choices.indexOf(value) };
}

function compareShare(row, rows, slot) {
  const id = row.lead;
  const a = row.kinds[id];
  // Prefer a counterexample to "more rows always means a higher share".
  const pairs = [];
  for (const peer of rows) {
    const b = peer.kinds[id];
    if (row === peer || !b) continue;
    const diff = a*peer.total - b*row.total;
    if (!diff) continue;
    const gap = Math.abs(diff) / (row.total*peer.total);
    pairs.push({ peer, reversed:(a-b)*diff < 0, gap });
  }
  pairs.sort((x,y) => Number(y.reversed)-Number(x.reversed) || y.gap-x.gap);
  // Some rare categories have a single district. Skip the pair
  // when no unequal comparison exists.
  if (!pairs.length) return null;
  const other = pairs[slot % Math.min(5,pairs.length)].peer;
  const choices = slot % 2 ? [other,row] : [row,other];
  const [x,y] = choices;
  const left = x.kinds[id]*y.total;
  const right = y.kinds[id]*x.total;
  return { topic:'share', row, choices, id, left, right, answer:left>right?0:1 };
}

function revision(row, slot) {
  // Find the first year when the running count reaches the given
  // fraction. Integer products avoid rounding at the exact threshold.
  const quarters = 1 + slot%3;
  const cumulative = [];
  let sum = 0;
  for (const n of row.years) cumulative.push(sum+=n);
  const answer = cumulative.findIndex(n => 4*n >= quarters*row.total);
  return { topic:'years', row, choices:[2020,2021,2022,2023], quarters,
    threshold:Math.ceil(row.total*quarters/4), cumulative, answer };
}

function examples(row, slot) {
  const missing = row.total - row.named;
  const choices = options(missing,[row.distinct,row.named,row.total,missing-1,missing+1,missing+2],slot%3);
  return { topic:'samples', row, choices, answer:choices.indexOf(missing) };
}

export function fieldSet(rows, home, topic, edition=0) {
  if (!topics.includes(topic) || !Number.isSafeInteger(edition) || edition < 0 || edition > 100000)
    throw RangeError('Unknown survey exercise');
  const sequence = rotate(rows,home,edition);
  const questions = [];
  for (const row of sequence) {
    const slot = questions.length + edition + row.total;
    const item = topic === 'balance' ? restoreColumn(row,slot)
      : topic === 'share' ? compareShare(row,sequence,slot)
      : topic === 'years' ? revision(row,slot)
      : examples(row,slot);
    if (item) questions.push(item);
    if (questions.length === roundsPerTopic) break;
  }
  return questions;
}

// A missed calculation can be retried after the round. First results
// stay intact and the original answer buttons cannot answer a retry.
export function fieldSession(questions) {
  let queue = questions.slice(), index = 0, review = false;
  const results = [], missed = [];
  function current() { return queue[index]; }
  function pick(item, choice) {
    if (!item || item !== current() || !Number.isInteger(choice) ||
        choice < 0 || choice >= item.choices.length) return null;
    const correct = choice === item.answer;
    const entry = { item, choice, correct };
    if (!review) {
      results.push(entry);
      if (!correct) missed.push(item);
    }
    index++;
    return entry;
  }
  function retry() {
    if (current() || review || !missed.length) return false;
    queue = missed.map(item => ({...item}));
    review = true;
    index = 0;
    return true;
  }
  return {
    current, pick, retry,
    get number() { return index+1; },
    get size() { return queue.length; },
    get review() { return review; },
    get misses() { return missed.length; },
    get score() { return results.length-missed.length; }
  };
}
