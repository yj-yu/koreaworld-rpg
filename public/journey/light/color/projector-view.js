import { channels, channelNames, primary } from './spectra.js';
import { codes, expose, pose, shift } from './projector.js';
import { box, button, channelKey, drawing, el, labelled, rect, selected, text } from './ui.js';

export const palette = ['#101932','#ff504f','#49ea8a','#ffdf59','#3664fc','#f777ff','#56e6ff','#fffef7'];
export const foreground = ['#c9d2eb','#0b1427','#0b1427','#0b1427','#fff','#0b1427','#0b1427','#0b1427'];
export const directions = [
  [['왼쪽으로 회전','Turn left'], ['오른쪽으로 회전','Turn right']],
  [['왼쪽','Left'], ['오른쪽','Right']],
  [['위로','Up'], ['아래로','Down']]
];
const axisLabels = [['회전','Turn'], ['가로','X'], ['세로','Y']];
const arrows = [['↶','↷'],['←','→'],['↑','↓']];

export function movement(t, key) {
  const id = Number(key[0]);
  return channels[Math.floor(id / 3)] + ' ' + t(directions[id % 3][Number(key[1] === '+')]);
}

export function stamp(scene, values, x, y, size, letters, match) {
  const step = size / 7;
  rect(scene,x,y,size,size,'#060c1d',step / 5);
  values.forEach((value,i) => {
    const left = x + (i%7)*step;
    const top = y + Math.floor(i/7)*step;
    const tile = rect(scene,left+step*.04,top+step*.04,step*.92,step*.92,palette[value],step*.15);
    if (match && value !== match[i]) {
      tile.setAttribute('stroke','#ffcd7e');
      tile.setAttribute('stroke-width',step*.08);
      rect(scene,left+step*.07,top+step*.07,step*.22,step*.22,'#ffcd7e',step*.03);
    }
    if (value && letters) text(scene,left+step*.5,top+step*.54,codes[value],foreground[value],step*.60);
  });
}

export function description(values) {
  const rows = [];
  for (let i=0; i<49; i+=7) rows.push(values.slice(i,i+7).map(v=>codes[v]).join(' '));
  return rows.join(' / ');
}

function screen(caption, values, goal) {
  const scene = drawing('diagram',224,224,caption+' '+description(values));
  stamp(scene,values,0,0,224,true,goal);
  return box('stack',el('b',goal?'mint':'gold',caption),scene);
}

export function plateTabs(t, stage, state, active, target) {
  const tabs = box('tabs');
  channels.forEach((name,c) => {
    const tab = selected(button('tab-' + c,''),c===active);
    const mini = drawing('mini',70,70);
    const visible = expose(stage.plates[c],pose(state,c));
    const values = Array.from({length:49},(_,i)=>visible.includes(i)?1<<c:0);
    stamp(mini,values,0,0,70,false);
    const mismatch = target?.filter((value,i)=>(value & (1<<c)) !== values[i]).length;
    const info = target ? mismatch ? '× ' + mismatch : '✓' : String(stage.plates[c].length);
    tab.append(mini,box('mid',channelKey(c),el('span','',info)));
    const units = target ? t(['다른 칸','Different cells']) : t(['빛나는 칸','Lit cells']);
    tabs.append(labelled(tab,name+' '+units+' '+(mismatch ?? info)));
  });
  return tabs;
}

export function rails(t, stage, state, active, hint) {
  const knobs = box('stack');
  axisLabels.forEach((caption,axis) => {
    const i = active * 3 + axis;
    const fixed = stage.fixed.includes(i);
    const partners = stage.links[i].map(other => channels[Math.floor(other/3)]).join('+');
    function knob(side) {
      const key = i + (side ? '+' : '-');
      const item = button('move-' + key, arrows[axis][side], 'knob', !shift(stage,state,key));
      if (hint === key) item.classList.add('co-highlight');
      return labelled(item, movement(t,key)+' ('+partners+')');
    }
    const value = axis ? state[i] : (state[i] * 90) + '°';
    const tag = fixed ? t(['고정','Fixed']) : partners;
    const label = box('mid', el('small', 'quiet', tag), el('b','', t(caption)+' '+value));
    knobs.append(box('plate',knob(0),label,knob(1)));
  });
  return knobs;
}

export function legend(t) {
  return box('stack',
    box('mid',...['R','G','B'].map((name,i)=>{
      const b = el('b','',name+' '+t(channelNames[i]));
      b.style.color = primary[i];
      return b;
    })),
    box('mid',...[[3,'R+G'],[5,'R+B'],[6,'G+B'],[7,'R+G+B']].map(([id,mix])=>{
      const tag = el('span','',codes[id]+'='+mix);
      tag.style.color = palette[id];
      return tag;
    })));
}

export function projectorView({t, game, state, active, hint, solo}) {
  const {stage} = game;
  const results = game.output(state);
  const mask = solo ? 1 << active : 7;
  const actual = results.map(n=>n & mask);
  const target = stage.goal.map(n=>n & mask);
  const correct = results.filter((n,i)=>n===stage.goal[i]).length;
  return box('duet',
    box('panel',box('caption',el('b','',t(['전체 일치','Full match'])+' '+correct+' / 49'),
      selected(button('solo',solo?t(['전체 보기','Show all']):t(['한 색만 보기','Isolate slide'])),solo)),
      box('pair',screen(t(['현재','Now']),actual,target),screen(t(['목표','Goal']),target)),
      el('span','quiet',t(['다른 칸에는 금색 테두리가 생겨요. 세 색을 모두 맞추세요.',
        'Gold outlines mark differences. Match all three colours.'])),legend(t)),
    box('panel',el('b','',t(['슬라이드 선택','Choose a slide'])),
      plateTabs(t,stage,state,active,stage.goal),
      el('span','quiet',t(['× 옆은 색마다 다른 칸 수예요. 화살표로 한 칸씩 움직이세요.',
        'The × counts differences for each colour. Use arrows to move one step.'])),
      rails(t,stage,state,active,hint),
      el('span','quiet',t(['회전은 90도씩, 이동은 중심에서 두 칸까지 돼요. +로 묶인 색은 함께 움직여요.',
        'Turn by 90° or move up to two cells from centre. Colours joined by + move together.']))));
}
