import { transferControls } from './transfer-controls.js';
import { catalog, modes } from './travel-log.js';
import { bundle, prepareBundle, extraTypes } from './bundle.js';
import { readCard } from './postcards.js';
import { encodeBook, decodeBook, maxLetters } from './book-code.js';

const pause = () => new Promise(resolve => setTimeout(resolve, 0));

export function transferPanel(ui, ports, personal, extras) {
  const { main, add, tr, action, signal } = ui;
  const types = {
    team: tr('받은 인계 작전', 'Guest relay'),
    design: tr('작전 초안과 시험 운행', 'Relay draft and test run'),
    relay: tr('인계 작전', 'Relay'),
    alerts: tr('돌발 소식', 'Bulletins'),
    crew: tr('봉사팀 배차', 'Crew routes'),
    solo: tr('이웃 의뢰', 'Neighbour requests'),
    pair: tr('두 사람의 약속', 'Rendezvous'),
    cases: tr('기록 추리', 'Case files'),
    inbox: tr('받은 도전', 'Inbox'),
    guest: tr('받은 사건', 'Guest case'),
    draft: tr('제작 중인 사건', 'Draft'),
  };
  const title = (mode, index, code) => {
    if (mode === 'design') return types.design;
    if (mode === 'team') return types.team + ' ' + (index + 1) + ' / ' + code.slice(-8);
    if (mode === 'guest') return types.guest + ' ' + (index + 1) + ' / ' + code.slice(-8);
    if (mode === 'inbox' || mode === 'draft') {
      const card = readCard(code);
      return types[mode] + ' / ' + title(card.mode, card.index) +
        (mode === 'inbox' ? ' / ' + code.slice(-5) : '');
    }
    const stage = catalog[mode][index];
    return types[mode] + ' / ' + (index + 1) + '. ' + tr(...(stage.title || [stage.ko, stage.en]));
  };
  const { button, area, tick } = transferControls(add, 'BOOK1- / BOOK2- / BOOK3-');
  action(main, 'openArchive', tr('시민 소개와 약속 기록 옮기기', 'Transfer Seoul introductions and appointments'),
    () => ui.navigate('cityArchive'));
  add(main, 'p', tr('기본 임무, 최고 기록, 받은 도전과 사건, 편집 중인 초안을 골라 옮기세요. 기존 코드도 사용할 수 있습니다.',
    'Choose missions, personal bests, received challenges, guest cases and drafts. Earlier codes still work.'));
  add(main, 'small', tr('코드에는 경로와 풀이가 들어 있습니다. 다른 사람에게 보이면 정답도 알려질 수 있습니다.',
    'Codes include routes and solutions. Anyone with your code can see them.'));
  const exports = add(main, 'article');
  const imports = add(main, 'article');
  const receipt = add(main, 'div');
  let cancelExport;
  function renderExport() {
    cancelExport?.abort();
    exports.replaceChildren();
    const entries = bundle(ports, personal.list(), extras);
    add(exports, 'strong', tr('내보내기 ', 'Export ') + '(' + entries.length + ')');
    if (!entries.length) {
      add(exports, 'p', tr('옮길 기록이 없습니다.', 'No records to transfer.'));
      return;
    }
    const group = add(exports, 'details');
    add(group, 'summary', tr('옮길 기록 선택', 'Choose missions'));
    const fields = [];
    const controls = add(group, 'section');
    function all(checked) {
      fields.forEach(({ box }) => { box.checked = checked; });
      update();
    }
    button(controls, 'allExport', tr('전체 선택', 'Select all'), () => all(true));
    button(controls, 'noExport', tr('전체 해제', 'Clear all'), () => all(false));
    for (const mode of [...modes, ...extraTypes]) {
      for (const entry of entries.filter(e => e[0] === mode)) {
        const box = tick(group, title(mode, entry[1], entry[2][0]), true, false, update);
        fields.push({ box, entry });
      }
    }
    const row = add(exports, 'section');
    const create = button(row, 'exportBook', tr('코드 만들기', 'Create code'), generate);
    const count = add(row, 'small');
    const output = area(exports, 'bookOutput', tr('내 기록 코드', 'My transfer code'));
    output.readOnly = true;
    output.onclick = () => output.select();
    const note = add(exports, 'small');
    note.setAttribute('role', 'status');
    const copy = button(exports, 'copyBook', tr('코드 복사', 'Copy code'), async () => {
      const code = output.value;
      try {
        await navigator.clipboard.writeText(code);
        if (!signal.aborted && code === output.value) note.textContent = tr('복사했습니다.', 'Copied.');
      } catch {
        if (signal.aborted || code !== output.value) return;
        output.focus();
        output.select();
        note.textContent = tr('선택한 코드를 직접 복사하세요.', 'Copy the selected code manually.');
      }
    });
    function chosen() { return fields.filter(f => f.box.checked).map(f => f.entry); }
    function update() {
      cancelExport?.abort();
      const size = chosen().length;
      count.textContent = size + ' / ' + entries.length;
      output.value = '';
      output.hidden = true;
      copy.hidden = true;
      note.textContent = '';
      create.disabled = !size;
    }
    async function generate() {
      const controller = new AbortController();
      cancelExport = controller;
      const stop = () => controller.abort();
      signal.addEventListener('abort', stop, { once: true });
      create.disabled = true;
      try {
        const code = await encodeBook(chosen(), controller.signal);
        if (controller.signal.aborted) return;
        output.hidden = false;
        copy.hidden = false;
        output.value = code;
        note.textContent = code.length + tr('자', ' characters');
      } catch {
        if (!controller.signal.aborted) note.textContent = tr('코드를 만들 수 없습니다. 임무 수를 줄이거나 최신 브라우저에서 다시 시도하세요.',
          'Could not create a code. Select fewer missions or use a current browser.');
      } finally {
        signal.removeEventListener('abort', stop);
        if (!controller.signal.aborted) create.disabled = false;
      }
    }
    update();
  }
  renderExport();

  add(imports, 'strong', tr('이어하기', 'Import'));
  add(imports, 'small', tr('이미 진행한 임무는 건너뜁니다. 코드를 확인한 뒤 빈 임무만 선택해 복원하세요.',
    'Missions already in progress are skipped. Verify a code and choose empty missions to restore.'));
  const input = area(imports, 'bookInput', tr('옮겨 온 기록 코드', 'Incoming transfer code'));
  const buttons = add(imports, 'section');
  const check = button(buttons, 'checkBook', tr('코드 확인', 'Verify code'), verify);
  const stop = button(buttons, 'cancelBook', tr('취소', 'Cancel'), clear);
  const message = add(imports, 'p');
  message.setAttribute('role', 'status');
  const preview = add(imports, 'div');
  let job;
  function clear() {
    job?.abort();
    preview.replaceChildren();
    message.textContent = '';
    check.disabled = !input.value.trim();
    stop.hidden = true;
    receipt.replaceChildren();
  }
  input.oninput = clear;
  signal.addEventListener('abort', () => job?.abort(), { once: true });
  clear();

  async function verify() {
    clear();
    check.disabled = true;
    stop.hidden = false;
    job = new AbortController();
    const pending = job.signal;
    message.textContent = tr('경로 확인 중', 'Verifying trips');
    try {
      if (input.value.length > maxLetters) throw new RangeError();
      const parsed = await decodeBook(input.value, pending);
      const plan = await prepareBundle(parsed, ports, extras, {
        signal: pending, pause,
        progress: (done, total) => { message.textContent = tr('경로 확인 중 ', 'Verifying trips ') + done + ' / ' + total; },
      });
      if (pending.aborted) return;
      const selected = new Set();
      const labels = new Map();
      function refresh() {
        const placement = plan.placement([...selected]);
        const crowded = selected.size > 0 && !placement;
        message.textContent = crowded ? tr('빈칸이 부족합니다. 선택한 기록 수를 줄이세요.',
          'Not enough space. Select fewer records.') :
          tr('선택한 기록 ', 'Selected ') + selected.size + ' / ' + plan.preview.length;
        apply.disabled = !placement;
        for (const [key, note] of labels) {
          const slot = placement?.get(key);
          note.textContent = slot == null ? '' : tr('저장할 칸 ', 'Destination slot ') + (slot + 1);
        }
      }
      const rows = add(preview, 'div');
      const apply = button(preview, 'applyBook', tr('선택한 기록 복원', 'Restore selected'), () => {
        const installed = plan.apply([...selected], personal.record);
        if (!installed) {
          clear();
          message.textContent = tr('임무가 변경됐습니다. 코드를 다시 확인하세요.', 'Mission state changed. Verify again.');
          return;
        }
        input.value = '';
        clear();
        renderExport();
        message.textContent = tr('복원 완료 ', 'Restored ') + installed.length;
        const list = add(receipt, 'article');
        let current = 0;
        const menu = add(list, 'select');
        menu.setAttribute('aria-label', tr('이어갈 임무', 'Resume mission'));
        menu.dataset.key = 'restored';
        installed.forEach((item, i) => { add(menu, 'option', title(item.mode, item.index, item.code)).value = String(i); });
        menu.onchange = () => { current = Number(menu.value); };
        action(list, 'continueTrip', tr('이어서 플레이', 'Resume'), () => {
          const item = installed[current];
          ui.navigate(item.mode, ['draft', 'inbox'].includes(item.mode) ? item.code : item.index);
        }).className = 'go';
      });
      for (const item of plan.preview) {
        const info = item.duplicate ? tr('이미 있음', 'Already present')
          : item.occupied ? tr('건너뜀', 'Skipped')
          : item.keepPin ? tr('기존 목표 유지', 'Keep local pin')
          : item.pin ? tr('목표로 고정', 'Pinned')
          : item.done ? tr('완료', 'Completed')
          : item.mode === 'inbox' ? tr('받은 기록', 'Received') : tr('진행 중', 'In progress');
        if (item.available) selected.add(item.key);
        const label = title(item.mode, item.index, item.code) + ' / ' + info;
        const field = tick(rows, label, item.available, item.occupied, () => {
          if (field.checked) selected.add(item.key);
          else selected.delete(item.key);
          refresh();
        });
        field.dataset.key = 'import-' + item.mode + '-' + item.index;
        if (item.mode === 'guest') labels.set(item.key, add(rows, 'small'));
      }
      refresh();
    } catch {
      if (pending.aborted) return;
      preview.replaceChildren();
      stop.hidden = true;
      message.textContent = tr('코드 또는 기록을 확인할 수 없습니다. 변경한 임무가 없습니다.',
        'Invalid or unsupported transfer. No missions were changed.');
    } finally {
      if (!pending.aborted) check.disabled = false;
    }
  }
}
