import { transferControls } from './transfer-controls.js';
import { maxLetters } from './book-code.js';
import { loadPress, savePress, mergePress, preview } from './report-backup.js';
import { history } from './report-run.js';
import { assignment, editions } from './report-route.js';

export function library(panel, ui, db, sources, memory, helpers, close, read) {
  const { tr, add, signal } = ui;
  const { time, city, money, button } = helpers;
  const en = tr(false, true);
  const { area } = transferControls(add, 'PRESS1-');
  let active;
  function cancel() {
    active?.abort();
    active = null;
  }
  signal.addEventListener('abort', cancel, { once: true });
  function dispose() {
    cancel();
    signal.removeEventListener('abort', cancel);
  }
  panel.replaceChildren();
  const title = add(panel, 'h2', tr('신문 보관함', 'Newspaper archive'));
  title.tabIndex = -1;
  title.style.scrollMarginTop = '86px';
  title.focus({ preventScroll: true });
  title.scrollIntoView({ block: 'nearest' });
  button(panel, 'NewsReturn', tr('취재로 돌아가기', 'Return to assignment'), () => {
    dispose();
    close(memory);
  });
  const bests = add(panel, 'article');
  add(bests, 'strong', tr('호별 최고 기록', 'Best edition runs'));
  const issueList = add(bests, 'div');
  function list(mistakes) {
    issueList.replaceChildren();
    let count = 0;
    for (const [i, slot] of memory.slots.entries()) {
      if (!slot.best) continue;
      const job = assignment(sources, i, en);
      const result = history(db, job, slot.best);
      if (!result?.complete || (mistakes && result.correct === result.questions)) continue;
      count++;
      const section = add(issueList, 'div');
      add(section, 'p', (i + 1) + '. ' + tr(...editions[i].title));
      add(section, 'small', time(result.current.minute) + ' / ' + money(result.current.spent) +
        ' / ' + result.correct + '/' + result.questions);
      button(section, 'NewsBest' + i, tr('다시 읽기', 'Read again'), () => {
        dispose();
        read(job, result, slot.best, mistakes);
      });
    }
    if (!count) add(issueList, 'small', mistakes ? tr('틀린 문제가 없습니다.', 'No mistakes to review.') :
      tr('기사를 송고하고 복귀하면 여기에 실립니다.', 'File your stories and return home to publish.'));
  }
  const filters = add(bests, 'nav');
  button(filters, 'NewsAll', tr('전체', 'All'), () => list(false));
  button(filters, 'NewsErrors', tr('오답 있는 호', 'With mistakes'), () => list(true));
  list(false);

  const save = add(panel, 'article');
  add(save, 'strong', tr('취재 기록 옮기기', 'Transfer reporting progress'));
  add(save, 'p', tr('새로 고치기 전에 코드를 복사하세요. 선택한 답과 이동 경로가 포함됩니다. 배송 기록과 여행 지갑은 별도입니다.',
    'Copy before reloading. The code includes answers and routes. Delivery records and the trip wallet are separate.'));
  const output = area(save, 'deskPressOut', tr('보관용 코드', 'Backup code'));
  output.readOnly = true;
  const bar = add(save, 'nav');
  button(bar, 'PressSave', tr('코드 만들기', 'Create code'), async () => {
    const live = begin();
    try {
      const code = await savePress(db, sources, en, memory, live);
      if (live.aborted) return;
      output.value = code;
      copy.disabled = false;
      reset(tr('코드가 준비됐습니다.', 'Code ready.'));
    } catch {
      if (!live.aborted) reset(tr('저장에 실패했습니다.', 'Could not create a code.'));
    }
  });
  const copy = button(bar, 'PressCopy', tr('코드 전체 선택', 'Select code'), () => {
    output.focus();
    output.select();
  }, true);

  const incoming = add(panel, 'article');
  add(incoming, 'strong', tr('다른 기기나 언어에서 복원', 'Restore across devices or languages'));
  const input = area(incoming, 'deskPressIn', tr('받은 코드', 'Received code'));
  input.maxLength = maxLetters;
  input.oninput = () => reset('');
  const nav = add(incoming, 'nav');
  button(nav, 'PressLoad', tr('기록 확인', 'Check code'), async () => {
    const live = begin();
    try {
      const guest = await loadPress(db, sources, en, input.value, live);
      if (live.aborted) return;
      reset(tr('적용할 호를 고르세요.', 'Choose editions to import.'));
      offer(guest);
    } catch {
      if (!live.aborted) reset(tr('시간표나 취재 기록이 맞지 않습니다.', 'Schedule or reporting record mismatch.'));
    }
  });
  const stop = button(nav, 'PressStop', tr('중지', 'Cancel'), () => reset(''), true);
  const note = add(incoming, 'p');
  note.setAttribute('role', 'status');
  note.dataset.key = 'deskPressNotice';
  const report = add(panel, 'div');
  function reset(text) {
    cancel();
    stop.disabled = true;
    note.textContent = text;
    report.replaceChildren();
  }
  function begin() {
    reset(tr('자료 확인 중', 'Verifying records'));
    active = new AbortController();
    stop.disabled = false;
    return active.signal;
  }
  function offer(guest) {
    const entries = preview(db, sources, en, memory, guest);
    const choices = new Map();
    let confirmed = false;
    add(report, 'p', tr('현재 단계 → 가져올 단계. 두 기록 중 정답률이 높은 쪽을 보관하며 동률이면 일찍 돌아오고 요금이 적은 쪽이 우선입니다.',
      'Local steps → incoming steps. Keep the higher accuracy, breaking ties by earlier return and then lower fare.'));
    for (const item of entries) {
      const { i, job, run, conflict, improved, draft, best } = item;
      const card = add(report, 'article');
      const label = (i + 1) + '. ' + tr(...job.title);
      add(card, 'strong', (i === guest.current ? '▶ ' : '') + label);
      add(card, 'small', item.before + ' → ' + item.after + ' / ' + city(run.current.at) + ' / ' + time(run.current.minute));
      if (draft) add(card, 'p', tr('취재 중 / ', 'In progress / ') + draft);
      if (best) add(card, 'small', tr('정답 ', 'Correct ') + best.correct + '/' + best.questions +
        (improved ? tr(' / 기록 경신', ' / New best') : ''));
      if (conflict) add(card, 'small', tr('이 호의 진행 내역이 다릅니다.', 'Different progress on this edition.'), 'warn');
      const picker = add(card, 'select');
      picker.dataset.key = 'deskPressChoice' + i;
      picker.setAttribute('aria-label', label);
      add(picker, 'option', conflict ? tr('진행 경로 교체', 'Replace route') : tr('이어서 취재', 'Resume')).value = 'resume';
      if (improved) add(picker, 'option', tr('최고 기록만', 'Best only')).value = 'best';
      add(picker, 'option', tr('건너뛰기', 'Skip')).value = 'skip';
      picker.value = conflict ? improved ? 'best' : 'skip' : 'resume';
      choices.set(i, picker.value);
      picker.onchange = () => {
        choices.set(i, picker.value);
        refresh();
      };
    }
    const submit = button(report, 'PressApply', '', () => {
      if (!confirmed && entries.some(e => e.conflict && choices.get(e.i) === 'resume')) {
        confirmed = true;
        submit.textContent = tr('선택한 경로와 초안 교체 확정', 'Confirm route and draft replacement');
        return;
      }
      const merged = mergePress(db, sources, en, memory, guest, choices);
      dispose();
      close(merged);
    });
    function refresh() {
      confirmed = false;
      const n = [...choices.values()].filter(mode => mode !== 'skip').length;
      submit.disabled = n === 0;
      submit.textContent = tr('선택 적용 ', 'Apply selected ') + n;
    }
    refresh();
  }
}
