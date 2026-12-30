// One receipt per saved place and day. Two prompts can be in reach at
// the same time, and even a single prompt can be run again before pay
// has loaded the purse. Keep the lock on the receipt, not on the button.
import { visitor } from '../lib/visitor.js';

const pending = new WeakSet();

export function daySale(K, key, date, price, available, message, remember) {
  const current = visitor(K);
  return async () => {
    if (!current()) return;
    const receipt = K.kept;
    if (pending.has(receipt)) return;
    const valid = () => current() && K.onFoot() && receipt === K.kept &&
      receipt[key] !== date && available(K.G().st.pos);
    if (!valid()) return;
    pending.add(receipt);
    try {
      // pay checks valid immediately before the debit. Once charged,
      // complete that same receipt, even if the prompt has gone away.
      if (!await K.pay(price, valid)) {
        if (valid()) K.say('가진 돈이 모자랍니다');
        return;
      }
      if (remember) remember(receipt, key, date);
      else receipt[key] = date;
      K.save();
      if (current()) K.say(message);
    } finally {
      pending.delete(receipt);
    }
  };
}
