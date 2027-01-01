import { districtPuzzle } from './hangul.js';
import { readType } from './type-press.js';
import { compareTraces, recordCase, replayTrace, traceNotes, traceSource, turningPoints } from './type-trace.js';

export function receiveTrace(graph, code) {
  const source = traceSource(code);
  if (!source) return null;
  let puzzle;
  if (source.startsWith('TYPE1-')) puzzle = readType(graph, source);
  else {
    if (!/^I[0-2][0-3](0|[1-9]|1[0-9]|2[0-4])$/.test(source)) return null;
    const districts = [...new Set(graph.people.map(p => p.district))];
    const district = districts[Number(source.slice(3))];
    if (!district) return null;
    puzzle = districtPuzzle(graph, district, Number(source[1]), Number(source[2]));
  }
  if (!puzzle) return null;
  const replay = replayTrace(puzzle, source, code);
  return replay && { puzzle, source, code, frames: replay.frames, points: turningPoints(puzzle, replay.frames) };
}

export function practiseAt(review, index) {
  const { puzzle, source, code } = review;
  const result = replayTrace(puzzle, source, code, index);
  if (!result || result.book.view().result === 'solved') return null;
  return { puzzle, source, book: result.book, advice: result.book.advice(), practice: true };
}

let review, practice, index = 0, input = '', error = false, showPractice = false;
let left, side = 0, compare;

function load(item, own) {
  review = item;
  left = own;
  side = 0;
  compare = own && compareTraces(own.frames, item.frames);
  index = 0;
  error = false;
}

function textBox(ui, root, label, key, value) {
  const box = ui.add(root, 'textarea');
  box.dataset.key = key;
  box.maxLength = 3100;
  box.placeholder = 'TRACE1/';
  box.spellcheck = false;
  box.style.width = '100%';
  box.rows = 3;
  box.setAttribute('aria-label', label);
  if (value) {
    box.value = value;
    box.readOnly = true;
    box.onfocus = () => box.select();
  } else {
    box.value = input;
    box.oninput = () => { input = box.value; };
  }
}

export function traceExport(ui, graph, file, open) {
  const { tr, add, main, action } = ui;
  const moves = file.book.trace();
  if (moves === null) {
    add(main, 'small', tr('512동작을 넘겨 기록을 내보낼 수 없어요. 계속 풀 수 있습니다.',
      'Over 512 actions. You can still play, but this run cannot be exported.'));
    return;
  }
  if (!moves.length) return;
  const panel = add(main, 'details');
  panel.dataset.key = 'traceDetails';
  const solved = file.book.view().result === 'solved';
  const label = solved ? tr('풀이 보내기와 복기', 'Share and review') :
    tr('이어서 풀기 코드', 'Save a practice code');
  add(panel, 'summary', label);
  const code = recordCase(file);
  add(panel, 'small', tr('사건과 지금까지의 선택이 들어 있습니다. 복기에서 열면 별도 연습으로 이어집니다.',
    'Includes the case and choices so far. Open in Review for a separate practice attempt.'));
  textBox(ui, panel, label, 'traceCode', code);
  if (solved) action(panel, 'traceWatch', tr('내 풀이 복기', 'Review my solution'), () => {
    const item = receiveTrace(graph, code);
    if (!item) return;
    load(item, null);
    showPractice = false;
    open();
  });
}

function stats(ui, parent, f) {
  const { tr, add } = ui;
  add(parent, 'small', [
    tr('도움 ', 'Hints ') + f.hints, tr('제출 ', 'Attempts ') + f.attempts,
    tr('방문 ', 'Visits ') + f.steps, tr('되돌리기 ', 'Rewinds ') + f.returns,
  ].join(' / '));
}

function caption(tr, witness, frame) {
  const { verb, arg, advice, path, result, flagged } = frame;
  switch (verb) {
    case 'start': return tr('첫 증인 ', 'First witness ') + witness(path[0]);
    case 'step': return tr('방문 ', 'Visited ') + witness(arg);
    case 'rewind': return tr('다시 출발 ', 'Returned to ') + witness(path.at(-1));
    case 'flag': return flagged < 0 ? tr('지목 취소', 'Cleared flag') :
      tr('위조 지목 ', 'Flagged clue ') + (arg + 1);
    case 'submit': return result === 'solved' ? tr('정답 제출', 'Solved') : tr('다시 제출해야 합니다', 'Rejected');
    case 'tip': {
      const message = advice.next != null ? witness(advice.next) : advice.rewind != null ?
        tr('되돌아가기 ', 'Return to ') + witness(path[advice.rewind]) :
        tr('위조 번호 ', 'Forged clue ') + (advice.fault + 1);
      return tr('도움 ', 'Hint ') + message;
    }
  }
}

