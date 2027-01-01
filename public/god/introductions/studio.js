import { localRuns, shareRow } from './post-panel.js';
import { formatter, visitCase, forgetCase } from './case-panel.js';
import { startPress } from './case-press.js';
import { caseShelf } from './case-shelf.js';
import { readCard } from './postcards.js';
import { fields } from './evidence.js';
import { requests } from './neighbours.js';

const shelf = caseShelf();
export const receivedCases = shelf;
const desk = {
  view: 'read', input: '', preview: null, invalid: false, pending: null,
  source: null, offered: null, saved: null, editor: null, failure: false,
  selected: 0, col: 0, op: '=', value: 0, loaded: false,
};

// Save the editing cursor and any value still awaiting Apply separately
// from the committed report list and the editor's undo history.
export const draftPort = {
  read() {
    if (!desk.source) return null;
    const draft = desk.editor?.save() || desk.saved;
    const focus = desk.loaded ? [desk.selected, desk.col, desk.op, desk.value] : null;
    return { draft, focus };
  },
  install({ draft, focus }) {
    desk.source = draft.code;
    desk.offered = draft.code;
    desk.saved = draft;
    desk.editor = null;
    desk.failure = false;
    desk.loaded = !!focus;
    desk.selected = 0;
    if (focus) [desk.selected, desk.col, desk.op, desk.value] = focus;
  },
};

export function visitStudio(code) {
  if (code) {
    desk.view = 'write';
    desk.offered = code;
  }
}

export function releaseStudio() {
  if (desk.editor) {
    desk.saved = desk.editor.save();
    desk.editor = null;
  }
}

function openShared(ui, index) {
  const file = shelf.read(index);
  if (!file) return;
  visitCase(file);
  ui.navigate('cases');
}

function library(ui) {
  const { tr, add, action, main } = ui;
  const { text } = formatter(ui);
  const incoming = add(main, 'article');
  add(incoming, 'strong', tr('받은 사건 검증', 'Verify a case'));
  add(incoming, 'p', tr('코드에 담긴 단서를 모든 완주 경로와 대조합니다. 검증만으로는 저장되지 않습니다.',
    'Check the reports against every completed route. Preview before saving.'));
  const field = add(incoming, 'input');
  field.placeholder = 'FILE1-';
  field.style.cssText = 'width:100%;padding:10px;font:14px monospace;border-radius:7px';
  field.setAttribute('aria-label', tr('사건 코드', 'Case code'));
  field.spellcheck = false;
  field.autocomplete = 'off';
  field.dataset.key = 'caseInput';
  field.value = desk.input;
  field.oninput = () => {
    desk.input = field.value.slice(0, 73);
    desk.preview = null;
    desk.invalid = false;
    incoming.querySelector('[data-preview]')?.remove();
  };
  const verify = action(incoming, 'verifyCase', tr('단서 검증', 'Verify reports'), () => {
    desk.preview = shelf.preview(desk.input);
    desk.invalid = !desk.preview;
    desk.pending = null;
  });
  field.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) verify.click(); };
  const preview = add(incoming, 'div');
  preview.dataset.preview = '';
  preview.setAttribute('role', 'status');
  if (desk.invalid) add(preview, 'p', tr('코드가 손상됐거나 유일한 정답을 확인할 수 없습니다.',
    'Damaged code or no unique solution.'), 'warn');
  if (desk.preview) {
    const offer = desk.preview;
    add(preview, 'strong', text(offer.file.title) + ' / ' + tr('기록 ', 'Reports ') + offer.file.claims.length);
    add(preview, 'small', tr('정답 한 개 확인. 풀기 전에는 오류 위치를 표시하지 않습니다.',
      'One solution verified. The discrepancy stays hidden until solved.'));
    if (offer.existing >= 0) {
      action(preview, 'resumeShared', tr('저장한 사건 이어서 풀기', 'Resume saved case'),
        () => openShared(ui, offer.existing));
    } else if (offer.available < 0) {
      add(preview, 'p', tr('빈칸이 없습니다. 아래에서 사건을 지우고 다시 검증하세요.',
        'No empty slot. Remove a case below and verify again.'));
    } else {
      action(preview, 'saveShared', tr('빈칸에 저장 ', 'Save in slot ') + (offer.available + 1), () => {
        if (offer.insert(offer.available)) {
          desk.preview = null;
          desk.input = '';
          desk.pending = null;
        }
      }).className = 'go';
    }
  }
  shelf.list().forEach((file, i) => {
    const card = add(main, 'article');
    add(card, 'strong', (i + 1) + '. ' + (file ? text(file.title) : tr('빈칸', 'Empty slot')));
    if (!file) return;
    add(card, 'small', file.code);
    const row = add(card, 'section');
    action(row, 'openShared' + i, tr('사건 열기', 'Open case'), () => openShared(ui, i));
    if (desk.pending === file.code) {
      add(card, 'small', tr('이 사건의 조사 표시와 풀이 기록도 사라집니다.',
        'This will also remove the marks and solution history for this case.'));
      action(row, 'deleteShared' + i, tr('삭제 확정', 'Confirm removal'), () => {
        if (shelf.remove(i, file.code)) forgetCase(file.code);
        desk.pending = null;
        desk.preview = null;
      });
      action(row, 'keepShared', tr('취소', 'Cancel'), () => { desk.pending = null; });
    } else action(row, 'removeShared' + i, tr('삭제', 'Remove'), () => { desk.pending = file.code; });
  });
}

