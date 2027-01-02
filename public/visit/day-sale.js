// One receipt per saved place and day. Two prompts can be in reach at
// the same time, and even a single prompt can be run again before pay
// has loaded the purse. Keep the lock on the receipt, not on the button.
import { playerId, visitor } from '../lib/visitor.js';

const pending = new WeakSet();

export function daySale(K, key, date, price, available, message) {
  // Bind the displayed offer before a save can be restored or replaced.
  const current = visitor(K), receipt = K.kept;
  return async () => {
    if (!current() || pending.has(receipt)) return;
    const valid = () => current() && K.onFoot() && receipt === K.kept &&
      !hasDay(receipt, key, date) && available(K.G().st.pos);
    if (!valid()) return;
    pending.add(receipt);
    try {
      // pay checks valid immediately before the debit. Once charged,
      // complete that same receipt, even if the prompt has gone away.
      if (!await K.pay(price, valid)) {
        if (valid()) K.say('가진 돈이 모자랍니다');
        return;
      }
      rememberDay(receipt, key, date);
      if (receipt !== K.kept) return; // never save or notify the replacement
      K.save();
      if (current()) K.say(message);
      return true;
    } finally {
      pending.delete(receipt);
    }
  };
}

// A board or an ice-fishing seat is rented from one wallet. Exploration,
// catches and the once-per-day XP record remain shared across citizens.
const wallets = new WeakMap();
const holder = K => playerId(K.G()) ?? 'me';

export function admit(K, key, day) {
  const q = wallets.get(K) || K.G().quests;
  if (q?.refreshPass && !q.refreshPass(holder(K))) {
    K.say('🎫 이용권 확인이 늦어지고 있어요. 잠시 후 다시 눌러 주세요');
    return false;
  }
  if (hasPass(K, key, day)) return true;
  K.say(key === 'rent' ? '🎫 오늘 이용권이 없어요. 먼저 보드를 빌리세요' : '🎫 오늘 이용권이 없어요. 요금을 확인해 주세요');
  return false;
}

export function hasPass(K, key, day) {
  const book = K.kept, id = holder(K);
  const q = wallets.get(K) || K.G().quests;
  const record = q?.state?.dayPasses?.['@' + id];
  if (record && hasDay(record,key,day)) return true;
  // An unmarked receipt predates individual owners. Honour its paid dates
  // without assigning them to the next customer or charging for them again.
  if (book.holder == null && hasDay(book, key, day)) return true;
  const own = book.holder === id ? book : book.passes?.['@' + id];
  return !!own && hasDay(own, key, day);
}

// Capture the buyer before the counter waits for the wallet. Looking at a
// price or declining it does not allocate a persistent record.
export function issuePass(K, key, day, voucher = 0) {
  const book = K.kept, id = holder(K);
  const issue = () => {
    // Alternate hosts can still issue a receipt through their own kit.
    if (issue.handled) return;
    // Keep the common single-player case in its original fields.
    if (book.holder == null && book[key] == null && !book[key + 'Days']) book.holder = id;
    let own = book;
    if (book.holder !== id) {
      const passes = book.passes ||= {};
      // Prune only expired rentals. A festival voucher keeps its balance.
      const cutoff = Math.min(day, Math.floor((Date.now() + 9 * 36e5) / 864e5));
      for (const name in passes) {
        const r = passes[name];
        if (!r.voucher && r[key] < cutoff && !(r[key + 'Days']?.at(-1) >= cutoff)) delete passes[name];
      }
      own = passes['@' + id] ||= {};
    }
    rememberDay(own, key, day);
    if (voucher) own.voucher = (own.voucher || 0) + voucher;
    K.save?.();
  };
  issue.owner = id;
  const who = '@' + id;
  issue.stamp = book => {
    const previous = book?.[who];
    issue.paid = !!previous && hasDay(previous, key, day);
    if (issue.paid) return null;
    const rows = { ...book }, own = { ...previous }, extra = key + 'Days';
    // Returning from another game clock can make an earlier pass valid.
    const cutoff = Math.min(day, Math.floor((Date.now() + 9 * 36e5) / 864e5));
    for (const id in rows) {
      const r = rows[id];
      if (!r.voucher && r.ticket == null && r.rent < cutoff && !(r.rentDays?.at(-1) >= cutoff)) delete rows[id];
    }
    if (own[extra]) own[extra] = own[extra].slice();
    rememberDay(own, key, day);
    if (voucher) own.voucher = (own.voucher || 0) + voucher;
    rows[who] = own;
    return rows;
  };
  issue.bindWallet = q => { wallets.set(K, q); issue.handled = true; };
  return issue;
}

// Beach passes store their latest Korean calendar date as YYYY-MM-DD.
// Keep that field readable by older saves. Only ranges use integer days.
function dayNumber(date) {
  if (Number.isSafeInteger(date)) return date;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  return Date.parse(date + 'T00:00:00Z') / 864e5;
}

// Keep earlier reachable days as inclusive ranges when the clocks disagree.
export function hasDay(record, key, day) {
  if (record[key] === day) return true;
  const ranges = record[key + 'Days'];
  if (!Array.isArray(ranges)) return false;
  const n = dayNumber(day);
  for (let i = 0; i < ranges.length; i += 2) {
    if (n < ranges[i]) return false;
    if (n <= ranges[i + 1]) return true;
  }
  return false;
}

export function rememberDay(record, key, day) {
  const previous = dayNumber(record[key]), extra = key + 'Days';
  const today = Math.floor((Date.now() + 9 * 36e5) / 864e5);
  record[key] = day;
  const ranges = Array.isArray(record[extra]) ? record[extra] : [];
  // Discard days unreachable from either clock. Leave gaps unpaid.
  let expired = 0;
  while (expired < ranges.length && ranges[expired + 1] < today) expired += 2;
  if (expired) ranges.splice(0, expired);
  if (ranges.length) ranges[0] = Math.max(ranges[0], today);
  if (previous >= today) {
    let i = 0;
    while (i < ranges.length && ranges[i + 1] < previous - 1) i += 2;
    if (i === ranges.length || ranges[i] > previous + 1) ranges.splice(i, 0, previous, previous);
    else {
      ranges[i] = Math.min(ranges[i], previous);
      ranges[i + 1] = Math.max(ranges[i + 1], previous);
      if (ranges[i + 2] === previous + 1) ranges.splice(i + 1, 2);
    }
  }
  if (ranges.length) record[extra] = ranges;
  else delete record[extra];
}
