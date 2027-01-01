import { transferControls } from './transfer-controls.js';
import { maxLetters } from './book-code.js';
import { changes, combine } from './dispatch-merge.js';
import { deskData, exportDesk, importDesk } from './dispatch-backup.js';

const labels = {
  single: ['단건', 'Single'], multi: ['묶음', 'Multi-drop'], race: ['대결', 'Challenge'], draft: ['출제 초안', 'Draft'],
};

export function deskTransfer(root, ui, db, log, done) {
  const { add, tr, signal } = ui;
  const { area, button, tick } = transferControls(add, 'DESK1-');
  let active;
  function cancel() {
    active?.abort();
    active = null;
  }
  function close(next) {
    cancel();
    signal.removeEventListener('abort', cancel);
    done(next);
  }
  signal.addEventListener('abort', cancel, { once: true });
  root.replaceChildren();
  const heading = add(root, 'h2', tr('배송 기록 옮기기', 'Transfer desk records'));
  heading.tabIndex = -1;
  heading.style.scrollMarginTop = '86px';
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: 'nearest' });
  button(root, 'deskFileBack', tr('센터로', 'Back to desk'), () => close());
  add(root, 'p', tr('새로 고치기 전에 코드를 복사해 두세요. 시간표 표본이 같은 기기에서 다시 이어갈 수 있습니다.',
    'Copy a code before reloading. Continue on a device with the same timetable sample.'));
  add(root, 'small', tr('경로, 도장, 대결과 출제 초안이 포함됩니다. 공유하면 풀이가 보입니다. 여행 지갑과 다른 활동은 그대로입니다.',
    'Includes paths, stamps, challenges and a draft. Sharing reveals solutions. Other activities and the travel wallet stay unchanged.'));
  const send = add(root, 'article');
  if (log.design && !deskData(db, log)[4]) {
    add(send, 'p', tr('입력 오류가 있는 출제 초안은 제외됩니다. 출제실에서 조건을 확인하세요.',
      'The draft contains invalid fields and will be skipped. Check it in the workshop.'), 'warn');
  }
  add(send, 'small', tr('출제 초안의 편집 취소 내역은 옮기지 않습니다.', 'Draft editing history stays here.'));
  const output = area(send, 'deskFileOut', tr('보관할 코드', 'Backup code'));
  output.readOnly = true;
  const controls = add(send, 'nav');
  button(controls, 'deskFileSave', tr('코드 만들기', 'Create code'), async () => {
    const live = begin();
    try {
      const code = await exportDesk(db, log, live);
      if (live.aborted) return;
      output.value = code;
      copy.disabled = false;
      finish(tr('코드를 만들었습니다.', 'Code ready.'));
    } catch {
      if (!live.aborted) finish(tr('저장 코드를 만들지 못했습니다.', 'Could not create a code.'));
    }
  });
  const copy = button(controls, 'deskFileCopy', tr('전체 선택', 'Select all'), () => {
    output.focus();
    output.select();
  });
  copy.disabled = true;
  const load = add(root, 'article');
  const input = area(load, 'deskFileIn', tr('복원할 코드', 'Code to restore'));
  input.maxLength = maxLetters;
  const nav = add(load, 'nav');
  button(nav, 'deskFileRead', tr('검사와 미리보기', 'Verify and preview'), async () => {
    const live = begin();
    try {
      const source = await importDesk(db, input.value, live);
      if (live.aborted) return;
      finish(tr('검사가 끝났습니다. 적용할 내용을 고르세요.', 'Verified. Choose what to apply.'));
      preview(source);
    } catch {
      if (!live.aborted) finish(tr('코드나 시간표가 맞지 않습니다. 기존 기록은 유지됩니다.',
        'Code or schedule mismatch. Your records are unchanged.'));
    }
  });
  const stop = button(nav, 'deskFileStop', tr('검사 중지', 'Cancel'), () => finish(tr('중지했습니다.', 'Cancelled.')));
  stop.disabled = true;
  const note = add(load, 'p');
  note.dataset.key = 'deskFileNotice';
  note.setAttribute('role', 'status');
  const report = add(root, 'div');
  input.oninput = () => finish('');
  function begin() {
    finish(tr('기록 확인 중', 'Checking records'));
    active = new AbortController();
    stop.disabled = false;
    return active.signal;
  }
  function finish(message) {
    cancel();
    stop.disabled = true;
    note.textContent = message;
    report.replaceChildren();
  }
  function preview(source) {
    const items = changes(log, source);
    const choices = new Map();
    add(report, 'small', tr('왼쪽은 현재 기록, 오른쪽은 가져올 기록입니다. 겹치는 경로는 기본으로 유지하고 도장과 더 좋은 기록을 합칩니다.',
      'Current progress is on the left. Conflicting routes are kept by default while stamps and better results are merged.'));
    const resume = tick(report, tr('가져온 의뢰에서 이어하기', 'Resume the imported job'), true, false, () => {});
    const apply = button(report, 'deskFileApply', '', () => {
      if (confirm && !confirmed) {
        confirmed = true;
        apply.textContent = tr('선택한 경로 교체 확정', 'Confirm route replacement');
        return;
      }
      close(combine(db, log, source, choices, resume.checked));
    });
    let confirmed = false, confirm = false;
    function refresh() {
      confirmed = false;
      confirm = items.some(item => item.conflict && choices.get(item.key) === 'use');
      const count = [...choices.values()].filter(v => v !== 'skip').length;
      apply.disabled = !count;
      apply.textContent = tr('선택 적용 ', 'Apply selected ') + count;
    }
    resume.onchange = refresh;
    for (const item of items) {
      const card = add(report, 'article');
      const name = tr(...labels[item.type]) + (item.title ? ' / ' + tr(...item.title) : '');
      add(card, 'strong', name);
      const unit = item.type === 'draft' ? tr('짐 개수', 'Parcels') : tr('진행 단계', 'Steps');
      add(card, 'small', unit + ' ' + item.before + ' → ' + item.after);
      if (item.stamps) add(card, 'small', tr('가져올 기록 ', 'Incoming records ') + item.stamps);
      if (item.different) add(card, 'p', tr('다른 대결입니다. 교체하면 기존 대결 기록이 사라집니다.',
        'Different challenge. Replacing it removes the old challenge records.'), 'warn');
      const picker = add(card, 'select');
      picker.dataset.key = 'deskFile-' + item.key;
      picker.setAttribute('aria-label', name);
      const merge = item.conflict && !item.different && item.type !== 'draft';
      if (merge) add(picker, 'option', tr('경로 유지, 기록 합치기', 'Keep route and merge bests')).value = 'keep';
      add(picker, 'option', item.conflict ? tr('기존 내용 교체', 'Replace existing') : tr('가져오기', 'Import')).value = 'use';
      add(picker, 'option', tr('건너뛰기', 'Skip')).value = 'skip';
      picker.value = item.conflict ? merge ? 'keep' : 'skip' : 'use';
      choices.set(item.key, picker.value);
      picker.onchange = () => {
        choices.set(item.key, picker.value);
        refresh();
      };
    }
    refresh();
  }
}
