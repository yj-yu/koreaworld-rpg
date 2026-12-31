// Paper reconstruction game. The archive owns the item numbers and
// exhibition score. Nothing in this session is written to its ledger.
import {catalogue, marks, materials, validItems} from './collection-artifacts.js';

const normalize = text => text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();

function shuffled(values, random) {
  const order = values.slice();
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export function labelsFor(ids, en) {
  if (!Array.isArray(ids) || typeof ids[0] !== 'string') return null;
  const theme = ids[0].split('-')[0];
  if (!validItems(ids, theme)) return null;
  const shelf = catalogue(theme);
  const lang = en ? 1 : 0;
  const labels = ids.map(code => {
    const item = shelf.find(c => c.code === code);
    const material = materials[item.material][lang], mark = marks[item.mark][lang];
    return {code, title: item.title[lang], story: item.story[lang], material, mark, tag: material + ' / ' + mark};
  });
  // Either component of the tag can repeat. Never ask for a choice
  // between identical labels if the catalogue changes in the future.
  for (const key of ['title', 'story', 'tag']) {
    if (new Set(labels.map(label => normalize(label[key]))).size !== 3) return null;
  }
  return labels;
}

export function makeRound(labels, seed = 0) {
  let state = seed >>> 0;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const tasks = [];
  const storyOrder = shuffled(labels, random);
  if (storyOrder.every((item, i) => item === labels[i])) storyOrder.push(storyOrder.shift());
  const tagOrder = shuffled(labels, random);
  // Avoid asking about the same work on both sides of the intermission.
  if (tagOrder[0] === storyOrder[2]) tagOrder.push(tagOrder.shift());
  for (const [kind, order] of [['title', storyOrder], ['tag', tagOrder]]) {
    for (const target of order) {
      const options = shuffled(labels, random);
      const answer = options.indexOf(target);
      // Some pairs share the material, others share the mark. Offer
      // whichever single field narrows this particular choice most.
      const repeats = field => options.filter(o => o[field] === target[field]).length;
      const clue = repeats('material') < repeats('mark') ? 'material' : 'mark';
      tasks.push({kind, target, options, answer, clue});
    }
  }
  return tasks;
}

export function practice(labels, seed) {
  const tasks = makeRound(labels, seed);
  let cursor = 0, misses = 0, helped = false, phase = 'study';
  const tried = new Set();
  const current = () => tasks[cursor];
  function recall() {
    if (phase === 'study' || phase === 'reference') phase = 'question';
    else return false;
    return true;
  }
  function reference() {
    if (phase !== 'question') return false;
    phase = 'reference';
    helped = true;
    return true;
  }
  function hint() {
    if (phase !== 'question' || current().showClue) return false;
    current().showClue = true;
    helped = true;
    return true;
  }
  function choose(i) {
    if (phase !== 'question' || !Number.isInteger(i) || i < 0 || i > 2 || tried.has(i)) return false;
    tried.add(i);
    if (i === current().answer) phase = 'matched';
    else misses++;
    return true;
  }
  function advance() {
    if (phase !== 'matched') return false;
    tried.clear();
    cursor++;
    phase = cursor === tasks.length ? 'result' : 'question';
    return true;
  }
  function summary() {
    return {
      phase, cursor, misses, helped, tried: [...tried],
      stars: phase !== 'result' ? 0 : helped ? 1 : misses ? 2 : 3,
    };
  }
  return {current, recall, reference, hint, choose, advance, summary};
}
