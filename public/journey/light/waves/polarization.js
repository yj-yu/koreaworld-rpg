import {
  drawing, rect, line, text, circle, stroke, blue, white, mint, gold, tag, section,
  node, headings, reading, choice
} from './ui.js';
import { radians, percent, tenths, through } from './physics.js';

export const plates='ABCD';
const palette=['#9abfff','#ff9ab2','#83f0dc','#ffcd7e'];

export function dial(scene,x,y,angle,radius,colour,light=1) {
  const turn=radians(angle*15);
  circle(scene,x,y,radius+4,'#28425b');
  circle(scene,x,y,radius,'#051023');
  circle(scene,x,y,radius,colour).setAttribute('opacity',light*.42);
  const ticks=[];
  for(let i=0;i<12;i++) {
    const a=Math.PI*i/6,dx=Math.cos(a),dy=Math.sin(a);
    ticks.push('M'+(x+dx*radius).toFixed(2)+' '+(y-dy*radius).toFixed(2)+
      'l'+(-4*dx).toFixed(2)+' '+(4*dy).toFixed(2));
  }
  stroke(scene,ticks.join(' '),'#c6d8ef',1);
  // The axis is unoriented. Display a continuous line without an arrow.
  const dx=radius*Math.cos(turn),dy=radius*Math.sin(turn);
  line(scene,x-dx,y+dy,x+dx,y-dy,colour,4);
  circle(scene,x,y,3,white);
}

function train(t,beam,state,number) {
  const steps=through(beam,state);
  const scene=drawing('hero',500,144,t(['빛의 경로','Light path'])+' '+number);
  const pitch=344/(steps.length-1);
  const x=i=>50+i*pitch;
  for(let i=0;i<steps.length;i++) {
    const end=i===steps.length-1?476:x(i+1);
    rect(scene,x(i),57,end-x(i),22,'#1b293f');
    const beam=rect(scene,x(i),60,end-x(i),16,gold);
    beam.setAttribute('opacity',Math.sqrt(steps[i].light));
  }
  steps.forEach(({angle,light},index)=>{
    const id=beam.axes[index-1];
    const label=index===0?t(['입력','In']):id===undefined?t(['고정','Fixed']):plates[id];
    const colour=id===undefined?white:palette[id];
    text(scene,x(index),17,label,colour,19);
    dial(scene,x(index),68,angle,32,colour,light);
    text(scene,x(index),122,angle*15+'°',white,19);
  });
  rect(scene,470,42,12,52,'#506786',4);
  rect(scene,471,43,10,50*steps.at(-1).light,gold,3);
  return scene;
}

function detail(t,beam,state) {
  const steps=through(beam,state);
  const table=section('well',section('read',
    node('b','',t(['통과한 판','Sheet'])),node('b','',t(['각도 차','Gap'])),node('b','',t(['남은 빛','Light left']))));
  steps.slice(1).forEach(({angle,light},i)=>{
    const gap=Math.abs(angle-steps[i].angle);
    const difference=Math.min(gap,12-gap)*15;
    const label=plates[beam.axes[i]]??t(['고정','Fixed']);
    table.append(section('read',node('b','',label),tag(difference+'°',blue),tag(percent(light),mint)));
  });
  return table;
}

export function polarView(t,game,state,probe) {
  const {beams,goal}=game.stage;
  const light=game.output(state);
  const plot=section('stack');
  const options=section('controls');
  const checklist=section('well',headings(t));
  const detailBox=section('stack');
  beams.forEach((beam,i)=>{
    checklist.append(reading(String(i+1),percent(light[i]),percent(goal[i]),tenths(light[i])===tenths(goal[i])));
    plot.append(train(t,beam,state,i+1));
    options.append(choice('ray-'+i,t(['경로','Path'])+' '+(i+1),probe===i));
  });
  function update(index) {
    [...options.children].forEach((button,i)=>button.setAttribute('aria-pressed',String(index===i)));
    detailBox.replaceChildren(detail(t,beams[index],state));
  }
  update(probe);
  const panel=section('panel',node('b','mint',t(['입력 → 편광판 → 센서','Input → sheets → sensor'])),
    plot,checklist,node('span','help',t(['맨 위가 경로 1이에요. 모든 센서의 표시값을 맞추세요.',
      'Paths are numbered from the top. Match all displayed sensor readings.'])),
    beams.length>1 && options,detailBox);
  return {panel,update};
}

export const polarNotes=[
  ['각 경로는 표시된 방향으로 이미 편광된 빛 100%로 시작해요. 같은 글자의 편광판은 여러 경로에서 함께 돌아요.',
    'Each path starts with 100% linearly polarized light at the marked angle. Sheets with the same letter turn together.'],
  ['편광판을 지나면 남은 빛의 방향이 그 판과 나란해져요. 선은 180° 돌리면 처음과 같아요.',
    'Transmitted light aligns with each sheet. The same axis returns every 180°.'],
  ['이상적인 판에서는 직전 방향과 판 사이 각도 차의 코사인을 제곱한 비율만큼 빛이 남아요. 45°면 절반, 90°면 모두 차단돼요.',
    'An ideal sheet transmits the squared cosine of the angle from the previous axis. A 45° gap halves the light and 90° blocks it.'],
  ['센서는 처음 빛에 대한 비율을 소수 첫째 자리까지 보여 줘요. 중간 계산은 반올림하지 않아요.',
    'Sensors show percentages of the starting light rounded to one decimal place. Intermediate calculations retain full precision.']
];
