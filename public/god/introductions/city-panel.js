import { fieldPanel } from './field-panel.js';
import { photoPanel } from './photo-panel.js';
import { hangulPanel } from './hangul-panel.js';
import { teamPanel, teamLibrary, ensureTeams, resumeTeam } from './city-team-panel.js';
import { calendar } from './city-calendar.js';
import { archivePanel } from './city-archive-panel.js';
import { dayPanel, ensureDay, dayLibrary, resumeDay } from './city-day-panel.js';
import { challenges, cityGraph, meetingLine, playChain } from './city-chain.js';
import { routeLayer } from './city-map.js';
import { drawMeetings } from './atlas.js';

const districts = ['종로', '중', '용산', '성동', '광진', '동대문', '중랑', '성북', '강북',
  '도봉', '노원', '은평', '서대문', '마포', '양천', '강서', '구로', '금천', '영등포',
  '동작', '관악', '서초', '강남', '송파', '강동'];
const names = ['Jongno', 'Jung', 'Yongsan', 'Seongdong', 'Gwangjin', 'Dongdaemun', 'Jungnang',
  'Seongbuk', 'Gangbuk', 'Dobong', 'Nowon', 'Eunpyeong', 'Seodaemun', 'Mapo', 'Yangcheon',
  'Gangseo', 'Guro', 'Geumcheon', 'Yeongdeungpo', 'Dongjak', 'Gwanak', 'Seocho', 'Gangnam',
  'Songpa', 'Gangdong'];
const layer = routeLayer();
const decks = new Map();
let difficulty = 0;
let mode = 0;
let archive = false;

export function openArchive() {
  archive = true;
}
let graph;
let roster = [];

// Translate completed endpoints back to cast IDs only in memory.
// Unfinished paths and hints never add a guest.
export function introducedCitizens() {
  const connected = new Set();
  function collect(rows, done) {
    for (const i of done) {
      const mission = rows[i];
      for (const m of mission.missions ?? [mission]) {
        connected.add(roster[m.start]);
        connected.add(roster[m.target]);
      }
    }
  }
  for (const deck of decks.values()) collect(deck.entries, deck.completed);
  for (const d of [0, 1]) {
    for (const library of [dayLibrary(d), teamLibrary(d)]) {
      if (library) collect(library.rows, library.done);
    }
  }
  return connected;
}
let shown;
let hint = false;
let wide = false;

async function fetchGraph(signal) {
  const files = ['seoul-citizens', 'routines'];
  const [cast, routines] = await Promise.all(files.map(async key => {
    const url = new URL('../../data/npc/' + key + '.json', import.meta.url);
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error('Missing cast');
    return response.json();
  }));
  signal.throwIfAborted();
  const live = globalThis.__game?.npc?.citizens;
  return cityGraph(cast.citizens, routines.rel, Array.isArray(live) ? live : [], calendar(routines), ids => { roster = ids; });
}

function deckAt(level) {
  if (!decks.has(level)) decks.set(level, {
    entries: challenges(graph, 3 + level, level === 0), books: new Map(), index: 0, completed: new Set(),
  });
  return decks.get(level);
}
function switchTo(deck, index) {
  deck.index = index;
  hint = false;
  wide = false;
}

export function cityPanel(ui) {
  const { main, tr, add, action, signal } = ui;
  if (graph) return play(ui);
  const notice = add(main, 'article', tr('서울 시민 관계를 확인하고 있습니다.', 'Loading Seoul introductions.'));
  notice.setAttribute('role', 'status');
  fetchGraph(signal).then(loaded => {
    if (signal.aborted) return;
    graph = loaded;
    notice.remove();
    play(ui);
  }).catch(() => {
    if (signal.aborted) return;
    notice.textContent = tr('시민 자료를 읽을 수 없습니다.', 'Could not load citizen data.');
    action(main, 'retryCity', tr('다시 시도', 'Retry'), () => {});
  });
}

