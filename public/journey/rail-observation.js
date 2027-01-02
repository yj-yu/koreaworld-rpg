import { openDirectory, button, element, tr } from './directory-controls.js';
import { RAIL_DATA } from './rail-data.js';
import { createRailObservations } from './rail-observation-core.js';

const css = `
.rail-observe{display:grid;gap:12px;max-width:680px}.rail-observe section{border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:12px;background:rgba(255,255,255,.04)}
.rail-observe .ro-head{display:flex;justify-content:space-between;gap:8px;align-items:center}.rail-observe .ro-head b{font-size:16px}.rail-observe small{color:#aeb8c7}.rail-observe select{width:100%;padding:10px;border-radius:9px;background:#101722;color:inherit;border:1px solid rgba(255,255,255,.2);font:inherit}
.rail-observe .ro-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px}.rail-observe button{width:100%;text-align:left}.rail-observe .ro-clue{display:grid;gap:5px;padding:10px;border:1px solid rgba(255,255,255,.12);border-radius:9px}.rail-observe .ro-clue.done{opacity:.55}.rail-observe .ro-badges{display:grid;gap:6px}.rail-observe .ro-badge{padding:6px 8px;border-radius:999px;background:#244d4a;color:#c8fff0;font-size:12px}.rail-observe .ro-badge.locked{background:rgba(255,255,255,.07);color:#8d98a8}.rail-observe .ro-route{display:grid;gap:5px;padding:9px;border-left:3px solid #345c88;background:rgba(12,27,43,.45);border-radius:7px}.rail-observe .ro-route small{display:flex;justify-content:space-between;gap:8px}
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
  const obs = createRailObservations(RAIL_DATA, previous || {});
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
    element('small', top, `${p.stations}역 · ${p.clues}/${p.totalClues}단서 · ${p.badges}/${p.totalBadges}배지`);
    const select = element('select', head); select.setAttribute('aria-label', tr('관찰할 역'));
    for (const station of obs.stations) { const o = element('option', select); o.value = station.name; o.textContent = station.name; o.selected = station.name === selected; }
    select.onchange = () => render(select.value);
    const current = obs.visit(selected);
    save();
    const visit = element('section', root);
    element('div', visit, `${current.revisit ? tr('재방문') : tr('첫 방문')} · ${current.station.name}`, 'ro-head');
    if (obs.saved.revisits?.[selected]) element('small', visit, `${tr('재방문 횟수')} ${obs.saved.revisits[selected]}`);
    element('small', visit, current.revisit ? tr('놓친 단서는 다시 관찰할 수 있습니다.') : tr('단서를 눌러 현장 관찰을 기록하세요.'));
    const clues = element('div', visit, null, 'ro-grid');
    for (const clue of current.pending) {
      const card = element('div', clues, null, 'ro-clue');
      element('small', card, clue.kind);
      element('span', card, clue.text);
      button(card, tr('이 단서 관찰'), () => { obs.observe(clue.id); save(); render(selected); });
    }
    if (!current.pending.length) element('small', visit, tr('이 역의 등록 단서를 모두 관찰했습니다.'));
    const choices = element('section', root);
    element('b', choices, tr('다음 목적지 선택'));
    const choiceGrid = element('div', choices, null, 'ro-grid');
    const chosen = obs.saved.choices[selected];
    if (chosen) element('small', choices, `${tr('이번 역에서 기록한 다음 목적지')} · ${chosen.station}`);
    for (const option of current.destinations) button(choiceGrid, `${option.station} · ${option.direction === 'next' ? tr('다음') : tr('이전')}`, () => { obs.chooseDestination(selected, option.id); save(); render(option.station); });
    const missed = obs.missedStations();
    const revisit = element('section', root);
    element('b', revisit, tr('놓친 단서 다시 찾기'));
    element('small', revisit, missed.length ? tr('이미 방문한 역을 다시 열어 남은 현장 단서를 수집하세요.') : tr('현재 놓친 단서가 없습니다.'));
    if (missed.length) {
      const missedGrid = element('div', revisit, null, 'ro-grid');
      for (const item of missed) button(missedGrid, `${item.station.name} · ${item.clues.length}${tr('개 단서 남음')}`, () => render(item.station.name));
    }
    const badges = element('section', root);
    element('b', badges, tr('철도 여행 배지와 도감'));
    const badgeGrid = element('div', badges, null, 'ro-badges');
    const earned = new Set(Object.values(obs.saved.badges).map(b => b.name));
    for (const route of obs.compendium()) {
      const card = element('div', badgeGrid, null, 'ro-route');
      element('b', card, `${route.earned ? '✓' : '○'} ${route.badge}`, `ro-badge${route.earned ? '' : ' locked'}`);
      element('small', card, `${route.name} · ${route.stations}/${route.totalStations}역 · ${route.clues}/${route.totalClues}단서`);
    }
    for (const [id, badge] of Object.entries(obs.saved.badges).filter(([id]) => !obs.routes.some(route => route.id === id))) {
      element('span', badgeGrid, `✓ ${badge.name}`, 'ro-badge');
    }
    if (!earned.size) element('small', badgeGrid, tr('코스 전체를 방문하면 배지가 기록됩니다.'));
    root.focus({ preventScroll: true });
  };
  render();
  return view;
}
