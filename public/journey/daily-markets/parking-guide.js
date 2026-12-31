import { element, button } from '../directory-controls.js';
import { loadLots } from './parking-data.js';

export async function parkingGuide({dialog, region, rows, signal, options, display, refresh, tools}) {
  const index = await loadLots(region, rows, options.toXZ, signal);
  if (signal.aborted || !dialog.open) return;
  const en = window.__i18n?.on;
  const fees = en ? ['Free', 'Paid', 'Mixed rates'] : ['무료', '유료', '혼합 요금'];
  let mode = 'nearest';
  tools.replaceChildren();
  if (!index.size) {
    element('small', tools, en ? 'No matching public lots.' : '연결된 공영주차장이 없어요.');
    return;
  }
  const buttons = element('div', tools, null, 'md-actions');
  const note = element('small', tools);
  const modes = new Map();
  function choose(value) {
    if (!dialog.open || signal.aborted) return;
    mode = value;
    for (const [id,b] of modes) {
      b.setAttribute('aria-pressed', String(id === value));
      b.disabled = id === value;
    }
    note.textContent = !value ? '' : en
      ? 'MOIS / Within 350 m in a straight line. Listed capacity and fees only. Check opening hours and availability.'
      : '행정안전부 / 직선거리 350 m 이내입니다. 등록 면수와 요금 구분만 표시하며 영업시간과 빈자리는 확인이 필요해요.';
    refresh();
  }
  for (const [id,label] of [['', en ? 'All' : '전체'], ['nearest', en ? 'Nearest lot' : '가까운 곳'],
    ['free', en ? 'Free only' : '무료만']]) {
    modes.set(id, button(buttons, label, () => choose(id)));
  }
  function draw(article, market) {
    if (!mode) return;
    const lot = index.get(market)?.[mode];
    if (!lot) return;
    const name = display(lot.name);
    element('div', article, name + ' / ' + lot.gap + ' m');
    element('small', article, fees[lot.fee] + ' / ' + lot.bays + (en ? ' spaces' : '면'));
    if (options.mark) {
      const actions = element('div', article, null, 'md-actions');
      const label = en ? 'Show parking on map' : '주차장 지도에 표시';
      button(actions, label, () => {
        if (!dialog.open || signal.aborted || !dialog.contains(actions)) return;
        dialog.close();
        options.mark(lot.x, lot.z, lot.name);
      }).setAttribute('aria-label', label + ' ' + name);
    }
  }
  return {
    start: () => choose('nearest'),
    reset: () => choose(''),
    includes: market => !mode || !!index.get(market)?.[mode],
    draw,
  };
}
