import { filmRestore, combineFilms, filmShelf } from './photo-save.js';
import { printEnvelope } from './photo-split.js';

const shelf = filmShelf();
export function rememberFilm(table) {
  if (!table || table.view().solved) return;
  shelf.keep(table.save());
}

function output(ui, parent, label, code, key) {
  const box = ui.add(parent, 'textarea');
  box.dataset.key = key;
  box.setAttribute('aria-label', label);
  box.style.width = '100%';
  box.rows = 2;
  box.value = code;
  box.readOnly = true;
  box.onfocus = () => box.select();
  return box;
}

export function liveCopy(ui, root, table) {
  const { add, tr } = ui;
  const code = table.save();
  if (!code) return;
  const panel = add(root, 'details');
  panel.dataset.key = 'liveBackup';
  const title = tr('복구 코드 보관', 'Save recovery code');
  add(panel, 'summary', title);
  add(panel, 'small', tr('단서가 바뀌면 다시 복사하세요. 정답 확인은 저장되지 않습니다.',
    'Copy again after new clues. Clock confirmations are not saved.'));
  output(ui, panel, title, code, 'liveCode');
}

export function recoveryPanel(ui, parent, graph, selection, button, reopen) {
  const { tr, add } = ui;
  const panel = add(parent, 'details');
  panel.dataset.key = 'liveRecovery';
  const header = add(panel, 'summary');
  add(panel, 'p', tr('방을 나갈 때 미완성 필름이 최대 6개까지 남습니다. 새로고침 전에는 코드를 따로 보관하세요.',
    'Up to six unfinished rolls are kept on leaving a room. Copy a code before reloading.'));
  add(panel, 'small', tr('두 기기에 다른 기록이 남았다면 두 코드를 함께 넣으세요. 같은 단서는 한 번만 계산합니다.',
    'If two devices kept different clues, paste both codes. Shared clues count once.'));
  const saved = add(panel, 'nav');
  const inputs = [0,1].map(i => {
    const field = add(panel, 'textarea');
    field.dataset.key = 'livePaste' + i;
    field.setAttribute('aria-label', i ? tr('합칠 코드', 'Optional second code') : tr('복구 코드', 'Recovery code'));
    field.rows = 2;
    field.maxLength = 60;
    field.placeholder = i ? tr('두 번째 코드 (선택)', 'Optional second code') : 'ROLL1/';
    field.style.width = '100%';
    field.oninput = () => result.replaceChildren();
    return field;
  });
  button(panel, 'liveInspect', tr('복구 내용 확인', 'Preview recovery'), inspect);
  const result = add(panel, 'div');
  result.setAttribute('aria-live', 'polite');
  function inspect() {
    result.replaceChildren();
    const [first, second] = inputs.map(el => el.value.trim());
    const item = second ? combineFilms(graph, first, second) : filmRestore(graph, first);
    if (!item) {
      add(result, 'p', tr('코드와 사건이 일치하는지 확인하세요.', 'Check the codes and case versions.'), 'warn');
      return;
    }
    const { index, film, picks, total, remaining, code } = item;
    const summary = add(result, 'article');
    add(summary, 'strong', selection(index)).dataset.key = 'livePreview';
    add(summary, 'p', 'A ' + picks[0].length + ' / B ' + picks[1].length +
      tr(' / 비용 ', ' / Cost ') + total + tr(' / 후보 ', ' / Routes ') + remaining.length);
    output(ui, summary, tr('확인한 코드', 'Checked code'), code, 'liveChecked');
    if (reopen) {
      add(summary, 'small', tr('A로 새 방을 엽니다. B의 이전 선택을 참가자에게 보여 줍니다. 시차는 각자 다시 확인하세요.',
        'Host a new room as A. Guests can see B’s existing selections before joining. Both confirm the offset again.'));
      button(summary, 'liveResume', tr('이 필름으로 방 열기', 'Host this roll'), () => {
        if (inputs[0].value.trim() !== first || inputs[1].value.trim() !== second) return;
        reopen(index, code);
      });
    }
    const offline = add(summary, 'details');
    add(offline, 'summary', tr('봉투로 이어가기', 'Continue by envelope'));
    add(offline, 'p', tr('두 사람의 암실에서 각 봉투를 받아 같은 기기에서 계속하거나 친구에게 보내세요.',
      'Accept each envelope in Two photographers to continue locally, or send one to a friend.'));
    for (const side of [0,1]) {
      const packet = printEnvelope(film, side, picks[side]);
      if (!packet) continue;
      const title = 'AB'[side] + tr(' 봉투', ' envelope');
      add(offline, 'small', title);
      output(ui, offline, title, packet, 'liveOffline' + side);
    }
  }
  function refresh() {
    saved.replaceChildren();
    const list = shelf.list();
    header.textContent = tr('필름 복구 ', 'Recover a roll ') + '(' + list.length + ')';
    for (const [i, code] of list.entries()) {
      const item = filmRestore(graph, code);
      if (!item) continue;
      const row = add(saved, 'article');
      add(row, 'small', selection(item.index) + ' / A ' + item.picks[0].length + ' / B ' + item.picks[1].length);
      button(row, 'liveSaved' + i, tr('열기', 'Open'), () => {
        inputs[0].value = code;
        inputs[1].value = '';
        inspect();
      });
      button(row, 'liveCombine' + i, tr('두 번째로 추가', 'Use as second'), () => {
        inputs[1].value = code;
        inspect();
      });
    }
  }
  refresh();
}
