const activities = [
  ['roster','근무표 짜기','Staff the desk',()=>import('./roster/index.js')],
  ['lockers','짐 보관소','Baggage room',()=>import('./lockers/index.js')],
  ['phrases','여행자 통역','Visitor conversations',()=>import('./phrases/index.js')]
];

// Each turn owns its controls. A second tap on a retired view must not
// advance the next visitor or replace a directory that has already closed.
export function openHub({ui,reset,signal,desk,scores,route,back},catalog=activities) {
  const {d,body,t,en} = ui;
  let revision = 0;
  const active = token=>token===revision && d.open && !signal.aborted;
  function title(value) {
    revision++;
    reset();
    const heading = ui.el('strong',value,'display:block;margin:8px 0;overflow-wrap:anywhere',body);
    heading.tabIndex = -1;
    heading.setAttribute('role','heading');
    heading.setAttribute('aria-level','2');
    heading.focus?.({preventScroll:true});
  }
  function note(value) {
    const row = ui.note(value);
    row.style.overflowWrap = 'anywhere';
    return row;
  }
  function action(label,run,primary) {
    const token = revision;
    const button = ui.action(label,()=>{
      if (active(token) && body.contains(button) && !button.disabled) return run();
    },primary);
    return button;
  }
  function menu() {
    title(desk.name);
    note(t('가상의 봉사 체험입니다. 실제 제공 서비스와 다를 수 있어요.',
      'A fictional volunteer shift. Services at the actual centre may differ.'));
    const total = catalog.reduce((sum,[id])=>sum+(scores.get(id)?.best || 0),0);
    note(t('종목별 최고점 합계 ','Best scores combined ')+total+'/'+(catalog.length*100));
    for (const activity of catalog) {
      const [id,ko,english] = activity;
      const record = scores.get(id);
      const badge = record ? ' / '+record.best+' ('+record.plays+t('회',' plays')+')' : '';
      action(t(ko,english)+badge,()=>launch(activity));
    }
    note(t('이 안내소의 기록은 안내소 찾기를 나갈 때까지 남아요.',
      'This centre keeps your scores until you leave the directory.'));
    action(t('‹ 안내소 정보','‹ Centre details'),back);
  }
  async function launch(activity) {
    const [id,ko,english,load] = activity;
    title(t(ko,english));
    const token = revision;
    const line = note(t('불러오는 중','Loading'));
    action(t('‹ 체험 목록','‹ Activities'),menu);
    let game;
    try {
      game = await load();
    } catch {
      if (!active(token)) return;
      line.textContent = t('체험을 열지 못했어요.','Could not open this activity.');
      action(t('다시 시도','Retry'),()=>launch(activity));
      return;
    }
    if (!active(token)) return;
    let finished = false;
    function finish(score) {
      if (finished || !d.open || signal.aborted) return;
      if (!Number.isInteger(score) || score<0 || score>100) throw RangeError('Invalid volunteer score');
      finished = true;
      const previous = scores.get(id);
      const best = Math.max(score,previous?.best || 0);
      scores.set(id,{best,plays:(previous?.plays || 0)+1});
      title(t(ko,english)+' / '+score+'/100');
      note(t('내 최고점 ','Personal best ')+best+'/100');
      if (previous && score>previous.best) {
        note(t('지난 최고점보다 올랐어요!','A new personal best!')+' +'+(score-previous.best));
      }
      const next = catalog.find(([key])=>!scores.has(key));
      if (next) action(t('다음 체험 / ','Try next / ')+t(next[1],next[2]),()=>launch(next),true);
      else note(t('안내소의 세 가지 일을 모두 해냈어요!','You completed all three jobs at this centre!'));
      action(t('다시 하기','Play again'),()=>launch(activity));
      action(t('‹ 체험 목록','‹ Activities'),menu);
    }
    game.start({t,en,title,note,action,finish,exit:menu,desk,route});
  }
  menu();
}
