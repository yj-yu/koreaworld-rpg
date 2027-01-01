import {flavour} from './pantry.js';
import {bill,market} from './menu.js';
import {ticketsFor,schedules,simulate,nextStep} from './stove.js';
import {requests,bestService,handover} from './counter.js';
import {cart,plan,load} from './crates.js';
import {offerBoard} from './offers.js';
import {burnerBoard} from './burners.js';
import {serviceBoard} from './window.js';
import {packingBoard} from './closing.js';
import {view,el} from './view.js';

const stages=['menu','stove','rush','crates','report'];

export function mount({root,seed,level,en,t,signal,done,region,month}) {
  if (signal.aborted) return;
  const name=pair=>pair[en?1:0];
  const batch=flavour(seed,region,month);
  const offers=market(batch,level,month);
  const labels=[
    t('제철 차림표','Seasonal menu'),
    t('동시 조리','Parallel cooking'),
    t('손님맞이','At the counter'),
    t('회수 수레','Return cart'),
    t('오늘의 결산','End of shift')
  ];
  let index=0;
  let epoch=0;
  let finished=false;
  const history=[[]];
  const badges=[];
  let menu,tickets,fastest,service,most,trip,smoothest;

  function picks() {
    const cards=offers.pairs.map(()=>null);
    for (const {row,card} of history[0]) cards[row]=card;
    return cards;
  }

  // Every recipe generates one order. Two dishes get an extra order. The actual
  // number and mix cooked becomes the counter inventory. The carton weights
  // at the end also depend on which choices the guests were served.
  function cooked() {
    return history[1].map(id=>tickets[id].dish);
  }

  function commit(badge) {
    badges[index]=badge;
    if (index===0) {
      menu=picks();
      tickets=ticketsFor(batch,level,menu);
      fastest=schedules(tickets);
    } else if (index===1) {
      service=requests(batch,level,menu,cooked());
      most=bestService(service);
    } else if (index===2) {
      const {receipts}=handover(service,history[2]);
      trip=cart(batch,level,menu,receipts);
      smoothest=plan(trip);
    }
    history[++index]=[];
    paint(false,'heading');
  }

  function report(shell,press) {
    const n=badges.filter(Boolean).length;
    const stars=1+Number(n>=2)+Number(n===4);
    const receipt=el(shell,'div','','fk-ticket');
    el(receipt,'strong','★'.repeat(stars)+'☆'.repeat(3-stars)+' / '+t('목표 달성','Goals met')+' '+n+'/4');
    el(receipt,'p',menu.map(dish=>name(dish.name)).join(', '));
    el(receipt,'p',t('대접한 손님','Guests served')+' '+tickets.length+' / '+
      t('회수한 상자','Loaded crates')+' '+trip.goods.length,'fk-tape');
    const lines=[
      [t('재료비','Food cost'),bill(menu).cost,offers.minimum],
      [t('마지막 완성','Last ready'),simulate(tickets,history[1]).finish,fastest.best],
      [t('만족도','Smiles'),handover(service,history[2]).tips,most.best],
      [t('누적 흔들림','Wobble'),load(trip,history[3]).effort,smoothest.best],
    ];
    for (const [i,[label,value,target]] of lines.entries()) {
      const row=el(shell,'div','','fk-receipt');
      el(row,'span',(badges[i]?'✓ ':'')+label,badges[i]?'fk-fine':'');
      el(row,'strong',value+' / '+target);
    }
    el(shell,'p',t('완주하면 별 하나, 목표 둘이면 별 둘, 네 목표를 모두 달성하면 별 셋입니다.',
      'One star for finishing, two for meeting two goals and three for all four.'),'fk-muted');
    const summary=t('먹거리 장터','Food court')+' / '+t('대접한 손님','Guests served')+' '+tickets.length+
      ' / '+t('목표 달성','Goals met')+' '+n+'/4';
    press(shell,'finish',t('장터 기록 남기기','Record food court result'),()=>{
      finished=true;
      done({stars,summary});
    },'fk-primary');
  }

  function paint(showTip=false, focusKey='') {
    if (signal.aborted || finished) return;
    const token=++epoch;
    root.replaceChildren();
    const shell=view(root,stages[index]);
    const actions=history[index];
    const buttons=new Map();
    const heading=el(shell,'h3',(index<4 ? (index+1)+'/4  ' : '')+labels[index]);
    heading.tabIndex=-1;
    let suggested;
    let canHelp=false;
    if (index<4) {
      const track=el(shell,'div','','fk-progress');
      track.setAttribute('aria-hidden','true');
      for (let i=0;i<4;i++) {
        const step=el(track,'span');
        step.style.background=i>index ? '#324c59' : i===index ? '#fed18a' : '#88d9b8';
      }
    }
    function press(parent,key,label,run,cls='') {
      const btn=el(parent,'button',label,'fk-action '+cls);
      btn.dataset.fk=key;
      btn.type='button';
      buttons.set(key,btn);
      btn.addEventListener('click',()=>{
        if (token!==epoch || signal.aborted || finished || btn.disabled || !root.contains(btn)) return;
        run();
      });
      return btn;
    }
    function action(choice) {
      actions.push(choice);
      paint(false,'play');
    }
    function tip(key,description) {
      canHelp=true;
      if (!showTip) return;
      suggested=key;
      const help=el(shell,'div',description,'fk-suggestion');
      help.setAttribute('role','status');
    }
    function route(paths,order,describe) {
      const hint=nextStep(paths,order);
      if (!hint) return;
      if (hint.undo) {
        tip('undo',t('최고 기록을 노리려면 뒤에서 이만큼 취소하세요.',
          'Undo this many moves to aim for the best result.')+' '+hint.undo);
      } else {
        tip(...describe(hint.next));
      }
    }

    function advance(ready,badge,label) {
      const controls=el(shell,'div','','fk-bar');
      const first=shell.querySelector('.fk-note');
      if (first) shell.insertBefore(controls,first.nextSibling);
      const undo=press(controls,'undo',t('한 수 취소','Undo move'),()=>{
        actions.pop();
        paint(false,'play');
      });
      undo.disabled=!actions.length;
      if (canHelp) {
        press(controls,'hint',t('다음 한 수','Next move'),()=>paint(true));
      }
      if (ready) {
        const note=badge
          ? t('이 단계의 목표를 달성했어요.', 'You met this goal.')
          : t('통과했어요. 기록을 개선하거나 다음 단계로 갈 수 있어요.',
              'Stage cleared. Improve your score or continue.');
        el(shell,'p',note,badge?'fk-fine':'fk-muted');
        press(shell,'next',label,()=>commit(badge),'fk-primary');
      }
    }
    const ui={shell,t,name,press,action,tip,route,advance};
    if (index===0) offerBoard(ui,offers,picks());
    if (index===1) burnerBoard(ui,tickets,fastest,actions);
    if (index===2) serviceBoard(ui,service,most,actions);
    if (index===3) packingBoard(ui,trip,smoothest,actions);
    if (index===4) report(shell,press);

    const nav=el(shell,'div','','fk-bar');
    if (index) press(nav,'back',t('앞 단계 다시 열기','Reopen previous stage'),()=>{
      history.pop();
      badges.pop();
      index--;
      paint(false,'heading');
    });
    if (index || actions.length) press(nav,'restart',t('장터 다시 시작','Restart food court'),()=>{
      const check=el(shell,'div','','fk-note');
      el(check,'p',t('이번 장터의 진행을 지울까요?', 'Clear this food court run?'));
      const line=el(check,'div','','fk-pair');
      press(line,'confirm',t('처음부터','Start over'),()=>{
        index=0;
        badges.length=0;
        history.splice(0,history.length,[]);
        paint(false,'heading');
      });
      press(line,'cancel',t('계속하기','Continue'),()=>paint(false,'restart')).focus();
      buttons.get('restart').disabled=true;
    });

    if (suggested) {
      const btn=buttons.get(suggested);
      btn.dataset.fkSuggest='yes';
      btn.focus();
    } else if (focusKey==='heading') {
      heading.focus();
    } else if (focusKey==='play') {
      // Place keyboard focus on a live action after the previous button
      // disappears. Prefer the row just chosen or the next open ticket.
      const cards=picks();
      const row=cards.indexOf(null);
      const next=index===0
        ? (row>=0 ? buttons.get('pick-'+offers.pairs[row][0].id) : buttons.get('hint'))
        : [...buttons.values()].find(btn=>!btn.disabled && btn.classList.contains('fk-card'));
      (buttons.get('next') || next || buttons.get('undo'))?.focus();
    } else if (focusKey) buttons.get(focusKey)?.focus();
  }
  paint();
}
