import {flow,waterHint,turn} from './channels.js';
import {position} from './seedlings.js';
import {add,controls,footing,grid,keyStrip} from './screen.js';

export function water(ui) {
  const {box,t,press,steps,canal}=ui;
  const {initial,width,source}=canal;
  const valves=steps.at(-1) || initial;
  const state=flow(canal,valves);
  const next=waterHint(canal,valves);
  const turns=steps.length;
  let hint;
  if (next>=0) {
    hint={key:'valve-'+next,text:t('여기를 시계 방향으로 한 번 돌려요.',
      'Turn this valve clockwise once.')+' / '+position(next,width)};
  }
  add(box,'p',t('샘에서 밭 전체로 물을 보내세요. 칸을 누르면 물길이 오른쪽으로 돌아갑니다. 빈 수로까지 모두 연결하세요.',
    'Bring water from the spring to every tile, including feeder ditches. Tap to rotate clockwise.'));
  const tally=add(box,'div','','fg-info');
  add(tally,'strong',t('샘','Spring')+' '+position(source,width)+' / '+t('물 받은 작물','Watered plants')+' '+state.fed+'/9');
  add(tally,'p',t('연결된 수로','Wet tiles')+' '+state.wet.length+'/'+valves.length+' / '+
    t('물이 새는 칸','Leaking tiles')+' '+state.leaks.size,state.leaks.size?'fg-bad':'fg-yes');
  add(tally,'p',t('돌린 횟수','Turns made')+' '+turns+' / '+t('잎 목표, 최소 회전','Leaf goal, fewest turns')+' '+canal.best,'fg-target');
  if (turns>canal.best) add(tally,'p',t('최소 회전 기록을 위해 한 수씩 취소할 수 있어요.',
    'Undo extra rotations to aim for the minimum.'),'fg-caption');
  controls({...ui,hint});
  keyStrip(ui);
  const board=grid(box,width);
  const directions=[t('위쪽','Up'),t('오른쪽','Right'),t('아래쪽','Down'),t('왼쪽','Left')];
  valves.forEach((value,i)=>{
    const wet=state.distance[i]!==-1;
    const leak=state.leaks.has(i);
    const cell=press(board,'valve-'+i,'',()=>{
      const change=valves.slice();
      change[i]=turn(value);
      ui.move(change);
    },'fg-pipe'+(wet?' fg-wet':'')+(leak?' fg-leak':''));
    const desc=[position(i,width)];
    if (i===source) desc.push(t('샘','Spring'));
    const opening=add(cell,'b');
    for (let d=0;d<4;d++) if (value & (1<<d)) {
      add(opening,'i','','fg-d'+d);
      desc.push(directions[d]);
    }
    const outlet=canal.outlets.find(o=>o.cell===i);
    const centre=outlet ? ui.garden.crops[outlet.crop].mark : '•';
    const symbol=add(opening,'em',centre);
    if (outlet) symbol.style.color=ui.garden.crops[outlet.crop].colour;
    const status=leak?'!':wet?'✓':'';
    add(cell,'small',(i===source?'◎ ':'')+position(i,width)+' '+status,leak?'fg-bad':'');
    desc.push(leak ? t('누수','Leak') : wet ? t('연결됨','Connected') : t('마른 칸','Dry'));
    cell.setAttribute('aria-label',desc.join(' / '));
    cell.disabled=value===15;
  });
  add(box,'p',t('◎ 샘, ✓ 연결, ! 누수. 물이 도달한 순서에 따라 거둘 양이 달라집니다.',
    '◎ Spring, ✓ linked, ! leak. The route from the spring affects harvest weights.'),'fg-caption');
  footing(ui,state.complete,turns===canal.best,t('수확 시작','Start picking'));
  return hint;
}
