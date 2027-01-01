import { nodes, marks, departureBoard } from './south-network.js';
import { directions } from './south-guide.js';

const width = 300, height = 600;
function routeLines(svg, edges, selected) {
  svg.replaceChildren();
  function stroke(edge, color, weight, dash) {
    const el = document.createElementNS(svg.namespaceURI, 'polyline');
    el.setAttribute('points', edge.points.map(p => p.join(',')).join(' '));
    el.setAttribute('stroke', color);
    el.setAttribute('stroke-width', weight);
    el.setAttribute('stroke-linejoin', 'round');
    el.setAttribute('fill', 'none');
    if (dash) el.setAttribute('stroke-dasharray', dash);
    svg.append(el);
  }
  for (const link of edges) stroke(link, '#426068', 2);
  for (const link of edges) if (link.from === selected) stroke(link, '#e5f9fd', 3);
  for (const link of edges) if (link.opponent) stroke(link, '#fc9c81', 9, '7 4');
  for (const link of edges) if (link.passed) stroke(link, '#76ebbd', 5);
  for (const link of edges) if (link.next) stroke(link, '#ffd66c', 5, '9 4');
}

export function stationMap(ui, input) {
  const { add, main, tr, action, signal } = ui;
  const { s, opponent, city, word, when, won, step, setRoute } = input;
  let plan = input.plan;
  const wrapper = add(main, 'details');
  wrapper.dataset.key = 'southNetwork';
  add(wrapper, 'summary', tr('노선도와 다음 차편', 'Route map and departures'));
  let loading, mounted = false, selected = s.at;
  function cancel() {
    loading?.abort();
    loading = null;
  }
  signal.addEventListener('abort', cancel, { once: true });
  wrapper.ontoggle = () => {
    if (signal.aborted) return;
    if (!wrapper.open) {
      cancel();
      if (mounted) {
        wrapper.lastElementChild.remove();
        mounted = false;
      }
      return;
    }
    if (mounted) return;
    mounted = true;
    const body = add(wrapper, 'div');
    add(body, 'small', tr('가상 노선입니다. 흰색은 선택한 도시의 출발편입니다. 지명을 누르면 아래에 시간표가 열립니다.',
      'Fictional routes. White lines depart the selected town. Pick a town to see times below.'));
    const legend = add(body, 'nav');
    const key = (color, name) => {
      const label = add(legend, 'small', name);
      label.style.color = color;
    };
    key('#76ebbd', tr('━ 지나온 길', '━ Travelled'));
    if (opponent) key('#fc9c81', tr('┅ 상대', '┅ Rival'));
    if (plan) key('#ffd66c', tr('┅ 추천', '┅ Plan'));
    const columns = add(body, 'div');
    columns.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,259px),1fr));gap:12px';
    const canvas = add(columns, 'div');
    canvas.dataset.key = 'southDiagram';
    canvas.style.cssText = 'position:relative;align-self:start;aspect-ratio:1/2;width:100%;max-width:300px;margin:auto;background:#0c1b23;border-radius:12px';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    canvas.append(svg);
    const buttons = new Map();
    const board = add(columns, 'div');
    board.dataset.key = 'southBoard';
    board.setAttribute('aria-live', 'polite');
    board.style.scrollMarginTop = '82px';
    const edges = marks(s, opponent?.finish, plan);
    for (const [id, [x, y]] of Object.entries(nodes)) {
      const b = add(canvas, 'button', (s.at === id ? '● ' : '') + city(id));
      b.dataset.key = 'southStation-' + id;
      b.type = 'button';
      b.style.cssText = 'position:absolute;transform:translate(-50%,-50%);width:32%;padding:3px 1px;font-size:13px;font-weight:600;' +
        'left:' + (100 * x / width) + '%;top:' + (100 * y / height) + '%';
      if (id === s.at) b.setAttribute('aria-current', 'location');
      b.onclick = () => {
        draw(id);
        if (board.getBoundingClientRect().top >= canvas.getBoundingClientRect().bottom) {
          board.scrollIntoView({ block: 'start' });
          board.tabIndex = -1;
          board.focus({ preventScroll: true });
        }
      };
      buttons.set(id, b);
    }

    function draw(id) {
      selected = id;
      cancel();
      for (const [town, b] of buttons) b.setAttribute('aria-pressed', String(id === town));
      routeLines(svg, edges, id);
      board.replaceChildren();
      const view = departureBoard(s, id, plan);
      const back = add(board, 'button', tr('지도 보기', 'Back to map'));
      back.type = 'button';
      back.onclick = () => {
        const b = buttons.get(id);
        b.scrollIntoView({ block: 'center' });
        b.focus({ preventScroll: true });
      };
      add(board, 'h3', city(id) + (view.here ? tr(' / 현재 위치', ' / You are here') : ''));
      if (view.arrival != null) add(board, 'small', tr('처음 도착 ', 'First arrival ') + when(view.arrival));
      if (!view.services.length) {
        add(board, 'p', tr('이곳이 종점입니다.', 'End of the line.'));
        return;
      }
      add(board, 'small', (view.planned ? tr('계획한 도착 시각 ', 'Planned arrival ') :
        tr('현재 시각 기준 ', 'As of ')) + when(view.time));
      if (!view.here && view.reachable) {
        const suggest = add(board, 'button', tr('이곳을 거쳐 땅끝으로', 'Plan via this stop'));
        suggest.type = 'button';
        suggest.dataset.key = 'southPlanStop';
        const result = add(board, 'div');
        suggest.onclick = async () => {
          cancel();
          loading = new AbortController();
          const active = loading.signal;
          suggest.disabled = true;
          result.textContent = tr('경로 찾는 중', 'Planning');
          const journey = await directions(s, id, active);
          if (active.aborted || signal.aborted) return;
          result.replaceChildren();
          suggest.disabled = false;
          if (!journey) {
            add(result, 'small', tr('현재 조건으로는 경유할 수 없습니다.', 'No feasible route from here.'));
            return;
          }
          add(result, 'p', tr('땅끝 도착 ', 'At Ttangkkeut ') + when(journey.time) + ' / ' + won(journey.money));
          action(result, 'southTakePlan', tr('추천 경로로 설정', 'Use this plan'), () => setRoute(id, journey));
        };
      }
      if (!view.here && !view.reachable) add(board, 'small', tr('참고용 시간표', 'For reference only'));
      for (const service of view.services) {
        const row = add(board, 'article');
        const title = word(service.kind) + ' → ' + city(service.to);
        add(row, 'strong', title);
        add(row, 'small', won(service.fare) + ' / ' + service.mins + tr('분', ' min'));
        if (!service.times.length) {
          add(row, 'small', tr('기한 내 도착 불가', 'Too late to arrive by the deadline'), 'warn');
          continue;
        }
        for (const t of service.times) {
          add(row, 'small', when(t.depart) + ' → ' + when(t.arrive), t.tomorrow ? 'warn' : '');
        }
        if (service.canBoard) {
          const label = service.kind === 'hike' ? tr('걷기 시작', 'Start walking') : tr('첫 차편 타기', 'Take next departure');
          const go = action(row, 'southBoard-' + service.id, label, () => step(service.id));
          go.setAttribute('aria-label', label + ' / ' + title);
        } else if (service.reason) add(row, 'small', word(service.reason), 'warn');
      }
    }
    draw(selected);
  };
  return journey => {
    plan = journey;
    if (!mounted || signal.aborted) return;
    cancel();
    wrapper.lastElementChild.remove();
    mounted = false;
    wrapper.ontoggle();
  };
}
