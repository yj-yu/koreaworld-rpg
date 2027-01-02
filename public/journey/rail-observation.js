import { openDirectory, button, element, tr } from './directory-controls.js';
import { RAIL_DATA } from './rail-data.js';
import { createRailObservations, seedRailVisits } from './rail-observation-core.js';

const css = `
.rail-observe{display:grid;gap:12px;max-width:680px}.rail-observe section{border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:12px;background:rgba(255,255,255,.04)}
.rail-observe .ro-head{display:flex;justify-content:space-between;gap:8px;align-items:center}.rail-observe .ro-head b{font-size:16px}.rail-observe small{color:#aeb8c7}.rail-observe select{width:100%;padding:10px;border-radius:9px;background:#101722;color:inherit;border:1px solid rgba(255,255,255,.2);font:inherit}
.rail-observe .ro-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px}.rail-observe button{width:100%;text-align:left}.rail-observe .ro-clue{display:grid;gap:5px;padding:10px;border:1px solid rgba(255,255,255,.12);border-radius:9px}.rail-observe .ro-clue.done{opacity:.55}.rail-observe .ro-badges{display:flex;flex-wrap:wrap;gap:6px}.rail-observe .ro-badge{padding:6px 8px;border-radius:999px;background:#244d4a;color:#c8fff0;font-size:12px}.rail-observe .ro-locked{opacity:.55;border-style:dashed}.rail-observe .ro-history{display:grid;gap:6px}.rail-observe .ro-history button{padding:8px}.rail-observe .ro-choice{padding:6px 0;border-bottom:1px solid rgba(255,255,255,.1)}
@media(max-width:560px){.rail-observe{font-size:14px}.rail-observe .ro-grid{grid-template-columns:1fr}}
`;

