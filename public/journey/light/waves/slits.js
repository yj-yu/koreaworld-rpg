import {
  drawing, line, curve, path, rect, text, node, gold, mint, white, blue,
  section, slider, headings, reading, tag, button
} from './ui.js';
import { coordinates, envelope, tolerance, percent } from './physics.js';

const hues=['#af94ff','#6cebcc','#ffb858','#ff7265'];

function mask(t,[width,pitch,count,ticks,step]) {
  const scene=drawing('hero',500,104,t(['슬릿 배치와 위상 차이','Opening layout and phase step']));
  rect(scene,0,44,500,16,'#64738b');
  const centre=250;
  const scale=11;
  for(let i=0;i<count;i++) {
    const x=centre+scale*pitch*(i-(count-1)/2);
    const w=scale*width;
    const angle=i*step%4;
    const colour=hues[ticks-4];
    rect(scene,x-w/2,42,w,20,colour);
    for(let j=0;j<3;j++) rect(scene,x-w/2,66+j*11+angle*2.75,w,2,colour,1);
    line(scene,x,21,x,41,colour,1);
    text(scene,x,13,String(i+1),white,17);
  }
  return scene;
}

function curtain(scene,values,y,colour) {
  rect(scene,28,y,444,26,'#030711',6);
  // Batch visually similar bands. Display lift reveals weak fringes.
  // The plot and sensors underneath retain full linear intensities.
  const bands=new Map();
  values.forEach((light,i)=>{
    const level=Math.round(32*Math.sqrt(light));
    if (!level) return;
    const cell='M'+(32+i*3)+' '+(y+2)+' h3.2 v22 h-3.2 Z';
    bands.set(level,(bands.get(level)??'')+cell);
  });
  for(const [level,d] of bands) path(scene,d,colour).setAttribute('opacity',level/32);
}

function graph(t,state,actual,target,cursor) {
  const scene=drawing('hero',500,286,t(['밝은 띠와 세기 분포','Bright bands and intensity distribution']));
  curtain(scene,actual,10,hues[state[3]-4]);
  curtain(scene,target,44,gold);
  for(const y of [90,169,248]) line(scene,34,y,466,y,'#304961',1.5);
  for(const x of [34,142,250,358,466]) line(scene,x,90,x,248,'#304961',1.5);
  curve(scene,coordinates.map(u=>envelope(state,u)),34,248,432,158,blue,2,'3 5');
  curve(scene,target,34,248,432,158,gold,4,'7 5');
  curve(scene,actual,34,248,432,158,mint,2.5);
  text(scene,36,269,'−0.36',white,16);
  text(scene,250,269,'sin θ',white,16);
  text(scene,464,269,'+0.36',white,16);
  text(scene,14,90,1,white);
  text(scene,14,248,0,white);
  const x=34+cursor*3;
  line(scene,x,6,x,251,white,1.5);
  rect(scene,x-4,244-158*target[cursor],8,8,gold,2);
  rect(scene,x-3,245-158*actual[cursor],6,6,mint);
  return scene;
}

export function slitView(t,game,state,probe) {
  const actual=game.output(state);
  const {goal}=game.stage;
  const offsets=actual.map((n,i)=>Math.abs(n-goal[i]));
  const peak=Math.max(...offsets);
  const worst=offsets.indexOf(peak);
  const graphBox=section('stack');
  const stats=section('well');
  const control=slider(t(['센서 위치','Sensor position']),'screen',0,144,probe);
  function update(i) {
    graphBox.replaceChildren(graph(t,state,actual,goal,i));
    stats.replaceChildren(headings(t),reading(coordinates[i].toFixed(3),percent(actual[i]),percent(goal[i]),offsets[i]<=tolerance));
    control.querySelector('input').value=i;
  }
  update(probe);
  const n=offsets.filter(v=>v<=tolerance).length;
  const panel=section('panel',
    section('line',node('b','mint',t(['센서 일치','Sensors matched'])+' '+n+'/145'),
      node('b','gold',t(['최대 오차','Peak error'])+' '+percent(peak))),
    section('legend',tag(t(['위 현재','Upper current']),mint),tag(t(['아래 목표','Lower goal']),gold),tag(t(['점선 윤곽','Dotted envelope']),blue)),
    graphBox,stats,control,button('largest',t(['가장 다른 곳 보기','Inspect largest error'])),
    node('span','help',t(['모든 센서에서 세기 차이를 0.5%p 이내로 맞추세요. 아래는 슬릿을 위에서 본 모습이에요.',
      'Match all readings within 0.5 percentage points. The sketch below shows the slits from above.'])),mask(t,state));
  return {panel,update,worst};
}

export const slitNotes=[
  ['같은 폭과 간격의 긴 슬릿을 멀리서 보는 모형이에요. 관측 각도 θ의 사인값을 따라 밝기를 재요.',
    'This far-field model uses long slits of equal width and pitch. Sensors are spaced uniformly in sin θ.'],
  ['폭은 중심 간격보다 작아야 해요. 한 슬릿에서 생기는 무늬의 윤곽에 여러 슬릿의 간섭 무늬가 겹쳐요.',
    'Width must be smaller than pitch. The single-slit envelope scales the fringes produced by several slits.'],
  ['이웃 슬릿끼리 같은 위상 차이를 줘요. 모든 빛이 정면에서 같은 위상으로 만날 때를 100%로 삼아요.',
    'Each neighbouring pair has the same phase step. The reference of 100% is the on-axis intensity with every slit in phase.'],
  ['위의 띠 색은 구분용이며 약한 빛을 보기 쉽게 밝게 그렸어요. 아래 그래프와 센서 숫자는 실제 계산 비율이에요.',
    'Band colours are illustrative and faint bands are brightened. The graph and sensors show linear ratios.']
];
