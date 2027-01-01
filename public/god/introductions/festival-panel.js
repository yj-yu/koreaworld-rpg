import { episodes, matching, programme } from './festival.js';
import { modes } from './travel-log.js';

const memory = { chapter: null, mode: 0, state: 0, query: '' };
const labels = {
  solo: ['이웃 의뢰', 'Neighbour requests'], crew: ['봉사팀 배차', 'Crew routes'],
  pair: ['두 사람의 약속', 'Rendezvous'], cases: ['기록 추리', 'Case files'],
  alerts: ['돌발 소식', 'Bulletins'], relay: ['인계 작전', 'Relay'],
};

export function programmePanel(ui, ports) {
  const { main, tr, add, action, select, navigate } = ui;
  const book = programme(ports);
  const modeName = m => tr(...labels[m]);
  const states = ['new', 'started', 'done'];
  const names = { new: tr('미시작', 'New'), started: tr('진행 중', 'Started'), done: tr('완료', 'Done') };
  const chapterTitle = i => (i + 1) + '. ' + tr(...episodes[i].title);
  const jump = e => () => {
    memory.chapter = e.chapter;
    navigate(e.mode, e.index);
  };
  const head = add(main, 'article');
  const stamps = book.chapters.filter(c => c.complete).length;
  add(head, 'strong', tr('축제 수첩 ', 'Festival journal ') + book.done + ' / ' + book.all.length +
    tr('  |  기념 도장 ', '  |  Stamps ') + stamps + ' / ' + episodes.length).dataset.key = 'journeyTotal';
  const progress = add(head, 'progress');
  progress.max = book.all.length;
  progress.value = book.done;
  progress.setAttribute('aria-label', tr('전체 완료 수', 'Missions completed'));
  progress.style.cssText = 'display:block;width:100%;accent-color:#8af1cf;margin:5px 0';
  if (book.next) {
    const e = book.next;
    action(head, 'suggestMission', (book.active.length ? tr('이어서 ', 'Resume ') : tr('다음 추천 ', 'Up next ')) +
      modeName(e.mode) + ' / ' + tr(...e.title), jump(e)).className = 'go';
  } else {
    add(head, 'p', tr('모든 장을 완성했습니다. 올해의 축제 기록을 기념으로 간직하세요.',
      'Every chapter is complete. Keep this year’s festival journal as a souvenir.'), 'ok');
  }
  const stats = add(head, 'details');
  add(stats, 'summary', tr('종류별 진행 상황', 'Progress by activity'));
  book.totals.forEach(t => add(stats, 'div', modeName(t.mode) + ' ' + t.done + ' / ' + t.total));
  add(stats, 'small', tr('이 탭의 기본 임무만 집계합니다. 기록 옮기기를 사용하면 다른 기기에서도 이어갈 수 있습니다.',
    'Only built-in missions in this tab count. Use Transfer to continue on another device.'));

  const chapterBox = add(main, 'article');
  const i = memory.chapter ?? book.next?.chapter ?? 0;
  const chapter = book.chapters[i];
  const menu = book.chapters.map((c, j) => (c.complete ? '✓ ' : '') + chapterTitle(j) + ' (' + c.done + '/' + c.entries.length + ')');
  select(chapterBox, 'episode', tr('축제 이야기', 'Festival chapters'), menu, i, n => { memory.chapter = n; });
  add(chapterBox, 'p', tr(...episodes[i].opening));
  function launch(root, e, prefix) {
    const row = add(root, 'section');
    const button = action(row, prefix + e.mode + e.index, (e.state === 'done' ? '✓ ' : '') + tr(...e.title), jump(e));
    button.style.flex = '1 1 165px';
    add(row, 'small', modeName(e.mode) + ' / ' + names[e.state], e.state === 'started' ? 'warn' : '');
    row.style.marginTop = '5px';
  }
  chapter.entries.forEach(e => launch(chapterBox, e, 'chapter'));
  if (chapter.complete) {
    add(chapterBox, 'strong', tr('기념 도장을 받았습니다.', 'Chapter stamped.'), 'ok').dataset.key = 'episodeStamp';
    add(chapterBox, 'p', tr(...episodes[i].ending));
  } else {
    add(chapterBox, 'small', tr('이 장의 임무를 모두 마치면 뒷이야기가 열립니다.',
      'Finish these missions to reveal the ending.'));
  }
  const arrows = add(chapterBox, 'section');
  action(arrows, 'prevChapter', tr('앞 장', 'Previous chapter'), () => { memory.chapter = i - 1; }, i === 0);
  action(arrows, 'nextChapter', tr('다음 장', 'Next chapter'), () => { memory.chapter = i + 1; }, i === episodes.length - 1);

  const search = add(main, 'article');
  add(search, 'strong', tr('전체 임무 찾기', 'Find a mission'));
  const input = add(search, 'input');
  input.type = 'search';
  input.maxLength = 80;
  input.placeholder = tr('한국어 또는 영어 제목', 'Korean or English title');
  input.setAttribute('aria-label', input.placeholder);
  input.dataset.key = 'festivalSearch';
  input.value = memory.query;
  input.style.cssText = 'width:100%;padding:10px;font:inherit;border-radius:8px;margin:6px 0';
  const filters = add(search, 'section');
  select(filters, 'festivalType', tr('임무 종류', 'Activity'), [tr('모든 종류', 'All activities'), ...modes.map(modeName)],
    memory.mode, n => { memory.mode = n; });
  select(filters, 'festivalState', tr('진행 상태', 'Progress'), [tr('모든 상태', 'Any progress'), ...states.map(s => names[s])],
    memory.state, n => { memory.state = n; });
  action(filters, 'clearFilters', tr('조건 지우기', 'Clear filters'), () => {
    memory.query = '';
    memory.mode = 0;
    memory.state = 0;
  });
  const note = add(search, 'small');
  note.setAttribute('role', 'status');
  note.dataset.key = 'matchTotal';
  const results = add(search, 'div');
  function show() {
    results.replaceChildren();
    const matches = matching(book.all, memory.query, modes[memory.mode - 1], states[memory.state - 1]);
    note.textContent = tr('검색 결과 ', 'Results ') + matches.length;
    let count = 0;
    const more = add(results, 'button', tr('더 보기', 'Show more'));
    more.type = 'button';
    more.dataset.key = 'moreResults';
    function page() {
      const part = matches.slice(count, count + 8);
      for (const e of part) launch(results, e, 'match');
      count += part.length;
      results.append(more);
      more.hidden = count >= matches.length;
    }
    more.onclick = page;
    page();
  }
  input.oninput = () => {
    memory.query = input.value;
    show();
  };
  show();
}
