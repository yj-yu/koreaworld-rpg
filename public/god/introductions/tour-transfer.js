import { previewSeason, readSeason, saveSeason } from './tour-season.js';
import { maxLetters } from './book-code.js';
import { transferControls } from './transfer-controls.js';

export function tourTransfer(root, ui, db, helpers, saved, leave) {
  const { tr, add, signal } = ui;
  const { heading, name, button } = helpers;
  const { area, tick } = transferControls(add, 'TOUR1-');
  let generation = 0;

  function start() {
    generation++;
    heading(tr('원정 백업', 'Tour backup'));
    button(root, 'SeasonBack', tr('배차표로', 'Booking desk'), leave);
    add(root, 'p', tr('새로고침 전에 코드나 파일을 보관하세요. 표와 편집 이력, 공연 기록, 완료한 훈련 최고 기록을 담습니다.',
      'Keep a code or file before reloading. It contains tickets, edits, performances and the best completed training runs.'));
    add(root, 'p', tr('진행 중인 무대와 훈련은 저장되지 않습니다.', 'Live performances and unfinished drills are excluded.'));
    const out = add(root, 'article');
    const notice = add(root, 'p');
    notice.setAttribute('role', 'status');
    notice.dataset.key = 'seasonNotice';
    const live = id => id === generation && !signal.aborted && notice.isConnected;
    const produce = button(out, 'SeasonExport', tr('코드 만들기', 'Make a code'), async () => {
      produce.disabled = true;
      try {
        const code = await saveSeason(db, saved, signal);
        if (signal.aborted || !out.isConnected) return;
        out.replaceChildren();
        const field = area(out, 'seasonCode', tr('백업 코드', 'Backup code'));
        field.readOnly = true;
        field.value = code;
        button(out, 'SeasonSelect', tr('코드 선택', 'Select code'), () => {
          field.focus();
          field.select();
        });
        button(out, 'SeasonFile', tr('파일 저장', 'Download file'), () => {
          const url = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
          const link = document.createElement('a');
          link.href = url;
          link.download = 'tour-' + db.sample + '.txt';
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 30000);
        });
      } catch {
        produce.disabled = false;
        notice.textContent = tr('압축할 수 없습니다.', 'Compression unavailable.');
      }
    });
    const box = add(root, 'article');
    const field = area(box, 'seasonInput', tr('가져올 코드', 'Paste a code'));
    const file = add(box, 'input');
    file.type = 'file';
    file.dataset.key = 'seasonFile';
    file.accept = '.txt,text/plain';
    file.style.cssText = 'width:100%;min-width:0';
    file.setAttribute('aria-label', tr('백업 파일', 'Backup file'));
    const review = add(root, 'section');
    function reset() {
      generation++;
      notice.textContent = '';
      review.replaceChildren();
    }
    field.oninput = reset;
    async function inspect(source) {
      reset();
      const id = generation;
      notice.textContent = tr('표와 기록 확인 중', 'Checking tickets and records');
      try {
        if (source && source.size > maxLetters) throw new RangeError();
        const code = source ? await source.text() : field.value;
        if (!live(id)) return;
        const incoming = await readSeason(db, code, signal);
        if (!live(id)) return;
        field.value = code;
        notice.textContent = '';
        preview(incoming, review);
      } catch {
        if (live(id)) notice.textContent = tr('시간표나 코드를 확인하세요. 기존 기록은 유지됩니다.',
          'Check the timetable and code. Your records are unchanged.');
      }
    }
    file.onchange = () => {
      const source = file.files[0];
      file.value = '';
      if (source) inspect(source);
    };
    button(box, 'SeasonRead', tr('미리 보기', 'Preview'), () => inspect());
  }

  function preview(incoming, review) {
    const plan = previewSeason(db, saved, incoming);
    add(review, 'h3', tr('이어 할 공연 / ', 'Resume at / ') + name(incoming.index));
    add(review, 'p', tr('최고 공연과 훈련 기록은 더 좋은 쪽을 남깁니다. 체크하면 해당 공연의 표와 편집 이력, 최근 공연을 가져옵니다.',
      'The better show and training records survive. Check to import tickets, edits and the latest show for a conflicting booking.'));
    const describe = game => game.current.members.length + '/' + game.job.crew.length +
      ' / ₩' + game.current.cost + ' / ' + game.delay + tr('분 여유', ' min cushion') +
      ' / ' + tr('편집 ', 'Edits ') + (game.snapshot().states.length - 1);
    for (const [i, game] of incoming.games) {
      const row = add(review, 'article');
      add(row, 'strong', name(i));
      add(row, 'p', tr('가져올 표 ', 'Incoming ') + describe(game));
      const drill = incoming.drills.get(i);
      if (drill) add(row, 'p', tr('훈련 연속 정답 ', 'Training streak ') + drill.streak);
      if (game.best) add(row, 'p', tr('최고 점수 ', 'High score ') + game.best.stats.points);
      if (!plan.conflicts.includes(i)) continue;
      add(row, 'p', tr('현재 표 ', 'Current ') + describe(saved.games.get(i)));
      const input = tick(row, tr('이 공연 교체', 'Replace this booking'), false, false, () => {
        if (input.checked) plan.selected.add(i);
        else plan.selected.delete(i);
      });
      input.dataset.key = 'seasonReplace' + i;
    }
    add(review, 'p', tr('가져온 복구 공연 ', 'Incoming recoveries ') + incoming.rescues.length);
    let incomingFirst = false;
    if (plan.overflow) {
      add(review, 'p', tr('최대 12건입니다. 제외될 기록 수 ', 'Only 12 fit. Records excluded ') + plan.overflow);
      const priority = tick(review, tr('가져온 복구 공연 우선', 'Keep incoming recoveries first'), false, false,
        () => { incomingFirst = priority.checked; });
    }
    const stale = () => {
      start();
      add(root, 'p', tr('기록이 바뀌었습니다. 다시 확인하세요.', 'Records changed. Preview again.'));
    };
    button(review, 'SeasonApply', tr('선택 적용', 'Apply choices'), () => {
      try { plan.apply(incomingFirst); } catch { return stale(); }
      generation++;
      heading(tr('원정 기록을 합쳤습니다', 'Tour records merged'));
      button(root, 'SeasonResume', tr('원정 계속', 'Resume tour'), leave);
      button(root, 'SeasonUndo', tr('가져오기 취소', 'Undo import'), () => {
        try { plan.undo(); } catch { return stale(); }
        start();
      });
    });
    review.tabIndex = -1;
    review.focus();
  }
  start();
}
