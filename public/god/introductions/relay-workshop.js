import { neighbours } from './neighbours.js';
import { buildStage, editor, evaluateDesign, parcels, template } from './relay-design.js';
import { boardKey, invite, shelfSize, teamShelf } from './relay-invite.js';
import { relayBoard } from './relay-board.js';
import { depot } from './relay.js';
import { drawShuttles } from './relay-map.js';
import { relays } from './relay-stages.js';

let draft = editor();
const shelf = teamShelf();
const presets = relays.flatMap((_, i) => template(i) ? [i] : []);
let selectedPreset = 0;
let test;
let pending;
let message;
let inputValue = '';
let page = 'standard';
let guest;

export const workshopRecords = {
  shelf,
  read() {
    const saved = draft.save();
    if (!test && saved[0].length === 1 && boardKey(saved[0][0]) === boardKey(template())) return null;
    return [saved, test ? [structuredClone(test.data), test.board.save()] : null];
  },
  install(restored) {
    draft = restored.draft;
    test = restored.test;
    pending = null;
  },
};

export function visitWorkshop(mode, index) {
  pending = null;
  message = null;
  if (mode === 'team') {
    guest = shelf.list()[index];
    page = guest ? 'guest' : 'edit';
  } else page = 'edit';
}

export function resetWorkshop() {
  page = 'standard';
  pending = null;
}
export function workshopSession() {
  if (page === 'test') return test;
  if (page === 'guest') return guest;
  return null;
}
export function workshopLink(ui, parent, index) {
  const { action, tr } = ui;
  action(parent, 'openWorkshop', tr('작전 제작소', 'Relay workshop'), () => {
    page = 'edit';
    const match = presets.indexOf(index);
    if (match >= 0) selectedPreset = match;
  });
}
export function workshopBar(ui, parent, session) {
  const { tr, add, action } = ui;
  add(parent, 'strong', page === 'test' ? tr('시험 운행', 'Test run') : tr('받은 작전', 'Guest shift'));
  action(parent, 'returnWorkshop', tr('제작소로', 'Workshop'), () => { page = 'edit'; });
  action(parent, 'standardRelay', tr('기본 작전', 'Standard shifts'), resetWorkshop);
  if (page === 'guest') add(ui.main, 'small', tr('제작자의 완주 시간 ', 'Creator time ') +
    session.finish * 3 + tr('분', ' min'));
}

function codeField(ui, root, key, label) {
  const { add } = ui;
  const row = add(root, 'label', label);
  const field = add(row, 'input');
  field.dataset.key = key;
  field.autocomplete = 'off';
  field.spellcheck = false;
  field.style.cssText = 'display:block;width:100%;padding:10px;font:14px monospace;border-radius:8px';
  return field;
}

export function shareShift(ui, session) {
  const { add, main, tr } = ui;
  const proof = session.board.save()?.[3];
  if (!proof) return;
  const card = add(main, 'article');
  const code = invite(session.data, proof);
  const field = codeField(ui, card, 'teamOutput', tr('내 완주로 검증한 작전 코드', 'Shift verified by my own run'));
  field.readOnly = true;
  field.value = code;
  field.onclick = () => field.select();
  const copy = add(card, 'button', tr('작전 코드 복사', 'Copy invitation'));
  copy.type = 'button';
  const note = add(card, 'small');
  note.setAttribute('role', 'status');
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code);
      note.textContent = tr('복사했습니다.', 'Copied.');
    } catch {
      if (!field.isConnected) return;
      field.focus();
      field.select();
      note.textContent = tr('선택한 코드를 직접 복사하세요.', 'Copy the selected code.');
    }
  };
}

