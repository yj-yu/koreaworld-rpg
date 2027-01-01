import {button,element} from '../directory-controls.js';
import {roster,canTake,rescue} from './roster.js';

export function mount({root,seed,level,t,done,results,label,signal}) {
  const plan=roster(seed,level,results);
  const team=plan.team;
  const names=[t('나비','Nabi'),t('노을','Noel'),t('초롱','Chorong'),t('구름','Gureum'),t('별이','Byeori'),t('단비','Danbi')];
  const tasks=[t('철수 안내','Direct exits'),t('물품 회수','Collect gear'),t('등불 정리','Pack lights')];
  const place=j=>String(j.point+1)+' '+label(plan.points[j.point]);
  const when=s=>(18+Math.floor(s/2))+(s%2?':30':':00');
  const history=[];
  let assigned=plan.jobs.map(()=>-1),chosen=0,hints=0;
  let advice='',suggestion;
  function paint() {
    if (signal.aborted) return;
    root.replaceChildren();
    element('h3',root,t('마지막 교대표','The last shift'));
    element('p',root,t('행사를 마친 순서대로 세 곳이 이어집니다. 같은 시간에는 한 곳만, 연속 근무는 두 번까지입니다. 연속 근무 때는 한 칸까지만 이동할 수 있어요.','The three sites follow your event order. Work at one site per shift and at most two shifts in a row. Move at most one site between consecutive shifts.'));
    element('div',root,plan.points.map((p,i)=>(i+1)+' '+label(p)).join('  ›  '),'df-banner');
    const grid=element('div',root,null,'df-grid');
    plan.jobs.forEach((j,i)=>{
      const pick=button(grid,when(j.slot)+' / '+place(j)+'\n'+tasks[j.task]+' / '+(assigned[i]<0?'＋':names[assigned[i]]),()=>{
        chosen=i;
        advice='';
        suggestion=null;
        paint();
        root.querySelector('[data-duty="'+i+'"]').focus({preventScroll:true});
      });
      pick.dataset.duty=i;
      pick.setAttribute('aria-pressed',String(i===chosen));
    });
    const job=plan.jobs[chosen];
    element('h4',root,when(job.slot)+' / '+place(job)+' / '+tasks[job.task]);
    const info=element('div',root,advice || t('가능한 사람을 선택하세요. 회색은 자격, 휴식 또는 이동 조건이 맞지 않습니다.','Choose an available helper. Grey means skills, rest or travel prevent assignment.'),'df-note');
    info.setAttribute('role','status');
    const helpers=element('div',root,null,'df-grid');
    team.forEach((member,p)=>{
      const count=assigned.filter(v=>v===p).length;
      const caption=names[p]+'  '+count+'/'+member.limit+'\n'+member.skills.map(k=>tasks[k]).join(', ')+'\n'+t('휴식 시간','Rest at')+' '+when(member.away);
      const pick=button(helpers,caption,()=>assign(p));
      pick.disabled=assigned[chosen]===p || !canTake(plan,assigned,chosen,p);
      pick.dataset.helper=p;
    });
    const actions=element('div',root,null,'df-row');
    button(actions,t('배정 풀기','Unassign'),()=>assign(-1)).disabled=assigned[chosen]<0;
    button(actions,t('한 수 취소','Undo move'),()=>{
      ({chosen,assigned}=history.pop());
      advice='';
      suggestion=null;
      paint();
    }).disabled=!history.length;
    const full=!assigned.includes(-1);
    if (!full) {
      if (suggestion==null) {
        button(actions,t('교대 힌트','Shift hint'),()=>{
          const solved=rescue(plan,assigned);
          const conflict=assigned.findIndex((p,i)=>p!==-1 && solved[i]!==p);
          chosen=conflict>=0?conflict:assigned.indexOf(-1);
          suggestion=conflict>=0?-1:solved[chosen];
          advice=suggestion<0?t('나중 교대가 막힙니다. 선택된 배정을 풀어 보세요.','A later shift is blocked. Release the selected assignment.'):
            t('추천 봉사자','Suggested helper')+' / '+names[suggestion];
          hints++;
          paint();
          root.querySelector('[data-crew="apply"]').focus();
        }).dataset.crew='hint';
      } else button(actions,t('추천 적용','Apply suggestion'),()=>assign(suggestion)).dataset.crew='apply';
    } else {
      const stars=hints===0?3:hints<=2?2:1;
      button(actions,t('교대표 확정','Confirm shifts')+' / '+'★'.repeat(stars),()=>{
        done({stars,summary:t('모든 교대를 채웠습니다.','All shifts covered.')});
      }).dataset.crew='finish';
    }
    button(actions,t('교대표 비우기','Clear roster'),()=>{
      history.length=0;
      assigned.fill(-1);
      suggestion=null;
      chosen=0;
      advice='';
      paint();
    });
  }
  function assign(p) {
    history.push({chosen,assigned:assigned.slice()});
    if (history.length>80) history.shift();
    assigned[chosen]=p;
    chosen=Math.max(0,assigned.indexOf(-1));
    suggestion=null;
    advice='';
    paint();
    const next=root.querySelector('[data-crew="finish"]') || root.querySelector('[data-duty="'+chosen+'"]');
    next.focus();
  }
  paint();
}
