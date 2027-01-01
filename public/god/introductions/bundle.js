import { boardKey, readInvite, shelfSize } from './relay-invite.js';
import { buildStage, restoreEditor, template } from './relay-design.js';
import { relayBoard } from './relay-board.js';
import { collect, prepare, modes, maxEntries, recoverInvestigation } from './travel-log.js';
import { readCard } from './postcards.js';
import { capacity } from './mailbox.js';
import { slots } from './case-shelf.js';
import { startPress } from './case-press.js';

export const extraTypes = ['inbox', 'guest', 'draft', 'team', 'design'];
const maxExtra = capacity + slots + shelfSize + 2;
const tuple = (data, n) => Array.isArray(data) && data.length === n;
const inRange = (i, count) => Number.isInteger(i) && i >= 0 && i < count;
function requireValid(condition) {
  if (!condition) throw new RangeError('Invalid collection');
}

// Persist measurements by wire name, not by the translated menu text.
// Incomplete drafts are valid, provided each individual edit was legal.
export function saveDraft({ draft, focus }) {
  const frames = draft.history.map(list => list.map(c => [c.field, c.step ?? null, c.op, c.value]));
  return [draft.code, frames, draft.cursor, draft.variant, focus?.slice() ?? null];
}

export function restoreDraft(data) {
  requireValid(tuple(data, 5));
  const [code, frames, cursor, variant, focus] = data;
  const card = readCard(code);
  requireValid(card?.mode === 'solo' && card.code === code);
  requireValid(Array.isArray(frames) && frames.length > 0 && frames.length <= 51 &&
    inRange(cursor, frames.length) && inRange(variant, 2147483648));
  const history = frames.map(list => {
    requireValid(Array.isArray(list) && list.length <= 8);
    return list.map(c => {
      requireValid(tuple(c, 4));
      const [field, step, op, value] = c;
      requireValid(typeof field === 'string' && (step === null || inRange(step, 6)) &&
        ['=', '<', '>'].includes(op) && Number.isInteger(value));
      return { field, step: step ?? undefined, op, value };
    });
  });
  const draft = { code, history, cursor, variant };
  const editor = startPress(code, draft, true);
  requireValid(editor);
  if (focus !== null) {
    requireValid(tuple(focus, 4));
    const [i, j, op, value] = focus;
    requireValid(inRange(i, Math.min(8, history[cursor].length + 1)) &&
      inRange(j, editor.columns.length));
    const col = editor.columns[j];
    requireValid(col.ops.includes(op) && col.distinct.includes(value));
  }
  return { draft, focus: focus?.slice() ?? null };
}

export function bundle(ports, personal, extras) {
  const entries = collect(ports, personal);
  const { inbox, shelf, draft } = extras;
  inbox.list().forEach(({ opponent, pinned }, index) => {
    entries.push(['inbox', index, [opponent.code, pinned]]);
  });
  shelf.list().forEach((file, index) => {
    if (file) entries.push(['guest', index, [file.code, ports.cases.read(file.code)]]);
  });
  const work = draft.read();
  if (work) entries.push(['draft', 0, saveDraft(work)]);
  if (extras.workshop) {
    const design = extras.workshop.read();
    if (design) entries.push(['design', 0, design]);
    extras.workshop.shelf.list().forEach((team, index) => {
      entries.push(['team', index, [team.code, team.board.save()]]);
    });
  }
  return entries;
}

function restoreRun(data, saved) {
  const stage = buildStage(data);
  requireValid(stage);
  const board = saved === null ? relayBoard(stage) : relayBoard(stage, saved);
  requireValid(saved === null || board.save() !== null);
  const solved = !!board.snapshot().best;
  return { data: structuredClone(data), key: boardKey(data), board, stage, solved };
}

function restoreDesign(data) {
  requireValid(tuple(data, 2));
  const [frames, trial] = data;
  const draft = restoreEditor(frames);
  requireValid(trial === null || tuple(trial, 2));
  const test = trial === null ? null : restoreRun(...trial);
  requireValid(test || frames[0].length > 1 || boardKey(draft.read()) !== boardKey(template()));
  return { draft, test };
}

function checkExtra(entry, shelf) {
  requireValid(tuple(entry, 3));
  const [mode, index, data] = entry;
  const key = mode + '/' + index;
  if (mode === 'design') {
    requireValid(index === 0);
    const edit = restoreDesign(data);
    return { key, mode, index, edit, progress: { done: !!edit.test?.solved } };
  }
  if (mode === 'draft') {
    requireValid(index === 0);
    const edit = restoreDraft(data);
    return { mode, key, index, edit, code: edit.draft.code };
  }
  requireValid(tuple(data, 2));
  const [code, detail] = data;
  if (mode === 'team') {
    const offer = readInvite(code);
    requireValid(inRange(index, shelfSize) && offer && code === offer.code);
    const run = restoreRun(offer.data, detail);
    return { mode, key, index, code, run, progress: { done: run.solved } };
  }
  if (mode === 'inbox') {
    const card = readCard(code);
    requireValid(inRange(index, capacity) && card && card.code === code && typeof detail === 'boolean');
    return { mode, key, index, code, pin: detail };
  }
  requireValid(mode === 'guest' && inRange(index, slots));
  const offer = shelf.preview(code);
  requireValid(offer && offer.file.code === code);
  const progress = detail === null ? null : recoverInvestigation(offer.file, detail);
  return { mode, key, index, code, offer, progress };
}

function inventory(extras) {
  const mail = extras.inbox.list();
  const shelf = extras.shelf.list();
  return {
    teams: new Set(extras.workshop?.shelf.list().map(t => t.key)),
    design: extras.workshop?.read() != null,
    cards: new Set(mail.map(m => m.opponent.code)),
    pin: mail.some(m => m.pinned),
    guest: new Set(shelf.filter(Boolean).map(f => f.code)),
    free: shelf.flatMap((file, i) => file ? [] : [i]),
    draft: extras.draft.read() != null,
  };
}

