import { fieldChart, letter } from './field-chart.js';
import { replayContact } from './field-contact.js';
import { airtime, cupCode, cupDebrief } from './field-cup.js';

export function cupReview(env,round) {
  const { add,tr,root,button,title,cardText,tuning,beats } = env;
  const { schedule,run,ghost } = round;
  const { result } = run.view();
  const report = round.report ??= cupDebrief(schedule,result);
  const { optimal,callLoss,tuningLoss } = report;
  const panel = add(root,'article');
  add(panel,'strong',result.cost === optimal.cost ? tr('최소 비용 달성','Minimum airtime achieved') :
    tr('다섯 판 완주','Five rolls complete'),'ok').dataset.key = 'cupDone';
  add(panel,'p',tr('우리 팀 ','Your team ')+beats(result.cost)+' / '+tr('이론 최저 ','Minimum ')+beats(optimal.cost));
  add(panel,'p',tr('채널을 그대로 두고 단서 선택으로 아낄 수 있는 양 ','Savings by changing calls on the same channels ')+
    beats(callLoss)+tr(' / 채널 배치를 바꿔 추가로 아낄 수 있는 양 ',' / Further savings by moving presets ')+beats(tuningLoss));
  if (ghost) {
    const delta = result.cost-ghost.cost;
    const verdict = delta === 0 ? result.calls === ghost.calls ? tr('무승부','Draw') :
      result.calls < ghost.calls ? tr('전송 횟수로 승리','Won on fewer calls') : tr('전송 횟수로 패배','Lost on calls') :
      delta < 0 ? tr('승리','Win') : tr('패배','Loss');
    add(panel,'strong',verdict+' / '+tr('상대 ','Rival ')+beats(ghost.cost)+' / '+ghost.calls+
      tr('회',' calls')).dataset.key = 'cupVerdict';
  }
  const nav = add(root,'nav');
  for (const [i,film] of schedule.films.entries()) {
    const own = result.steps[i], best = optimal.steps[i];
    const text = (i+1)+'. '+title(film)+' / '+beats(own.cost)+ ' → '+beats(best.cost);
    button(nav,'cupStage'+i,text,() => {
      round.review = i;
      round.tick = 0;
    }).setAttribute('aria-pressed',String(i === round.review));
  }

  const i = round.review, film = schedule.films[i], own = result.steps[i];
  const lanes = [
    [tr('우리 팀','Your team'),own],
    [tr('같은 채널 최저','Best on your channel'),{ ...report.same[i],mode:own.mode }],
    [tr('대회 전체 최저 조합','Whole-cup plan'),optimal.steps[i]],
  ];
  if (ghost) lanes.push([tr('상대','Rival'),ghost.steps[i]]);
  const limit = Math.max(...lanes.map(([,step]) => step.calls));
  const play = add(root,'nav');
  button(play,'cupPrev',tr('이전 전송','Previous call'),() => { round.tick--; },!round.tick);
  add(play,'strong',round.tick+' / '+limit).dataset.key = 'cupTick';
  button(play,'cupForward',tr('다음 전송','Next call'),() => { round.tick++; },round.tick >= limit);
  button(play,'cupLast',tr('끝까지','Show all'),() => { round.tick = limit; },round.tick >= limit);
  const chart = add(root,'article');
  add(chart,'strong',title(film)+' / '+own.answer.map(letter).join(' → '));
  fieldChart(chart,tr,film.course,{ draft:own.answer,visits:own.answer.length,route:true });
  for (const [label,step] of lanes) {
    const lane = add(root,'article');
    add(lane,'strong',label+' / '+tuning[step.mode]);
    const state = replayContact(film,step.ids.slice(0,round.tick));
    let sum = 0;
    for (const { id,before,after } of state.history) {
      const card = film.cards[id], value = airtime(card,step.mode);
      sum += value;
      add(lane,'div',cardText(card)+' / '+beats(value)+' / '+before+' → '+after);
    }
    add(lane,'small',tr('누적 ','Used ')+beats(sum)+' / '+tr('남은 후보 ','Candidates ')+state.pool.length);
  }
  const label = tr('다른 팀에 보낼 대회 기록','Challenge code for another team');
  add(root,'p',label);
  const out = add(root,'textarea');
  out.setAttribute('aria-label',label);
  out.dataset.key = 'cupCode';
  out.readOnly = true;
  out.style.width = '100%';
  out.value = cupCode(schedule,result.steps);
  out.onfocus = () => out.select();
  add(root,'small',tr('코드에는 다섯 판의 공개 단서와 정답 경로가 담깁니다. 다른 팀은 완주 후에만 경로를 비교합니다.',
    'The code includes all five public call lists and routes. The game reveals rival routes after the finish.'));
}
