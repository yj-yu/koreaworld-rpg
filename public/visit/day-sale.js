// One receipt per saved place and day. Two prompts can be in reach at
// the same time, and even a single prompt can be run again before pay
// has loaded the purse. Keep the lock on the receipt, not on the button.
import { visitor } from '../lib/visitor.js';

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
