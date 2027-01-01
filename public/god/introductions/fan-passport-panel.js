import { stages, cities, instruments } from './fan-stages.js';
import { festivalDays, collectionDesk } from './fan-collection.js';
import { exportPass, importPass, passPreview } from './fan-passport.js';
import { transferControls } from './transfer-controls.js';
import { maxLetters } from './book-code.js';

export function passportPanel(root, ui, db, book, helpers, mode, leave, travel) {
  const { tr, add, signal } = ui;
  const { heading, time, city, money, button, select, label, title, summary } = helpers;
  const tools = transferControls(add, 'PASS1-');
  let desk, page = 0, filter = 'all', revision = 0;

  function top(text) {
    revision++;
    heading(text);
    button(root, 'PassBack', tr('도장 수첩', 'Stamp book'), leave);
  }
  function plan() {
    top(tr('도장 모으는 일정', 'Plan stamp trips'));
    if (!desk) {
      book.days ||= festivalDays(book.map);
      desk = collectionDesk(book.days, book.stamps);
    }
    add(root, 'p', tr('하루에 한 미션을 진행합니다. 운임은 각 출발지에서 왕복하는 비용이며 출발지 사이 이동은 포함하지 않습니다.',
      'One mission per day. Fares cover each round trip. Travel between starting cities is excluded.'));
    const settings = add(root, 'nav');
    select(settings, 'PassOrigin', tr('출발지', 'Starting city'),
      [['', tr('모든 출발지', 'All origins')], ...cities.filter(c => book.days.some(d => d.home === c)).map(c => [c, city(c)])],
      desk.home, v => { desk.depart(v); plan(); });
    select(settings, 'PassCap', tr('하루 운임 한도', 'Daily fare limit'),
      [[0, tr('미션 예산 적용', 'Mission budgets')], ...[15000, 25000, 40000, 60000, 80000].map(n => [n, money(n)])],
      desk.cap, v => { desk.limit(Number(v)); plan(); });
    select(settings, 'PassGoal', tr('우선순위', 'Priority'), [
      ['days', tr('최소 일수', 'Fewest days')], ['fare', tr('최저 총운임', 'Lowest total fare')],
    ], desk.priority, v => { desk.prefer(v); plan(); });
    const result = desk.plan();
    const line = add(root, 'strong', tr('선택 ', 'Selected ') + desk.targets.length +
      tr(' / 수집 가능 ', ' / Reachable ') + (desk.targets.length - result.missing.length) +
      ' / ' + result.rows.length + tr('일 / ', ' days / ') + money(result.cost));
    line.dataset.key = 'passSummary';
    button(root, 'PassItinerary', tr('날짜별 왕복표', 'Daily round trips'), () => schedule(result), !result.rows.length);
    if (result.missing.length) {
      const missing = add(root, 'details');
      add(missing, 'summary', tr('현재 조건으로 갈 수 없는 공연 ', 'Unreachable under these limits ') + result.missing.length);
      for (const id of result.missing) add(missing, 'p', label(id));
    }
    const selectAll = add(root, 'nav');
    button(selectAll, 'PassAll', tr('미관람 전체', 'All unseen'), () => {
      desk.replace(stages.map((_, i) => i));
      plan();
    });
    button(selectAll, 'PassNone', tr('선택 해제', 'Clear selection'), () => { desk.replace([]); plan(); });
    select(selectAll, 'PassFilter', tr('공연 표시', 'Show list'), [
      ['all', tr('전체', 'All')], ['available', tr('가능한 미관람', 'Reachable and unseen')],
      ['missing', tr('갈 수 없는 공연', 'Unreachable')], ['selected', tr('선택한 공연', 'Selected')],
    ], filter, v => { filter = v; page = 0; plan(); });
    const targets = desk.targets;
    const list = stages.map((_, i) => i).filter(i => {
      if (filter === 'selected') return targets.includes(i);
      if (filter === 'all') return true;
      return !book.stamps.has(i) && (filter === 'available') === !!desk.options(i).length;
    });
    const pages = Math.ceil(list.length / 5);
    page = Math.max(0, Math.min(page, pages - 1));
    if (pages > 1) {
      const nav = add(root, 'nav');
      button(nav, 'PassPrev', tr('이전', 'Previous'), () => { page--; plan(); }, page === 0);
      add(nav, 'span', (page + 1) + '/' + pages);
      button(nav, 'PassNext', tr('다음', 'Next'), () => { page++; plan(); }, page + 1 === pages);
    }
    for (const id of list.slice(page * 5, page * 5 + 5)) {
      const row = add(root, 'article');
      const collected = book.stamps.has(id);
      const tick = tools.tick(row, time(stages[id].start) + ' / ' + label(id), collected || targets.includes(id),
        collected, () => { desk.toggle(id); plan(); });
      tick.dataset.key = 'passTarget' + id;
      const options = desk.options(id);
      add(row, 'small', (collected ? tr('관람 완료 / ', 'Seen / ') : '') + instruments(stages[id].mask, tr));
      button(row, 'PassRoutes' + id, options.length ? tr('일정 보기 ', 'Routes ') + options.length + ' / ' + money(options[0].cost) +
        tr('부터', ' and up') : tr('일정 없음', 'No route'), () => routes(id), !options.length);
    }
  }
  function schedule(result) {
    top(tr('날짜별 왕복표', 'Daily round trips'));
    button(root, 'PassPlan', tr('조건 변경', 'Edit selection'), plan);
    add(root, 'p', result.rows.length + tr('일 / ', ' days / ') + money(result.cost) +
      tr(' / 제외한 공연 ', ' / Unreachable ') + result.missing.length);
    for (const [n, { day, fresh }] of result.rows.entries()) {
      const row = add(root, 'article');
      add(row, 'strong', tr((n + 1) + '일차', 'Day ' + (n + 1)) + ' / ' + city(day.home));
      add(row, 'p', tr('새 도장 ', 'New stamps ') + fresh.map(id => label(id)).join(', '));
      ticket(row, day, n);
    }
  }
  function routes(id) {
    top(label(id));
    button(root, 'PassPlan', tr('조건 변경', 'Edit selection'), plan);
    for (const [n, day] of desk.options(id).entries()) ticket(add(root, 'article'), day, n);
  }
  function ticket(row, day, n) {
    add(row, 'strong', title(day.index) + ' / ' + city(day.home));
    add(row, 'p', summary(day.plan));
    const detail = add(row, 'details');
    add(detail, 'summary', day.ids.map(id => city(stages[id].venue)).join(' → '));
    for (const item of day.plan.rows) {
      if (item.id !== null) add(detail, 'strong', time(stages[item.id].start) + ' / ' + label(item.id));
      else add(detail, 'strong', tr('귀가', 'Return home'));
      for (const leg of item.link.legs) add(detail, 'p', time(leg.depart) + ' ' + city(leg.from) + ' → ' +
        time(leg.arrive) + ' ' + city(leg.to) + ' / ' + money(leg.fare));
    }
    button(row, 'PassUse' + n, tr('이 일정 열기', 'Open trip'), () => travel(day));
  }

  function backup() {
    top(tr('여권 백업', 'Passport backup'));
    add(root, 'p', tr('관람 도장과 진행 중인 여정을 담습니다. 최고 기록과 편집 중인 표는 포함하지 않습니다.',
      'Includes stamps and active trips. Excludes personal bests and unconfirmed itineraries.'));
    const status = add(root, 'p', tr('공연 도장 ', 'Show stamps ') + book.stamps.size + tr(' / 진행 중 ', ' / In progress ') + book.active.size);
    status.setAttribute('role', 'status');
    status.dataset.key = 'passStatus';
    const box = add(root, 'article');
    const make = button(box, 'PassExport', tr('백업 만들기', 'Create backup'), async () => {
      make.disabled = true;
      try {
        const code = await exportPass(db, book, signal);
        if (signal.aborted || !box.isConnected) return;
        box.replaceChildren();
        const field = tools.area(box, 'passOut', tr('여권 코드', 'Passport code'));
        field.value = code;
        field.readOnly = true;
        button(box, 'PassCopy', tr('코드 선택', 'Select code'), () => { field.focus(); field.select(); });
        button(box, 'PassDownload', tr('파일 저장', 'Download'), () => {
          const url = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
          const link = document.createElement('a');
          link.href = url;
          link.download = 'festival-' + db.sample + '.txt';
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 30000);
        });
      } catch {
        make.disabled = false;
        status.textContent = tr('압축하지 못했습니다.', 'Compression unavailable.');
      }
    }, !book.active.size && !book.stamps.size);
    const input = tools.area(root, 'passIn', tr('가져올 여권 코드', 'Paste passport code'));
    const file = add(root, 'input');
    file.type = 'file';
    file.accept = '.txt,text/plain';
    file.dataset.key = 'passFile';
    file.setAttribute('aria-label', tr('여권 파일', 'Passport file'));
    file.style.cssText = 'width:100%;min-width:0';
    button(root, 'PassRead', tr('미리 보기', 'Preview'), () => inspect());
    const preview = add(root, 'section');
    function reset() {
      revision++;
      preview.replaceChildren();
      status.textContent = '';
    }
    input.oninput = reset;
    file.onchange = () => {
      const source = file.files[0];
      file.value = '';
      if (source) inspect(source);
    };
    async function inspect(source) {
      reset();
      const request = revision;
      const live = () => !signal.aborted && request === revision && preview.isConnected;
      try {
        if (source && source.size > maxLetters) throw new RangeError();
        const code = source ? await source.text() : input.value;
        if (!live()) return;
        const other = await importPass(db, book.map, code, signal);
        if (!live()) return;
        input.value = code;
        review(preview, other);
      } catch {
        if (live()) status.textContent = tr('코드를 확인하세요. 기존 여권은 유지됩니다.', 'Check the code. Your passport is unchanged.');
      }
    }
  }
  function review(parent, other) {
    const preview = passPreview(db, book, other);
    add(parent, 'strong', tr('추가 도장 ', 'New stamps ') + preview.additions.length);
    for (const id of preview.additions) add(parent, 'small', label(id) + ' / ' + other.stamps.get(id).points + '/32');
    for (const [i, trip] of other.active) {
      const row = add(parent, 'article');
      add(row, 'strong', title(i));
      add(row, 'p', tr('가져올 일정 ', 'Incoming ') + trip.shows.length + '/' + trip.plan.count + ' / ' + summary(trip.plan));
      if (!preview.conflicts.includes(i)) continue;
      const local = book.active.get(i);
      add(row, 'p', tr('기존 일정 ', 'Current ') + local.shows.length + '/' + local.plan.count + ' / ' + summary(local.plan));
      const input = tools.tick(row, tr('기존 일정 교체', 'Replace existing trip'), false, false, () => {
        if (input.checked) preview.selected.add(i);
        else preview.selected.delete(i);
      });
      input.dataset.key = 'passReplace' + i;
    }
    function stale() {
      backup();
      add(root, 'p', tr('여권이 바뀌었습니다. 다시 확인하세요.', 'Passport changed. Check again.'));
    }
    button(parent, 'PassApply', tr('선택 적용', 'Apply selection'), () => {
      try { preview.apply(); } catch { return stale(); }
      top(tr('여권을 합쳤습니다', 'Passport merged'));
      button(root, 'PassUndo', tr('가져오기 취소', 'Undo import'), () => {
        try { preview.undo(); } catch { return stale(); }
        backup();
      });
    });
  }
  if (mode === 'plan') plan();
  else backup();
}
