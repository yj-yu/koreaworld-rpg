import { openDirectory, button, element, tr } from './directory-controls.js';
import { RAIL_DATA } from './rail-data.js';
import { createRailObservations } from './rail-observation-core.js';

const css = `
.rail-observe{display:grid;gap:12px;max-width:680px}
.rail-observe section{border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:12px;background:rgba(255,255,255,.04)}
.rail-observe .ro-head{display:flex;justify-content:space-between;gap:8px;align-items:center}
.rail-observe .ro-head b{font-size:16px}.rail-observe small{color:#aeb8c7}
.rail-observe select{width:100%;padding:10px;border-radius:9px;background:#101722;color:inherit;border:1px solid rgba(255,255,255,.2);font:inherit}
.rail-observe .ro-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px}
.rail-observe button{width:100%;text-align:left}.rail-observe .ro-clue{display:grid;gap:5px;padding:10px;border:1px solid rgba(255,255,255,.12);border-radius:9px}
.rail-observe .ro-badges{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:6px}
.rail-observe .ro-badge{padding:8px;border-radius:9px;background:#244d4a;color:#c8fff0;font-size:12px}
.rail-observe .ro-badge.locked{background:rgba(255,255,255,.06);color:#aeb8c7}
.rail-observe .ro-journal{display:grid;gap:5px;margin:8px 0 0;padding-left:18px}
@media(max-width:560px){.rail-observe{font-size:14px}.rail-observe .ro-grid{grid-template-columns:1fr}}
`;

export function openRailObservation(options = {}, cd = {}) {
  const view = openDirectory('rail-observation', '역 현장 관찰 여행', '관찰 자료 불러오는 중');
  if (!view) return;
  const { dialog, status } = view;
  const style = element('style', dialog); style.textContent = css;
  const root = element('div', dialog, null, 'rail-observe'); root.tabIndex = -1;
  const key = 'koop.rail-observation.v2';
  let previous = cd.railObservation;
  if (!previous) {
    try { previous = JSON.parse(localStorage.getItem(key)) || JSON.parse(localStorage.getItem('koop.rail-observation.v1')); } catch {}
  }
  const obs = createRailObservations(RAIL_DATA, previous || {});
  const save = () => {
    cd.railObservation = obs.saved;
    try { localStorage.setItem(key, JSON.stringify(cd.railObservation)); } catch {}
    options.onChange?.(cd.railObservation); cd.save?.();
  };
  const liveStation = name => cd.rail?.stations?.find(station => station.name === name);
  const travelTo = name => {
    const live = liveStation(name);
    if (typeof options.travel === 'function' && live && Number.isFinite(live.x) && Number.isFinite(live.z)) {
      dialog.close(); options.travel(live.x, live.z, live.name); return true;
    }
    if (typeof options.onRailDestination === 'function') {
      options.onRailDestination(name); return true;
    }
    return false;
  };
  const render = (selected = obs.current || obs.stations[0]?.name) => {
    root.replaceChildren(); status.hidden = true;
    const current = obs.visit(selected); const p = current.progress; save();
    const head = element('section', root), top = element('div', head, null, 'ro-head');
    element('b', top, tr('역 현장 관찰 여행'));
    element('small', top, p.stations + '/' + p.totalStations + '역 · ' + p.clues + '/' + p.totalClues + '단서 · ' + p.badges + '/' + p.totalBadges + '배지');
    const select = element('select', head); select.setAttribute('aria-label', tr('관찰할 역'));
    for (const station of obs.stations) { const o = element('option', select); o.value = station.name; o.textContent = station.name; o.selected = station.name === selected; }
    select.onchange = () => render(select.value);
    if (current.pending.length) button(head, tr('놓친 단서 다시 찾기'), () => render(selected));
    const visit = element('section', root);
    element('div', visit, (current.revisit ? tr('재방문') : tr('첫 방문')) + ' · ' + current.station.name, 'ro-head');
    element('small', visit, current.revisit ? tr('놓친 단서는 다시 관찰할 수 있습니다.') : tr('단서를 눌러 현장 관찰을 기록하세요.'));
    const clues = element('div', visit, null, 'ro-grid');
    for (const clue of obs.missed(selected).clues) {
      const card = element('div', clues, null, 'ro-clue');
      element('small', card, clue.kind); element('span', card, clue.text);
      button(card, tr('이 단서 관찰'), () => { obs.observe(clue.id); save(); render(selected); });
    }
    if (!current.pending.length) element('small', visit, tr('이 역의 등록 단서를 모두 관찰했습니다.'));
    const choices = element('section', root); element('b', choices, tr('다음 목적지 선택'));
    element('small', choices, tr('선택한 목적지는 여행 기록에 남고, 연결 정보가 있으면 실제 이동합니다.'));
    const choiceGrid = element('div', choices, null, 'ro-grid');
    for (const option of current.destinations) button(choiceGrid, option.station + ' · ' + (option.direction === 'next' ? tr('다음') : tr('이전')), () => {
      const next = obs.chooseDestination(selected, option.id); save();
      if (!travelTo(next.station)) render(next.station);
    });
    if (!current.destinations.length) element('small', choices, tr('연결된 코스의 목적지가 없습니다.'));
    const badges = element('section', root); element('b', badges, tr('철도 여행 배지와 도감'));
    const badgeGrid = element('div', badges, null, 'ro-badges');
    for (const badge of obs.badgeCatalog()) {
      const item = element('div', badgeGrid, null, 'ro-badge' + (badge.earned ? '' : ' locked'));
      element('b', item, (badge.earned ? '✓ ' : '○ ') + badge.name);
      if (badge.description) element('small', item, badge.description);
    }
    const journal = obs.journal();
    if (journal.length) {
      const log = element('section', root); element('b', log, tr('최근 여행 기록'));
      const list = element('ol', log, null, 'ro-journal');
      for (const entry of journal.slice(-5).reverse()) element('li', list, entry.from + ' → ' + entry.to);
    }
    root.focus({ preventScroll: true });
  };
  render();
  return view;
}