// Allocate original slots first. If a requested slot is already in use,
// put its incoming case in a different free slot, never over a local case.
function destinations(items, stock) {
  const guests = items.filter(item => item.mode === 'guest');
  const reserved = new Map();
  const available = new Set(stock.free);
  for (const item of guests) {
    if (stock.guest.has(item.code)) return null;
    if (available.delete(item.index)) reserved.set(item.key, item.index);
  }
  for (const item of guests) {
    if (reserved.has(item.key)) continue;
    const [slot] = available;
    if (slot == null) return null;
    reserved.set(item.key, slot);
    available.delete(slot);
  }
  return reserved;
}

export async function prepareBundle(entries, ports, extras, options = {}) {
  const { progress, pause, signal } = options;
  requireValid(Array.isArray(entries) && entries.length && entries.length <= maxEntries + maxExtra);
  const basic = [], additional = [];
  for (const entry of entries) {
    requireValid(Array.isArray(entry) && typeof entry[0] === 'string');
    if (modes.includes(entry[0])) basic.push(entry);
    else {
      requireValid(extraTypes.includes(entry[0]) && Number.isInteger(entry[1]));
      additional.push(entry);
    }
  }
  requireValid(additional.length <= maxExtra);
  const boards = basic.length ? await prepare(basic, ports, {
    signal, pause, progress: n => progress?.(n, entries.length),
  }) : null;
  const pending = [];
  for (const raw of additional) {
    signal?.throwIfAborted();
    const item = checkExtra(raw, extras.shelf);
    if (item.mode === 'design' || item.mode === 'team') requireValid(extras.workshop);
    if (item.run) requireValid(!pending.some(p => p.run?.key === item.run.key));
    requireValid(!pending.some(p => p.key === item.key || (p.mode === item.mode && p.code === item.code) ||
      (item.pin && p.pin)));
    pending.push(item);
    progress?.(basic.length + pending.length, entries.length);
    if (pause) await pause();
  }
  signal?.throwIfAborted();
  const stock = inventory(extras);
  const room = { team: shelfSize - stock.teams.size, design: Number(!stock.design),
    guest: stock.free.length, inbox: capacity - stock.cards.size, draft: Number(!stock.draft) };
  const remaining = { ...room };
  const preview = (boards?.preview || []).map(p => ({ ...p, available: !p.occupied }));
  for (const item of pending) {
    const { mode, index, key, code } = item;
    const duplicate = mode === 'team' ? stock.teams.has(item.run.key) : mode === 'design' ? stock.design :
      mode === 'guest' ? stock.guest.has(code) :
      mode === 'draft' ? stock.draft : stock.cards.has(code);
    const occupied = duplicate || !room[mode];
    const available = !occupied && remaining[mode] > 0;
    if (available) remaining[mode]--;
    preview.push({
      mode, index, key, code, occupied, duplicate, done: item.progress?.done ?? false,
      available, pin: !!item.pin, keepPin: !!item.pin && stock.pin,
    });
  }
  // Allow a player to deselect a suggested entry and choose a different
  // one when the recipient has fewer slots than the sender.
  const keys = new Set(preview.map(p => p.key));
  let used = false;
  function layout(selected) {
    if (used || !Array.isArray(selected) || !selected.length || selected.length > keys.size ||
        new Set(selected).size !== selected.length || !selected.every(key => keys.has(key))) return null;
    const chosen = pending.filter(p => selected.includes(p.key));
    const mail = chosen.filter(p => p.mode === 'inbox').sort((a, b) => a.index - b.index);
    const now = inventory(extras);
    if (mail.length + now.cards.size > capacity || mail.some(p => now.cards.has(p.code))) return null;
    if (now.draft && chosen.some(p => p.mode === 'draft')) return null;
    if (now.design && chosen.some(p => p.mode === 'design')) return null;
    const teams = chosen.filter(p => p.mode === 'team');
    if (teams.length + now.teams.size > shelfSize || teams.some(p => now.teams.has(p.run.key))) return null;
    const slots = destinations(chosen, now);
    if (!slots) return null;
    return { chosen, mail, slots, keepPin: now.pin };
  }
  function apply(selected, record) {
    signal?.throwIfAborted();
    const assignment = layout(selected);
    if (!assignment) return null;
    const { chosen, mail, slots, keepPin } = assignment;
    const ordinary = selected.filter(k => !pending.some(p => p.key === k));
    // From here to the last write the operation is synchronous. The
    // board importer rechecks occupancy before committing any changes.
    const installed = ordinary.length ? boards.apply(ordinary, record) : [];
    if (!installed) return null;
    used = true;
    for (const item of mail.reverse()) {
      extras.inbox.receive(item.code);
      if (!keepPin && item.pin) extras.inbox.pin(item.code);
    }
    for (const item of chosen) {
      const { mode, code } = item;
      let index = item.index;
      if (mode === 'guest') {
        index = slots.get(item.key);
        item.offer.insert(index);
        if (item.progress) ports.cases.install(code, item.progress);
      }
      if (mode === 'design') extras.workshop.install(item.edit);
      if (mode === 'team') {
        const shelf = extras.workshop.shelf;
        index = shelf.receive(code).index;
        const team = shelf.list()[index];
        team.board = item.run.board;
        team.solved = item.run.solved;
      }
      if (mode === 'draft') extras.draft.install(item.edit);
      installed.push({ mode, index, code });
    }
    return installed;
  }
  return {
    preview, apply,
    placement(selected) {
      const plan = layout(selected);
      return plan && new Map(plan.slots);
    },
  };
}
