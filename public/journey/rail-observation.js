import { openDirectory, button, element, tr } from './directory-controls.js';
import { RAIL_DATA } from './rail-data.js';
import { createRailObservations } from './rail-observation-core.js';

const css = `
.rail-observe{display:grid;gap:12px;max-width:720px}.rail-observe section{border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:12px;background:rgba(255,255,255,.04)}
.rail-observe .ro-head{display:flex;justify-content:space-between;gap:8px;align-items:center}.rail-observe .ro-head b{font-size:16px}.rail-observe small{color:#aeb8c7}.rail-observe select{width:100%;padding:10px;border-radius:9px;background:#101722;color:inherit;border:1px solid rgba(255,255,255,.2);font:inherit}
.rail-observe .ro-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px}.rail-observe button{width:100%;text-align:left}.rail-observe .ro-clue{display:grid;gap:5px;padding:10px;border:1px solid rgba(255,255,255,.12);border-radius:9px}.rail-observe .ro-clue.done{opacity:.55}.rail-observe .ro-badges{display:flex;flex-wrap:wrap;gap:6px}.rail-observe .ro-badge{padding:6px 8px;border-radius:999px;background:#244d4a;color:#c8fff0;font-size:12px}
.rail-observe .ro-route{display:grid;gap:5px;padding:9px;border:1px solid rgba(255,255,255,.1);border-radius:9px}.rail-observe .ro-route progress{width:100%;height:8px}.rail-observe .ro-muted{opacity:.72}
@media(max-width:560px){.rail-observe{font-size:14px}.rail-observe .ro-grid{grid-template-columns:1fr}}
`;

function nearestStation(position, rail) {
  if (!position || !Array.isArray(rail?.stations)) return null;
  let best = null, distance = 250 ** 2;
  for (const station of rail.stations) {
    const d = (station.x - position.x) ** 2 + (station.z - position.z) ** 2;
    if (d <= distance) { best = station; distance = d; }
  }
  return best;
}

export function openRailObservation(options = {}, cd = {}) {
  const view = openDirectory('rail-observation', '역 현장 관찰 여행', '관찰 자료 불러오는 중');
  if (!view) return;
  const { dialog, status } = view;
  const style = element('style', dialog); style.textContent = css;
  const root = element('div', dialog, null, 'rail-observe');
  root.tabIndex = -1;
  const key = 'koop.rail-observation.v2';
  let previous = cd.railObservation;
  if (!previous) {
    try { previous = JSON.parse(localStorage.getItem(key) || localStorage.getItem('koop.rail-observation.v1')); } catch {}
  }
  const obs = createRailObservations(RAIL_DATA, previous || {});
  const currentPosition = nearestStation(options.position, cd.rail);
  const stationList = obs.observationStations;
  const positionName = currentPosition && stationList.some(station => station.name === currentPosition.name) ? currentPosition.name : null;
  const save = () => {
    cd.railObservation = obs.saved;
    try { localStorage.setItem(key, JSON.stringify(cd.railObservation)); } catch {}
    options.onChange?.(cd.railObservation);
    cd.save?.();
  };
  const render = (selected = (stationList.some(station => station.name === obs.current) && obs.current) || positionName || stationList[0]?.name) => {
    root.replaceChildren(); status.hidden = true;
    const current = obs.peek(selected);
    const p = obs.progress();
    const head = element('section', root);
    const top = element('div', head, null, 'ro-head');
    element('b', top, tr('역 현장 관찰 여행'));
    element('small', top, `${p.stations}/51역 · ${p.clues}/${p.totalClues}단서 · ${p.courses}/9코스`);
    const select = element('select', head); select.setAttribute('aria-label', tr('관찰할 역'));
    for (const station of stationList) { const o = element('option', select); o.value = station.name; o.textContent = station.name; o.selected = station.name === selected; }
    select.onchange = () => render(select.value);
    const visit = element('section', root);
    element('div', visit, `${current.revisit ? tr('재방문') : tr('미방문')} · ${current.station.name}`, 'ro-head');
    if (current.first) {
      element('small', visit, tr('역을 방문 기록해야 현장 단서를 관찰할 수 있습니다.'));
      button(visit, tr('이 역 방문 기록'), () => { obs.visit(selected); save(); render(selected); });
    } else {
      element('small', visit, current.pending.length ? tr('놓친 단서는 이 역을 다시 찾아 관찰할 수 있습니다.') : tr('이 역의 등록 단서를 모두 관찰했습니다.'));
    }
    if (positionName === selected && current.first) {
      button(visit, tr('현재 위치 역 방문'), () => { obs.visit(selected); save(); render(selected); });
    }
    if (!current.first) {
      const clues = element('div', visit, null, 'ro-grid');
      for (const clue of current.pending) {
        const card = element('div', clues, null, 'ro-clue');
        element('small', card, clue.kind);
        element('span', card, clue.text);
        button(card, tr('이 단서 관찰'), () => { obs.observe(clue.id); save(); render(selected); });
      }
    }

    const choices = element('section', root);
    element('b', choices, tr('다음 목적지 선택'));
    if (current.first) {
      element('small', choices, tr('먼저 이 역을 방문 기록하세요.'), 'ro-muted');
    } else {
      const choiceGrid = element('div', choices, null, 'ro-grid');
      for (const option of current.destinations) button(choiceGrid, `${option.station} · ${option.direction === 'next' ? tr('다음') : tr('이전')}`, () => {
        obs.chooseDestination(selected, option.id); save(); render(option.station);
      });
      const chosen = obs.saved.choices[selected];
      if (chosen) element('small', choices, `${tr('마지막 선택')}: ${chosen.station}`, 'ro-muted');
    }

    const routes = element('section', root);
    element('b', routes, tr('9개 지방 철도 코스 도감'));
    const routeGrid = element('div', routes, null, 'ro-grid');
    for (const route of obs.routes) {
      const progress = obs.courseProgress(route);
      const card = element('div', routeGrid, null, 'ro-route');
      element('span', card, route.name);
      element('small', card, `${progress.visited}/${progress.totalStations}역 · ${progress.clues}/${progress.totalClues}단서`);
      const bar = element('progress', card); bar.max = progress.totalStations; bar.value = progress.visited;
      const next = route.stops.find(station => !obs.saved.visits[station.name]);
      if (next) button(card, `${tr('다음 역')}: ${next.name}`, () => render(next.name));
      else element('small', card, `✓ ${tr('코스 배지 획득')}`);
    }

    const badges = element('section', root);
    element('b', badges, tr('철도 여행 배지와 도감'));
    const badgeGrid = element('div', badges, null, 'ro-badges');
    const earned = Object.values(obs.saved.badges).map(b => b.name);
    for (const name of earned) element('span', badgeGrid, `✓ ${name}`, 'ro-badge');
    if (!earned.length) element('small', badgeGrid, tr('코스의 모든 역을 방문하면 배지가 기록됩니다.'));
    root.focus({ preventScroll: true });
  };
  render();
  return view;
}
