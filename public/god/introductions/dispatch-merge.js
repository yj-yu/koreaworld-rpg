import { cases } from './dispatch-jobs.js';
import { manifests } from './dispatch-manifests.js';
import { newShelf } from './dispatch-shelf.js';
import { replay } from './dispatch-batch.js';
import { compare } from './dispatch-search.js';
import { receive } from './dispatch-race.js';
import { blueprint } from './dispatch-design.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const progress = slot => slot && (slot.ids.length || slot.pinned);
const singleProgress = slot => slot && (slot.primary.ids.length || slot.drill);
const batchPath = slot => [slot.ids, slot.cursor, slot.pinned ?? null];
const singlePath = slot => [slot.primary, slot.drill];

// Preview each independent path. Stamps and better personal routes are
// kept on both sides regardless of the chosen cursor or redo history.
export function changes(local, incoming) {
  const items = [];
  for (const [i, slot] of incoming.cases) {
    const old = local.cases.get(i);
    if (!singleProgress(slot) && !slot.wins.size && i !== incoming.current) continue;
    const conflict = !!singleProgress(old) && !same(singlePath(old), singlePath(slot));
    items.push({ key: 'case' + i, type: 'single', index: i, title: cases[i].title, conflict,
      before: old?.primary.index ?? 0, after: slot.primary.index, stamps: slot.wins.size });
  }
  for (const [i, slot] of incoming.multi?.slots ?? []) {
    const old = local.multi?.slots.get(i);
    if (!progress(slot) && !slot.best.size && i !== incoming.multi.index) continue;
    const conflict = !!progress(old) && !same(batchPath(old), batchPath(slot));
    items.push({ key: 'bag' + i, type: 'multi', index: i, title: manifests[i].title, conflict,
      before: old?.cursor ?? 0, after: slot.cursor, stamps: slot.best.size });
  }
  if (incoming.rival) {
    const slot = incoming.rival.memory.slots.get(0);
    const old = local.rival?.memory.slots.get(0);
    const different = !!local.rival && local.rival.code !== incoming.rival.code;
    const conflict = different || (!!progress(old) && (!slot || !same(batchPath(old), batchPath(slot))));
    items.push({ key: 'rival', type: 'race', conflict, different,
      before: old?.cursor ?? 0, after: slot?.cursor ?? 0, stamps: slot?.best.size ?? 0 });
  }
  if (incoming.design) items.push({ key: 'draft', type: 'draft',
    conflict: !!local.design && !same(blueprint(local.design.job), blueprint(incoming.design.job)),
    before: local.design?.job.parcels.length ?? 0, after: incoming.design.job.parcels.length });
  return items;
}

function combined(db, job, old, next, replace) {
  if (!old) return next;
  if (!next) return old;
  const merged = { ...(replace ? next : old), best: new Map(old.best) };
  for (const [mode, ids] of next.best) {
    const prior = old.best.get(mode);
    const finish = path => replay(db, job, path).at(-1);
    if (!prior || compare(finish(ids), finish(prior), mode) < 0) merged.best.set(mode, ids);
  }
  return merged;
}

// Work on copies until all user choices have been resolved. An import
// cannot erase a job that only exists on the receiving device.
export function combine(db, local, incoming, choices, resume) {
  const result = structuredClone(local);
  const source = structuredClone(incoming);
  for (const item of changes(local, incoming)) {
    const mode = choices.get(item.key);
    if (mode !== 'use' && mode !== 'keep') continue;
    const use = mode === 'use';
    const i = item.index;
    if (item.type === 'single') {
      const old = result.cases.get(i);
      const slot = source.cases.get(i);
      const wins = new Map([...slot.wins, ...(old?.wins ?? [])]);
      result.cases.set(i, { ...(use || !old ? slot : old), wins });
    } else if (item.type === 'multi') {
      result.multi ||= newShelf();
      const shelf = result.multi;
      if (!shelf.slots.size) shelf.index = i;
      shelf.slots.set(i, combined(db, manifests[i], shelf.slots.get(i), source.multi.slots.get(i), use));
    } else if (item.type === 'race') {
      if (item.different || !result.rival) {
        if (use) result.rival = source.rival;
      } else {
        const { job } = receive(db, result.rival.code);
        const old = result.rival.memory.slots;
        const slot = combined(db, job, old.get(0), source.rival.memory.slots.get(0), use);
        if (slot) old.set(0, slot);
      }
    } else if (use) result.design = source.design;
  }
  if (!resume) return result;
  const current = incoming.current;
  if (choices.get('case' + current) === 'use') result.current = current;
  if (incoming.multi && choices.get('bag' + incoming.multi.index) === 'use') result.multi.index = incoming.multi.index;
  if (!incoming.bag && choices.get('case' + current) === 'use') result.bag = false;
  if (incoming.bag && incoming.racing && choices.get('rival') === 'use') {
    result.multi ||= newShelf();
    result.bag = result.racing = true;
  } else if (incoming.bag && !incoming.racing && choices.get('bag' + incoming.multi.index) === 'use') {
    result.bag = true;
    result.racing = false;
  }
  return result;
}