function library(ui) {
  const { main, tr, action, add } = ui;
  const card = add(main, 'article');
  const list = shelf.list();
  add(card, 'strong', tr('받은 작전 ', 'Visiting shifts ') + list.length + ' / ' + shelfSize);
  const input = codeField(ui, card, 'teamInput', tr('작전 코드', 'Invitation'));
  input.placeholder = 'TEAM1-';
  input.maxLength = 64;
  input.value = inputValue;
  input.oninput = () => { inputValue = input.value; };
  action(card, 'teamReceive', tr('검증 후 보관', 'Verify and keep'), () => {
    const result = shelf.receive(input.value);
    pending = null;
    if (result.error) message = result.error;
    else {
      message = result.duplicate ? 'duplicate' : 'received';
      inputValue = '';
    }
  });
  if (message) {
    const messages = {
      invalid: tr('설정이나 완주 기록이 유효하지 않습니다.', 'Invalid settings or delivery proof.'),
      full: tr('보관함이 가득 찼습니다. 한 작전을 지워 자리를 만드세요.', 'Remove a shift to free a slot.'),
      duplicate: tr('같은 작전이 있습니다. 기존 진행 상황을 유지합니다.', 'Already present. Your progress is unchanged.'),
      received: tr('새 작전을 보관했습니다.', 'New shift saved.'),
    };
    add(card, 'small', messages[message]).dataset.key = 'receiveResult';
  }
  for (const [i, entry] of list.entries()) {
    const row = add(card, 'section');
    action(row, 'guestShift' + i, (entry.solved ? '✓ ' : '') + (i + 1) + '. ' +
      entry.stage.cargo.map(p => tr(...p.item)).join(' / '), () => {
      pending = null;
      guest = entry;
      page = 'guest';
    });
    action(row, 'forkShift' + i, tr('초안에 복사', 'Copy into draft'), () => {
      draft.replace(entry.data);
      pending = null;
    });
    if (pending === entry.key) {
      action(row, 'deleteShift' + i, tr('진행 기록까지 삭제', 'Delete with progress'), () => {
        shelf.remove(entry.key);
        if (guest === entry) guest = undefined;
        pending = null;
        message = null;
      });
      action(row, 'cancelDelete', tr('취소', 'Cancel'), () => { pending = null; });
    } else action(row, 'forgetShift' + i, tr('삭제', 'Remove'), () => { pending = entry.key; });
  }
}

