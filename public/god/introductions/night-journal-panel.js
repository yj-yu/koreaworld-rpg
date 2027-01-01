export function journalPanel(env,shelf,journal,routes,id,title,labels,visit) {
  const { ui,action,pick } = env;
  const { add,tr } = ui;
  const { enabled,error,stored,restored } = journal.status();
  const messages = {
    changed:tr('저장 내용이 바뀌었습니다. 새로고침 후 확인하세요.','Save changed. Reload to inspect it.'),
    invalid:tr('기록을 읽지 못해 원본을 보존했습니다.','Unreadable save kept intact.'),
    duel:tr('대결 기록 검증 실패로 저장을 중지했습니다.','Saving stopped after a failed showdown check.'),
    full:tr('기록이 너무 커 저장을 중지했습니다.','Journal too large. Saving paused.'),
    access:tr('저장 공간을 사용할 수 없습니다.','Tab storage unavailable.'),
  };
  const open = shelf.querySelector('details')?.open;
  shelf.replaceChildren();
  const status = add(shelf,'small',messages[error] || (enabled ?
    tr('이 탭에 자동 저장 중 / 복원한 근무 ','Saving to this tab / Shifts restored ')+restored :
    tr('새로고침 후 이어가려면 이 탭에 저장하세요.','Save to this tab to resume after reload.')));
  status.dataset.key = 'journalStatus';
  status.setAttribute('role','status');
  const nav = add(shelf,'nav');
  if (!enabled && !['invalid','changed','duel'].includes(error)) {
    action(nav,'journalEnable',tr('이 탭에 저장','Save in this tab'),journal.enable);
  }
  if (stored && error !== 'changed') {
    const confirm = add(nav,'details');
    add(confirm,'summary',tr('저장본 지우기','Remove save')).dataset.key = 'journalDelete';
    add(confirm,'p',tr('자동 저장을 끄고 저장본만 지웁니다. 현재 플레이는 계속됩니다.',
      'Stop saving and delete the tab copy. Your current game continues.'));
    action(confirm,'journalConfirm',tr('삭제 확인','Confirm removal'),journal.remove);
  }
  const entries = journal.list();
  if (entries.length < 2) return;
  const drawer = add(shelf,'details');
  drawer.open = !!open;
  add(drawer,'summary',tr('방문한 근무 ','Visited shifts ')+entries.length).dataset.key = 'journalBrowse';
  const catalog = new Map(routes.map(r => [r.stamp,r]));
  const options = entries.map(([,page]) => {
    const progress = (page.best ? '✓ ' : '')+page.draft.cursor+'/3';
    return progress+' / '+labels[page.variant]+' / '+title(catalog.get(page.route));
  });
  pick(drawer,'journalVisit',tr('근무 이어가기','Resume shift'),options,
    entries.findIndex(([key]) => id === key),i => {
      const page = entries[i][1];
      visit(catalog.get(page.route),page.variant);
    });
}