function play(ui) {
  const { main, tr, add, action, select, signal } = ui;
  const district = gu => tr(gu, (names[districts.indexOf(gu.replace(/구$/, ''))] ?? 'Seoul') + '-gu');
  const person = id => {
    const p = graph.people[id];
    return tr(p.name, 'Citizen') + ' #' + (id + 1);
  };
  const describe = id => person(id) + ' / ' + district(graph.people[id].district);
  const tabs = add(main, 'nav');
  action(tabs, 'citySimple', tr('관계 따라가기', 'Follow connections'), () => { mode = 0; archive = false; })
    .setAttribute('aria-pressed', String(!archive && mode === 0));
  action(tabs, 'cityDay', tr('하루 약속', 'Appointments'), () => { mode = 1; archive = false; })
    .setAttribute('aria-pressed', String(!archive && mode === 1));
  action(tabs, 'cityTeam', tr('두 팀의 합류', 'Team meetup'), () => { mode = 2; archive = false; })
    .setAttribute('aria-pressed', String(!archive && mode === 2));
  action(tabs, 'cityType', tr('사라진 활자', 'The missing type'), () => { mode = 3; archive = false; })
    .setAttribute('aria-pressed', String(!archive && mode === 3));
  action(tabs, 'cityPhoto', tr('시간을 잃은 사진관', 'The stopped clock studio'), () => { mode = 4; archive = false; })
    .setAttribute('aria-pressed', String(!archive && mode === 4));
  action(tabs, 'cityField', tr('현장 탐정', 'Field detectives'), () => { mode = 5; archive = false; })
    .setAttribute('aria-pressed', String(!archive && mode === 5));
  action(tabs, 'cityGate', tr('막차 길동무', 'Last train escorts'), () => { mode = 6; archive = false; })
    .setAttribute('aria-pressed', String(!archive && mode === 6));
  action(tabs, 'cityArchive', tr('서울 기록 옮기기', 'Transfer Seoul records'), openArchive)
    .setAttribute('aria-pressed', String(archive));
  if (archive) {
    const existing = group => group < 4 ? decks.get(group) :
      group < 6 ? dayLibrary(group - 4) : teamLibrary(group - 6);
    const libraryAt = async (group, signal) => {
      if (group >= 6) return ensureTeams(graph, group - 6, signal);
      if (group >= 4) return ensureDay(graph, group - 4, {
        signal, pause: () => new Promise(resolve => setTimeout(resolve, 0)),
      });
      const { entries, books, completed } = deckAt(group);
      return { rows: entries, books, done: completed };
    };
    return archivePanel(ui, graph, describe, existing, libraryAt, (group, index) => {
      archive = false;
      mode = group < 4 ? 0 : group < 6 ? 1 : 2;
      if (mode === 2) resumeTeam(group - 6, index);
      else if (mode === 1) resumeDay(group - 4, index);
      else {
        difficulty = group;
        switchTo(deckAt(group), index);
      }
    });
  }
  if (mode === 6) {
    const root = add(main,'div',tr('환승역 준비 중','Preparing interchange'));
    import('./platform-panel.js').then(({ platformPanel }) => {
      if (!signal.aborted && root.isConnected) return platformPanel(ui,root,graph,person);
    }).catch(() => {
      if (!signal.aborted && root.isConnected) root.textContent =
        tr('환승역을 열 수 없습니다. 다시 선택하세요.','Station unavailable. Select again to retry.');
    });
    return;
  }
  if (mode === 5) return fieldPanel(ui, graph, district);
  if (mode === 4) return photoPanel(ui, graph, district, describe);
  if (mode === 3) return hangulPanel(ui, graph, district);
  if (mode === 2) return teamPanel(ui, graph, describe);
  if (mode === 1) return dayPanel(ui, graph, describe);
  const deck = deckAt(difficulty);
  const { entries, index, completed, books } = deck;
  const header = add(main, 'nav');
  select(header, 'cityLevel', tr('소개 단계', 'Introductions'), [
    tr('같은 구에서 세 다리', 'Three steps in one district'),
    ...[4, 5, 6].map(n => tr('서울 전역 ', 'Across Seoul ') + n + tr('다리', ' steps')),
  ], difficulty, n => {
    difficulty = n;
    hint = false;
    wide = false;
  });
  add(header, 'strong', completed.size + ' / ' + entries.length);
  if (layer.visible()) {
    action(header, 'removeLine', tr('큰 지도에서 선 지우기', 'Clear map line'), () => {
      layer.hide();
      shown = null;
    });
  }
  const mission = entries[index];
  if (!mission) {
    add(main, 'p', tr('현재 관계에서 이 단계에 맞는 소개를 찾지 못했습니다.',
      'No introduction of this length is available in the current cast.'));
    return;
  }
  const page = 20;
  const offset = Math.floor(index / page) * page;
  const bar = add(main, 'nav');
  const options = entries.slice(offset, offset + page).map((m, j) =>
    (completed.has(j + offset) ? '✓ ' : '') + (offset + j + 1) + '. ' + describe(m.target));
  select(bar, 'cityTask', tr('만날 사람', 'Find a stranger'), options, index - offset, n => switchTo(deck, offset + n));
  if (entries.length > page) {
    action(bar, 'cityPrev', tr('앞 목록', 'Previous group'), () => switchTo(deck, offset - page), offset === 0);
    action(bar, 'cityMore', tr('다음 목록', 'Next group'), () => switchTo(deck, offset + page), offset + page >= entries.length);
  }
  if (!books.has(index)) books.set(index, playChain(graph, mission));
  const book = books.get(index);
  const view = book.snapshot();
  const count = view.path.length - 1;
  const score = n => n + tr('분', ' min');
  const change = fn => () => {
    hint = false;
    fn();
    if (book.snapshot().status === 'done') completed.add(index);
  };
  const card = add(main, 'article');
  card.setAttribute('role', 'status');
  add(card, 'strong', tr('찾는 사람 ', 'Looking for ') + describe(mission.target));
  add(card, 'div', tr('지금 만난 사람 ', 'Current contact ') + describe(view.at));
  add(card, 'small', tr('남은 소개 ', 'Steps left ') + view.left +
    tr(' / 대화 시간 ', ' / Conversation ') + score(view.minutes));
  if (view.best != null) {
    add(card, 'small', tr('최단 대화 기록 ', 'Best conversation time ') + score(view.best));
    action(card, 'cityRecall', tr('최고 기록 보기', 'Recall best'), change(book.recall));
  }
  const controls = add(main, 'section');
  action(controls, 'cityBack', tr('한 다리 전', 'Back'), change(() => book.seek(count - 1)), count === 0);
  action(controls, 'cityForward', tr('다시 진행', 'Redo'), change(() => book.seek(count + 1)), !view.redo);
  action(controls, 'cityRestart', tr('출발로', 'Restart'), change(() => book.seek(0)), !count);
  const relations = {
    friend: tr('친구', 'Friend'), colleague: tr('동료', 'Colleague'), nb: tr('이웃', 'Neighbour'),
  };
  if (view.status === 'done') {
    const points = meetingLine(graph, mission, view.path.slice(1));
    add(main, 'strong', tr('소개로 연결됐습니다!', 'You reached the stranger!'), 'ok').dataset.key = 'cityDone';
    const tools = add(main, 'section');
    action(tools, 'cityZoom', wide ? tr('경로 확대', 'Zoom to route') : tr('전체 보기', 'Overview'), () => { wide = !wide; });
    action(tools, 'showLine', tr('큰 지도에 선 남기기', 'Trace on world map'), () => {
      if (layer.show(points)) shown = view.path.join('/');
    }, layer.visible() && shown === view.path.join('/'));
    drawMeetings(main, points, tr, signal, mission.district, wide);
    add(main, 'small', tr('역과 여가 장소를 소개 순서대로 연결했습니다. 숫자는 만남 순서입니다.',
      'The line joins station and leisure points in meeting order. Numbers mark visits.'));
    const next = entries.findIndex((_, j) => j > index && !completed.has(j));
    action(main, 'cityNext', tr('다음 사람', 'Next stranger'), () => {
      switchTo(deck, next >= 0 ? next : entries.findIndex((_, j) => !completed.has(j)));
    }, completed.size === entries.length).className = 'go';
  } else {
    add(main, 'p', tr('게임 속 시민이 등록한 지인만 따라가세요. 가까운 친구나 동료는 먼 인연도 더 빨리 소개해 줍니다.',
      'Follow named contacts from the game. Close friends and colleagues can arrange distant introductions faster.'));
    if (view.status === 'blocked') add(main, 'p', tr('이 길이 끊겼습니다. 앞선 소개를 바꿔 보세요.',
      'This chain ends here. Revise an earlier introduction.'), 'warn');
    action(controls, 'cityTip', hint ? tr('힌트 닫기', 'Hide hint') : tr('힌트', 'Hint'), () => { hint = !hint; });
    if (hint) {
      const tip = book.hint();
      if (tip?.rewind) action(main, 'cityRepair', tr('갈림길로 돌아가기 ', 'Undo steps ') + tip.rewind,
        change(() => book.seek(count - tip.rewind)));
      else if (tip) add(main, 'p', person(tip.next) + tr(' / 예상 대화 ', ' / Predicted total ') + score(tip.finish), 'ok')
        .dataset.key = 'cityAdvice';
    }
    for (const edge of view.choices) {
      const row = add(main, 'article');
      add(row, 'strong', describe(edge.to));
      add(row, 'small', relations[edge.kind]);
      const verb = [tr('인사하기', 'Say hello'), tr('이야기 듣기', 'Listen'), tr('일손 돕기', 'Help out')][edge.trust];
      action(row, 'introduce' + edge.to, verb + ' +' + score(edge.minutes), change(() => book.step(edge.to)));
    }
  }
  const log = add(main, 'article');
  add(log, 'strong', tr('소개 기록', 'Your introductions'));
  view.path.forEach((id, i) => {
    const row = add(log, 'section');
    action(row, 'cityStep' + i, i + '. ' + person(id), change(() => book.seek(i)), i === count);
    if (i) {
      const link = graph.links[view.path[i - 1]].find(edge => edge.to === id);
      add(row, 'small', relations[link.kind] + ' / ' + score(link.minutes));
    }
  });
  add(main, 'small', tr('대화 시간은 놀이용 추정치입니다. 이 모드의 기록은 현재 탭에 남습니다.',
    'Conversation time is a game estimate. This mode keeps progress in this tab.'));
}
