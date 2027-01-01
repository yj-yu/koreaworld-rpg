import { reviewPanel } from './type-review.js';
import { guestPress, printType, typeTray, typesetter } from './type-press.js';

const shelf = guestPress();
let page = 'issues', guest, input = '', error = false, removing;
let start = 0, length = 4, tray, draft, blocked = false;
let plate = 0;

function ticket(ui, parent, code, key, label) {
  const field = ui.add(parent, 'textarea');
  field.rows = 2;
  field.style.width = '100%';
  field.dataset.key = key;
  field.maxLength = 360;
  field.spellcheck = false;
  field.setAttribute('aria-label', label);
  if (code) {
    field.readOnly = true;
    field.value = code;
    field.onfocus = () => field.select();
  } else {
    field.value = input;
    field.placeholder = 'TYPE1-';
    field.oninput = () => { input = field.value; };
  }
}

export function pressTabs(ui, graph, labels, lookup) {
  const { add, main, tr, action } = ui;
  const nav = add(main, 'nav');
  function tab(key, text) {
    action(nav, 'typeTab' + key, text, () => { page = key; removing = null; error = false; })
      .setAttribute('aria-pressed', String(page === key));
  }
  tab('issues', tr('사건 모음', 'Issues'));
  tab('press', tr('활판 공방', 'Print shop'));
  tab('shelf', tr('친구의 사건', 'Guest issues') + ' (' + shelf.list().length + ')');
  tab('review', tr('풀이 복기', 'Review'));
  if (page === 'review') return reviewPanel(ui, graph, labels, source =>
    shelf.list().find(file => file.source === source) ?? lookup(source));
  if (page === 'issues') return null;
  if (page === 'play') {
    add(main, 'strong', tr('친구의 사건', 'Guest issue') + ' / ' + labels.witness(guest.puzzle.start));
    ticket(ui, main, guest.code, 'typeGuestCode', tr('친구의 코드', 'Guest code'));
    return guest;
  }
  if (page === 'press') compose(ui, graph, labels);
  else library(ui, graph, labels);
  return false;
}

function library(ui, graph, { witness }) {
  const { add, main, tr, action } = ui;
  const label = tr('사건 코드 붙여넣기', 'Paste an issue code');
  add(main, 'p', label);
  ticket(ui, main, null, 'typeInput', label);
  action(main, 'typeRead', tr('사건 열기', 'Open case'), () => {
    const file = shelf.open(graph, input.trim());
    error = !file;
    if (!file) return;
    guest = file;
    input = '';
    removing = null;
    page = 'play';
  });
  if (error && !shelf.full()) add(main, 'p', tr('코드나 시민 자료가 일치하지 않아요.',
    'Check the code and cast version.'), 'warn').setAttribute('role', 'alert');
  if (shelf.full()) add(main, 'p', tr('12건이 찼어요. 새 사건을 넣으려면 하나를 지워 주세요.',
    'All 12 slots are full. Remove one to import a new issue.'), 'warn');
  add(main, 'small', tr('이 탭을 새로고침하면 친구 사건과 진행 기록이 사라집니다. 코드를 따로 보관하세요.',
    'Reloading clears guest cases and progress. Keep a copy of each code.'));
  for (const [i, file] of shelf.list().entries()) {
    const row = add(main, 'article');
    const state = file.book.view();
    const title = witness(file.puzzle.start) + ' / ' + (state.path.length - 1) + ' / ' + file.puzzle.length;
    action(row, 'typeGuest' + i, (state.result === 'solved' ? '✓ ' : '') + title, () => {
      page = 'play';
      guest = file;
      removing = null;
    });
    const pending = removing === file;
    action(row, 'typeRemove' + i, pending ? tr('기록까지 삭제', 'Confirm removal') : tr('삭제', 'Remove'), () => {
      if (!pending) removing = file;
      else {
        shelf.remove(file.code);
        removing = null;
        if (file === guest) guest = null;
      }
    });
    if (pending) action(row, 'typeCancel', tr('취소', 'Cancel'), () => { removing = null; });
  }
}