export function openRailObservation(options = {}, cd = {}) {
  const view = openDirectory('rail-observation', '역 현장 관찰 여행', '관찰 자료 불러오는 중');
  if (!view) return;
  const { dialog, status } = view;
  const style = element('style', dialog); style.textContent = css;
  const root = element('div', dialog, null, 'rail-observe');
  root.tabIndex = -1;
  const key = 'koop.rail-observation.v1';
  let previous = cd.railObservation;
  if (!previous) {
    try { previous = JSON.parse(localStorage.getItem(key)); } catch {}
  }
  const obs = createRailObservations(RAIL_DATA, seedRailVisits(previous || {}, cd.rail));
  const save = () => {
    cd.railObservation = obs.saved;
    try { localStorage.setItem(key, JSON.stringify(cd.railObservation)); } catch {}
    options.onChange?.(cd.railObservation);
    cd.save?.();
  };
  const render = (selected = obs.current || obs.stations[0]?.name) => {
    root.replaceChildren(); status.hidden = true;
    const p = obs.progress();
    const head = element('section', root);
    const top = element('div', head, null, 'ro-head');
    element('b', top, tr('역 현장 관찰 여행'));
    element('small', top, `${p.stations}역 · ${p.clues}/${p.totalClues}단서 · ${p.badges}/${p.totalBadges}배지 · ${p.revisits}재방문`);
    const select = element('select', head); select.setAttribute('aria-label', tr('관찰할 역'));
    for (const station of obs.stations) { const o = element('option', select); o.value = station.name; o.textContent = station.name; o.selected = station.name === selected; }
    select.onchange = () => render(select.value);
    const current = obs.visit(selected);
    save();
    const plan = obs.nextAction();
    const guidance = element('section', root);
    element('b', guidance, tr('이번 여행의 다음 행동'));
    element('small', guidance, plan.reason);
    if (plan.station && plan.station !== selected) {
      button(guidance, tr(plan.kind === 'revisit' ? '놓친 단서가 있는 역으로 이동' : '다음 관찰역 열기') + ' · ' + plan.station, () => render(plan.station));
    }
    const summary = obs.journeySummary();
    element('small', guidance, tr('전체 단서 진행률') + ' · ' + summary.clues + '/' + summary.totalClues + ' (' + summary.completion + '%)');
    const visit = element('section', root);
    element('div', visit, `${current.revisit ? tr('재방문') : tr('첫 방문')} · ${current.station.name}`, 'ro-head');
    element('small', visit, current.revisit ? tr('놓친 단서는 다시 관찰할 수 있습니다.') : tr('단서를 눌러 현장 관찰을 기록하세요.'));
    const clues = element('div', visit, null, 'ro-grid');
    for (const clue of current.pending) {
      const card = element('div', clues, null, 'ro-clue');
      element('small', card, clue.kind);
      element('span', card, clue.text);
      button(card, tr('이 단서 관찰'), () => { obs.observe(clue.id); save(); render(selected); });
    }
    if (!current.pending.length) element('small', visit, tr('이 역의 등록 단서를 모두 관찰했습니다.'));
    const collected = obs.allClues.filter(clue => clue.station.name === selected && obs.saved.clues[clue.id]);
    if (collected.length) {
      const done = element('details', visit); done.open = false;
      element('summary', done, tr('수집한 단서 다시 보기') + ' (' + collected.length + ')');
      for (const clue of collected) {
        const card = element('div', done, null, 'ro-clue done');
        element('small', card, clue.kind);
        element('span', card, clue.text);
      }
    }
    const revisit = element('section', root);
    element('b', revisit, tr('놓친 단서 재탐색'));
    const missedStations = obs.missedStations();
    if (!missedStations.length) {
      element('small', revisit, tr('현재까지 놓친 단서가 없습니다.'));
    } else {
      const missedGrid = element('div', revisit, null, 'ro-grid');
      for (const item of missedStations) button(missedGrid, `${item.name} · ${item.clues}${tr('개 단서')}`, () => render(item.name));
    }
    const choices = element('section', root);
    element('b', choices, tr('다음 목적지 선택'));
    const choiceGrid = element('div', choices, null, 'ro-grid');
    for (const option of current.destinations) button(choiceGrid, `${option.station} · ${option.direction === 'next' ? tr('다음') : tr('이전')}`, () => { obs.chooseDestination(selected, option.id); save(); render(option.station); });
    const catalogue = element('section', root);
    element('b', catalogue, tr('9개 철도 코스 도감'));
    for (const route of obs.catalogue()) {
      const row = element('div', catalogue, null, 'ro-choice');
      element('div', row, route.name + ' · ' + route.visited + '/' + route.stops + '역 · ' + route.clues + '/' + route.totalClues + '단서');
      const live = obs.routes.find(item => item.id === route.id);
      const target = live?.stops.find(station => {
        const report = obs.stationReport(station.name);
        return !report.visited || report.clues.some(clue => !clue.collected);
      });
      if (target) button(row, tr('이 코스의 다음 관찰역') + ' · ' + target.name, () => render(target.name));
      else element('small', row, tr('코스와 도감을 완성했습니다.'));
    }
    const badges = element('section', root);
    element('b', badges, tr('철도 여행 배지와 도감'));
    const badgeGrid = element('div', badges, null, 'ro-badges');
    const earned = new Set(Object.values(obs.saved.badges).map(b => b.name));
    const badgeNames = ['철길의 시작', '강변의 창', '산마을 기록', '항구의 시간', '옛 역사의 흔적', '생활선 탐방', '환승의 기억', '느린 여행자', '전국 철도 수첩', '다시 찾은 역', '단서 수집가', '노선 길잡이', '전국 철도 도감'];
    for (const name of badgeNames) element('span', badgeGrid, (earned.has(name) ? '✓ ' : '○ ') + name, earned.has(name) ? 'ro-badge' : 'ro-badge ro-locked');
    const history = element('section', root);
    element('b', history, tr('여행 기록'));
    const recent = element('div', history, null, 'ro-history');
    const arrivals = obs.saved.arrivals.slice(-6).reverse();
    if (!arrivals.length) element('small', recent, tr('역에 도착하면 방문 기록이 남습니다.'));
    for (const item of arrivals) button(recent, item.station + ' · ' + (item.first ? tr('첫 방문') : tr('재방문')), () => render(item.station));
    const choiceHistory = obs.saved.choiceHistory.slice(-5).reverse();
    for (const item of choiceHistory) {
      const row = element('div', history, null, 'ro-choice');
      element('small', row, tr('선택한 다음 목적지') + ' · ' + item.from + ' → ' + item.station);
    }
    root.focus({ preventScroll: true });
  };
  const initial = obs.stations.some(station => station.name === options.station) ? options.station : (obs.current || obs.stations[0]?.name);
  render(initial);
  return view;
}

