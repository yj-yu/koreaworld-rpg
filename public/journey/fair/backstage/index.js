import { element as el, button } from '../../directory-controls.js';
import { playbill } from './scripts.js';
import { direct } from './direct.js';
import { story, props, blocking, deduction, ending, suggest } from './scenes.js';

export function mount({root,seed,level,en,t,signal,done}) {
  if (signal.aborted) return;
  const game = direct(seed,level);
  const script = playbill(seed,en);
  const draw = [story,props,blocking,deduction,ending];
  const names = [
    t('첫 등장','First entrance'),
    t('첫 장면 복원','Restore the set'),
    t('동선 맞추기','Rehearse the crossing'),
    t('객석의 증언','Audience testimony'),
    t('두 갈래 결말','Two endings'),
  ];
  let frame, helped=false, finished=false;
  function render(focus) {
    const view = game.view();
    root.replaceChildren();
    const current = frame = el('section',root,null,'fair-mystery');
    current.setAttribute('data-scene',view.scene);
    const title = el('h3',current,(view.step+1)+'/5  '+names[view.step]);
    title.tabIndex=-1;
    let restore;
    function action(parent,kind,caption,value) {
      const key = value == null ? kind : kind+'-'+value;
      const b = button(parent,caption,() => {
        if (current!==frame || signal.aborted || finished || b.disabled || !root.contains(b)) return;
        if (kind==='hint') {
          helped=true;
          render('apply');
          return;
        }
        if (!game.command(kind,value)) return;
        helped=false;
        if (game.view().scene) render(kind==='next' ? null : kind==='apply' ? 'hint' : key);
        else {
          finished=true;
          const summary = script.title+' / '+script.options[view.decision]+' / '+script.ends[view.decision];
          done({stars:view.stars,summary});
        }
      });
      b.setAttribute('data-theatre-act',key);
      if (focus===key) restore=b;
      return b;
    }
    function choose(parent,kind,value,caption,selected) {
      const b = action(parent,kind,caption,value);
      b.setAttribute('aria-pressed',String(selected));
      return b;
    }
    draw[view.step]({root:current,el,t,script,view,action,choose});
    if (view.ready) {
      const caption = view.step===4 ? t('공연 기록하기','Record performance') :
        t('다음 장면','Next scene')+' / '+names[view.step+1];
      action(current,'next',caption).className='df-main';
    }
    if (view.step>=1 && view.step<=3) {
      const row = el('div',current,null,'df-row');
      if (view.step<3) action(row,'undo',t('한 수 취소','Undo')).disabled=!view.canUndo;
      action(row,'reset',t('이 장면 다시','Restart scene'));
      if (!view.ready && !helped) action(row,'hint',t('연출 힌트','Director hint'));
      if (helped && !view.ready) {
        const tip = game.hint();
        const caption = suggest(tip,t,script,view);
        el('div',current,caption,'df-note').setAttribute('role','status');
        action(current,'apply',t('이 수 실행','Play this move')).className='df-main';
      }
      el('div',current,'★'.repeat(view.stars)+'  '+t('힌트 읽기는 무료입니다. 자동 실행을 한두 장면에 쓰면 별 2개, 세 장면에 쓰면 별 1개예요.',
        'Reading hints is free. Autoplay in one or two scenes earns 2 stars, all three earns 1.'),'df-note');
    }
    if (restore && !restore.disabled) restore.focus({preventScroll:true});
    else title.focus({preventScroll:!!focus});
  }
  render();
}
