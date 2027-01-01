import { tracedBook } from './type-trace.js';
import { traceExport } from './type-review.js';
import { pressTabs, openReview } from './type-press-panel.js';
import { districtPuzzle, signatures, splitName } from './hangul.js';

const files = new Map();
let area = 0, level = 0, edition = 0;

export function hangulPanel(ui, graph, district) {
  const { main, tr, add, action, select } = ui;
  const districts = [...new Set(graph.people.map(p => p.district))];
  const fields = [tr('초성', 'Initials'), tr('중성', 'Vowels'), tr('받침', 'Finals'),
    tr('지역', 'District'), tr('소개', 'Connection')];
  const ties = { nb: tr('이웃', 'Neighbour'), colleague: tr('동료', 'Colleague'), friend: tr('친구', 'Friend') };
  const display = (value, index) => index === 3 ? district(value) : index === 4 ? ties[value] ?? value : value;
  const witness = id => graph.people[id].name + ' #' + (id + 1);
  const fileKey = n => 'I' + level + edition + n;
  const solved = n => files.get(fileKey(n))?.book.view().result === 'solved';
  const total = districts.filter((_, i) => solved(i)).length;
  add(main, 'h2', tr('사라진 활자', 'The missing type'));
  add(main, 'p', tr('인쇄소에서 이름표가 뒤섞였어요. 첫 증인부터 소개를 따라가며 이름표의 주인을 찾으세요.',
    'A print shop mixed up its name tags. Follow introductions from the first witness to recover the names.'));
  const guest = pressTabs(ui, graph, { fields, display, witness, district }, source => files.get(source));
  if (guest === false) return;
  if (!guest) {
    const bar = add(main, 'nav');
    select(bar, 'typeLevel', tr('사건 난이도', 'Difficulty'), [tr('세 이름', 'Three names'),
      tr('다섯 이름', 'Five names'), tr('위조된 활자', 'Forged type')], level, n => { level = n; });
    select(bar, 'typeIssue', tr('사건 모음', 'Edition'), [1, 2, 3, 4].map(n =>
      tr('제' + n + '호', 'Issue ' + n)), edition, n => { edition = n; });
    select(bar, 'typeArea', tr('첫 증인의 지역', 'First district'), districts.map((d, i) =>
      (solved(i) ? '✓ ' : '') + district(d)), area, n => { area = n; });
    add(main, 'small', tr('이번 호 해결 ', 'Solved this issue ') + total + ' / ' + districts.length +
      tr(' (이 창을 새로고침하기 전까지)', ' (until page reload)'));
    const key = fileKey(area);
    if (!files.has(key)) {
      const puzzle = districtPuzzle(graph, districts[area], level, edition);
      if (!puzzle) return add(main, 'p', tr('이 지역의 증언이 부족해요.', 'Insufficient testimony for this area.'));
      files.set(key, { puzzle, book: tracedBook(puzzle), source: key });
    }
  }
  const file = guest || files.get(fileKey(area));
  const { book, puzzle, advice } = file;
  const { length, clues, damaged } = puzzle;
  const { path, choices, marks, flagged, result, count, attempts, hints } = book.view();
  const done = result === 'solved';
  const change = fn => () => { delete file.advice; fn(); };
  const guide = add(main, 'details');
  add(guide, 'summary', tr('이름표 읽는 법', 'How to read a name tag'));
  add(guide, 'p', tr('한 글자씩 첫 자음, 모음, 끝 자음으로 나눕니다. ∅는 받침이 없는 글자예요.',
    'Each block has an initial, a vowel and an optional final consonant. ∅ means no final.'));
  const example = graph.people[path[0]].name;
  splitName(example).forEach((parts, i) => {
    add(guide, 'p', example[i] + ' = ' + parts.map((v, j) => fields[j] + ' ' + v).join(' + '));
  });
  add(guide, 'p', tr('같은 사람을 두 번 만날 수 없어요. 끝까지 이어지는 경로만 보입니다.',
    'A witness can only appear once. Only paths that reach the last step are shown.'));
  const board = add(main, 'article');
  add(board, 'strong', damaged ? tr('틀린 단서 하나를 지목하세요.', 'Flag the one incorrect clue.') :
    tr('모든 단서가 맞아야 해요.', 'All clues must match.'));
  clues.forEach(({ step, field, value }, i) => {
    const observed = marks[step]?.[field];
    const status = observed == null ? '?' : observed === value ? '✓' : '×';
    const label = (i + 1) + ') ' + status + ' ' + tr((step + 1) + '번째 ', 'Step ' + (step + 1) + ' / ') +
      fields[field] + ' ' + display(value, field);
    const row = add(board, 'p');
    if (damaged) action(row, 'typeMark' + i, (flagged === i ? '⚑ ' : '') + label,
      change(() => book.flag(i)), done).setAttribute('aria-pressed', String(flagged === i));
    else add(row, 'span', label);
    if (status === '×') add(row, 'small', tr('선택한 증인 ', 'Your witness ') + display(observed, field), 'warn');
  });
  const strip = add(main, 'nav');
  path.forEach((id, i) => action(strip, 'typeBack' + i, (i || tr('시작', 'Start')) + ' ' + witness(id),
    change(() => book.rewind(i)), done || i === path.length - 1));
  const status = add(main, 'p', tr('경로 ', 'Path ') + (path.length - 1) + ' / ' + length +
    tr(' / 제출 ', ' / Attempts ') + attempts + tr(' / 도움 ', ' / Hints ') + hints);
  status.setAttribute('role', 'status');
  traceExport(ui, graph, file, openReview);
  if (done) {
    add(main, 'strong', tr('이름표를 되찾았습니다!', 'Name tags restored!'), 'ok').dataset.key = 'typeSolved';
    if (!guest && total < districts.length) action(main, 'typeNext', tr('다음 미해결 지역', 'Next unsolved district'), () => {
      do { area = (area + 1) % districts.length; } while (solved(area));
    });
    return;
  }
  if (result === 'retry') add(main, 'p', tr('단서와 맞지 않아요. 이전 증인을 눌러 돌아가거나 지목을 바꾸세요.',
    'Check the clues. Select an earlier witness to go back or change your flag.'), 'warn');
  const tools = add(main, 'nav');
  if (choices.length) {
    add(tools, 'small', tr('현재 경로에서 가능한 끝맺음 ', 'Possible endings before checking clues ') + count);
  } else {
    action(tools, 'typeSubmit', tr('이름표 제출', 'Submit name tags'), change(() => book.submit()),
      !!result || (damaged && flagged < 0)).className = 'go';
  }
  action(tools, 'typeTip', tr('한 걸음 도움', 'Hint for one step'), () => { file.advice = book.tip(); },
    !!advice || (!choices.length && !damaged && !result));
  if (advice) {
    const message = advice.next != null ? tr('다음 증인 ', 'Next witness ') + witness(advice.next) :
      advice.rewind != null ? tr('여기까지 돌아가세요 ', 'Go back to ') + witness(path[advice.rewind]) :
      tr('틀린 단서 번호 ', 'Incorrect clue number ') + (advice.fault + 1);
    add(main, 'strong', message, 'ok').dataset.key = 'typeAdvice';
  }
  for (const id of choices) {
    const person = graph.people[id];
    const kind = graph.links[path.at(-1)].find(edge => edge.to === id).kind;
    const card = add(main, 'article');
    action(card, 'typePick' + id, witness(id), change(() => book.step(id)));
    add(card, 'p', signatures(person, kind).map((v, i) =>
      (i < 3 ? fields[i] + ' ' : '') + display(v, i)).join(' / '));
  }
}
