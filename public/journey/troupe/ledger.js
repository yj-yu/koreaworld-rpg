import { methods } from './textile-tour.js';
import { seasons } from './residencies.js';
import { staffLabel } from './green-room.js';
import { exhibits } from './gallery-calls.js';
import { commissions } from './dispatch.js';
import { galas } from './gala.js';
import { calls } from './prompts.js';
import { element, button } from '../directory-controls.js';
import { lookup, transport, days } from './venues.js';
import { plays } from './repertoire.js';
import { kit, distinctions, ticket, resumeTour } from './circuit.js';

export function label(t, row) {
  if (row.textile) return t(...methods.find(m => m.id === row.textile.type).name);
  if (row.stamp) return t(...seasons.get(row.stamp.id).name) + ' / ' + (row.stamp.index + 1);
  if (row.crew) return staffLabel(t, row.crew);
  if (row.gallery) return t(...exhibits.get(row.gallery.house).title) + ' ★' + row.gallery.stars;
  if (row.letter) {
    const story = commissions.find(entry => entry.id === row.letter.id);
    const { stage, choice } = row.letter;
    return stage === 2 ? t(...story.keepsake) :
      t(...(stage === 0 ? story.offers : story.tasks)[choice].label);
  }
  if (typeof row.show?.index === 'string') {
    const call = row.show.index.startsWith('gala/') ? galas.find(item => item.id === row.show.index.slice(5)) :
      calls.find(item => item.id === row.show.index);
    return t(...call.title) + ' ★' + row.show.stars;
  }
  if (row.show) return t(...plays[row.show.index].title) + ' ★' + row.show.stars;
  if (row.to) return t(...transport[row.mode].title) + ' → ' + t(...lookup.get(row.to).city);
  if (row.item) return t(...kit.find(item => item.id === row.item).name);
  return row.action === 'street' ? t('거리 공연', 'Busk') : t('휴식과 수선', 'Rest and mend');
}

export function logbook(parent, t, onChange) {
  const panel = element('details', parent, null, 'st-ledger');
  const heading = element('summary', panel);
  const targets = element('div', panel, null, 'st-deck');
  const note = element('p', panel);
  const records = element('ol', panel);
  const undo = button(panel, t('마지막 행동 되돌리기', 'Undo last action'), () => {
    const prior = resumeTour(ticket(tour).split('|').slice(0, -1).join('|'));
    if (prior) onChange(prior);
  });
  let tour;
  return state => {
    tour = state;
    const badges = distinctions(state);
    const wins = badges.filter(goal => goal.value >= goal.target);
    heading.textContent = t('순회 장부와 훈장 ', 'Ledger and medals ') + wins.length + ' / ' + badges.length;
    targets.replaceChildren();
    for (const goal of badges) {
      const card = element('div', targets, null, 'st-record');
      element('strong', card, (goal.value >= goal.target ? '★ ' : '') + t(...goal.title));
      const meter = element('progress', card);
      meter.setAttribute('aria-label', t(...goal.title));
      meter.max = goal.target;
      meter.value = goal.value;
      element('span', card, goal.value + ' / ' + goal.target);
    }
    records.replaceChildren();
    let gross = 0, cost = 0;
    for (const row of state.log) {
      gross += Math.max(0, row.income);
      cost += Math.max(0, -row.income);
      const entry = element('li', records);
      element('strong', entry, row.day + ' / ' + t(...lookup.get(row.from).city) + ' / ' + label(t, row));
      element('div', entry, (row.income >= 0 ? '+' : '') + row.income +
        t(' / 잔액 ', ' / Balance ') + row.balance + t(' / 관객 ', ' / Guests ') + row.guests);
    }
    note.textContent = t('시작금 55 / 순수입 합계 ', 'Start 55 / Gains ') + gross +
      t(' / 지출 ', ' / Outgoings ') + cost + t(' / 잔액 ', ' / Balance ') + state.coins;
    undo.disabled = !state.log.length;
    if (state.day > days) panel.open = true;
  };
}

const tourKey = 'koop.shadow.circuit.v1';

export function storageDesk(parent, t, fresh, change) {
  let initial = fresh();
  let raw = null;
  let storage;
  const panel = element('details', parent, null, 'st-ticket');
  element('summary', panel, t('순회표 저장과 불러오기', 'Save or load an itinerary'));
  element('p', panel, t('순회표에는 공연 동선과 지출 내역이 들어갑니다. 다른 기기에서 이어서 진행할 수 있습니다.',
    'Your itinerary includes stage routes and spending. Use it to continue on another device.'));
  const share = element('textarea', panel);
  share.setAttribute('aria-label', t('내 순회표', 'My itinerary'));
  share.readOnly = true;
  share.onfocus = () => share.select();
  const field = element('textarea', panel);
  field.setAttribute('aria-label', t('받은 순회표', 'Incoming itinerary'));
  field.maxLength = 38000;
  const status = element('output', panel);
  const prompt = element('div', panel, null, 'st-record');
  prompt.hidden = true;
  let pending;
  function prepare(next) {
    prompt.hidden = !next;
    pending = next;
    status.textContent = next ? t(...lookup.get(next.at).city) + ' / ' + (next.day - 1) + t('일 경과', ' days elapsed') :
      t('동선 또는 지출이 맞지 않습니다. 현재 순회를 유지합니다.',
        'Invalid route or expenses. Your current tour is unchanged.');
  }
  button(panel, t('순회표 검사', 'Check itinerary'), () => prepare(resumeTour(field.value.trim())));
  button(panel, t('달력의 지역과 달로 새 순회', 'New tour from the calendar'), () => prepare(fresh()));
  element('span', prompt, t('지금 순회표를 교체할까요? 지역 공연 기록은 유지됩니다.',
    'Replace this itinerary? Regional performance records will remain.'));
  button(prompt, t('교체하기', 'Replace'), () => {
    if (!pending) return;
    const next = pending;
    field.value = '';
    change(next);
  });
  function cancel() {
    status.textContent = '';
    pending = null;
    prompt.hidden = true;
  }
  button(prompt, t('취소', 'Cancel'), cancel);
  field.oninput = cancel;
  const message = element('small', parent, null, 'st-audience');
  const manual = t('자동 저장을 사용할 수 없습니다. 순회표를 복사해 주세요.',
    'Autosave unavailable. Copy your itinerary to keep it.');
  try {
    storage = window.localStorage;
    raw = storage.getItem(tourKey);
    if (raw !== null) {
      const saved = resumeTour(raw);
      if (saved) initial = saved;
      else {
        storage = null;
        message.textContent = t('기기의 순회표를 복원할 수 없어 덮어쓰지 않았습니다.',
          'Unreadable itinerary left untouched.') + ' ' + manual;
      }
    }
  } catch {
    storage = null;
    message.textContent = manual;
  }
  share.value = ticket(initial);
  function save(next) {
    cancel();
    share.value = ticket(next);
    if (!storage) return;
    try {
      if (storage.getItem(tourKey) !== raw) {
        storage = null;
        message.textContent = t('다른 창의 변경을 보호했습니다. 이 창의 순회표는 직접 복사하세요.',
          'Changes in another tab protected. Copy this itinerary manually.');
        return;
      }
      storage.setItem(tourKey, share.value);
      raw = share.value;
      message.textContent = t('이 기기에 순회표를 저장했습니다.', 'Itinerary saved on this device.');
    } catch {
      storage = null;
      message.textContent = manual;
    }
  }
  return { initial, save };
}
