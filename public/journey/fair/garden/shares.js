import {basketHint,delivery} from './baskets.js';
import {position} from './seedlings.js';
import {add,controls,footing,cropTitle} from './screen.js';

export function baskets(ui) {
  const {box,steps,t,press,parcels,name}=ui;
  const current=delivery(parcels,steps);
  const next=basketHint(parcels,steps);
  let hint;
  if (next==='undo') {
    hint={key:'undo',text:t('다른 이웃의 몫도 맞추려면 직전 배분을 취소하세요.',
      'Undo a delivery to make room for everyone with the fewest transfers.')};
  } else if (next!==undefined) {
    hint={key:'give-'+next,text:t('이번 묶음은 이쪽에 담아 보세요.',
      'Place this bundle here next.')+' / '+name(parcels.recipients[next].name)};
  }
  add(box,'p',t('이웃마다 정확히 세 묶음을 담으세요. 원하는 작물을 포함하고 무게를 맞춥니다.',
    'Give each neighbour exactly three bundles with the requested crop and total weight.'));
  const tally=add(box,'div','','fg-info');
  add(tally,'strong',t('묶음 배분','Bundles packed')+' '+steps.length+'/9');
  add(tally,'p',t('합포장 횟수','Transfers')+' '+current.cost+' / '+
    t('잎 목표, 최소 합포장','Leaf goal, fewest transfers')+' '+parcels.best,'fg-target');
  add(tally,'p',t('한 꾸러미 안에 서로 다른 수레 회차가 추가될 때마다 합포장 한 번으로 셉니다.',
    'Each additional cart trip represented in a basket costs one transfer.'),'fg-caption');
  controls({...ui,hint});
  const item=parcels.items[steps.length];
  const format=o=>ui.garden.crops[o.crop].mark+o.weight+' / T'+o.trip;
  if (item) {
    const ticket=add(box,'div','','fg-paper');
    add(ticket,'strong',position(item.plot)+' / '+cropTitle(ui,item.crop));
    add(ticket,'p',t('묶음 무게','Bundle weight')+' '+item.weight+' / '+t('수레 회차','Cart trip')+' T'+item.trip);
    const waiting=parcels.items.slice(steps.length+1);
    if (waiting.length) add(ticket,'p',waiting.map(format).join(', '));
  }
  current.boxes.forEach((basket,i)=>{
    const who=parcels.recipients[i];
    const btn=press(box,'give-'+i,'',()=>ui.move(i),'fg-box');
    btn.disabled=!item || basket.full;
    add(btn,'strong',name(who.name)+' / '+basket.contents.length+'/3');
    add(btn,'span',(basket.included?'✓ ':'')+cropTitle(ui,who.favourite)+' / '+
      t('짐 무게','Load')+' '+basket.weight+'/'+who.weight,
      'fg-detail '+(basket.ok?'fg-yes':basket.full || basket.weight>who.weight?'fg-bad':''));
    if (basket.contents.length) add(btn,'span',basket.contents.map(format).join(', '),'fg-detail');
  });
  if (!item && !current.complete) add(box,'p',t('빨간 꾸러미의 무게나 작물을 확인하고 다시 나눠요.',
      'Check the crop and weight of the highlighted baskets, then undo a move.'),'fg-bad');
  footing(ui,current.complete,current.cost===parcels.best,t('텃밭 일지 쓰기','Write in the garden log'));
  return hint;
}
