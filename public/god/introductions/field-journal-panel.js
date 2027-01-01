import { trailId } from './field-journal.js';
import { letter } from './field-chart.js';

let confirm = false, expanded = false;
let filter = 0, page = 0;
const perPage = 5;

export function journalPanel(ui, journal, files, names, cursor, open) {
  const { main, add, tr, action, select } = ui;
  const state = journal.status();
  const bar = add(main, 'nav');
  if (!state.enabled) action(bar, 'fieldKeep', state.skipped ?
    tr('복원한 내용으로 덮어쓰기', 'Replace with recovered pages') :
    tr('이 탭에서 이어하기 켜기', 'Keep progress in this tab'), () => {
      confirm = false;
      journal.enable();
    });
  if (state.stored && !confirm) {
    action(bar, 'fieldForget', tr('탭 저장 끄고 삭제', 'Turn off and clear tab save'), () => { confirm = true; });
  }
  if (confirm && state.stored) {
    add(bar, 'small', tr('지금 열린 수첩은 유지하고 새로고침용 기록을 지울까요?',
      'Clear the reload copy and keep the open notebook?'));
    action(bar, 'fieldErase', tr('기록 삭제', 'Clear tab save'), () => {
      journal.remove();
      confirm = false;
    });
    action(bar, 'fieldCancel', tr('취소', 'Cancel'), () => { confirm = false; });
  }
  const info = add(main, 'small', state.enabled ?
    tr('이 탭에서 새로고침해도 이어집니다. 탭을 닫으면 기록이 사라질 수 있습니다.',
      'Reloads in this tab keep progress. Closing the tab can lose the record.') :
    tr('현재 변경은 새로고침하면 사라집니다.', 'Current changes will be lost on reload.'));
  info.dataset.key = state.enabled ? 'fieldSaved' : 'fieldUnsaved';
  if (state.failed) add(main,'small',tr('탭 기록에 접근하지 못했습니다. 수첩은 계속 쓸 수 있습니다.',
    'Tab storage failed. You can still use the notebook.'),'warn');
  if (state.restored) add(main,'small',tr('복원한 코스 ', 'Recovered trails ') +
    state.restored).dataset.key = 'fieldRestored';
  if (state.skipped) add(main,'small',tr('손상되었거나 바뀐 기록을 건너뛰었습니다. 자동 저장이 중단되었습니다.',
    'Skipped damaged or outdated records. Autosave is paused.'),'warn');

  const rows = [];
  for (const [area,name] of names.entries()) {
    for (const practice of [false,true]) for (const level of [0,1,2]) {
      const id = trailId(area,level,practice);
      const file = files.get(id);
      if (!file) continue;
      const v = file.book.view();
      if (v.draft.length === 1 && !v.hints && !v.attempts) continue;
      const stage = v.done ? 3 : v.route ? 1 : 2;
      rows.push({ id, name, area, level, practice, stage, v });
    }
  }
  if (!rows.length) return;
  const index = add(main,'details');
  index.dataset.key = 'fieldIndex';
  index.open = expanded;
  index.ontoggle = () => { if (index.isConnected) expanded = index.open; };
  add(index,'summary',tr('조사 기록 ', 'Trail journal ') + rows.length);
  const labels = [tr('전체','All'),tr('현장 이동 중','Visiting'),tr('단서 풀이 중','Solving'),tr('완료','Finished')];
  const shown = rows.filter(r => !filter || r.stage === filter).sort((a,b) => a.stage - b.stage);
  const pages = Math.ceil(shown.length / perPage);
  page = Math.max(0,Math.min(page,pages-1));
  const nav = add(index,'nav');
  select(nav, 'fieldFilter', tr('진행 상태','Progress'), labels.map((label,i) =>
    label + ' (' + rows.filter(r => !i || r.stage === i).length + ')'), filter, n => {
    expanded = true;
    filter = n;
    page = 0;
  });
  if (pages > 1) {
    action(nav,'fieldPreviousPage',tr('앞장','Previous page'),() => { page--; },page === 0);
    add(nav,'span',(page+1) + ' / ' + pages);
    action(nav,'fieldNextPage',tr('뒷장','Next page'),() => { page++; },page+1 >= pages);
  }
  for (const r of shown.slice(page * perPage,(page+1) * perPage)) {
    const { v } = r;
    const title = r.name + ' / ' + (r.level+2) + tr('구간',' legs') +
      (r.practice ? tr(' / 연습',' / Practice') : tr(' / 현장',' / Field'));
    const card = add(index,'article');
    add(card,'strong',title);
    const detail = v.done ? '' : v.route ? tr(' / 다음 ', ' / Next ') + letter(v.target) +
      ' (' + v.visits + '/' + v.route.length + ')' : ' / ' + v.draft.map(letter).join(' → ');
    add(card,'small',labels[r.stage] + detail);
    action(card,'fieldJump' + r.id.replaceAll('/','_'),r.id === cursor ?
      tr('현재 코스','Current trail') : tr('코스 열기','Open trail'),() => { expanded = false; open(r); },r.id === cursor);
  }
  if (!shown.length) add(index,'p',tr('해당하는 코스가 없습니다.', 'No trails match.'));
}
