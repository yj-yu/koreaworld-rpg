import { element, select, tr } from '../directory-controls.js';
import { channels, gradeShipment, mainOrder, suggestion, lot } from './packing.js';
import { date } from './years.js';

export function basketLine(premium,all) {
  return tr('전체 과일') + ' ' + all + ' / ' + tr('고운 과일') + ' ' + premium;
}

function choice(parent,label,list) {
  element('small',parent,label);
  const field = select(parent,list);
  field.setAttribute('aria-label',label);
  field.className = 'md-search md-switch';
  return field;
}

function orderLine(parent,order,batch) {
  const line = channels.map((channel,i)=>tr(channel.name)+' '+batch.demand[i]);
  element('p',parent,line.join(' / '));
  element('small',parent,tr('먼저 채울 주문') + ' / ' + tr(channels[mainOrder[order]].name));
}

export function chooseDay({ game, panel, action, commit, live }) {
  const { plan,state,equipment,orchard } = game;
  const market = choice(panel,tr('출하할 장날'),plan.dates.map(n=>[n,date(n)]));
  const picking = choice(panel,tr('과일 따는 날'),[[plan.from,date(plan.from)]]);
  const summary = element('article',panel);
  summary.setAttribute('aria-live','polite');
  const bar = element('div',panel,null,'md-actions');
  action(bar,'포장대로 이동',()=>commit(['pick',Number(market.value),Number(picking.value)]));
  const help = element('details',panel);
  element('summary',help,tr('따는 날 고르는 법'));
  element('p',help,tr('첫날부터 엿새 동안은 덜 익은 과일이 있어요. 열하루가 지나면 떨어지는 과일이 생겨요.'));
  element('p',help,tr('보관 기한을 넘기면 하루에 하나씩 잃어요. 완충 포장재가 없으면 운송 중 하나가 보통 등급으로 내려가요.'));
  function redraw() {
    if (!live(summary)) return;
    const value = lot(orchard,plan,state,equipment,Number(market.value),Number(picking.value));
    if (!value) return;
    summary.replaceChildren();
    element('strong',summary,basketLine(value.premium,value.stock));
    element('div',summary,tr('보관 일수와 기한') + ' ' + value.age + '/' + value.holding);
    const changes = [
      ['일찍 딴 과일',value.early],
      ['늦게 딴 과일',value.late],
      ['보관 기한 초과',value.stored],
      ['운송 중 등급 하락',value.transit],
    ];
    for (const [name,n] of changes) if (n) element('small',summary,tr(name) + ' -' + n);
    orderLine(summary,plan.order,value);
  }
  function update() {
    if (!live(market)) return;
    const chosen = Number(market.value);
    picking.replaceChildren();
    for (let i=plan.from;i<=chosen;i++) element('option',picking,date(i)).value=String(i);
    picking.value = String(chosen);
    redraw();
  }
  market.onchange = update;
  picking.onchange = redraw;
  update();
}

export function pack({ game,panel,action,commit,live }) {
  const { batch,plan } = game;
  element('strong',panel,basketLine(batch.premium,batch.stock));
  orderLine(panel,plan.order,batch);
  element('small',panel,tr('선물은 고운 과일만 써요. 나머지 두 주문은 어느 등급이든 받아요.'));
  element('small',panel,tr('첫 주문은 전부 채우고 전체 주문에서 두 개까지만 모자라야 해요.'));
  const fields = channels.map(({ name,value },i)=>{
    const count = i === 0 ? Math.min(batch.premium,batch.demand[i]) : batch.demand[i];
    const label = tr(name) + ' / ' + tr('개당 점수') + ' ' + value;
    const options = Array.from({length:count+1},(_,n)=>[n,n+' / '+batch.demand[i]]);
    return choice(panel,label,options);
  });
  const output = element('output',element('p',panel));
  output.setAttribute('aria-live','polite');
  const bar = element('div',panel,null,'md-actions');
  const amounts = () => fields.map(f=>Number(f.value));
  const send = action(bar,'이대로 출하',()=>commit(['pack',...amounts()]));
  action(bar,'배분 제안',()=>{
    const split = suggestion(plan.order,batch);
    fields.forEach((f,i)=>f.value=String(split.amounts[i]));
    update();
  });
  function update() {
    if (!live(output)) return;
    const result = gradeShipment(plan.order,batch,amounts());
    send.disabled = !result;
    if (!result) {
      output.textContent = tr('과일보다 많이 담았어요.');
      return;
    }
    const note = !result.contract ? '첫 주문 미달' :
      result.met ? '출하 목표 달성' : '전체 수량 미달';
    output.textContent = [
      tr(note),
      tr('담은 수량') + ' ' + result.filled + '/' + result.threshold,
      tr('출하 점수') + ' ' + result.points,
    ].join(' / ');
  }
  for (const f of fields) f.onchange = update;
  element('small',panel,tr('주문 하나를 모두 채울 때마다 2점을 더 받아요.'));
  update();
}
