import {gate,pickHint,travel,walk} from './picking.js';
import {position} from './seedlings.js';
import {add,controls,footing,grid,keyStrip} from './screen.js';

export function harvest(ui) {
  const {box,steps,t,press,game}=ui;
  const state=travel(game,steps);
  const next=pickHint(game,steps);
  const name=i=>i===gate?t('창고','Storehouse'):position(i);
  let hint;
  if (next==='undo') {
    hint={key:'undo',text:t('가장 짧은 길을 찾으려면 직전 이동을 취소하세요.',
      'Undo your last leg to reach a shortest route.')};
  } else if (next!==undefined) {
    hint={key:'visit-'+next,text:t('이쪽으로 가면 걸음을 아낄 수 있어요.',
      'Save steps by going here next.')+' / '+name(next)};
  }

  add(box,'p',t('아홉 밭을 모두 돌고 창고로 돌아오세요. 창고에 들를 때마다 수레를 비웁니다. 대각선 이동은 없어요.',
    'Pick all nine plots, then return to the storehouse. Unload on every return. No diagonal shortcuts.'));
  const info=add(box,'div','','fg-info');
  add(info,'strong',name(state.at)+' / '+t('짐 무게','Load')+' '+state.weight+'/'+game.capacity);
  add(info,'p',t('걸음 수','Steps')+' '+state.steps+'/'+game.limit+' / '+
    t('잎 목표, 최단 거리','Leaf goal, shortest route')+' '+game.best.steps,'fg-target');
  if (state.steps>game.limit) add(info,'p',t('걸음 수를 초과했어요. 이전 이동을 취소해 주세요.',
    'Out of steps. Undo an earlier leg.'),'fg-bad');
  const canPick=game.plots.some(p=>!state.picked.has(p.plot) && state.weight+p.weight<=game.capacity);
  if (!canPick && state.at!==gate) add(info,'p',t('이제 창고로 돌아가 수레를 비우세요.',
    'Return to the storehouse to unload.'),'fg-yes');
  controls({...ui,hint});
  keyStrip(ui);
  const beds=grid(box,3);
  for (const {plot,crop,weight} of game.plots) {
    const picked=state.picked.has(plot);
    const heavy=state.weight+weight>game.capacity;
    const same=plot===state.at;
    const button=press(beds,'visit-'+plot,'',()=>ui.move(plot),
      'fg-plot'+(same?' fg-growing':''));
    button.disabled=picked || heavy || state.steps>game.limit;
    add(button,'small',position(plot));
    add(button,'strong',ui.garden.crops[crop].mark+' '+weight).style.color=ui.garden.crops[crop].colour;
    const text=same ? t('현재 위치','Here') : picked ? t('수확 완료','Picked') :
      heavy ? t('무게 초과','Too heavy') : '+'+walk(state.at,plot);
    add(button,'small',text);
  }
  const goBack=press(box,'visit-'+gate,t('창고에서 내리기','Unload at storehouse')+' / B3 ↓ +'+walk(state.at,gate),()=>ui.move(gate));
  goBack.disabled=state.at===gate || state.steps>game.limit;
  add(box,'p',t('작물 기호 옆 숫자는 무게, 더하기는 그곳까지의 걸음 수입니다.',
    'Numbers next to crops show weight. A plus sign shows the distance.'),'fg-caption');
  if (steps.length) add(box,'p',[gate,...steps].map(name).join(' → '),'fg-route');
  footing(ui,state.ready,state.steps===game.best.steps,t('이웃 꾸러미 준비','Prepare the baskets'));
  return hint;
}
