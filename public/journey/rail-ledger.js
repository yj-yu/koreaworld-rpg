import { read } from '../app-ext/regional/lookup.js';
import { button, element, navigation, openDirectory, tr } from './directory-controls.js';
import { chooseStation, displayStation, stationPicker } from './rail-transfer-picker.js';
import { formatDay, nextStamp, unpackLedger } from './rail-ledger-core.js';
import { attachRailExpeditionArrivals } from './rail-expedition-bridge.js';
import { expeditions } from './rail-expedition-routes.js';

const source = new URL('./rail-ledger.json', import.meta.url);

function mount(view, options, rail, profiles, root) {
  const stamps = rail.saved;
  const stations = [...profiles.keys()];
  // Keep live station stamps and the expedition atlas on the same visit stream.
  // The bridge is attached once per rail core and also backfills stamps earned
  // before the station book was opened.
  if (!rail.__railExpeditionArrivals) {
    try { rail.__railExpeditionArrivals = attachRailExpeditionArrivals(rail, expeditions(rail, profiles)); } catch (error) { console.warn('[rail-expedition-bridge]', error); }
  }
  const picker = stationPicker(stations, options.position, window.__i18n);
  const labels = [tr('영업 개시'), tr('역사 준공'), tr('역명 변경')];
  const passengers = new Intl.NumberFormat(window.__i18n?.on ? 'en' : 'ko');

  function show(station) {
    root.replaceChildren();
    const name = displayStation(station);
    const record = profiles.get(station);
    const count = stations.reduce((n, s) => n + (stamps[s.name] ? 1 : 0), 0);
    const bar = element('div', root, null, 'md-bar');
    element('span', bar, tr('수첩의 역 도장') + ' ' + count + ' / ' + stations.length);
    button(bar, tr('역 찾기'), () => {
      chooseStation(root, picker, '역 찾기', show);
      button(root, tr('수첩으로 돌아가기'), () => show(station));
      root.querySelector('input').focus();
    });

    const ticket = element('div', root, null, 'ledger-ticket');
    const title = element('div', ticket, null, 'md-bar');
    element('strong', title, name);
    element('span', title, stamps[station.name] ? tr('도장 받음') : tr('도장 없음'), 'ledger-stamp');
    element('small', ticket, tr('2025년 간선여객열차 이용 인원'));
    const totals = element('div', ticket, null, 'ledger-counts');
    for (const [label, value] of [[tr('승차 인원'), record[1]], [tr('하차 인원'), record[2]]]) {
      const column = element('div', totals);
      element('small', column, label);
      element('b', column, passengers.format(value));
    }
    element('small', ticket, tr('코레일 연간 집계입니다. 광역전철과 ITX-청춘 등은 제외됩니다.'));
    if (record.length > 3) {
      const timeline = element('div', ticket, null, 'ledger-dates');
      element('b', timeline, tr('국가철도공단 연혁 중 일부'));
      for (let i = 3; i < record.length; i += 2) {
        const line = element('div', timeline);
        element('time', line, formatDay(record[i]));
        element('span', line, labels[record[i + 1]]);
      }
    }
    navigation(view.dialog, root, station, name, options);
    const english = window.__i18n?.on;
    const launch = button(root, english ? 'Station expeditions' : '역 탐방 여행', async () => {
      if (launch.disabled || !view.dialog.open || !root.contains(launch)) return;
      launch.disabled = true;
      try {
        const { openExpedition } = await import('./rail-expedition.js');
        if (!view.dialog.open || !root.contains(launch)) return;
        openExpedition(view.dialog, root, options, rail, profiles, (target = station) => show(target));
      } catch {
        if (!view.dialog.open) return;
        if (!root.contains(launch)) show(station);
        launch.disabled = false;
        launch.textContent = english ? 'Retry station expeditions' : '역 탐방 여행 다시 시도';
      }
    });
    launch.className = 'expedition-open';
    const next = nextStamp(station, profiles, stamps);
    if (next) {
      const preview = element('article', root);
      element('small', preview, tr('같은 노선의 미수집 역') + ' / ' + tr(next.line.name));
      button(preview, displayStation(next.station), () => show(next.station));
    }
    view.dialog.scrollTop = 0;
    root.focus({ preventScroll: true });
  }
  show(picker.nearest);
}

export function openRailLedger(options, cd) {
  const view = openDirectory('rail-ledger', '지역 역 도장 수첩', '등록 자료 불러오는 중');
  if (!view) return;
  const { dialog, status, controller } = view;
  const style = element('link', dialog);
  style.rel = 'stylesheet';
  style.href = new URL('./rail-ledger.css', import.meta.url).href;
  const root = element('div', dialog);
  root.tabIndex = -1;
  async function open() {
    root.replaceChildren();
    status.textContent = tr('등록 자료 불러오는 중');
    try {
      const data = await read(source, controller.signal, 12288);
      if (!dialog.open) return;
      const profiles = unpackLedger(data, cd.rail);
      mount(view, options, cd.rail, profiles, root);
      status.hidden = true;
    } catch {
      if (!dialog.open) return;
      status.textContent = tr('등록 자료를 불러오지 못했습니다.');
      root.replaceChildren();
      button(root, tr('다시 시도'), open);
    }
  }
  return open();
}