export function showWorkshop(ui) {
  if (page !== 'edit') return false;
  const { main, tr, add, action, select, minute, signal } = ui;
  const { data, undo, redo } = draft.state();
  const stage = buildStage(data);
  const [stops, paths, bikes, goods] = data;
  const who = n => tr(neighbours[n].displayName, neighbours[n].en);
  const name = i => (i + 1) + ' ' + who(stops[i]);
  const time = n => minute(n * 3);
  const header = add(main, 'nav');
  action(header, 'standardRelay', tr('기본 작전으로', 'Standard shifts'), resetWorkshop);
  action(header, 'designUndo', tr('편집 취소', 'Undo edit'), draft.undo, !undo);
  action(header, 'designRedo', tr('다시 편집', 'Redo edit'), draft.redo, !redo);
  add(main, 'p', tr('정류장과 물품을 정하고 직접 완주하면 친구에게 작전을 보낼 수 있습니다.',
    'Set up stops and goods, then finish the shift yourself to share it.'));
  add(main, 'small', tr('기록 옮기기로 초안과 시험 운행, 받은 작전을 보관하세요.',
    'Use Transfer to keep drafts, test runs and guest shifts.'));
  library(ui);
  const sample = add(main, 'section');
  select(sample, 'preset', tr('작전 예시', 'Sample shift'), presets.map(i => tr(...relays[i].title)),
    selectedPreset, n => { selectedPreset = n; });
  action(sample, 'usePreset', tr('예시 불러오기', 'Load sample'), () => draft.replace(template(presets[selectedPreset])));
  const stations = add(main, 'article');
  drawShuttles(stations, stage, { state: depot(stage) }, tr, name);
  const options = neighbours.map((_, i) => who(i));
  stops.forEach((n, i) => {
    const title = tr('정류장 ', 'Stop ') + (i + 1);
    add(stations, 'small', title);
    select(stations, 'station' + i, title, options, n, id => draft.edit(([s]) => {
      const other = s.indexOf(id);
      if (other >= 0) s[other] = s[i];
      s[i] = id;
    }));
  });
  add(stations, 'small', tr('이미 있는 정류장을 고르면 자리가 바뀝니다.',
    'Choosing an existing stop swaps the two positions.'));
  action(stations, 'resizeShift', stops.length === 3 ? tr('구간 추가', 'Add block') :
    tr('마지막 구간 접기', 'Fold last block'), draft.resize);
  const assignments = add(main, 'article');
  paths.forEach((path, i) => {
    const title = String.fromCharCode(65 + i) + tr('팀 출발지', ' starts at');
    add(assignments, 'strong', title);
    select(assignments, 'startTeam' + i, title, [name(i), name(i + 1)], path % 2,
      n => draft.edit(([, p]) => { p[i] = (path & 2) + n; }));
    action(assignments, 'stairs' + i, tr('계단', 'Stairs'), () => draft.edit(([, p]) => { p[i] ^= 2; }))
      .setAttribute('aria-pressed', String(path >= 2));
  });
  const places = stops.map((_, i) => name(i));
  add(assignments, 'div', tr('자전거 배치', 'Park bicycles'));
  bikes.forEach((at, i) => {
    const row = add(assignments, 'section');
    select(row, 'park' + i, tr('자전거 ', 'Bike ') + (i + 1), places, at,
      n => draft.edit(([, , b]) => { b[i] = n; }));
    action(row, 'removeBike' + i, tr('빼기', 'Remove'), () => draft.edit(([, , b]) => b.splice(i, 1)));
  });
  action(assignments, 'addBike', tr('자전거 추가', 'Add bike'), () => draft.edit(([, , b]) => b.push(0)), bikes.length >= 2);
  goods.forEach(([id, from, to, ready, due], i) => {
    const box = add(main, 'article');
    const title = tr('물품 ', 'Parcel ') + (i + 1);
    add(box, 'strong', title);
    const edit = fn => draft.edit(([, , , g]) => fn(g[i], g));
    select(box, 'parcel' + i, title, parcels.map(p => tr(...p)), id, n => edit((row, g) => {
      const other = g.find(r => r[0] === n);
      if (other) other[0] = id;
      row[0] = n;
    }));
    function choose(key, label, choices, value, fn) {
      add(box, 'small', label);
      select(box, key + i, title + ' / ' + label, choices, value, n => edit(row => fn(row, n)));
    }
    choose('origin', tr('출발', 'Origin'), places, from, (row, n) => {
      if (to === n) row[2] = from;
      row[1] = n;
    });
    choose('destination', tr('도착', 'Destination'), places, to, (row, n) => {
      if (from === n) row[1] = to;
      row[2] = n;
    });
    choose('ready', tr('준비 시각', 'Ready'), Array.from({ length: 7 }, (_, n) => time(n)), ready, (row, n) => {
      row[3] = n;
      row[4] = Math.max(due, n + 1);
    });
    choose('due', tr('마감', 'Due'), Array.from({ length: 7 - ready }, (_, n) => time(ready + 1 + n)),
      due - ready - 1, (row, n) => { row[4] = ready + 1 + n; });
    if (goods.length > 1) action(box, 'removeGood' + i, tr('이 물품 빼기', 'Remove parcel'),
      () => draft.edit(([, , , g]) => g.splice(i, 1)));
  });
  if (goods.length === 1) action(main, 'addGood', tr('물품 추가', 'Add parcel'),
    () => draft.edit(([, , , g]) => g.push([g[0][0] === 0 ? 1 : 0, stops.length - 1, 0, 0, 7])));
  const tools = add(main, 'article');
  const verify = add(tools, 'button', tr('완주 가능성 확인', 'Check feasibility'));
  verify.type = 'button';
  verify.dataset.key = 'checkDesign';
  const note = add(tools, 'p');
  note.dataset.key = 'designResult';
  note.setAttribute('role', 'status');
  verify.onclick = async () => {
    verify.disabled = true;
    note.textContent = tr('경로 계산 중', 'Searching routes');
    try {
      const result = await evaluateDesign(data, { signal, pause: () => new Promise(resolve => setTimeout(resolve, 0)) });
      if (signal.aborted) return;
      if (result.error === 'deadline') {
        note.textContent = tr(...stage.cargo[result.parcel].item) + tr('의 가장 이른 도착도 ', ' cannot arrive before ') +
          time(result.earliest) + tr('입니다. 마감을 늦춰 보세요.', '. Try a later deadline.');
      } else if (result.error) {
        note.textContent = tr('모든 물품을 함께 배달할 수 없습니다. 팀 출발지나 자전거 배치를 바꿔 보세요.',
          'No joint delivery is possible. Try different team starts or bicycle locations.');
      } else {
        note.textContent = tr('가장 이른 완료 ', 'Earliest finish ') + time(result.finish);
      }
    } catch (err) {
      if (!signal.aborted) throw err;
    }
  };
  const key = boardKey(data);
  const resume = test?.key === key;
  action(tools, 'tryShift', resume ? tr('시험 운행 이어서', 'Resume test') : tr('직접 시험 운행', 'Test this shift'), () => {
    if (!resume) test = { stage, data, key, board: relayBoard(stage), solved: false };
    page = 'test';
  }).className = 'go';
  if (test && !resume) {
    action(tools, 'previousTest', tr('직전 시험 열기', 'Open previous test'), () => { page = 'test'; });
    action(tools, 'recoverDesign', tr('직전 시험 설정 불러오기', 'Recover previous test design'),
      () => draft.replace(test.data));
    add(tools, 'small', tr('새 시험 운행을 시작하면 직전 시험 기록이 교체됩니다.',
    'Starting another test replaces the previous test run.'));
  }
  return true;
}
