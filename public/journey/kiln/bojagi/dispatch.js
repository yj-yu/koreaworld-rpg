import { element } from '../../directory-controls.js';
import { manifest, loadParcel, parcelRoute } from './manifest.js';
import { arrows } from './cloth.js';
import { courses } from '../carriage/road.js';

export function dispatch(root, t, shelf, change) {
  const panel = element('div', root, null, 'kc-shipments');
  const picker = element('select', panel);
  picker.setAttribute('aria-label', t('포장별 배송 기록', 'Deliveries by wrap'));
  const info = element('p', panel);
  const receipt = element('strong', panel);
  receipt.setAttribute('role', 'status');
  const guests = new WeakMap();
  const letters = element('details', panel, null, 'kc-letters');
  element('summary', letters, t('받는 이의 편지', 'Letters from the recipient'));
  const paper = element('div', letters);
  const drafts = new WeakMap();
  let revision = 0;
  const destinations = () => {
    const completed = new Set();
    for (const [code, item] of list) {
      if (item.run.record.length) completed.add(parcelRoute(book.order, code).index);
    }
    return completed;
  };
  letters.ontoggle = async () => {
    const ticket = ++revision;
    if (!letters.open || letters.hidden || !selected) return;
    paper.textContent = t('편지를 펼치는 중', 'Opening the letter');
    try {
      const { reader } = await import('../letters/reader.js');
      if (revision !== ticket || !letters.open || !letters.isConnected || root.hidden) return;
      paper.replaceChildren();
      reader(paper, t, shelf, drafts, book, selected.index, destinations());
    } catch {
      if (revision === ticket) paper.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
    }
  };
  const glyphs = code => [...code].map(i => arrows[i]).join(' ');
  let list, selected, ledger, book;
  picker.onchange = () => change(picker.value ? { code: picker.value } : undefined);
  function open(current, request) {
    revision++;
    letters.open = false;
    letters.hidden = true;
    paper.replaceChildren();
    book = current;
    if (book.row) {
      ledger = shelf(book, 'parcel', manifest);
      list = ledger.data[book.state.selected];
    } else {
      if (!guests.has(book)) guests.set(book, new Map());
      list = guests.get(book);
      ledger = null;
    }
    selected = null;
    if (request && typeof request === 'object') {
      const { code, round } = request;
      const road = round === undefined ? parcelRoute(book.order, code) :
        loadParcel(list, book.order, round, code);
      if (road && list.has(code)) selected = road;
    }
    panel.hidden = !list.size;
    info.hidden = receipt.hidden = !selected;
    if (list.size) {
      picker.replaceChildren();
      element('option', picker, t('연습 수레로 돌아가기', 'Practice cart')).value = '';
      for (const code of list.keys()) {
        const route = parcelRoute(book.order, code);
        element('option', picker, glyphs(code) + ' / ' + t(...courses[route.index].name)).value = code;
      }
      picker.value = selected?.parcel.code ?? '';
    }
    if (!selected) return null;
    const { code, extra, turns } = selected.parcel;
    info.textContent = t('솔기 방향 전환 ', 'Seam turns ') + turns +
      t(' / 완충재 +', ' / Pads +') + extra.pads + t(' / 기력 +', ' / Energy +') + extra.energy +
      t(' / 세 구간마다 옆바람', ' / Crosswind every third segment after the start');
    return { road: selected, run: list.get(code).run, archive: ledger };
  }
  function update(step) {
    if (!selected) return;
    const completed = destinations();
    letters.hidden = !list.get(selected.parcel.code).run.record.length;
    const caption = step.status === 'delivered'
      ? t('인수증 / ', 'Received / ') + t(...book.order.form.title) + ' / ' + step.state.ticks + t('시간', ' ticks')
      : t('포장 배송', 'Wrapped delivery');
    receipt.textContent = caption + t(' / 도착지 ', ' / Destinations ') + completed.size + '/3' +
      (completed.size === 3 ? t(' / 세 길의 도공', ' / Potter of three roads') : '');
  }
  return { open, update };
}
