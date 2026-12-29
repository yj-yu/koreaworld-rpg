import { mapCard, mapResults, PAGE } from './map-goal.js';
import { directory, plan } from './load.js';
import { form, picker, results, stationList, tr } from './views.js';
import { departureView, otherStops } from './departures.js';
import { harbourScreen, journalScreen } from './excursions.js';
import { nearby, RADIUS, EXTENDED } from './access.js';

export function gameTime(date, hour) {
  const local = new Date(+new Date(date) + 9 * 3600000);
  const minute = Number.isFinite(hour) ? (Math.floor(hour * 60) % 1440 + 1440) % 1440
    : local.getUTCHours() * 60 + local.getUTCMinutes();
  return { minute, weekday: (local.getUTCDay() + 6) % 7 };
}

export function create(ui) {
  const { view, active, card, btn, esc, m } = ui;
  let data, task, timeout, retry, page = 'home';
  let returning = false, manualTime = false;
  const state = { from: null, to: null, transfers: 2, maxWalk: 750, results: null, index: 0 };
  function now() {
    manualTime = false;
    const time = gameTime(ui.date(), ui.gameHour());
    if (state.minute === time.minute && state.weekday === time.weekday) return;
    Object.assign(state, time, { results: null, options: null, index: 0, board: null, trip: null });
    state.mapSearch = null;
    if (page === 'board' || page === 'results' || page === 'local' || page === 'mapResults') {
      state.signs = null;
      page = 'home';
    }
  }
  const nearest = () => {
    const choices = stationList(data, ui).filter(s => s.id !== state.to);
    state.from = choices.reduce((a, b) => a.meters <= b.meters ? a : b).id;
  };
  function cancel() {
    clearTimeout(timeout);
    task?.abort();
    task = null;
    if (page === 'loading' || page === 'error') page = state.mapSearch ? 'mapResults' : state.results ? 'results' : 'home';
    retry = null;
  }
  function show(key) {
    page = key;
    if (!active()) return;
    ui.refresh(true);
    view.querySelector('.ph-c')?.scrollTo(0, 0);
  }
  function request(work, finish) {
    cancel();
    const current = task = new AbortController();
    const fail = () => {
      if (task !== current) return;
      cancel();
      retry = () => request(work, finish);
      show('error');
    };
    timeout = setTimeout(fail, 15000);
    show('loading');
    work(current.signal).then(value => {
      if (task !== current) return;
      clearTimeout(timeout);
      task = null;
      finish(value);
    }).catch(fail);
  }
  function back() {
    if (page === 'home' || (!data && page === 'error')) return false;
    if (page === 'board' && state.trip != null) {
      state.trip = null;
      show('board');
      return true;
    }
    if (page === 'portStops') { state.signs = null; show('ports'); return true; }
    if (page === 'ports' && state.port != null) { actions.port(null); return true; }
    if (page === 'mapResults') {
      if (state.mapSearch.onward) {
        if (state.mapSearch.onward.transfer && !state.mapSearch.selected.transfer) state.mapSearch.onward.transfer = null;
        else state.mapSearch.onward = null;
        show('mapResults');
      } else if (state.mapSearch.selected) {
        state.mapSearch.selected = null;
        show('mapResults');
      } else if (state.mapSearch.comparison?.changes) {
        state.mapSearch.comparison.changes = null;
        show('mapResults');
      } else if (state.mapSearch.comparison) actions.allStops();
      else actions.editGoal();
      return true;
    }
    const prev = page;
    cancel();
    if (!data) return false;
    if (prev === 'results') state.results = null;
    state.signs = null;
    state.board = null;
    show(state.mapSearch ? 'mapResults' : state.results ? 'results' : 'home');
    return true;
  }
  const actions = {
    back, nearest() { nearest(); show('home'); },
    now() { now(); show('home'); },
    sources() { show('sources'); },
    around(goal) {
      const { from, minute, weekday, transfers, maxWalk } = state;
      const single = !transfers || !maxWalk;
      const mode = single ? (from >= data.modes[1].base ? 'rail' : 'coach') : 'any';
      const query = { from, minute, weekday, transfers, maxWalk, mode, goal: { x: goal.x, z: goal.z } };
      const inRange = data.stops.some(([, x, z], id) => id !== from &&
        (!single || (id >= data.modes[1].base) === (mode === 'rail')) && Math.hypot(x - goal.x, z - goal.z) <= 30000);
      request(signal => inRange ? plan(data, query, signal) : Promise.resolve([]), matches => {
        state.mapSearch = { goal, matches, count: PAGE, byTime: false };
        show('mapResults');
      });
    },
    compareBuses() {
      const search = state.mapSearch;
      request(async signal => {
        const { compareBuses } = await import('./onward.js');
        return compareBuses(stationList(data, ui), search, state.weekday, { signal, assetUrl: ui.assetUrl });
      }, result => {
        search.comparison = result;
        show('mapResults');
      });
    },
    compareTransfers() {
      const search = state.mapSearch;
      request(async signal => {
        const { compareTransfers } = await import('./onward.js');
        return compareTransfers(stationList(data, ui), search, state.weekday, { signal, assetUrl: ui.assetUrl });
      }, result => {
        search.comparison.changes = result;
        show('mapResults');
      });
    },
    allStops() { state.mapSearch.comparison = null; show('mapResults'); },
    viaBus() {
      const { goal, selected, onward } = state.mapSearch;
      const station = stationList(data, ui)[selected.to];
      request(async signal => {
        const { viaBus } = await import('./onward.js');
        return viaBus(station, goal, onward.day, { signal, assetUrl: ui.assetUrl });
      }, result => {
        onward.transfer = result;
        show('mapResults');
      });
    },
    onward() {
      const { goal, selected } = state.mapSearch;
      const station = stationList(data, ui)[selected.to];
      request(async signal => {
        const { onward, localResults } = await import('./onward.js');
        if (selected.transfer) return { day: selected.day, transfer: selected.transfer, render: localResults };
        const rides = selected.bus ?? await onward(station, goal, state.weekday, selected.journey.arrive,
          { signal, assetUrl: ui.assetUrl });
        return { ...rides, render: localResults };
      }, result => {
        state.mapSearch.onward = result;
        show('mapResults');
      });
    },
    inspectStop(match) { state.mapSearch.selected = match; show('mapResults'); },
    sortStops() { state.mapSearch.byTime = !state.mapSearch.byTime; show('mapResults'); },
    moreStops() { state.mapSearch.count += PAGE; show('mapResults'); },
    editGoal() { state.mapSearch = null; show('home'); },
    useStop() { state.to = state.mapSearch.selected.to; actions.editGoal(); },
    swap() { [state.from, state.to] = [state.to, state.from]; show('home'); },
    pick(key) { state.pick = key; state.count = 12; state.text = ''; show('pick'); },
    navigate({ name, x, z }) { ui.setNav({ name, x, z }); ui.close(); },
    select(index) { state.index = index; show('results'); },
    tomorrow() { actions.run(true); },
    ports() {
      request(async () => (await import('./ports.js')).harbours(data), ports => {
        state.ports = ports;
        state.port = null;
        show('ports');
      });
    },
    port(id) { state.port = id; show('ports'); },
    localPort(port) {
      request(signal => nearby(port, signal), signs => {
        state.station = { label: tr(port.name, port.en) };
        state.signs = signs;
        show('portStops');
      });
    },
    endpoint(id, key) {
      state[key] = id;
      if (state.from === state.to) {
        if (key === 'to') nearest();
        else state.to = null;
      }
      show('home');
    },
    journal() {
      state.notice = '';
      state.confirm = false;
      request(async () => (await import('./journal.js')).journal(data), log => {
        state.log = log;
        show('journal');
      });
    },
    visit(id) {
      const status = state.log.visit(id, ui.P, Date.now());
      state.notice = {
        ok: tr('방문을 기록했습니다.', 'Visit saved.'),
        duplicate: tr('최근에 기록한 곳입니다.', 'Already checked in recently.'),
        far: tr('조금 더 가까이 이동하세요.', 'Move a little closer.'),
        unavailable: tr('저장할 수 없습니다.', 'Storage unavailable.'),
      }[status];
      state.confirm = false;
      show('journal');
    },
    clear() {
      if (state.confirm) state.notice = state.log.clear() ? tr('기록 삭제 완료', 'Visits cleared') :
        tr('저장할 수 없습니다.', 'Storage unavailable.');
      state.confirm = !state.confirm;
      show('journal');
    },
    trip(index) { state.trip = index; show('board'); },
    board(filter = false) {
      const { from: id, weekday, minute } = state;
      const destination = filter ? state.to : null;
      const mode = id >= data.modes[1].base ? 'rail' : 'coach';
      const query = { board: true, id, weekday, minute, mode, destination };
      request(signal => plan(data, query, signal), board => {
        state.board = board;
        state.boardTo = destination;
        state.trip = null;
        show('board');
      });
    },
    use(index) {
      const { from, to, journey } = state.options[index];
      Object.assign(state, { from, to, index: 0, results: [journey], options: [] });
      show('results');
    },
    otherMode() { if (state.retryMode) actions.run(false, state.retryMode, state.arriveBy); },
    arrive() { actions.run(false, undefined, true); },
    run(nextDay = false, retryMode, arriveBy = false) {
      if (state.to == null) return;
      const { from, to, weekday, minute, transfers, maxWalk } = state;
      const isRail = id => id >= data.modes[1].base;
      const mode = (!transfers || !maxWalk) && isRail(from) === isRail(to)
        ? isRail(from) ? 'rail' : 'coach' : 'any';
      const query = { from, to, weekday, minute, transfers, maxWalk, mode: retryMode || mode };
      if (arriveBy) query.arriveBy = true;
      if (nextDay) Object.assign(query, { weekday: (weekday + 1) % 7, minute: 0 });
      request(signal => plan(data, query, signal), ({ journeys, options, retryMode: available }) => {
        // A cancelled next-day search must leave the previous alternatives
        // labelled with their original service day.
        if (nextDay) {
          manualTime = true;
          Object.assign(state, { weekday: query.weekday, minute: query.minute });
        }
        state.arriveBy = arriveBy;
        state.retryMode = available;
        state.options = options;
        state.results = journeys;
        state.index = 0;
        show('results');
      });
    },
    access(id) {
      const station = stationList(data, ui)[id];
      request(signal => nearby(station, signal), signs => {
        state.station = station;
        state.signs = signs;
        show('local');
      });
    },
  };
  function bind(list) {
    const root = view.querySelector('[data-intercity]');
    if (!root || !active()) return;
    for (const el of root.querySelectorAll('[data-choice]')) {
      el.onchange = () => {
        if (el.dataset.choice === 'weekday') manualTime = true;
        state[el.dataset.choice] = Number(el.value);
      };
    }
    const time = root.querySelector('[data-time]');
    if (time) time.onchange = () => {
      const [hour, minute] = time.value.split(':').map(Number);
      if (!time.value) return show('home');
      manualTime = true;
      state.minute = hour * 60 + minute;
    };
    const field = root.querySelector('[data-station-search] input');
    if (!field) return;
    const box = root.querySelector('[data-choices]');
    const update = () => { box.innerHTML = picker(list, state, ui, data.coachNames); };
    field.oninput = () => {
      state.text = field.value;
      state.count = 12;
      update();
    };
    box.onclick = event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-more')) {
        state.count += 12;
        update();
      } else {
        state[state.pick] = Number(button.dataset.stop);
        show('home');
      }
    };
    update();
  }
  function body() {
    // The phone retains this app across closes. Re-sample only on entry,
    // never during ordinary redraws or while the user edits the form.
    if (returning && active()) {
      returning = false;
      if (data && !manualTime) now();
    }
    if (page === 'error') return card(tr('자료를 불러오지 못했습니다.', 'Data unavailable'),
      btn(tr('다시 시도', 'Try again'), retry));
    if (page === 'loading') return card(tr('조회 중', 'Loading'), btn(tr('취소', 'Cancel'), () => {
      if (!back()) ui.go(null);
    }, 'k'));
    if (!data) {
      queueMicrotask(() => {
        if (!active() || task || data) return;
        request(directory, value => { data = value; now(); nearest(); show('home'); });
      });
      return m(tr('역 목록 준비 중', 'Loading stations'));
    }
    if (page === 'sources') return card(tr('시각표 안내', 'Sources'),
      tr('철도는 2026년 9~11월 시각표입니다. 버스 구간 시간, 역방향과 배차 간격으로 복원한 시각은 추정입니다. 실제 운행 여부와 도보 통행 가능 여부는 다를 수 있습니다.',
        'Historical rail service. Bus durations, reverse and interpolated times are estimates. Service and walking access may vary.') +
      data.modes.map(mode => '<p>' + m(esc(mode.source)) + '</p>').join('') + btn(tr('닫기', 'Close'), back));
    if (page === 'local' || page === 'portStops') {
      const { partial, stops, extended } = state.signs;
      return card(esc(state.station.label) + ' / ' + (extended ? EXTENDED : RADIUS) + ' m',
        (extended ? m(tr('주변에 표시된 정류장이 없어 범위를 넓혔습니다. 보행 경로를 확인하세요.',
          'Wider search because no nearby stops were listed. Check walking access.')) : '') +
        m(tr('직선거리 순 / 표지판에 있는 노선만 표시', 'Straight-line distances / posted routes only')) +
        (partial ? '<p>' + tr('일부 지역 자료 누락', 'Incomplete coverage') + '</p>' : '') +
        (stops.map(s => ui.row('🚏', ui.nm(s.name), esc([s.ref, s.routes].filter(Boolean).join(' / ')),
          s.meters + ' m', () => actions.navigate(s))).join('') || '<p>' + tr('확인된 정류장이 없습니다.', 'No stops found.') + '</p>') +
        btn(page === 'portStops' ? tr('항구로 돌아가기', 'Back to port') : tr('경로로 돌아가기', 'Back to trip'), back));
    }
    const list = stationList(data, ui);
    if (page === 'mapResults') return mapResults(list, state, ui, actions);
    if (page === 'journal') return journalScreen(state.log, list, state, ui, actions);
    if (page === 'ports') return harbourScreen(state.ports, list, state, ui, actions);
    if (page === 'board') return departureView(list, state, ui, actions);
    if (page === 'results') return results(list, state, ui, actions) + otherStops(list, state, ui, actions);
    queueMicrotask(() => bind(list));
    if (page === 'pick') return card(tr('역과 터미널', 'Stations and terminals'),
      '<label class=ph-filter data-station-search><input type=search maxlength=60 placeholder="' +
      tr('이름 또는 초성', 'Station name') + '" value="' + esc(state.text) + '"></label><div data-choices></div>');
    return form(list, state, ui, actions) + mapCard(ui, actions);
  }
  return {
    render: () => '<div data-intercity>' + body() + '</div>', back,
    cancel() { cancel(); returning = true; },
  };
}
