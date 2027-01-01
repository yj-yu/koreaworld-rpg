import {load} from './crates.js';
import {el,trace} from './view.js';

export function packingBoard(ui,trip,optimum,decisions) {
  const {shell,t,name,press,action,route,advance}=ui;
  const state=load(trip,decisions);
  const labels=[t('왼쪽 짐칸','Left basket'),t('오른쪽 짐칸','Right basket')];
  const next=trip.goods[decisions.length];
  const describe=box=>name(box.dish.name)+' / '+box.weight;
  el(shell,'p',t('개봉하지 않은 예비 재료를 순서대로 실어 창고에 돌려줘요. 한 상자마다 한 구간 이동합니다.',
    'Return unopened spares in order. The cart travels one leg after each crate.'));
  const ledger=el(shell,'div','','fk-note');
  el(ledger,'strong',t('상자','Crates')+' '+decisions.length+'/'+trip.goods.length);
  el(ledger,'p',t('한쪽 한도','Per basket')+' '+trip.capacity+' / '+t('양쪽 차이 한도','Max gap')+' '+trip.limit);
  el(ledger,'p',t('흔들림은 구간마다 양쪽 무게 차이를 더한 값입니다.',
    'Wobble adds the weight gap on each leg.'),'fk-muted');
  el(ledger,'p',t('누적 흔들림','Wobble')+' '+state.effort+' / '+t('최소 목표','Lowest possible')+' '+optimum.best,'fk-tally');
  if (state.blocked) el(ledger,'p',t('짐칸 한도나 균형 한도를 넘었어요. 마지막 상자를 빼 주세요.',
    'Over the weight or balance limit. Unload the last crate.'),'fk-warn');
  route(optimum.paths,decisions,side=>[
    'load-'+side,t('나중에 무거운 상자를 실을 공간도 남길 수 있어요.',
      'Keep room for heavier crates later.')+' / '+labels[side]
  ]);
  if (next) {
    const ticket=el(shell,'div','','fk-ticket');
    el(ticket,'strong',t('지금 실을 상자','Load next')+' / '+describe(next));
    const rest=trip.goods.slice(decisions.length+1).map(g=>g.weight);
    if (rest.length) el(ticket,'p',t('남은 무게 순서','Weights to come')+' / '+rest.join(' → '));
  }
  const pair=el(shell,'div','','fk-pair');
  for (const side of [0,1]) {
    const weight=state.sides[side];
    const btn=press(pair,'load-'+side,'',()=>action(side),'fk-card');
    btn.disabled=!next || state.blocked;
    el(btn,'strong',labels[side]);
    const graph=el(btn,'span','','fk-timeline');
    const fill=el(graph,'i');
    fill.style.width=Math.min(100,weight*100/trip.capacity)+'%';
    fill.style.background=side===0 ? '#f4c681' : '#8be5cb';
    el(btn,'span',weight+' / '+trip.capacity);
    if (next && !state.blocked) {
      const after=load(trip,[...decisions,side]);
      const gap=after.trace.at(-1).gap;
      el(btn,'span',t('실으면','After')+' '+after.sides[side]+' / '+t('차이','Gap')+' '+gap,
        after.blocked?'fk-warn':'fk-fine');
    }
  }
  if (state.trace.length) {
    const plot=el(shell,'div','','fk-load');
    plot.setAttribute('aria-hidden','true');
    for (const leg of state.trace) {
      const bar=el(plot,'span');
      bar.style.height=Math.min(100,6+94*leg.gap/trip.limit)+'%';
      bar.style.background=leg.jam ? '#ff9885' : leg.side ? '#8be5cb' : '#f4c681';
    }
    el(shell,'p',t('구간별 차이','Gap on each leg')+' / '+state.trace.map(l=>l.gap).join(' → '),'fk-muted');
  }
  trace(shell,t('회수한 상자','Loaded crates'),state.trace.map(({side},i)=>
    labels[side]+' / '+describe(trip.goods[i])));
  advance(state.complete,state.effort===optimum.best,t('장부 마감','Close the ledger'));
}
