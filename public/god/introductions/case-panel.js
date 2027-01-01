import { files } from './casebook.js';
import { caseIndex, investigation } from './deduction.js';
import { fields, measure, contradictions } from './evidence.js';
import { neighbours, requests, favours } from './neighbours.js';
import { talks } from './encounter.js';
import { drawRoute } from './atlas.js';

const notes = new Map();
let current = 0;
let cached;
let shared = null;

export function visitCase(file) {
  if (file?.code) shared = file;
  if (Number.isInteger(file) && files[file]) {
    shared = null;
    current = file;
  }
}
function blank() {
  return {
    journal: investigation(), page: 0, verdict: '', hint: false, showLegs: false,
    compare: null, repair: 0, witness: 0,
  };
}

export const casePort = {
  read(i) {
    const item = notes.get(i);
    if (!item) return null;
    const resume = item.journal.save();
    if (resume[0].length === 1 && !resume[2] && item.page === 0 && item.compare == null) return null;
    return [resume, item.page, item.compare, item.verdict === 'solved'];
  },
  install(i, { journal, page, compare, submitted }) {
    releaseCase();
    notes.set(i, { ...blank(), journal, page, compare, verdict: submitted ? 'solved' : '' });
  },
};

export function forgetCase(code) {
  if (shared?.code === code) shared = null;
  notes.delete(code);
  if (cached?.id === code) releaseCase();
}
export function releaseCase() {
  cached = undefined;
}

function open(i, file) {
  if (!notes.has(i)) notes.set(i, blank());
  const item = notes.get(i);
  if (cached?.id !== i) {
    const index = caseIndex(file);
    cached = { id: i, index, game: item.journal.attach(index) };
  }
  return { item, ...cached };
}

export function formatter(ui) {
  const { tr, minute } = ui;
  const text = pair => tr(...pair);
  const name = id => tr(neighbours[id].displayName, neighbours[id].en);
  const travel = ride => ride ? tr('자전거', 'Bike') : tr('도보', 'Walk');
  const step = j => tr('구간 ', 'Leg ') + (j + 1);
  const witness = j => tr('기록 ', 'Report ') + (j + 1);
  function value(field, n) {
    if (['finish', 'leave', 'arrive'].includes(field)) return minute(n);
    if (['walking', 'cycling', 'longest', 'length'].includes(field)) return n + ' m';
    if (['waiting', 'moving', 'chatting', 'duration'].includes(field)) return n + tr('분', ' min');
    if (field === 'who') return name(n);
    if (field === 'ride') return travel(n);
    if (field === 'talk') return text(talks[n].label);
    if (field === 'firstBike' && !n) return tr('이용 안 함', 'None');
    return String(n);
  }
  function describe(c) {
    const prefix = c.step == null ? '' : step(c.step) + ' / ';
    return prefix + text(fields[c.field]) + ' ' + c.op + ' ' + value(c.field, c.value);
  }
  const label = l => name(l.from) + ' → ' + name(l.to) + ' / ' + text(talks[l.talk].label) + ' / ' + travel(l.ride);
  return { text, name, step, witness, value, describe, label };
}

