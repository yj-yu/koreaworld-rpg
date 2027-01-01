import {invitations,itinerary,travel} from './itinerary.js';
import {element,button} from '../directory-controls.js';
import {theme} from './season.js';

export function circuit({root,districts,district,month,level,t,en,place,select,leave,signal}) {
  const plan=invitations(districts,district,month,level);
  const optimal=itinerary(plan);
  const choices=[];
  const kind=[t('축제 초청','Festival invitation'),t('공연 초청','Stage invitation')];
  let tip=false;
  const title=stop=>place(stop.name)+' / '+theme(stop.month,en);
  function control(parent,text,click) {
    const el=button(parent,text,()=>{
      if (!signal.aborted && root.contains(el) && !el.disabled) click();
    });
    return el;
  }
  function render() {
    root.replaceChildren();
    const n=choices.length;
    const state=travel(plan,choices);
    const available=itinerary(plan,choices);
    const box=element('div',root,null,'df-banner');
    element('strong',box,place(state.region)+' / '+t('이동권','Passes')+' '+state.passes+' / '+plan.passes);
    element('h2',box,t('달력 순회단','Calendar roadshow')+' '+n+'/'+plan.route.length);
    element('div',box,t('박수','Applause')+' '+state.applause+' / '+optimal.value);
    if (n<plan.route.length) {
      element('p',root,t('달마다 초청 한 곳을 고르세요. 지역권을 바꾸면 이동권 한 장, 앞 달과 다른 종류면 박수 두 번을 추가합니다.','Pick one invitation a month. Crossing regions costs a pass. Switching event types earns two extra claps.'));
      element('p',root,t('기록이 있는 달만 초청합니다. 등록 시작일 수가 두 배가 될 때마다 기본 박수가 하나 늘어나며 최대 다섯입니다. 실제 일정과 무관한 연습입니다.','Invitations use months with records. Starting at one clap, each doubling of recorded start days adds one, up to five. Practice only, no live events.'),'df-note');
      element('h3',root,theme(plan.route[n][0].month,en)+' / '+(en?'M':'')+plan.route[n][0].month+(en?'':'월'));
      const list=element('div',root,null,'df-list');
      plan.route[n].forEach((stop,i)=>{
        const trial=travel(plan,[...choices,i]);
        const feasible=trial && itinerary(plan,[...choices,i]);
        const leg=trial?.journal.at(-1);
        const text=place(stop.name)+' / '+kind[stop.kind]+'\n'+
          t('기록 일수','Recorded days')+' '+stop.counts[stop.kind]+' / '+
          (feasible?t('이동권','Passes')+' −'+leg.fare+' / '+t('박수','Applause')+' +'+stop.applause+
            (leg.bonus?' +2':''):t('이동권 부족','Not enough passes to finish'));
        const b=control(list,text,()=>{
          choices.push(i);
          tip=false;
          render();
        });
        b.dataset.road='stop';
        b.disabled=!feasible;
        if (tip && i===available.path[n]) b.setAttribute('aria-pressed','true');
      });
      if (tip) element('p',root,t('지금부터 받을 수 있는 최종 박수','Best final applause from here')+' / '+available.value);
      const nav=element('div',root,null,'df-row');
      control(nav,t('경로 힌트','Route hint'),()=>{
        tip=!tip;
        render();
      }).dataset.road='hint';
      if (n+1<plan.route.length) {
        const details=element('details',root);
        element('summary',details,t('다음 달부터 초청장 미리 보기','Preview upcoming invitations'));
        for (const set of plan.route.slice(n+1)) {
          element('h4',details,theme(set[0].month,en));
          for (const stop of set) element('div',details,place(stop.name)+' / '+kind[stop.kind]+' / +'+stop.applause);
        }
      }
    } else {
      element('h3',root,state.applause===optimal.value?t('최다 박수 달성','Maximum applause'):t('순회 완료','Tour complete'));
      element('p',root,t('초청지를 누르면 해당 지역과 달로 새 축제를 기획할 수 있습니다.','Choose a stop to start planning a festival for its district and month.'));
    }
    const row=element('div',root,null,'df-row');
    control(row,t('한 달 뒤로','Undo month'),()=>{
      choices.pop();
      tip=false;
      render();
    }).disabled=!n;
    control(row,t('처음부터 순회','Restart tour'),()=>{
      choices.length=0;
      tip=false;
      render();
    });
    control(row,t('기획실로','Return to studio'),leave).dataset.road='exit';
    if (n) {
      const list=element('div',root,null,'df-list');
      for (const {stop,applause} of state.journal) {
        const text=title(stop)+' / '+kind[stop.kind]+' / '+applause;
        if (n===plan.route.length) control(list,text,()=>select(stop)).dataset.road='choose';
        else element('div',list,text);
      }
    }
    root.closest('dialog').scrollTop=0;
    root.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
  }
  render();
}
