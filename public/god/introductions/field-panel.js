import { pressDesk } from './field-press-panel.js';
import { tabJournal, trailId } from './field-journal.js';
import { journalPanel } from './field-journal-panel.js';
import { fieldDirections, surveyRange } from './field-approach.js';
import { checkRadius, fieldSites, fieldCourse, fieldBook, readAvatar, sight } from './field-course.js';
import { fieldChart, fieldLayer, letter, cardinal } from './field-chart.js';

const layer = fieldLayer();
const journal = tabJournal();
let files;
let area = 0, level = 0, practice = true;
let pinned = null, sites, paired = false, editing = false;

function unpin() {
  layer.clear();
  pinned = null;
}

function distance(tr, a, b) {
  const { sector, metres } = sight(a,b);
  return cardinal(tr, sector) + ' ' + Math.floor(metres) + ' m';
}

export function fieldPanel(ui, graph, district) {
  const { add, action, main, select, tr } = ui;
  sites ??= fieldSites(graph);
  const districts = [...new Set(graph.people.map(p => p.district))];
  if (!files) {
    const restored = journal.read(sites,districts);
    files = restored?.files ?? new Map();
    if (restored?.cursor) ({ area, level, practice } = restored.cursor);
  }
  const id = n => trailId(n,level,practice);
  journal.write(files,id(area));
  const complete = n => files.get(id(n))?.book.view().done;
  const total = districts.filter((_, i) => complete(i)).length;
  add(main, 'h2', tr('현장 탐정 / 필름을 찾아서', 'Field detectives / Missing film'));
  const tabs = add(main,'nav');
  for (const mode of [false,true]) {
    action(tabs,mode ? 'fieldPair' : 'fieldSolo',mode ? tr('암실 무전 협동','Darkroom radio pair') :
      tr('개인 조사','Solo investigation'),() => { paired = mode; editing = false; })
      .setAttribute('aria-pressed',String(!editing && paired === mode));
  }
  action(tabs,'fieldPress',tr('도전장 인쇄소','Trail press'),() => { editing = true; })
    .setAttribute('aria-pressed',String(editing));
  if (editing) return pressDesk(ui,sites,districts,district,area);
  if (paired) {
    const root = add(main,'div',tr('필름 준비 중','Loading negatives'));
    import('./field-contact-panel.js').then(({ contactPanel }) => {
      if (!ui.signal.aborted && root.isConnected) contactPanel(ui,root,sites,districts,district,area*9+level*3);
    }).catch(() => {
      if (!ui.signal.aborted && root.isConnected) root.textContent =
        tr('필름을 열지 못했습니다. 협동 탭을 다시 선택하세요.', 'Film unavailable. Select the pair tab to retry.');
    });
    return;
  }
  add(main, 'p', tr('사진사가 남긴 방위와 거리로 A에서 시작하는 경로를 복원하세요. 한 장소는 한 번만 방문합니다.',
    'Rebuild a photographer’s trail from bearings and distances. Start at A and use each point at most once.'));
  const modes = add(main, 'nav');
  for (const mode of [true, false]) {
    action(modes, mode ? 'fieldPaper' : 'fieldReal', mode ? tr('지도 연습', 'Map practice') :
      tr('게임 속 현장 조사', 'Visit in game'), () => { practice = mode; })
      .setAttribute('aria-pressed', String(practice === mode));
  }
  select(modes, 'fieldLevel', tr('구간 수', 'Legs'), [2,3,4].map(n => n + tr('구간', ' legs')),
    level, n => { level = n; });
  select(modes, 'fieldArea', tr('시작 지역', 'Starting district'), districts.map((d,i) =>
    (complete(i) ? '✓ ' : '') + district(d)), area, n => { area = n; });
  add(main, 'small', tr('이 모드와 난이도에서 완료 ', 'Finished at this level and mode ') +
    total + ' / ' + districts.length);
  journalPanel(ui,journal,files,districts.map(d => district(d)),id(area),row => {
    ({ area,level,practice } = row);
  });
  if (pinned && layer.active()) {
    const nav = add(main, 'nav');
    if (pinned.key !== id(area)) action(nav, 'fieldResume', tr('표시한 코스로', 'Resume pinned trail'), () => {
      ({ area, level } = pinned);
      practice = false;
    });
    action(nav, 'fieldClear', tr('큰 지도 표시 지우기', 'Remove world marker'), unpin);
  }
  if (!files.has(id(area))) {
    const course = fieldCourse(sites, districts[area], level);
    if (!course) return add(main, 'p', tr('다른 지역을 선택하세요.', 'Try another district.'));
    files.set(id(area), { course, book: fieldBook(course, practice) });
  }
  const file = files.get(id(area));
  const { course, book } = file;
  const state = book.view();
  const { draft, visits, route, target, done } = state;
  const point = n => course.stops[n].place;
  const bar = add(main, 'article');
  add(bar, 'strong', draft.map(letter).join(' → ')).dataset.key = 'fieldDraft';
  add(bar, 'small', tr('제출 ', 'Attempts ') + state.attempts + tr(' / 도움 ', ' / Hints ') + state.hints);
  if (route) add(bar, 'small', tr('총 직선거리 ', 'Direct segments ') + Math.round(course.length) + ' m');
  if (!route) {
    add(bar, 'small', tr('각 구간은 앞 장소에서 다음 장소까지입니다. 거리의 끝값은 포함하지 않습니다.',
      'Read each leg from the previous stop. The upper distance is excluded.'));
    for (const [i, c] of course.clues.entries()) {
      const text = (i + 1) + '. ' + cardinal(tr, c.sector) + ' / ' + c.band * course.unit +
        ' ≤ m < ' + (c.band + 1) * course.unit;
      add(bar, 'div', text, i === draft.length - 1 ? 'ok' : '');
    }
    if (course.lookAhead) add(bar, 'small', tr('첫 갈림길에서는 뒤의 단서도 살펴보세요.',
      'At the first fork, check the later clues too.'));
  }
  fieldChart(bar, tr, course, state);
  if (!route) {
    const edit = run => () => { file.tip = null; run(); };
    const inputs = add(main, 'nav');
    const last = point(draft.at(-1));
    if (draft.length < course.path.length) course.stops.forEach((site, n) => {
      if (!draft.includes(n)) action(inputs, 'fieldPick' + n, letter(n) + ' / ' +
        distance(tr, last, site.place), edit(() => book.edit(n)));
    });
    action(inputs, 'fieldBack', tr('한 곳 지우기', 'Undo stop'), edit(book.back), draft.length === 1);
    action(inputs, 'fieldHint', tr('단서 해설', 'Hint'), () => { file.tip = book.help(); }, !!file.tip);
    action(inputs, 'fieldSubmit', tr('경로 확인', 'Verify route'), edit(book.submit),
      draft.length !== course.path.length || !!state.error);
    if (state.error) add(main, 'p', tr(state.error + '구간부터 다시 확인하세요.',
      'Recheck from leg ' + state.error + '.'), 'warn');
    if (file.tip) {
      const tip = file.tip;
      add(main, 'p', tip.ready ? tr('경로를 확인하세요.', 'Submit your route.') : tip.back ?
        tr(tip.back + '구간부터 지우세요.', 'Undo from leg ' + tip.back + '.') :
        tr('다음 장소 ', 'Next stop ') + letter(tip.next), 'ok').dataset.key = 'fieldTip';
    }
    return;
  }
  if (done) {
    add(main, 'strong', practice ? tr('지도 연습 완료', 'Map practice complete') :
      tr('현장 조사 완료', 'Field visit complete'), 'ok').dataset.key = 'fieldDone';
    if (practice) action(main, 'fieldTry', tr('같은 코스 현장 조사', 'Visit this trail in game'), () => { practice = false; });
    if (total < districts.length) action(main, 'fieldNext', tr('다음 지역', 'Next district'), () => {
      do { area = (area + 1) % districts.length; } while (complete(area));
    });
    return;
  }
  const avatar = readAvatar(globalThis.__game);
  const place = point(target);
  const metres = avatar ? sight(avatar.place, place).metres : Infinity;
  const near = metres <= checkRadius;
  const card = add(main, 'article');
  add(card, 'strong', tr('방문 ', 'Visited ') + visits + ' / ' + route.length +
    tr(' / 다음 ', ' / Next ') + letter(target)).dataset.key = 'fieldTarget';
  add(card, 'p', tr('캐릭터로 표시 지점 ', 'Walk your character within ') + checkRadius +
    tr('m 안까지 걸어간 뒤 수첩에서 도착을 확인하세요. 인접 지역도 포함됩니다.',
      ' m of the marker, then check in here. Trails may cross district boundaries.'));
  const status = !avatar ? tr('게임 속 서울에서 위치를 확인할 수 없습니다.', 'No in-game Seoul position available.') :
    !avatar.walking ? tr('탈것에서 내려 밖으로 나와 주세요.', 'Step outside and leave your vehicle.') :
      near ? tr('도착 범위 안입니다.', 'Within range.') : distance(tr, avatar.place, place);
  add(card, 'p', status).setAttribute('role', 'status');
  if (avatar?.walking && !near) {
    const rail = add(card, 'details');
    rail.dataset.key = 'fieldRail';
    add(rail, 'summary', tr('현재 위치에서 지하철 찾기', 'Metro from here'));
    const destination = add(rail, 'div');
    let loaded = false;
    let version = 0;
    async function load() {
      if (!rail.open || loaded || ui.signal.aborted) return;
      loaded = true;
      const request = ++version;
      destination.textContent = tr('역 목록 확인 중', 'Loading stations');
      const active = () => version === request && !ui.signal.aborted && rail.isConnected;
      try {
        const { metroPanel } = await import('./field-metro-panel.js');
        if (!active()) return;
        add(rail, 'small', tr('지도 표시 / 민트색 입구, 흰색 환승, 노란색 출구. 선은 역 사이를 잇습니다.',
          'Map key / mint entrance, white change, gold exit. Lines connect stations.'));
        await metroPanel(ui, destination, avatar.place, place, path => {
          if (!active() || !layer.mark(course, target, null, path)) return;
          pinned = { key: id(area), area, level };
          file.guide = null;
          ui.closeBook();
        }, active, route.slice(visits).map(n => ({ label: letter(n), point: point(n) })));
      } catch {
        if (!active()) return;
        loaded = false;
        destination.textContent = tr('역 자료를 불러오지 못했습니다. 접었다가 다시 열어 주세요.',
          'Stations unavailable. Close and reopen to retry.');
      }
    }
    rail.ontoggle = load;
  }
  const nav = add(card, 'nav');
  action(nav, 'fieldCheck', tr('도착 확인', 'Check in'), () => {
    if (!book.check(globalThis.__game)) return;
    file.guide = null;
    if (pinned?.key === id(area)) {
      const next = book.view().target;
      if (next === null) unpin();
      else layer.mark(course, next);
    }
  }, !near || !avatar.walking);
  action(nav, 'fieldRefresh', tr('위치 갱신', 'Refresh position'), () => {});
  if (avatar?.walking && !near && metres <= surveyRange) {
    action(nav, 'fieldApproach', tr('마지막 구간 길 찾기', 'Scout the last approach'), () => {
      const result = fieldDirections(globalThis.__game, place);
      file.guide = null;
      if (result && layer.mark(course, target, result.turns)) {
        pinned = { key: id(area), area, level };
        file.guide = result;
      } else {
        if (pinned?.key === id(area)) layer.mark(course, target);
        file.guide = false;
      }
    });
    if (file.guide === false) add(card, 'small', tr('이 방향에서 보행로를 찾지 못했습니다. 다른 쪽에서 시도하세요.',
      'No local path found. Try another approach.'));
    if (file.guide && pinned?.key === id(area)) {
      add(card, 'small', tr('지도에 표시한 예상 경로 ', 'Estimated path on map ') + file.guide.metres +
        tr('m / 이동 후에는 다시 탐색하세요.', ' m / Scan again after moving.'));
      action(card, 'fieldFollow', tr('표시 유지하고 닫기', 'Close and keep the trail'), ui.closeBook);
    }
  } else if (metres > surveyRange) add(card, 'small', tr('125m 이내에서 마지막 구간을 탐색할 수 있습니다.',
    'Scout the final approach when within 125 m.'));
  action(nav, 'fieldPin', tr('큰 지도에 표시하고 이동하기', 'Mark on map and close'), () => {
    file.guide = null;
    if (!layer.mark(course, target)) return;
    pinned = { key: id(area), area, level };
    ui.closeBook();
  }, !avatar);
}