export function reviewPanel(ui, graph, labels, lookup) {
  const { add, action, main, select, tr } = ui;
  const { witness, fields, display } = labels;
  if (practice) {
    action(main, 'tracePracticeSwitch', showPractice ? tr('복기 화면으로', 'Back to review') :
      tr('연습 이어가기', 'Return to practice'), () => { showPractice = !showPractice; });
    if (showPractice) {
      add(main, 'p', tr('연습 중입니다. 원래 사건의 기록은 그대로입니다.',
        'Practice mode. Original issue progress is preserved.'));
      return practice;
    }
  }
  const label = tr('풀이 코드 붙여넣기', 'Paste a trace code');
  add(main, 'p', label);
  textBox(ui, main, label, 'traceInput');
  action(main, 'traceRead', tr('검증하고 열기', 'Verify and open'), () => {
    const item = receiveTrace(graph, input.trim());
    if (!item) { error = true; return; }
    const file = lookup(item.source);
    const own = file?.book.view().result === 'solved' && recordCase(file);
    load(item, own ? receiveTrace(graph, own) : null);
    input = '';
  });
  if (error) add(main, 'p', tr('코드와 시민 자료, 풀이 순서를 확인해 주세요.',
    'Check the code, cast and move order.'), 'warn').setAttribute('role', 'alert');
  add(main, 'small', tr('내가 해결한 같은 사건의 코드를 열면 두 풀이를 비교합니다. 연습은 한 건만 유지됩니다.',
    'Open a trace for a case you solved to compare both runs. There is one practice slot.'));
  if (!review) return false;
  if (compare) {
    const summary = add(main, 'article');
    add(summary, 'strong', tr('풀이 비교', 'Compare solutions')).dataset.key = 'traceComparison';
    const nav = add(summary, 'nav');
    for (const [i, item] of [review, left].entries()) {
      const row = add(nav, 'div');
      action(row, 'traceSide' + i, i ? tr('내 풀이', 'Mine') : tr('받은 풀이', 'Received'),
        () => { side = i; index = Math.min(index, item.frames.length - 1); })
        .setAttribute('aria-pressed', String(i === side));
      stats(ui, row, item.frames.at(-1));
    }
    if (compare.index < 0) add(summary, 'p', tr('모든 선택이 같습니다.', 'Every choice matches.'));
    else action(summary, 'traceSplit', tr('첫 차이로 이동 ', 'First difference ') + compare.index,
      () => { index = compare.index; });
  }
  const active = side ? left : review;
  const { frames, puzzle, points } = active;
  const last = frames.length - 1;
  const frame = frames[index];
  const stage = add(main, 'article');
  const title = add(stage, 'strong', index + ' / ' + last + '  ' + caption(tr, witness, frame));
  title.dataset.key = 'traceFrame';
  title.setAttribute('role', 'status');
  stats(ui, stage, frame);
  add(stage, 'p', frame.path.map(witness).join(' → '));
  const controls = add(stage, 'nav');
  const previous = points.filter(n => n < index).at(-1) ?? 0;
  const next = points.find(n => n > index) ?? last;
  for (const [key, text, at] of [
    ['First', tr('처음', 'First'), 0], ['Earlier', tr('이전 전환점', 'Earlier turning point'), previous],
    ['Back', tr('이전', 'Back'), index - 1], ['Forward', tr('다음', 'Next'), index + 1],
    ['Later', tr('다음 전환점', 'Next turning point'), next], ['Last', tr('끝', 'Last'), last],
  ]) action(controls, 'trace' + key, text, () => { index = at; }, at === index || at < 0 || at > last);
  select(stage, 'traceSeek', tr('장면 이동', 'Jump to move'), frames.map((f, i) =>
    i + ' / ' + caption(tr, witness, f)), index, n => { index = n; });
  const info = traceNotes(puzzle, frame);
  if (!info.possible) add(stage, 'p', tr('이 경로는 어떤 결말도 단서를 만족하지 못합니다.',
    'No ending on this branch fits the clues.'), 'warn');
  else add(stage, 'p', tr('이 경로에 정답이 남아 있습니다.', 'A solution remains on this branch.'), 'ok');
  puzzle.clues.forEach(({ step, field, value }, i) => {
    const flag = frame.flagged === i ? '⚑ ' : '';
    const actual = info.marks[step]?.[field];
    const state = actual == null ? '?' : actual === value ? '✓' : '×';
    add(stage, 'p', flag + (i + 1) + ') ' + state + ' ' + tr((step + 1) + '번째 ', 'Step ' + (step + 1) + ' / ') +
      fields[field] + ' ' + display(value, field) + (state === '×' ? ' ≠ ' + display(actual, field) : ''));
  });
  if (frame.result !== 'solved') action(stage, 'traceFork', practice ?
    tr('지금 연습을 이 장면으로 교체', 'Replace practice from here') : tr('여기서 풀어 보기', 'Practise from here'), () => {
    practice = practiseAt(active, index);
    showPractice = !!practice;
  });
  return false;
}
