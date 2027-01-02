import { location } from '../commissions.js';

// Keep side activities independent from paid orders and from one another.
// Reading a record, even one from a future version, never rewrites it.
export function archive(storage, book, section, codec) {
  const key = 'seoulworld-rpg.kiln.v1.practice.' + section + '.' + location(book.row);
  const stamp = book.orders.map(order => order.key).join('/');
  function saveText(data) {
    return JSON.stringify({ v: 1, stamp, data: codec.encode(data) });
  }
  let data = codec.fresh(book);
  let raw, mode = 'saved';
  try {
    raw = storage.getItem(key);
    if (raw !== null) {
      if (typeof raw !== 'string' || raw.length > 24000) throw Error('Large workshop record');
      const record = JSON.parse(raw);
      if (record?.v !== 1 || record.stamp !== stamp) throw Error('Different workshop');
      const candidate = codec.decode(book, record.data);
      if (saveText(candidate) !== raw) throw Error('Unexpected workshop fields');
      data = candidate;
    }
  } catch {
    mode = raw == null ? 'temporary' : 'protected';
  }
  let baseline = saveText(data), paused = false;
  function commit() {
    if (mode !== 'saved') return mode;
    const next = saveText(data);
    paused = next.length > 24000 || !codec.fits(data);
    if (paused) return 'long';
    if (next === baseline) return mode;
    try {
      if (storage.getItem(key) !== raw) return mode = 'stale';
      storage.setItem(key, next);
      baseline = raw = next;
    } catch {
      mode = 'temporary';
    }
    return mode;
  }
  return { data, commit, get mode() { return paused ? 'long' : mode; } };
}

export function notice(el, t, state) {
  el.textContent = {
    saved: t('이 기기에 진행 기록을 저장합니다.', 'Progress saves on this device.'),
    stale: t('다른 창에서 기록이 바뀌었습니다. 현재 연습은 저장되지 않습니다.',
      'Progress changed in another tab. This practice will not be saved.'),
    protected: t('읽을 수 없는 기록은 그대로 두고 연습합니다.',
      'Practice only. An unreadable record was left untouched.'),
    temporary: t('저장 공간을 사용할 수 없습니다. 닫으면 이번 연습이 사라집니다.',
      'Storage unavailable. This practice ends when you close the studio.'),
    long: t('기록이 너무 깁니다. 되돌리거나 다시 시작하면 저장할 수 있습니다.',
      'This round is too long to save. Undo moves or restart to resume saving.'),
  }[state];
  el.classList.toggle('kc-warning', state !== 'saved');
}

export function check(condition) {
  if (!condition) throw Error('Invalid workshop progress');
}

export function series(count, read, write) {
  return {
    fresh: () => ({ mode: 0, slots: Array(count).fill(null) }),
    encode: page => ({
      mode: page.mode,
      slots: page.slots.map(slot => {
        if (!slot) return null;
        const fields = write(slot);
        return fields.some(Boolean) ? fields : null;
      }),
    }),
    decode(book, value) {
      check(Number.isInteger(value?.mode) && value.mode >= 0 && value.mode < count);
      check(Array.isArray(value.slots) && value.slots.length === count);
      const slots = value.slots.map((slot, i) => slot === null ? null : read(book, i, slot));
      return { mode: value.mode, slots };
    },
    fits: page => page.slots.every(slot => !slot || write(slot).every(s => s.length <= 512)),
  };
}

// A tab and the journal must see the same in-memory round, including
// a practice round that could not be written to local storage.
export function shelves(storage) {
  const books = new WeakMap();
  return (book, section, codec) => {
    if (!books.has(book)) books.set(book, new Map());
    const records = books.get(book);
    if (!records.has(section)) records.set(section, archive(storage, book, section, codec));
    return records.get(section);
  };
}
