import { tr } from './views.js';

const metres = n => n < 1000 ? n + ' m' : (n / 1000).toFixed(1) + ' km';
export function harbourScreen(ports, list, state, ui, actions) {
  const { card, row, m, esc, btn } = ui;
  const label = p => tr(p.name, p.en);
  const dist = p => Math.round(Math.hypot(p.x - ui.P.x, p.z - ui.P.z));
  const port = ports.find(p => p.id === state.port);
  if (!port) {
    return card(tr('여객선 항구', 'Ferry ports'),
      m(tr('가까운 순서 / 출항 시각 미확인', 'Nearest first / no published departures')) +
      [...ports].sort((a, b) => dist(a) - dist(b)).map(p =>
        row('⚓', label(p), p.routes.map(r => esc(label(ports.find(t => t.id === r.to)))).join(', '),
          metres(dist(p)), () => actions.port(p.id))).join(''));
  }
  return card(esc(label(port)),
    btn(tr('항구 길 안내', 'Navigate to port'), () => actions.navigate(port)) +
    btn(tr('주변 버스 정류장', 'Local bus stops'), () => actions.localPort(port), 'k')) +
    card(tr('연결 항로', 'Ferry links'),
      m(tr('소요 시간 추정 / 실제 출항은 부두에서 확인하세요.', 'Estimated duration / check departures at the quay.')) +
      port.routes.map(r => {
        const other = ports.find(p => p.id === r.to);
        return row('⛴', label(other), r.minutes + tr('분 추정', ' min est.'), '›', () => actions.port(other.id));
      }).join('')) +
    card(tr('육상 연결', 'Overland connections'),
      m(tr('직선거리입니다. 탑승지까지 이동 시간을 따로 확보하세요.',
        'Straight-line distances. Allow time to reach the station.')) +
      (port.near.map(({ id, meters }) => {
        const s = list[id];
        return row(s.icon, s.label, tr('육상 경로의 도착지로 선택', 'Set as land destination'),
          metres(meters), () => actions.endpoint(id, 'to')) +
          btn(tr('이곳에서 출발', 'Start here'), () => actions.endpoint(id, 'from'), 'k');
      }).join('') || tr('6 km 안에 연결 지점이 없습니다.', 'No station within 6 km.'))) +
    btn(tr('항구 목록', 'All ports'), () => actions.port(null), 'k');
}

export function journalScreen(log, list, state, ui, actions) {
  const { stations, terminals, changes } = log.stats();
  const { card, row, btn, m } = ui;
  const count = (value, goal, label) => (value >= goal ? '✓ ' : '') + label + ' ' + value + '/' + goal;
  const near = list.filter(s => s.meters <= 200).sort((a, b) => a.meters - b.meters);
  const events = log.entries();
  const progress = [
    count(stations, 5, tr('서로 다른 기차역', 'Railway stations')),
    count(terminals, 5, tr('서로 다른 버스 터미널', 'Bus terminals')),
    count(changes, 3, tr('90분 이내 버스와 철도 연결', 'Coach and rail within 90 min')),
  ];
  return card(tr('교통 여행 기록', 'Travel log'),
    m(tr('이 기기에 최근 64건 저장 / 실제 위치에서 직접 기록', 'Last 64 visits on this device / check in at your location')) +
    '<p>' + progress.join('<br>') + '</p>') +
    card(tr('200 m 이내 방문 기록', 'Check in within 200 m'),
      (state.notice ? '<p role=status>' + state.notice + '</p>' : '') +
      (near.map(s => row(s.icon, s.label, tr('방문 기록하기', 'Check in'), metres(Math.round(s.meters)),
        () => actions.visit(s.id))).join('') ||
        btn(tr('가까운 역과 터미널 찾기', 'Find nearby stations'), () => actions.pick('from'), 'k'))) +
    (events.length ? card(tr('최근 방문', 'Recent visits'), events.map(entry => {
      const s = list[entry.id];
      const when = new Date(entry.when + 32400000).toISOString().slice(0, 16).replace('T', ' ') + ' KST';
      return row(s.icon, s.label, when, '›', () => actions.endpoint(s.id, 'to'));
    }).join('') + btn(state.confirm ? tr('한 번 더 눌러 전체 삭제', 'Tap again to erase all') :
      tr('기록 지우기', 'Clear visits'), actions.clear, 'k')) : '');
}