function editReports(ui, editor) {
  const { main, add, tr, select, action } = ui;
  const { text, step, witness, value, describe } = formatter(ui);
  const { columns } = editor;
  const snap = editor.snapshot();
  const { claims, result, wrong } = snap;
  function edit(fn) {
    return () => {
      desk.failure = !fn();
      desk.loaded = false;
    };
  }
  function loadReport(i) {
    desk.selected = i;
    const report = claims[i];
    const j = report ? columns.findIndex(c => c.field === report.field && c.step === report.step)
      : columns.findIndex(c => !claims.some(r => r.field === c.field && r.step === c.step));
    desk.col = Math.max(0, j);
    desk.op = report?.op ?? '=';
    desk.value = report?.value ?? columns[desk.col].actual;
    desk.loaded = true;
  }
  if (!desk.loaded) loadReport(Math.min(desk.selected, claims.length, 7));
  const report = add(main, 'article');
  const issues = {
    count: tr('기록을 3개에서 8개까지 작성하세요.', 'Write 3 to 8 reports.'),
    duplicate: tr('같은 항목이 반복됩니다. 다른 구간이나 측정값으로 바꾸세요.', 'A measurement repeats. Change the leg or field.'),
    unknown: tr('기록에 없는 값입니다.', 'Unrecognised measurement.'),
    source: tr('원본과 다른 기록을 딱 하나만 남기세요.', 'Exactly one report must differ from your trip.'),
    constant: tr('모든 경로에서 참이거나 거짓인 기록이 있습니다.', 'A report is always true or always false.'),
    perfect: tr('모든 기록을 만족하는 경로도 남아 있습니다.', 'Some trips match every report.'),
    none: tr('한 줄만 틀린 경로가 없습니다.', 'No trip differs by just one report.'),
    many: tr('정답 후보가 여러 개입니다. 단서를 더 좁혀 보세요.', 'Several solutions remain. Narrow a clue.'),
    redundant: tr('빼도 되는 기록이 있습니다. 아래 표시된 항목을 수정하세요.', 'A report is unnecessary. Revise the flagged entries.'),
  };
  add(report, 'strong', tr('원본과 다른 기록 ', 'Discrepancies with your trip ') + wrong.length + ' / ' + claims.length);
  if (result.candidates) add(report, 'small', tr('정답 후보 ', 'Candidate solutions ') + result.candidates.length +
    tr(' / 모든 기록 일치 ', ' / Perfect matches ') + result.perfect);
  add(report, 'p', result.valid ? tr('공유 가능. 정답이 하나이며 모든 기록이 필요합니다.',
    'Ready to share. One solution and every report matters.') : issues[result.issue], result.valid ? 'ok' : 'warn');
  if (snap.code) {
    shareRow(ui, report, { code: snap.code });
    action(report, 'testCase', tr('받은 사건으로 미리 보기', 'Preview as a received case'), () => {
      releaseStudio();
      desk.view = 'read';
      desk.input = snap.code;
      desk.preview = shelf.preview(snap.code);
      desk.invalid = !desk.preview;
      desk.pending = null;
    });
  }
  const tools = add(main, 'section');
  action(tools, 'suggestCase', tr('다른 단서 조합', 'Suggest reports'), edit(editor.suggest));
  action(tools, 'pressUndo', tr('되돌리기', 'Undo'), edit(editor.undo), !snap.undo);
  action(tools, 'pressRedo', tr('다시 실행', 'Redo'), edit(editor.redo), !snap.redo);
  if (desk.failure) add(main, 'p', tr('새 조합을 찾지 못했습니다. 기록을 직접 수정할 수 있습니다.',
    'No new set found. Edit the reports below.'), 'warn');
  claims.forEach((c, i) => {
    const row = add(main, 'section');
    const pick = action(row, 'report' + i, (i + 1) + '. ' + describe(c), () => loadReport(i));
    pick.setAttribute('aria-pressed', String(i === desk.selected));
    if (wrong.includes(i)) add(row, 'small', tr('원본과 다름', 'Changed'), 'warn');
    if (result.issue === 'redundant' && !result.alternatives[i]) add(row, 'small', tr('중복 단서', 'Redundant'), 'warn');
  });
  if (claims.length < 8) action(main, 'newReport', tr('기록 추가', 'New report'), () => loadReport(claims.length));
  const form = add(main, 'article');
  const j = desk.selected;
  add(form, 'strong', witness(j) + tr(' 편집', ' editor'));
  const col = columns[desk.col];
  const names = columns.map(c => (c.step == null ? '' : step(c.step) + ' / ') + text(fields[c.field]));
  select(form, 'measure', tr('측정 항목', 'Measurement'), names, desk.col, i => {
    desk.col = i;
    desk.op = '=';
    desk.value = columns[i].actual;
  });
  add(form, 'small', tr('원본 값 ', 'Original ') + value(col.field, col.actual));
  const row = add(form, 'section');
  select(row, 'operator', tr('비교 기호', 'Operator'), col.ops, col.ops.indexOf(desk.op), i => { desk.op = col.ops[i]; });
  select(row, 'quantity', tr('기록 값', 'Reported value'), col.distinct.map(n => value(col.field, n)),
    col.distinct.indexOf(desk.value), i => { desk.value = col.distinct[i]; });
  const buttons = add(form, 'section');
  action(buttons, 'commitReport', tr('기록 반영', 'Apply report'), edit(() =>
    editor.put(j, { field: col.field, step: col.step, op: desk.op, value: desk.value }))).className = 'go';
  if (j < claims.length) {
    action(buttons, 'earlierReport', tr('위로', 'Move up'), edit(() => editor.swap(j, j - 1)), j === 0);
    action(buttons, 'laterReport', tr('아래로', 'Move down'), edit(() => editor.swap(j, j + 1)), j + 1 === claims.length);
    action(buttons, 'dropReport', tr('기록 삭제', 'Delete report'), edit(() => editor.remove(j)));
  }
  add(form, 'small', tr('기록 반영을 눌러야 위의 검증 결과와 코드가 갱신됩니다.',
    'Apply the report to update the verification and code above.'));
}