function compose(ui, graph, { fields, display, witness, district }) {
  const { add, select, main, tr, action } = ui;
  function build() {
    tray = typeTray(graph, start, length);
    draft = tray && typesetter(tray);
    blocked = false;
    plate = 0;
  }
  if (!tray) build();
  const top = add(main, 'nav');
  select(top, 'typeStart', tr('첫 증인', 'First witness'), graph.people.map(p =>
    district(p.district) + ' / ' + witness(p.id)), start, n => { start = n; build(); });
  select(top, 'typeLength', tr('증인 수', 'Witness count'), [3,4,5,6].map(n =>
    n + tr('명', ' witnesses')), length - 3, n => { length = n + 3; build(); });
  add(main, 'small', tr('첫 증인이나 인원수를 바꾸면 원고를 새로 시작합니다.',
    'Changing the start or length resets the draft.'));
  if (!draft || !tray.columns.length) {
    add(main, 'p', tr('갈림길이 부족해요. 다른 증인을 골라 보세요.', 'Too few branches. Try another witness.'));
    return;
  }
  const { target, entries, fault, viable, perfect, valid, canUndo, canRedo } = draft.view();
  const line = row => row.ids.slice(1).map(witness).join(' → ');
  const edit = fn => () => { blocked = false; fn(); };
  select(main, 'typeRoute', tr('정답 경로', 'Answer route'), tray.rows.map(line), target, n => {
    draft.choose(n);
    blocked = false;
  });
  add(main, 'p', tr('정답 경로 ', 'Answer route ') + line(tray.rows[target]));
  add(main, 'p', tr('활자를 골라 인쇄하세요. 다른 증인의 활자를 끼우면 위조 사건이 됩니다. 위조는 한 곳만 가능해요.',
    'Print a clue or substitute another witness’s type to forge one clue. A new forgery repairs the previous one.'));
  const title = c => (c.step + 1) + ' / ' + fields[c.field];
  const column = tray.columns[plate];
  const values = column.values.map(v => display(v, column.field));
  const selections = new Map(entries);
  const control = add(main, 'article');
  select(control, 'typePlate', tr('순서와 단서', 'Step and clue'), tray.columns.map((c, i) =>
    (i === fault ? '⚑ ' : selections.has(i) ? '✓ ' : '') + title(c)), plate, n => { plate = n; });
  add(control, 'p', tr('정확한 활자 ', 'Correct type ') + values[draft.truth(plate)]);
  select(control, 'typeValue', tr('인쇄할 내용', 'Type to print'), [tr('비우기', 'Leave blank'),
    ...values.map((v, i) => (i === draft.truth(plate) ? '✓ ' : '⚑ ') + v)],
  (selections.get(plate) ?? -1) + 1, n => { draft.set(plate, n - 1); blocked = false; });
  for (const [i, v] of entries) {
    const c = tray.columns[i];
    action(control, 'typeEdit' + i, (i === fault ? '⚑ ' : '') + title(c) + ' / ' + display(c.values[v], c.field),
      () => { plate = i; });
  }
  const tools = add(main, 'nav');
  action(tools, 'typeUndo', tr('취소', 'Undo'), edit(draft.undo), !canUndo);
  action(tools, 'typeRedo', tr('복원', 'Redo'), edit(draft.redo), !canRedo);
  action(tools, 'typeFill', tr('단서 보충', 'Complete clues'), () => { blocked = !draft.complete(); }, valid);
  add(main, 'p', tr('정답 후보 ', 'Possible answers ') + viable.length + ' / ' + tray.rows.length)
    .setAttribute('role', 'status');
  if (blocked) add(main, 'p', tr('이 조합은 구별할 수 없어요. 위조 위치나 경로를 바꿔 보세요.',
    'No unique proof. Try a different forgery or path.'), 'warn');
  if (valid) {
    const code = printType(tray, entries, fault >= 0);
    const label = tr('친구에게 보낼 사건 코드', 'Issue code for a friend');
    add(main, 'strong', label, 'ok');
    ticket(ui, main, code, 'typeOutput', label);
    action(main, 'typePreview', tr('친구의 사건으로 복사', 'Copy to guest issues'), () => {
      input = code;
      page = 'shelf';
      error = false;
    });
  } else {
    const rivals = [...viable, ...(fault < 0 ? [] : perfect)].filter(i => i !== target);
    if (!rivals.length) add(main, 'p', tr('올바른 이름 단서가 하나 이상 필요합니다.',
      'Include at least one correct spelling clue.'));
    for (const i of rivals.slice(0, 3)) {
      const text = fault >= 0 && perfect.includes(i) ? tr('위조가 없는 경로 ', 'No forgery ') :
        tr('다른 정답 ', 'Rival answer ');
      add(main, 'small', text + line(tray.rows[i]));
    }
  }
}

export function openReview() {
  page = 'review';
}
