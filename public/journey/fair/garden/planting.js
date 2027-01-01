import {plantHint,position,reviewBeds} from './seedlings.js';
import {add,controls,grid,footing,cropTitle} from './screen.js';

export function beds(ui) {
  const {garden,steps,box,press,t}=ui;
  const current=steps.at(-1) || garden.fixed;
  const {total,ready,stock,conflicts}=reviewBeds(garden,current);
  const recommendation=plantHint(garden,current);
  const active=ui.selection;
  let suggestion;
  if (recommendation) {
    const {plot,crop}=recommendation;
    const erase=crop===-1;
    const switchSeed=!erase && active!==crop;
    const text=erase
      ? t('먼저 이 모종을 거두세요.', 'Lift this seedling first.')
      : switchSeed ? t('이 작물을 먼저 고르세요.', 'Select this crop first.')
      : t('이 자리에 심어 보세요.', 'Plant in this bed.');
    suggestion={
      key:switchSeed ? 'seed-'+crop : 'plot-'+plot,
      text:text+' / '+(switchSeed ? cropTitle(ui,crop) : position(plot))
    };
  }
  add(box,'p',t('작물마다 세 포기씩 심으세요. 같은 작물이 위아래나 좌우로 붙지 않게 합니다.',
    'Plant three of each crop. Keep matching crops apart horizontally and vertically.'));
  const tally=add(box,'div','','fg-info');
  add(tally,'strong',t('퇴비 사용','Compost used')+' '+total+' / '+garden.limit,total>garden.limit?'fg-bad':'');
  add(tally,'p',t('잎 목표, 최소 퇴비','Leaf goal, least compost')+' '+garden.best,'fg-target');
  if (conflicts.size) add(tally,'p',t('같은 작물이 맞닿은 자리','Matching neighbours')+' / '+
    [...conflicts].map(i=>position(i)).join(', '),'fg-bad');

  controls({...ui,hint:suggestion});
  const seeds=grid(box,3);
  garden.crops.forEach((crop,i)=>{
    const selected=active===i;
    const button=press(seeds,'seed-'+i,'',()=>ui.select(i));
    button.setAttribute('aria-pressed',String(selected));
    add(button,'strong',cropTitle(ui,i)).style.color=crop.colour;
    add(button,'small',t('남음','Left')+' '+stock[i]);
  });
  add(box,'p',t('빈칸 숫자는 지금 고른 작물에 드는 퇴비입니다. 심은 칸을 누르면 거두고 고정 칸은 그대로 둡니다.',
    'Empty beds show the compost needed for this crop. Tap a planted bed to lift it. Fixed beds stay in place.'),'fg-caption');
  const board=grid(box,3);
  current.forEach((crop,i)=>{
    const occupied=crop>=0;
    const fixed=garden.fixed[i]>=0;
    const locked=fixed || (!occupied && stock[active]===0);
    const action=press(board,'plot-'+i,'',()=>{
      const changed=current.slice();
      changed[i]=occupied ? -1 : active;
      ui.move(changed);
    },'fg-plot'+(occupied?' fg-growing':'')+(conflicts.has(i)?' fg-conflict':''));
    action.disabled=locked;
    add(action,'small',position(i));
    if (occupied) {
      add(action,'strong',garden.crops[crop].mark,'fg-mark').style.color=garden.crops[crop].colour;
      add(action,'small',fixed ? t('고정 모종','Fixed') : '−'+garden.cost[i][crop]);
    } else {
      add(action,'strong','+'+garden.cost[i][active]);
      add(action,'small',t('심기','Plant'));
    }
  });
  footing(ui,ready,total===garden.best,t('물길 만들기','Build irrigation'));
  add(box,'p',t('계절과 작물별 성장 조건, 비용은 축제 놀이용 설정입니다.',
    'Seasonal crops, growing conditions and costs are festival game rules.'),'fg-caption');
  return suggestion;
}