function write(ui) {
  const { main, add, tr, action, select, minute } = ui;
  const { text } = formatter(ui);
  const runs = localRuns();
  for (const code of [desk.source, desk.offered]) {
    if (code && !runs.some(r => r.code === code)) runs.unshift(readCard(code));
  }
  if (!runs.length) {
    add(main, 'p', tr('이웃 의뢰를 먼저 완료하면 내 경로로 사건을 만들 수 있습니다.',
      'Finish a neighbour request to turn your trip into a case.'));
    action(main, 'firstRun', tr('이웃 의뢰로', 'Neighbour requests'), () => ui.navigate('solo'));
    return;
  }
  const index = Math.max(0, runs.findIndex(r => r.code === (desk.offered || desk.source)));
  const selected = runs[index];
  select(main, 'sourceTrip', tr('원본 경로', 'Source trip'), runs.map(r => text(requests[r.index].title) +
    ' / ' + minute(r.metrics.time) + ' / ' + r.metrics.walk + ' m / 🚲 ' + r.metrics.passes),
  index, i => { desk.offered = runs[i].code; });
  if (selected.code !== desk.source) {
    if (desk.source) add(main, 'small', tr('새 초안을 시작하면 이전 초안의 편집 내용이 사라집니다.',
      'Starting a new draft replaces the previous edits.'));
    action(main, 'startCase', desk.source ? tr('초안 교체', 'Replace draft') : tr('단서 초안 만들기', 'Draft reports'), () => {
      desk.source = selected.code;
      desk.editor = startPress(selected.code);
      desk.saved = null;
      desk.loaded = false;
      desk.failure = false;
      desk.selected = 0;
    });
    if (desk.source) action(main, 'keepDraft', tr('기존 초안으로', 'Keep previous draft'), () => { desk.offered = desk.source; });
    return;
  }
  if (!desk.editor) desk.editor = startPress(desk.source, desk.saved);
  editReports(ui, desk.editor);
}

export function studioPanel(ui) {
  const { main, action, tr, add } = ui;
  const tabs = add(main, 'nav');
  action(tabs, 'library', tr('받은 사건', 'Received cases'), () => {
    releaseStudio();
    desk.view = 'read';
  }).setAttribute('aria-pressed', String(desk.view === 'read'));
  action(tabs, 'writer', tr('내 사건 만들기', 'Write a case'), () => { desk.view = 'write'; })
    .setAttribute('aria-pressed', String(desk.view === 'write'));
  action(tabs, 'exitStudio', tr('기록 추리로', 'Case files'), () => ui.navigate('cases'));
  add(main, 'small', tr('초안과 받은 사건은 현재 탭에만 남습니다. 다른 곳에서 풀려면 코드를 복사하세요.',
    'Drafts and received cases last for this tab. Copy a code to play elsewhere.'));
  if (desk.view === 'read') library(ui);
  else write(ui);
}
