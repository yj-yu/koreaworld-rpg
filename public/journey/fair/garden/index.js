import {randomSource,seedPlan,plantCost} from './seedlings.js';
import {canal} from './channels.js';
import {produce,travel} from './picking.js';
import {parcels,delivery} from './baskets.js';
import {add,layout,cropTitle} from './screen.js';
import {beds} from './planting.js';
import {water} from './irrigation.js';
import {harvest} from './harvest.js';
import {baskets} from './shares.js';

const views=[beds,water,harvest,baskets];
const keys=['beds','water','harvest','baskets','report'];

export function mount({root,seed,level,region,month,en,t,signal,done}) {
  if (signal.aborted) return;
  const name=pair=>pair[en?1:0];
  const random=salt=>randomSource(seed^salt,region,month);
  const garden=seedPlan(random(583),level,month);
  const titles=[
    t('모종 나누기','Plant the beds'),
    t('샘물 잇기','Connect the spring'),
    t('손수레 수확','Harvest by cart'),
    t('이웃 꾸러미','Neighbour baskets'),
    t('텃밭 일지','Garden log')
  ];
  const records=[[]];
  const leaves=[];
  let step=0, selection=0, version=0, finished=false;
  let board,game,packing;

  function commit(bonus) {
    leaves[step]=bonus;
    const places=records[0].at(-1);
    if (step===0) {
      board=canal(random(194),level,places);
    } else if (step===1) {
      game=produce(level,places,board,records[1].at(-1) || board.initial);
    } else if (step===2) {
      packing=parcels(random(572),game.plots,records[2]);
    }
    records[++step]=[];
    draw(false,'heading');
  }

  function report(ui) {
    const earned=leaves.filter(Boolean).length;
    const stars=1+Number(earned>=2)+Number(earned===4);
    const count=travel(game,records[2]);
    const packed=delivery(packing,records[3]);
    const placed=plantCost(garden,records[0].at(-1));
    const summary=t('공동 텃밭','Community garden')+' / '+t('잎','Leaves')+' '+earned+'/4 / '+
      t('이웃 꾸러미','Neighbour baskets')+' 3';
    const ticket=add(ui.box,'div','','fg-paper');
    add(ticket,'strong','★'.repeat(stars)+'☆'.repeat(3-stars)+' / '+summary);
    add(ticket,'p',garden.crops.map((_,i)=>cropTitle(ui,i)).join(', '));
    const lines=[
      [t('퇴비 사용','Compost used'),placed,garden.best],
      [t('돌린 횟수','Turns made'),records[1].length,board.best],
      [t('걸음 수','Steps'),count.steps,game.best.steps],
      [t('합포장 횟수','Transfers'),packed.cost,packing.best]
    ];
    for (const [i,[label,value,target]] of lines.entries()) {
      const row=add(ticket,'div','','fg-entry');
      add(row,'span',(leaves[i]?'✓ ':'')+label);
      add(row,'strong',value+' / '+target);
    }
    add(ui.box,'p',t('완주하면 별 하나, 잎 두 장이면 별 둘, 네 장이면 별 셋입니다.',
      'One star for finishing, two for two leaves, three for all four.'),'fg-caption');
    ui.press(ui.box,'finish',t('텃밭 기록 남기기','Save garden result'),()=>{
      finished=true;
      done({summary,stars});
    },'fg-primary');
  }

  function draw(show=false,focusKey='') {
    if (signal.aborted || finished) return;
    const stamp=++version;
    const {box,heading}=layout(root,keys[step],titles[step],step);
    const steps=records[step];
    const actions=new Map();
    const press=(parent,key,label,run,style='')=>{
      const b=add(parent,'button',label,'fg-action '+style);
      b.type='button';
      b.dataset.fg=key;
      b.addEventListener('click',()=>{
        if (stamp!==version || signal.aborted || finished || b.disabled || !root.contains(b)) return;
        run();
      });
      actions.set(key,b);
      return b;
    };
    const ui={
      box,press,t,name,steps,show,garden,canal:board,game,parcels:packing,
      selection,commit,
      explain:()=>draw(true),
      select:i=>{ selection=i; draw(false,'seed-'+i); },
      move:value=>{
        const active=[...actions].find(([,button])=>button===document.activeElement);
        steps.push(value);
        draw(false,active?.[0] || 'undo');
      },
      undo:()=>{ steps.pop(); draw(false,'hint'); },
    };
    const tip=step<4 ? views[step](ui) : report(ui);
    const nav=add(box,'div','','fg-row');
    if (step) press(nav,'back',t('이전 단계로','Previous stage'),()=>{
      step--;
      records.pop();
      leaves.pop();
      draw(false,'heading');
    });
    if (steps.length) press(nav,'reset',t('이 단계 다시 풀기','Reset this puzzle'),()=>{
      const check=add(box,'div','','fg-info');
      add(check,'p',t('이번 단계의 수를 모두 취소할까요?', 'Clear the moves in this stage?'));
      const pair=add(check,'div','','fg-row');
      press(pair,'yes',t('다시 풀기','Reset'),()=>{
        records[step]=[];
        selection=0;
        draw(false,'heading');
      });
      press(pair,'no',t('계속하기','Continue'),()=>draw(false,'reset')).focus();
      actions.get('reset').disabled=true;
    });
    if (show && tip) {
      const target=actions.get(tip.key);
      target.dataset.fgSuggest='yes';
      target.focus();
    } else if (focusKey==='heading') heading.focus();
    else if (focusKey) {
      const target=actions.get(focusKey);
      const fallback=actions.get('hint') || actions.get('undo');
      (actions.get('next') || (target && !target.disabled ? target : fallback))?.focus();
    }
  }
  draw();
}
