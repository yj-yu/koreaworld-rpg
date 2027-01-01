import { readCard, compareCards, retarget, criteria, advantage } from './postcards.js';

// Keep a bounded in-tab inbox. Never feed an incoming card into a board,
// a completion tracker or the player's local best records.
export const capacity = 12;
const mission = card => card.mode + '/' + card.index;
const recordKey = (card, goal) => mission(card) + '/' + goal;

function better(candidate, old, goal) {
  if (!old) return true;
  const priorities = [goal, ...criteria(candidate.mode).filter(k => k !== goal)];
  for (const key of priorities) {
    const delta = candidate.metrics[key] - old.metrics[key];
    if (delta !== 0) return advantage(key, delta) > 0;
  }
  return false;
}

export function mailbox() {
  const inbox = [];
  const records = new Map();
  let active = null;
  function receive(input) {
    const card = readCard(input);
    if (!card) return 'invalid';
    if (inbox.includes(card.code)) return 'duplicate';
    if (inbox.length >= capacity) return 'full';
    inbox.unshift(card.code);
    return 'received';
  }
  function remove(code) {
    const pos = inbox.indexOf(code);
    if (pos < 0) return false;
    inbox.splice(pos, 1);
    if (code === active) active = null;
    return true;
  }
  function pin(code) {
    if (code !== null && !inbox.includes(code)) return false;
    active = code;
    return true;
  }
  function best(card) {
    const code = records.get(recordKey(card, card.goal));
    return code ? readCard(code) : null;
  }
  function record(input) {
    const card = readCard(input);
    if (!card) return false;
    let updated = false;
    for (const goal of criteria(card.mode)) {
      const key = recordKey(card, goal);
      const old = records.get(key);
      if (better(card, old && readCard(old), goal)) {
        records.set(key, retarget(card.code, goal).code);
        updated = true;
      }
    }
    return updated;
  }
  function match(code) {
    if (!inbox.includes(code)) return null;
    const opponent = readCard(code);
    const personal = best(opponent);
    return { opponent, personal, comparison: compareCards(personal, opponent), pinned: active === code };
  }
  function target(mode, index) {
    if (!active) return null;
    const card = readCard(active);
    return card.mode === mode && card.index === index ? card : null;
  }
  function list(filter = 'all') {
    const results = inbox.map(match);
    if (filter === 'unplayed') return results.filter(m => !m.personal);
    if (filter === 'behind') return results.filter(m => m.comparison?.result === 'loss');
    if (filter === 'cleared') return results.filter(m => m.comparison && m.comparison.result !== 'loss');
    return results;
  }
  function sent() {
    return [...records.values()].map(readCard);
  }
  return { receive, remove, pin, target, match, record, list, sent };
}
