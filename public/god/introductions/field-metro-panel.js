import { capitalIndex, fieldTrips, estimates } from './field-metro.js';
import { cardinal } from './field-chart.js';
import { sight } from './field-course.js';

const english = {
  신분당: 'Shinbundang', 신림: 'Sillim', 공항: 'AREX', 경의중앙: 'Gyeongui-Jungang',
  우이신설: 'Ui-Sinseol', 수인분당: 'Suin-Bundang', 경춘: 'Gyeongchun', 인천1: 'Incheon 1',
  인천2: 'Incheon 2', 경강: 'Gyeonggang', 서해: 'Seohae', 김포골드: 'Gimpo Gold',
  용인: 'EverLine', 의정부: 'U Line', 자기부상: 'Maglev',
};

let network;
export async function metroPanel(ui, root, from, to, pin, ticket, remaining) {
  const { tr, add, signal } = ui;
  const active = () => !signal.aborted && root.isConnected && ticket();
  if (!network) {
    const response = await fetch(new URL('../../data/subway-stations.json', import.meta.url), { signal });
    if (!response.ok) throw Error('Station data unavailable');
    const city = await response.json();
    if (!active()) return;
    network = capitalIndex(city);
  }
  const { stations, lines } = network;
  const minutes = seconds => Math.ceil(seconds / 60) + tr('분', ' min');
  const metres = d => Math.round(d) + ' m';
  const line = id => tr(lines[id].name, english[id] || (/^\d+$/.test(id) ? 'Line ' + id : id));
  const name = (id, service) => {
    const station = stations.get(id);
    const raw = station.codes?.[service] ?? Object.values(station.codes ?? {})[0];
    const code = raw && !/[가-힣]/.test(raw) ? raw : '';
    const short = station.signEn || (code ? 'Station' : id);
    return tr(station.name, short) + (code ? ' [' + code + ']' : '');
  };
  function doorText(door, service, entering, from, to) {
    const point = entering ? from : door.place;
    const end = entering ? door.place : to;
    const ref = door.ref ? tr(door.ref + '번 출구', 'Exit ' + door.ref) : tr('출입구', 'Entrance');
    return name(door.id, service) + ' / ' + ref + ' / ' + cardinal(tr, sight(point, end).sector) +
      ' ' + metres(door.metres);
  }
  function button(parent, key, title, run) {
    const b = add(parent, 'button', title);
    b.type = 'button';
    b.dataset.key = key;
    b.onclick = () => { if (active()) run(); };
    return b;
  }
  function select(parent, key, title, options, value, run) {
    const field = add(parent, 'select');
    field.dataset.key = key;
    field.setAttribute('aria-label', title);
    for (const opt of options) add(field, 'option', opt.title).value = opt.id;
    field.value = String(value);
    field.onchange = () => { if (active()) run(field.value); };
  }
  const goals = {
    time: tr('예상 시간 우선', 'Shortest estimate'),
    changes: tr('환승 최소', 'Fewest changes'),
    walk: tr('도보 최소', 'Least access walking'),
  };
  const state = { limit: 1200, changes: 2, closed: new Set() };
  let version = 0;
  root.replaceChildren();
  const title = add(root, 'strong', tr('지하철로 가는 길', 'Metro options'));
  title.dataset.key = 'railReady';
  add(root, 'small', tr('역 앞뒤의 직선 보행 거리와 게임 운행 계통으로 비교합니다. 출입구 위치에 추정값이 포함됩니다.',
    'Uses straight-line access walks and in-game services. Some entrances are approximate.'));
  const bounds = add(root, 'nav');
  select(bounds, 'railLimit', tr('한쪽 도보 한도', 'Walk limit at each end'),
    [400,800,1200,2000,3000].map(id => ({ id, title: tr('각각 ', 'Each end ') + metres(id) })),
    state.limit, n => { state.limit = Number(n); search(); });
  select(bounds, 'railChanges', tr('환승 한도', 'Change limit'),
    [0,1,2,3].map(id => ({ id, title: tr('환승 최대 ' + id + '회', 'Max changes ' + id) })),
    state.changes, n => { state.changes = Number(n); search(); });
  const note = add(root, 'details');
  add(note, 'summary', tr('예상 시간 계산법', 'Time assumptions'));
  const e = estimates;
  add(note, 'p', tr('도보 분당 ' + e.metresPerMinute + 'm, 한 정거장 ' + e.stopSeconds +
    '초, 출입과 첫 대기 ' + e.accessSeconds + '초, 갈아탈 때마다 ' + e.transferSeconds +
    '초로 추정합니다. 실제 열차 시각과 도로 우회는 반영하지 않습니다.',
    'Walking ' + e.metresPerMinute + ' m/min, ' + e.stopSeconds + ' s per stop, ' + e.accessSeconds +
    ' s for entry and first wait, ' + e.transferSeconds + ' s per change. No live departures or street detours.'));
  add(note, 'small', tr('역을 제외하면 그 역에서 승하차와 환승만 막습니다. 열차는 통과할 수 있습니다.',
    'Excluded stations allow through trains but no boarding, transfers or exits.'));
  const output = add(root, 'div');
  const changes = add(root, 'nav');
  const result = add(root, 'div');
  const tour = add(root, 'div');
  function show(plan, n, parent = result, a = from, b = to, trace = true) {
    const card = add(parent, 'article');
    if (plan.goals) add(card, 'strong', plan.goals.map(g => goals[g]).join(' / '));
    add(card, 'p', minutes(plan.seconds) + tr(' 예상 / 도보 ', ' estimated / walk ') + metres(plan.walk) +
      tr(' / 환승 ', ' / Changes ') + plan.changes);
    add(card, 'p', tr('입구까지 ', 'Walk to ') + doorText(plan.start, plan.legs[0].line, true, a, b));
    const avoid = new Set([plan.start.id]);
    for (const leg of plan.legs) {
      const last = leg.stations.at(-1);
      avoid.add(last);
      const row = add(card, 'div');
      row.style.borderLeft = '5px solid ' + lines[leg.line].color;
      row.style.paddingLeft = '8px';
      add(row, 'strong', line(leg.line) + ' / ' + name(leg.stations[0], leg.line) + ' → ' + name(last, leg.line));
      add(row, 'p', tr('다음 역 ', 'Next ') + name(leg.direction, leg.line) +
        tr(' / 정거장 ', ' / Stops ') + (leg.stations.length - 1));
      const list = add(row, 'details');
      add(list, 'summary', tr('지나는 역', 'All stops'));
      add(list, 'p', leg.stations.map(id => name(id, leg.line)).join(' → '));
    }
    add(card, 'p', tr('출구에서 목적지까지 ', 'Walk from ') + doorText(plan.exit, plan.legs.at(-1).line, false, a, b));
    const actions = add(card, 'nav');
    if (pin && trace) button(actions, 'railPin' + n, tr('큰 지도에 경로 표시', 'Trace on world map'), () => {
      pin({ start: plan.start.place, exit: plan.exit.place, segments: plan.legs.map(l => ({
        color: lines[l.line].color, points: l.stations.map(id => {
          const { lat, lon } = stations.get(id);
          return { lat, lon };
        }),
      })) });
    });
    for (const [k, id] of [...avoid].entries()) {
      button(actions, 'railAvoid' + n + '_' + k, tr('제외 ', 'Exclude ') + name(id), () => {
        state.closed.add(id);
        search();
      });
    }
  }
  async function search() {
    const current = ++version;
    tour.replaceChildren();
    changes.replaceChildren();
    for (const [i,id] of [...state.closed].entries()) {
      button(changes, 'railReopen' + i, tr('다시 이용 ', 'Restore ') + name(id), () => {
        state.closed.delete(id);
        search();
      });
    }
    result.replaceChildren();
    delete result.dataset.key;
    output.textContent = tr('지하철 경로 계산 중', 'Checking metro connections');
    await new Promise(resolve => setTimeout(resolve, 0));
    if (!active() || current !== version) return;
    const trips = fieldTrips(network, from, to, state);
    output.textContent = tr('바로 걷기 ', 'Direct walk ') + metres(trips.direct.walk) + ' / ' +
      minutes(trips.direct.seconds);
    if (!trips.plans.length) {
      const reason = trips.reason === 'changes' ? tr('환승 한도를 늘려 보세요.', 'Try more changes.') :
        trips.reason === 'start' ? tr('출발지에서 역까지 도보 한도를 늘려 보세요.', 'Allow a longer walk to the first station.') :
          tr('마지막 역에서 목적지까지 도보 한도를 늘려 보세요.', 'Allow a longer walk from the last station.');
      add(result, 'p', reason, 'warn');
    } else {
      if (trips.direct.seconds <= trips.plans[0].seconds) add(result, 'p',
        tr('직선거리 기준으로 걸어가는 편이 빠릅니다.', 'Direct walking has the shorter estimate.'), 'ok');
      trips.plans.forEach((p,i) => show(p,i));
    }
    result.dataset.key = 'railResults';
    result.dataset.revision = String(current);
    if (remaining?.length > 1) {
      const start = button(tour, 'trailStart', tr('남은 코스 전체 계획', 'Plan the remaining trail'), async () => {
        const valid = () => active() && version === current;
        start.disabled = true;
        try {
          const { trailPanel } = await import('./field-itinerary-panel.js');
          if (valid()) await trailPanel({ add, tr, select, button, show, valid, network, state,
            root: tour, from, remaining, minutes, metres });
        } catch {
          if (!valid()) return;
          tour.replaceChildren(start);
          start.disabled = false;
          add(tour, 'p', tr('계획을 다시 요청하세요.', 'Try planning again.'));
        }
      });
    }
  }
  await search();
}
