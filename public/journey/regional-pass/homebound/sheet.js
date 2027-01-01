import {clock,routes,departures} from './routes.js';
import {encounter} from './events.js';
import {members,result} from './family.js';
import {begin,choose,options,best,remember} from './trip.js';

export function familyTrip({t,en,action,note,body,reset,home,signal,d,book}) {
  const name = pair=>pair[Number(en)];
  const labels = {driver:t('운전자','Driver'),child:t('아이','Child'),gran:t('할머니','Gran')};
  const summary = mood=>members.map(key=>labels[key]+' '+mood[key]).join(' / ');
  const min = n=>n+t('분',' min');
  let turn = 0;
  function draw(text) {
    reset();
    ++turn;
    const title = note(text);
    title.tabIndex = -1;
    title.setAttribute('role','heading');
    title.setAttribute('aria-level','2');
    title.style.color = '#fff';
    title.focus({preventScroll:true});
  }
  function button(label,fn,highlight) {
    const token = turn;
    const b = action(label,()=>{
      if (turn===token && d.open && body.contains(b) && !signal.aborted) fn();
    },highlight);
  }
  function menu() {
    draw(t('귀성길 / 가족 여행 연습','Home for the holiday'));
    note(t('서울에서 고향까지 여섯 구간을 달려요. 가장 지친 가족의 기분이 60점, 평균이 30점, 약속 시간이 10점이에요.',
      'Drive six legs from Seoul. The lowest mood counts for 60 points, the average for 30 and punctuality for 10.'));
    note(t('거리와 정체 시간은 놀이용 추정치예요. 실제 여행과 별개이고 최고 기록은 수첩을 닫을 때까지 남아요.',
      'Travel and traffic are estimates for play. Your current journey is separate. Best runs last until you close the notebook.'));
    for (const route of routes) {
      const old = best(route,book);
      const score = old ? ' / '+t('최고 ','Best ')+result(old).score : '';
      button(name(route.goal)+' / '+clock(route.meet)+score,()=>plan(route));
    }
    button(t('‹ 여행 목록','‹ Journeys'),home);
  }
  function plan(route) {
    draw(route.stages.map(name).concat(name(route.goal)).join(' › '));
    note(t('약속 시간 ','Meet at ')+clock(route.meet));
    note(t('이르면 잠이 모자라고 늦으면 아침 정체에 걸려요. 도시락은 한 개예요.',
      'Leave early and lose sleep, or risk the morning rush. You have one packed lunch.'));
    for (const start of departures) {
      const state = begin(route,start);
      button(clock(start)+' / '+summary(state.mood),()=>show(state));
    }
    const old = best(route,book);
    if (old) button(t('최고 기록 살펴보기','Review best drive'),()=>log(old,()=>plan(route)));
    button(t('다른 고향','Change destination'),menu);
  }
  function show(state) {
    const {route,index,time,mood,phase} = state;
    if (phase==='finish') return finish(state);
    const place = name(route.stages[index]);
    const target = name(route.stages[index+1] || route.goal);
    draw(clock(time)+' / '+place+' › '+target+' ('+(index+1)+'/6)');
    note(summary(mood));
    if (phase==='drive') {
      note(t('쉰 뒤 운전한 시간 ','Driving since rest ')+min(state.stretch));
      note(t('90분을 넘기면 더 피곤해져요. 국도는 구불구불하고 정체가 길면 아이가 힘들어해요.',
        'Fatigue rises after 90 minutes. Bends on local roads and queues both upset your child.'));
    } else note(name(encounter(state).prompt));
    options(state).forEach((choice,i)=>{
      const delay = choice.delay ? t(' (정체 포함 ',' (incl. queue ')+min(choice.delay)+')' : '';
      const rest = choice.rest ? t(' / 휴식',' / Rest') : '';
      button(name(choice.label)+' +'+min(choice.minutes)+delay+rest,()=>show(choose(state,i)));
    });
    button(t('이번 운전 그만두기','Abandon this drive'),()=>{
      draw(t('이번 운전을 그만둘까요?','Leave this drive?'));
      button(t('계속 운전하기','Keep driving'),()=>show(state),true);
      button(t('출발지로','Back to Seoul'),menu);
    });
  }
  function finish(state) {
    const prior = best(state.route,book);
    const next = remember(state,book);
    const improved = next!==book;
    if (improved) Object.assign(book,next);
    const {score,care,punctuality,minutesLate,minimum} = result(state);
    draw(name(state.route.goal)+' / '+clock(state.time)+' / '+score+'/100');
    note(summary(state.mood));
    note(t('가족 기분 ','Comfort ')+care+'/90 / '+t('약속 시간 ','Punctuality ')+punctuality+'/10');
    const who = members.filter(key=>state.mood[key]===minimum).map(key=>labels[key]).join(', ');
    if (minimum>=80) note(t('모두 웃으며 도착했어요!','Everyone arrives smiling!'));
    else note(t('다음엔 조금 더 챙겨 주세요. ','Next time, look out for ')+who);
    if (minutesLate) note(t('약속보다 늦은 시간 ','Late by ')+min(minutesLate));
    if (improved) note(t('새 최고 기록!','New best!'));
    if (prior) note(t('이전 최고 ','Previous best ')+result(prior).score+' / '+clock(prior.time));
    button(t('운전 일지','Trip journal'),()=>log(state,()=>plan(state.route)));
    button(t('다시 출발','Drive again'),()=>plan(state.route),true);
    button(t('다른 고향','Change destination'),menu);
  }
  function log(state,back) {
    draw(name(state.route.goal)+' / '+clock(state.start)+' › '+clock(state.time));
    button(t('‹ 출발 시간 선택','‹ Departures'),back);
    for (const entry of state.journal) {
      const to = state.route.stages[entry.from+1] || state.route.goal;
      const stop = entry.moving ? name(to)+' / ' : '';
      note(clock(entry.time)+' / '+stop+name(entry.label));
      note(summary(entry.mood));
    }
    button(t('다른 고향','Change destination'),menu);
  }
  menu();
}