export function casePanel(ui) {
  const { main, add, action, select, tr, minute, signal } = ui;
  const file = shared || files[current];
  const { item, index, game } = open(shared?.code ?? current, file);
  const { text, name, step, witness, value, describe, label } = formatter(ui);
  const request = requests[file.request];
  const board = game.snapshot();
  const { candidates, marks, legs, fixes } = board;
  const passed = item.verdict === 'solved';
  function edit(fn) {
    return () => {
      if (!fn()) return;
      item.page = 0;
      item.verdict = '';
      item.repair = 0;
    };
  }
  const bar = add(main, 'nav');
  if (shared) {
    add(bar, 'strong', tr('받은 사건', 'Guest case') + ' / ' + text(shared.title));
    action(bar, 'builtIn', tr('기본 사건', 'Original cases'), () => { shared = null; });
  } else {
    const titles = files.map((f, i) => (notes.get(i)?.journal.completed() ? '✓ ' : '') + (i + 1) + '. ' + text(f.title));
    select(bar, 'case', tr('사건 선택', 'Choose a case'), titles, current, i => { current = i; });
    add(bar, 'strong', files.filter((_, i) => notes.get(i)?.journal.completed()).length + ' / ' + files.length);
  }
  action(bar, 'press', tr('사건 제작실', 'Case studio'), () => ui.navigate('studio'));
  add(main, 'p', text(file.source));
  const brief = add(main, 'details');
  add(brief, 'summary', tr('조사 방법과 원래 의뢰', 'Instructions and original request'));
  add(brief, 'p', tr('모든 후보는 실제 완주 경로입니다. 기록 하나만 틀렸습니다. 믿는 기록과 틀렸다고 보는 기록을 표시하면 일치하는 경로만 남습니다.',
    'All candidates are valid trips. Exactly one report is false. Mark trusted and disputed reports to filter the trips.'));
  add(brief, 'p', tr('틀린 기록 하나를 지목하고 후보를 하나로 좁힌 뒤 제출하세요. 구간은 서점에서 출발하는 순서입니다. 대화는 매 구간 출발 전에 합니다.',
    'Dispute one report and narrow the list to one trip before submitting. Legs start at the bookshop. Each conversation happens before departure.'));
  add(brief, 'p', text(request.story));
  add(brief, 'small', name(0) + ' ' + minute(0) + ' → ' + name(request.target) + ' / ' +
    tr('마감 ', 'Deadline ') + minute(request.deadline) + ' / 🚲 ' + request.passes);
  for (const id of request.errands) add(brief, 'small', name(id) + ' / ' + text(favours[id]));
  add(brief, 'small', talks.map(t => text(t.label) + ' ' + t.minutes + tr('분', ' min')).join(' / '));
  const report = add(main, 'article');
  report.setAttribute('role', 'status');
  add(report, 'strong', tr('남은 경로 ', 'Remaining routes ') + candidates.length + ' / ' + index.rows.length);
  const verdicts = {
    solved: tr('정정 완료! 원래 경로를 찾았습니다.', 'Correction accepted. Trip reconstructed!'),
    ambiguous: tr('가능한 경로가 여러 개입니다. 기록이나 구간을 더 확인하세요.', 'Several routes remain. Check another report or leg.'),
    conflict: tr('현재 표시를 모두 만족하는 경로가 없습니다.', 'No trip satisfies all your marks.'),
    accuse: tr('틀린 기록을 하나 지목하세요.', 'Dispute one report.'),
    contradiction: tr('이 경로에서는 지목한 기록 외에도 모순이 있습니다.', 'This route conflicts with another report.'),
  };
  if (item.verdict || !candidates.length) add(report, 'p', verdicts[item.verdict || 'conflict'], passed ? 'ok' : 'warn');
  const controls = add(report, 'section');
  action(controls, 'judge', tr('정정안 제출', 'Submit correction'), () => { item.verdict = game.submit(); }, passed).className = 'go';
  action(controls, 'caseUndo', tr('되돌리기', 'Undo'), edit(game.undo), !board.undo);
  action(controls, 'caseRedo', tr('다시 실행', 'Redo'), edit(game.redo), !board.redo);
  action(controls, 'clearCase', tr('표시 초기화', 'Clear marks'), edit(game.clear), !marks.some(Boolean) && !legs.some(Boolean));
  action(controls, 'caseHint', tr('조사 도움', 'Investigation tips'), () => { item.hint = !item.hint; })
    .setAttribute('aria-pressed', String(item.hint));
  if (item.hint && !passed) {
    if (fixes.length) {
      add(report, 'p', tr('아래 표시를 풀면 최소한의 수정으로 경로가 다시 나타납니다.',
        'Undo one of these minimal sets of marks to recover possible trips.'));
      select(report, 'fixes', tr('수정 후보', 'Possible repairs'), fixes.map(f =>
        [...f.claims.map(witness), ...f.legs.map(step)].join(', ') + ' → ' + f.count), item.repair, i => { item.repair = i; });
      action(report, 'fixCase', tr('선택한 표시만 해제', 'Release these marks'), edit(() => game.repair(item.repair)));
    } else if (board.pivot != null) {
      const j = board.pivot;
      add(report, 'p', witness(j) + tr('을 확인해 보세요. 일치 ', ' is a useful split. Matches ') +
        board.tally[j] + tr(' / 불일치 ', ' / Mismatches ') + (candidates.length - board.tally[j]));
    } else if (candidates.length === 1) {
      const errors = contradictions(index.rows[candidates[0]], file.claims);
      add(report, 'p', tr('이 경로와 맞지 않는 기록 수 ', 'Reports contradicting this trip ') + errors.length);
    } else add(report, 'p', tr('구간 선택을 열어 후보를 비교하세요.', 'Open leg choices to distinguish candidates.'));
  }
  if (passed) {
    const row = index.rows[candidates[0]];
    const j = marks.indexOf(-1);
    const wrong = file.claims[j];
    add(report, 'p', witness(j) + ' / ' + describe(wrong), 'warn');
    add(report, 'strong', tr('실제 값 ', 'Actual value ') + value(wrong.field, measure(row, wrong.field, wrong.step)), 'ok');
    if (!shared && current + 1 < files.length) action(report, 'caseNext', tr('다음 사건', 'Next case'), () => current++).className = 'go';
    const proof = add(main, 'article');
    add(proof, 'p', tr('기록 한 줄을 빼면 어떤 경로가 더 가능할까요?', 'Which other trip fits if you omit one report?'));
    select(proof, 'omit', tr('제외할 기록', 'Omit report'), file.claims.map((c, k) =>
      witness(k) + ' / ' + describe(c)), item.witness, k => { item.witness = k; });
    const alternative = index.counterexample(board, item.witness);
    if (alternative) {
      const other = index.rows[alternative.index];
      add(proof, 'small', tr('대안에서 맞지 않는 나머지 기록 ', 'Remaining discrepancy on the alternative ') + (alternative.suspect + 1));
      for (const k of alternative.changed) {
        add(proof, 'div', step(k) + ' / ' + label(row.path[k]));
        add(proof, 'small', '↳ ' + label(other.path[k]));
      }
      drawRoute(proof, row, tr, signal, false, other);
      add(proof, 'small', tr('실선은 원래 경로, 점선은 대안입니다. 이동 수단만 다른 구간은 겹쳐 보입니다.',
        'Solid lines show the original. Dashes show the alternative. Identical locations overlap.'));
    }
  }
  const marksText = [tr('보류', 'Unsure'), tr('신뢰', 'Trust'), tr('오류', 'Dispute')];
  file.claims.forEach((claim, j) => {
    const card = add(main, 'section');
    const left = add(card, 'div');
    left.style.flex = '2 1 240px';
    add(left, 'strong', (j + 1) + '. ' + describe(claim), marks[j] === -1 ? 'warn' : marks[j] ? 'ok' : '');
    const choices = select(card, 'mark' + j, witness(j), marksText,
      [0, 1, -1].indexOf(marks[j]), i => edit(() => game.mark(j, [0, 1, -1][i]))());
    choices.style.flex = '1 1 110px';
  });
  action(main, 'caseLegs', tr('구간 선택', 'Leg choices'), () => { item.showLegs = !item.showLegs; })
    .setAttribute('aria-pressed', String(item.showLegs));
  if (item.showLegs) {
    const group = add(main, 'article');
    add(group, 'small', tr('괄호는 다른 표시를 유지했을 때 남는 후보 수입니다.',
      'Counts show how many trips would remain with your other marks kept.'));
    index.menus.forEach((menu, j) => {
      add(group, 'small', step(j));
      const values = [tr('제한 없음', 'Any'), ...menu.map(m => label(m) + ' (' + (board.choices[j].get(m.key) || 0) + ')')];
      select(group, 'legFilter' + j, step(j), values, 1 + menu.findIndex(m => m.key === legs[j]),
        k => edit(() => game.choose(j, k ? menu[k - 1].key : null))());
    });
  }
  if (!candidates.length) return;
  const view = add(main, 'article');
  const nav = add(view, 'section');
  const pos = item.page;
  const row = index.rows[candidates[pos]];
  const jump = d => { item.page = Math.max(0, Math.min(candidates.length - 1, pos + d)); };
  add(nav, 'strong', tr('경로 ', 'Trip ') + (pos + 1) + ' / ' + candidates.length);
  action(nav, 'tripPrev', tr('이전', 'Prev'), () => jump(-1), !pos);
  action(nav, 'tripNext', tr('다음', 'Next'), () => jump(1), pos + 1 === candidates.length);
  if (candidates.length > 10) {
    action(nav, 'tenBack', '-10', () => jump(-10), !pos);
    action(nav, 'tenAhead', '+10', () => jump(10), pos + 1 === candidates.length);
    const number = add(nav, 'input');
    number.type = 'number';
    number.min = '1';
    number.max = String(candidates.length);
    number.value = String(pos + 1);
    number.style.cssText = 'width:82px;padding:9px;font:inherit;border-radius:6px';
    number.setAttribute('aria-label', tr('후보 번호', 'Candidate number'));
    number.dataset.key = 'candidateNumber';
    const go = action(nav, 'jumpTrip', tr('이동', 'Jump'), () => {
      const n = number.valueAsNumber;
      if (Number.isInteger(n) && n >= 1 && n <= candidates.length) item.page = n - 1;
    });
    number.onkeydown = e => { if (e.key === 'Enter') go.click(); };
  }
  action(nav, 'compareTrip', item.compare === candidates[pos] ? tr('비교 해제', 'Unpin trip') : tr('비교 기준으로', 'Pin trip'),
    () => { item.compare = item.compare === candidates[pos] ? null : candidates[pos]; });
  const reference = item.compare == null ? null : index.rows[item.compare];
  add(view, 'p', minute(row.time) + ' / ' + row.walk + ' m / 🚲 ' + (request.passes - row.passes));
  if (reference) add(view, 'small', tr('비교 기준 ', 'Pinned ') + minute(reference.time) + ' / ' + reference.walk + ' m');
  row.path.forEach((leg, j) => {
    add(view, 'div', (j + 1) + '. ' + label(leg));
    add(view, 'small', minute(leg.leave) + ' → ' + minute(leg.time) + ' / ' + leg.metres + ' m' +
      (leg.wait ? tr(' / 휴식 대기 ', ' / Break delay ') + leg.wait + tr('분', ' min') : ''));
    const old = reference?.path[j];
    if (old && (old.key !== leg.key || old.from !== leg.from || old.time !== leg.time)) {
      add(view, 'small', '↳ ' + label(old) + ' / ' + minute(old.time), 'warn');
    }
  });
  add(view, 'small', tr('경로별 기록 대조', 'Reports for this trip'));
  file.claims.forEach((c, j) => {
    const v = measure(row, c.field, c.step);
    const before = reference && measure(reference, c.field, c.step);
    add(view, 'div', (j + 1) + '. ' + text(fields[c.field]) + ' / ' + value(c.field, v) +
      (reference && before !== v ? ' ↳ ' + value(c.field, before) : ''));
  });
}
