import { element as el, button } from '../../directory-controls.js';
import { company } from './company.js';
import { produce } from './play.js';
import { book, cues } from './booking.js';
import { rain, lights, tipFor } from './boards.js';
import { decor } from './decor.js';

export function mount({root,seed,level,en,t,signal,done}) {
  if (signal.aborted) return;
  const game = produce(seed,level);
  const sections = [book,rain,cues,lights];
  const labels = [
    t('출연진 섭외','Book the cast'),
    t('소나기 대피','Shelter the props'),
    t('공연 순서표','Call the acts'),
    t('피날레 점등','Light the finale'),
  ];
  const clues = [
    t('남은 인원과 시간을 계산해 보세요. 한 자리만 남았다면 두 숫자가 딱 맞는 팀을 찾으세요.',
      'Subtract the people and time already booked. If one slot remains, look for a troupe matching both gaps.'),
    t('가림막 한 개만 지나는 줄의 상자부터 덮어 보세요. 겹치는 지점은 한쪽만 차지할 수 있어요.',
      'Start with cases on a single track. Each crossing can only belong to one awning.'),
    t('소품이 같은 팀을 모으되 입장 방향은 번갈아 놓아 보세요. 막히면 첫 순서도 바꿔 보세요.',
      'Group shows by prop and alternate entrances. Try another opener if you get stuck.'),
    t('빛이 끊기는 곳에서 거꾸로 따라가 보세요. 마지막 거울을 돌리면 빛이 반대 방향으로 꺾여요.',
      'Trace back from the end of the beam. Flip its last mirror to turn the other way.'),
  ];
  let depth = 0, frame, finished = false;
  const name = id => en ? company[id].en : company[id].ko;

  function render(focus = '') {
    const view = game.view();
    const {step,scene,status} = view;
    root.replaceChildren();
    el('style',root,decor);
    const current = frame = el('section',root,null,'fair-show');
    current.setAttribute('data-scene',scene);
    current.setAttribute('aria-label',labels[step]);
    let restore;
    function action(parent, key, label, handler) {
      const control = button(parent,label,() => {
        if (finished || signal.aborted || current !== frame || control.disabled ||
          !root.contains(control)) return;
        handler();
      });
      control.setAttribute('data-stage-act',key);
      if (focus === key) restore = control;
      return control;
    }
    const title = el('h3',current,(step+1) + '/4  ' + labels[step]);
    title.tabIndex = -1;
    const notice = el('div', current);
    notice.setAttribute('role','status');
    function message(text) {
      el('div',notice,text,'show-warn');
    }
    function refresh(id) {
      depth = 0;
      render(id);
    }
    function move(id,offset) {
      const key = ['act-', 'awning-', 'slot-', 'mirror-'][step] + id;
      if (game.move(id,offset)) refresh(offset == null ? key : key+'-'+offset);
    }
    const ui = {frame:current, el, t, name, en, action, move, view, message};
    sections[step](ui);
    if (status.clear) {
      const ready = el('div',current,'','show-script');
      ready.setAttribute('role','status');
      el('strong',ready,t('준비 완료', 'Ready for the next call') + '  ✓');
      const final = step === sections.length-1;
      const forward = final ? t('막 내리기','Take a bow') + '  ' + '★'.repeat(view.stars) :
        t('다음 순서','Up next') + ' / ' + labels[step+1];
      action(current,'next',forward,() => {
        if (!game.advance()) return;
        if (!final) return refresh('');
        finished = true;
        const summary = t('오늘의 공연','Today on stage') + ' / ' +
          view.plan.flags.map(flag => name(flag.id)).join(' → ');
        done({stars:view.stars,summary});
      }).className = 'df-main';
    }
    const row = el('div',current,'','df-row');
    action(row,'undo',t('한 수 되돌리기','Undo move'),() => {
      if (game.undo()) refresh('undo');
    }).disabled = !view.undoable;
    action(row,'reset',t('이 순서 초기화','Reset this call'),() => {
      game.reset();
      refresh('reset');
    });
    if (!status.clear && depth < 2) {
      const caption = depth ? t('한 수 보기','Reveal a move') : t('작전 힌트','Strategy hint');
      action(row,'hint',caption,() => {
        depth++;
        render(depth === 2 ? 'apply' : 'hint');
      });
    }
    if (!status.clear && depth) {
      const tip = el('div',current,'','show-script');
      tip.setAttribute('role','status');
      el('div',tip,clues[step]);
      if (depth === 2) {
        el('strong',tip,tipFor(ui,game.hint()));
        action(current,'apply',t('이 수 자동 실행','Play this move for me'),() => {
          if (game.apply()) refresh('hint');
        }).className = 'df-main';
      }
    }
    const rank = '★'.repeat(view.stars) + '☆'.repeat(3-view.stars);
    const score = t('자동 실행 없이 별 3개, 한두 순서에서 쓰면 2개, 세 순서 이상이면 1개예요. 힌트 읽기는 무료예요.',
      'Earn 3 stars without autoplay, 2 using it on one or two calls and 1 on more. Reading hints is free.');
    el('div',current,rank + '  ' + score,'df-note');
    if (view.assisted) el('div',current,t('이 순서에서 자동 실행을 썼어요.', 'Autoplay used on this call.'),'df-note');
    if (restore && !restore.disabled) restore.focus({preventScroll:true});
    else if (!focus) title.focus();
    else title.focus({preventScroll:true});
  }
  render();
}
