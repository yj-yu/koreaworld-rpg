import { cityCode, inspectCity, occupied, pageSize } from './city-archive.js';
import { transferControls } from './transfer-controls.js';
import { maxLetters } from './book-code.js';

export function archivePanel(ui, graph, describe, existing, libraryAt, visit) {
  const { main, add, action, signal, tr } = ui;
  const { button, area, tick } = transferControls(add, 'CITY1-');
  const labels = [3, 4, 5, 6].map(n => n + tr('다리', ' steps')).concat([tr('평일', 'Weekday'), tr('휴일', 'Day off'),
    tr('평일 합류', 'Weekday teams'), tr('휴일 합류', 'Day off teams')]);
  add(main, 'p', tr('새로고침 전에 코드를 복사해 두세요. 소개 경로와 약속 풀이가 담겨 있습니다. 이틀 도전은 두 일과를 함께 옮기세요.',
    'Copy the code before reloading. It includes routes and solutions. For two-day challenges, transfer both schedules.'));
  const source = add(main, 'article');
  function list() {
    source.replaceChildren();
    add(source, 'strong', tr('서울 기록 내보내기', 'Export Seoul records'));
    const groups = [];
    for (const [group, title] of labels.entries()) {
      const library = existing(group);
      if (!library) continue;
      const entries = occupied(library).map(row => [group, ...row]);
      if (!entries.length) continue;
      const box = tick(source, title + ' (' + entries.length + ')', true, false, refresh);
      groups.push({ box, entries });
    }
    if (!groups.length) {
      add(source, 'small', tr('진행한 기록이 없습니다.', 'No progress to export.'));
      return;
    }
    const pages = add(source, 'div');
    function refresh() {
      pages.replaceChildren();
      const rows = groups.flatMap(g => g.box.checked ? g.entries : []);
      if (rows.length > pageSize) add(pages, 'small', tr('각 코드를 따로 복사하세요.', 'Copy each part separately.'));
      for (let i = 0; i < rows.length; i += pageSize) {
        const part = rows.slice(i, i + pageSize);
        const row = add(pages, 'section');
        const title = tr('코드 만들기 ', 'Create code ') + (i + 1) + ' ~ ' + (i + part.length);
        const make = button(row, 'cityExport' + i, title, async () => {
          make.disabled = true;
          try {
            const code = await cityCode(graph, part, signal);
            if (signal.aborted || !pages.contains(row)) return;
            const out = area(row, 'cityOutput' + i, title);
            out.readOnly = true;
            out.value = code;
            make.remove();
            button(row, 'selectCity' + i, tr('코드 선택', 'Select code'), () => out.select());
            out.select();
          } catch {
            if (!signal.aborted) {
              make.disabled = false;
              make.textContent = tr('다시 시도', 'Try again');
            }
          }
        });
      }
    }
    refresh();
  }
  list();
  const target = add(main, 'article');
  const label = tr('서울 기록 가져오기', 'Import Seoul records');
  add(target, 'strong', label);
  add(target, 'small', tr('시민 관계와 해당 일과가 같아야 합니다. 이미 진행한 항목은 건너뜁니다.',
    'Requires matching connections and schedules. Local progress is always kept.'));
  const input = area(target, 'cityInput', label);
  input.maxLength = maxLetters;
  const check = button(target, 'checkCity', tr('기록 확인', 'Preview records'), preview);
  const status = add(target, 'p');
  status.setAttribute('role', 'status');
  const results = add(target, 'div');
  let controller;
  function clear() {
    controller?.abort();
    status.textContent = '';
    results.replaceChildren();
    check.disabled = !input.value.trim();
  }
  signal.addEventListener('abort', () => controller?.abort(), { once: true });
  input.oninput = clear;
  clear();

  async function preview() {
    clear();
    controller = new AbortController();
    const current = controller.signal;
    check.disabled = true;
    status.textContent = tr('경로를 확인하고 있습니다.', 'Checking routes.');
    try {
      const rows = await inspectCity(graph, input.value, libraryAt, {
        signal: current, pause: (i, n) => {
          status.textContent = i + ' / ' + n;
          return new Promise(resolve => setTimeout(resolve, 0));
        },
      });
      if (current.aborted) return;
      const fields = [];
      const title = r => labels[r.group] + ' ' + (r.index + 1) + ' / ' +
        (r.group < 6 ? describe(r.mission.start) : r.mission.missions.map(m => describe(m.start)).join(' + ')) + ' → ' + describe(r.mission.target);
      for (const r of rows) {
        const suffix = r.blocked ? tr('기존 기록 유지', 'Keep local') :
          r.completed ? tr('완료', 'Completed') : tr('진행 중', 'In progress');
        const box = tick(results, title(r) + ' / ' + suffix, !r.blocked, r.blocked, update);
        fields.push({ r, box });
      }
      const apply = button(results, 'applyCity', tr('선택한 기록 가져오기', 'Import selection'), () => {
        const added = fields.filter(({ box, r }) => box.checked && r.install()).map(f => f.r);
        results.replaceChildren();
        status.textContent = tr('가져온 기록 ', 'Imported ') + added.length;
        list();
        for (const r of added) {
          action(results, 'cityResume' + r.group + '-' + r.index, tr('이어하기 ', 'Resume ') + title(r),
            () => visit(r.group, r.index));
        }
      });
      function update() {
        const n = fields.filter(f => f.box.checked).length;
        status.textContent = tr('선택 ', 'Selected ') + n + ' / ' + rows.length;
        apply.disabled = !n;
      }
      update();
    } catch {
      if (!current.aborted) status.textContent = tr('코드가 손상됐거나 시민 자료가 다릅니다.',
        'The code is damaged or the city data has changed.');
    } finally {
      if (!current.aborted) check.disabled = false;
    }
  }
}
