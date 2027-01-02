import { journal } from './journal.js';
import { alternativesFor, describe, formatClock, options, outcome } from './engine.js';

const copy = {
  ko: { title: '봉양역 막차 연결', save: '저장됨', cancel: '닫기', again: '다시 계획하기', miss: '막차를 놓쳤습니다' },
  en: { title: 'Bongyang late-night connection', save: 'Saved', cancel: 'Close', again: 'Plan again', miss: 'The last train was missed' }
};

export function openBongyangLateNight({ storage, english = false, back = () => {}, addCard, day = 5, minute = 23 * 60 + 55 } = {}) {
  if (typeof addCard !== 'function') throw new TypeError('addCard callback is required');
  const lang = english ? copy.en : copy.ko;
  const book = journal({ store: storage, day, minute });
  let closed = false;
  const render = () => {
    if (closed) return;
    const state = book.state;
    const info = describe(state, english);
    const extra = state.status === 'replanning'
      ? (english ? alternativesFor(state).map(a => `${a.reason}: ${a.departureText}`).join(' / ') : alternativesFor(state).map(a => `${a.reason}: ${a.departureText}`).join(' / '))
      : state.status === 'arrived' ? (english ? 'You reached the destination.' : '목적지에 도착했습니다.')
      : state.status === 'cancelled' ? (english ? 'The trip was cancelled.' : '여정을 취소했습니다.')
      : '';
    const rows = options(state);
    const buttons = rows.map(row => [row.label, () => {
      if (closed) return;
      if (row.key === 'cancel') book.act('cancel');
      else if (row.key === 'restart') book.reset();
      else book.act(row.key);
      if (row.key === 'cancel') closed = true;
      render();
      if (closed) back();
    }]);
    if (state.status === 'replanning') buttons.unshift([lang.again, () => { book.reset(); render(); }]);
    addCard(true, lang.title, `${info.heading} · ${info.time} · ${extra || lang.save}`, buttons);
  };
  render();
  return { close() { closed = true; back(); }, resume() { closed = false; render(); }, get state() { return book.state; } };
}
