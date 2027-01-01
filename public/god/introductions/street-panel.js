import {
  sources, walkers, streets, nodes, works, details, budget, inspectionSeconds,
} from './street-course.js';
import { neighbourhood, cost, compare, design } from './street-walk.js';
import { streetMap, perspective } from './street-view.js';

const area = neighbourhood();
let index = 0, departure = 0, preview = -1, draft = null, selected = null;
let notice = null;
const clock = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
const pathName = path => path.map(i => 'ABC'[i]).join(' → ');

export function streetPanel(ui) {
  const { tr, main, add, action, select } = ui;
  const say = pair => tr(...pair);
  const trip = area.snapshot();
  const reports = area.reports, built = area.built, complete = area.complete;
  const start = side => {
    area.start(side, departure);
    preview = -1;
    index = 0;
    notice = null;
  };
  const home = () => {
    area.leave();
    draft = selected = notice = null;
    preview = -1;
  };
  const fmt = seconds => clock(seconds) + tr(' (분:초)', ' (min:sec)');
  function settings() {
    const bar = add(main, 'nav');
    add(bar, 'small', tr('출발 시각', 'Start time'));
    select(bar, 'streetStart', tr('출발 시각', 'Start time'),
      [0, 15, 30, 45].map(s => '08:00:' + String(s).padStart(2, '0')), departure / 15,
      i => { departure = i * 15; selected = null; });
  }
  function key() {
    add(main, 'small', tr('주황은 제보, 체크는 공사 완료, 점선은 예상 경로입니다.',
      'Orange marks a report, ticks mark completed work, dashes show a forecast.'));
  }
  function references() {
    const box = add(main, 'details');
    add(box, 'summary', tr('가상 거리와 신호 계산', 'Street model and sources'));
    add(box, 'p', tr('가상의 솔빛역에서 병원까지 기준 길이 500 m입니다. 실제 길 안내가 아닙니다. 인물별 속도와 눈높이, 턱 높이, 신호 주기와 위치는 게임용 추정입니다.',
      'A fictional 500 m corridor, not navigation advice. Personal speeds, eye heights, kerbs, signal cycles and offsets are game estimates.'));
    add(box, 'p', tr('서울시 자료의 설계 속도 1, 0.8, 0.7 m/s를 참고했습니다. 녹색은 진입 7초에 횡단 거리 ÷ 설계 속도를 올림해 더합니다. 첫 7초 안에 출발해 남은 시간 안에 건널 수 있는 경우에만 이동합니다.',
      'The model uses Seoul design rates of 1, 0.8 and 0.7 m/s. Green lasts 7 seconds plus distance divided by design rate rounded up. Start only during the first 7 seconds with time for the full crossing.'));
    for (const [href, ko, en] of sources) {
      const p = add(box, 'p');
      const a = add(p, 'a', tr(ko, en));
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.style.color = '#a6efd0';
    }
  }
  function directory() {
    const box = add(main, 'details');
    add(box, 'summary', tr('동네 제보 ', 'Local reports ') + reports.size + '/' + Object.keys(works).length);
    for (const [j, lanes] of streets.entries()) {
      lanes.forEach((lane, i) => {
        if (!reports.has(lane.obstacle)) return;
        add(box, 'p', (j + 1) + 'ABC'[i] + ' / ' + say(lane.name) + ' / ' + say(details[lane.obstacle]));
        if (built.has(lane.obstacle)) add(box, 'small', '✓ ' + say(works[lane.obstacle].title), 'ok');
      });
    }
    if (!reports.size) add(box, 'p', tr('길을 살핀 뒤 제보를 남겨 보세요.', 'Inspect a path and post a report.'));
  }
  function workshop() {
    action(main, 'streetHome', tr('계획 닫기', 'Discard plan'), home);
    add(main, 'p', tr('같은 시각, 같은 제보를 적용한 원래 거리와 계획안을 비교합니다. 적용하면 이전 공사안을 교체합니다.',
      'Compare the original streets with this plan at the same departure time using the same reports. Applying replaces any previous plan.'));
    settings();
    streetMap(ui, main, [], reports, draft, selected == null ? [] : compare(departure, reports, draft)[selected].after.path);
    key();
    const remaining = budget - cost(draft);
    add(main, 'p', tr('남은 공사 예산 ', 'Budget left ') + remaining + '/' + budget).setAttribute('role', 'status');
    if (!reports.size) add(main, 'p', tr('아직 제보가 없습니다. 한 번 더 걸으며 불편한 곳을 알려 주세요.',
      'No reports yet. Walk again to identify sites for improvement.'));
    const menu = add(main, 'nav');
    for (const id of reports) {
      const item = works[id];
      const chosen = draft.has(id);
      action(menu, 'works' + id, say(item.title) + ' (' + item.cost + ')', () => {
        if (chosen) draft.delete(id);
        else draft.add(id);
      }, !chosen && remaining < item.cost).setAttribute('aria-pressed', String(chosen));
    }
    add(main, 'small', tr('추천은 세 사람 중 가장 적게 줄어드는 시간을 먼저 늘리고, 그다음 전체 절약 시간을 봅니다.',
      'The suggestion maximises the smallest saving first, then total time saved.'));
    action(main, 'worksSuggest', tr('추천 조합 보기', 'Suggest a plan'), () => {
      draft = design(departure, reports).chosen;
    }, !reports.size);
    compare(departure, reports, draft).forEach(({ before, after, saving }, i) => {
      const card = add(main, 'article');
      action(card, 'worksView' + i, say(walkers[i].name), () => { selected = selected === i ? null : i; })
        .setAttribute('aria-pressed', String(selected === i));
      add(card, 'p', clock(before.arrival - departure) + ' → ' + clock(after.arrival - departure) +
        ' / ' + saving + tr('초 단축', ' s saved'));
      add(card, 'small', pathName(before.path) + ' / ' + before.metres + ' m');
      add(card, 'small', pathName(after.path) + ' / ' + after.metres + ' m', 'ok');
    });
    action(main, 'streetApply', tr('이 계획으로 다시 걷기', 'Apply to the next walk'), () => {
      if (area.change(draft)) home();
    });
  }
  function lobby() {
    add(main, 'p', tr('역에서 병원까지 같은 500 m를 세 사람이 지납니다. 시간을 겨루지 않고 각자 편한 길을 찾습니다.',
      'Explore the same 500 m between station and hospital. Find a suitable path for each traveller at their own pace.'));
    streetMap(ui, main, [], reports, built);
    key();
    directory();
    settings();
    walkers.forEach((person, i) => {
      const card = add(main, 'article');
      add(card, 'strong', say(person.name));
      add(card, 'p', say(person.voice));
      add(card, 'small', tr('가상 설정  ', 'Model  ') + person.eye + ' cm / ' + person.pace / 10 + ' m/s');
      if (complete.has(i)) {
        const last = complete.get(i);
        add(card, 'small', tr('최근 완주 ', 'Last walk ') + last.metres + ' m / ' + fmt(last.duration), 'ok');
      }
      action(card, 'streetGo' + i, tr('함께 출발', 'Walk together'), () => start(i));
    });
    action(main, 'streetWorks', tr('거리 바꾸기 ', 'Redesign ') + complete.size + '/3', () => {
      draft = area.built;
    }, complete.size < 3);
    add(main, 'small', tr('세 명 모두 도착하면 공사안을 비교할 수 있습니다. 기록과 제보는 이 탭에만 남습니다.',
      'Finish all three walks to compare improvements. Records and reports stay in this tab.'));
    references();
  }
  function recap() {
    const history = add(main, 'details');
    history.open = trip.complete;
    add(history, 'summary', tr('이동 기록', 'Trip log'));
    for (const event of trip.log) {
      add(history, 'p', (event.index + 1) + 'ABC'[event.i] + ' / ' + say(streets[event.index][event.i].name) +
        ' / ' + (event.kind === 'check' ? tr('확인 ', 'Check ') : '') + event.seconds + ' s' +
        (event.waiting ? tr(' (대기 ', ' (wait ') + event.waiting + ' s)' : ''));
    }
  }
  function walking() {
    const person = walkers[trip.side];
    add(main, 'strong', say(person.name) + ' / ' + say(nodes[trip.steps]));
    add(main, 'p', trip.metres + ' m / ' + fmt(trip.time - trip.start) + ' / ' +
      tr('현재 ', 'Now ') + '08:' + clock(trip.time).padStart(5, '0')).setAttribute('role', 'status');
    const routes = preview >= 0 ? area.suggestions() : [];
    streetMap(ui, main, trip.path, reports, built, routes[preview]?.path);
    if (trip.complete) {
      add(main, 'p', tr('병원에 도착했습니다. ', 'Arrived at the hospital. ') + pathName(trip.path), 'ok');
      action(main, 'streetHome', tr('다음 사람 만나기', 'Meet the next traveller'), home);
      directory();
      recap();
      return;
    }
    const lanes = streets[trip.steps];
    const row = add(main, 'nav');
    lanes.forEach((lane, i) => {
      const known = trip.options[i];
      const suffix = !known ? '?' : known.open ? '✓' : '↷';
      action(row, 'lane' + i, 'ABC'[i] + ' ' + lane.metres + ' m ' + suffix, () => {
        index = i;
        notice = null;
      }).setAttribute('aria-pressed', String(index === i));
    });
    add(main, 'small', tr('? 현장 확인 / ✓ 이용 가능 / ↷ 다른 길', '? Inspect / ✓ Suitable / ↷ Take another path'));
    const lane = lanes[index], view = trip.options[index];
    const box = add(main, 'article');
    add(box, 'strong', say(lane.name) + ' → ' + say(nodes[trip.steps + 1]));
    if (!view) {
      add(box, 'p', tr('아직 제보가 없습니다. 한 번만 살펴보면 이 구간에서 다시 확인할 필요가 없습니다.',
        'No report here yet. Check once to remember this link during the walk.'));
      action(box, 'checkLane', tr('길 살피기 ', 'Inspect ') + inspectionSeconds + ' s', () => {
        area.look(index);
        preview = -1;
      });
    } else {
      perspective(ui, box, person, lane, view, trip.steps);
      const site = lane.obstacle;
      if (site) {
        add(box, 'p', view.fixed ? '✓ ' + say(works[site].title) : say(details[site]));
        if (!reports.has(site)) action(box, 'postLane', tr('다음 사람에게 제보', 'Report for the next walker'), () => {
          if (area.report(index)) notice = ['다음 사람은 이 길을 바로 확인할 수 있습니다.', 'Future walkers can see this path immediately.'];
        });
        else add(box, 'small', notice ? say(notice) : tr('제보가 있는 길', 'On the shared map'), 'ok').setAttribute('role', 'status');
      }
      for (const light of view.lights) {
        add(box, 'p', light.width + ' m / ' + tr('녹색 ', 'Green ') + light.green + ' s / ' +
          tr('횡단 ', 'Crossing ') + light.need + ' s');
        add(box, 'small', light.possible ? tr('대기 ', 'Wait ') + light.wait + ' s' :
          tr('새 신호를 기다려도 시간이 부족합니다. 다른 길을 찾아요.',
            'Even a full green is too short. Try a different path.'), light.possible ? 'ok' : 'warn');
      }
      if (view.blocked) add(box, 'p', say(person.voice), 'warn');
      if (view.open) {
        add(box, 'small', tr('대기 포함 ', 'Including waits ') + (view.arrival - trip.time) + ' s / ' +
          tr('대기 ', 'Wait ') + view.waiting + ' s');
        action(box, 'streetMove', tr('이 길로 이동', 'Take this route'), () => {
          if (area.move(index)) {
            preview = -1;
            index = 0;
            notice = null;
          }
        }).className = 'go';
      }
    }
    action(main, 'laneForecast', preview < 0 ? tr('남은 길 예측', 'Forecast routes') : tr('예측 닫기', 'Hide forecast'),
      () => { preview = preview < 0 ? 0 : -1; });
    if (routes.length) {
      key();
      add(main, 'small', tr('미확인 지형까지 포함한 모의 결과입니다. 아직 살피지 않은 곳은 이동 전에 확인하세요.',
        'Simulation includes uninspected paths. Check unknown spots before taking them.'));
      select(main, 'lanePreview', tr('남은 경로', 'Remaining routes'),
        routes.map(p => pathName(p.path) + ' / ' + p.metres + ' m / ' + clock(p.arrival - trip.time)),
        preview, i => { preview = i; });
      const plan = routes[preview];
      add(main, 'p', tr('대기 ', 'Wait ') + plan.waiting + ' s / ' + tr('현장 확인 ', 'Inspections ') + plan.checks + ' s');
      action(main, 'lanePick', tr('첫 구간 보기', 'View first link'), () => { index = plan.path[0]; notice = null; });
    }
    if (trip.log.length) recap();
    directory();
    references();
    action(main, 'streetHome', tr('이번 걷기 종료', 'Leave this walk'), home);
  }
  add(main, 'h2', tr('같은 길, 다른 눈높이', 'One street, three views'));
  if (draft) workshop();
  else if (trip) walking();
  else lobby();
}
