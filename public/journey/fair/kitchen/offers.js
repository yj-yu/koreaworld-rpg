import {courses,stations} from './pantry.js';
import {bill,meets,menuAdvice} from './menu.js';
import {el,tally} from './view.js';

export function offerBoard(ui,plan,chosen) {
  const {shell,t,name,press,tip,action,advance}=ui;
  const selected=chosen.filter(Boolean);
  const {cost,prep,local,tools}=bill(selected);
  const ready=meets(plan,chosen);
  const advice=menuAdvice(plan,chosen);
  const season=name([
    ['봄 특선','Spring special'], ['여름 특선','Summer special'],
    ['가을 특선','Autumn special'], ['겨울 특선','Winter special']
  ][plan.season]);

  el(shell,'p',t('줄마다 한 가지씩 골라 예산과 손질 시간을 지키세요. 제철 요리와 쓰는 조리대 종류도 셉니다.',
    'Pick one per row within budget and prep time. Count seasonal dishes and distinct stations too.'));
  const box=el(shell,'div','','fk-note');
  tally(box,t,[
    [t('재료비', 'Food cost'),cost,plan.budget],
    [t('손질', 'Prep'),prep,plan.time],
    [season,local,plan.fresh,true],
    [t('조리대 종류', 'Station types'),tools,plan.variety,true],
  ]);
  el(box,'p',t('알뜰 목표', 'Thrift target')+' / '+plan.minimum+' '+t('재료칩', 'Food tokens'),'fk-tally');
  if (chosen.every(Boolean) && !ready) {
    el(box,'p',t('표시가 없는 조건을 확인하고 그릇을 바꿔 보세요.',
      'Swap dishes to meet any unchecked target.'),'fk-warn');
  }
  if (advice) {
    const suggestion=advice.replacing
      ? t('이 줄을 바꿔 다른 요리의 자리를 남겨요.', 'Swap this row to leave room for other dishes.')
      : t('이 요리부터 고르면 최저 예산에 맞출 수 있어요.', 'This dish keeps the cheapest menu within reach.');
    tip('pick-'+advice.card.id, suggestion+' / '+name(advice.card.name));
  }
  for (const [row,pair] of plan.pairs.entries()) {
    const heading=el(shell,'div','','fk-row');
    el(heading,'strong',String(row+1)+' / '+name(courses[pair[0].course]));
    const line=el(shell,'div','','fk-pair');
    for (const card of pair) {
      const on=chosen[row]===card;
      const btn=press(line,'pick-'+card.id,'',()=>action({row,card:on?null:card}),'fk-card');
      btn.setAttribute('aria-pressed',String(on));
      const plate=el(btn,'i','','fk-plate');
      plate.setAttribute('aria-hidden','true');
      plate.style.setProperty('--vegetable',['#95cc80','#eeb357','#f38b63','#dc88a7'][card.season]);
      plate.style.setProperty('--sauce',['#f8e3bb','#edc690','#ab6549','#d9e59a','#9adfcf'][card.course]);
      el(btn,'strong',(on?'✓ ':'')+name(card.name));
      el(btn,'span',card.special ? season : t('기본 메뉴','Regular menu'),card.special?'fk-tally':'fk-muted');
      el(btn,'span',t('재료칩','Food tokens')+' '+card.cost+' / '+t('손질','Prep')+' '+card.prep);
      el(btn,'span',name(stations[card.station])+' '+card.heat+' '+t('턴','turns'),'fk-muted');
    }
  }
  el(shell,'p',t('시간과 재료칩은 놀이용 단위입니다. 조리대 숫자는 손질 뒤 걸리는 턴입니다.',
      'Turns and food tokens are game units. The station time starts after prep.'),'fk-muted');
  advance(ready,cost===plan.minimum,t('주문표 받기','Take orders'));
}
