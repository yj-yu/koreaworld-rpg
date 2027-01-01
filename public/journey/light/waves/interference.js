import {
  blue, gold, mint, rose, white, drawing, circle, line, text, curve, path, rect,
  headings, reading, section, node, tag, slider
} from './ui.js';
import { phasor, energy, tau, sample, fixed } from './physics.js';

function arrow(scene,from,to,colour,width) {
  const [x,y]=from;
  const [u,v]=to;
  const length=Math.hypot(u-x,v-y);
  if(length<.01) return;
  const along=(u-x)/length, up=(v-y)/length;
  const head=Math.min(11,length*.55);
  const a=u-along*head,b=v-up*head;
  line(scene,x,y,a,b,colour,width);
  path(scene,'M'+u+' '+v+' L'+(a-5*up)+' '+(b+5*along)+' L'+(a+5*up)+' '+(b-5*along)+' Z',colour);
}

function compass(t,a,result,goal) {
  const scene=drawing('hero',240,240,t(['두 화살표의 합','Sum of two arrows']));
  for(let i=1;i<=4;i++) {
    const ring=circle(scene,120,120,25*i,'none');
    ring.setAttribute('stroke','#2d4362');
    ring.setAttribute('stroke-dasharray','4 3');
  }
  line(scene,9,120,231,120,'#627793',1);
  line(scene,120,9,120,231,'#627793',1);
  text(scene,228,108,'X',white);
  text(scene,134,13,'Y',white);
  const point=([x,y])=>[120+12.5*x,120-12.5*y];
  const mid=point(a),end=point(result),target=point(goal);
  arrow(scene,[120,120],end,mint,7);
  arrow(scene,[120,120],mid,blue,3);
  arrow(scene,mid,end,rose,3);
  circle(scene,...mid,3,blue);
  circle(scene,...end,4,mint);
  const marker=circle(scene,...target,8,'none');
  marker.setAttribute('stroke',gold);
  marker.setAttribute('stroke-width',3);
  return scene;
}

function waves(t,a,b,sum,goal,time) {
  const scene=drawing('hero',500,236,t(['입력파와 합성파','Input and combined waves']));
  const times=Array.from({length:181},(_,i)=>tau*i/180);
  const x=49+430*time/24;
  const paint=(vector,base,scale,colour,dash)=>{
    curve(scene,times.map(phase=>sample(vector,phase)),49,base,430,scale,colour,3,dash);
    circle(scene,x,base-scale*sample(vector,time*tau/24),5,colour);
  };
  for(const [y,label,colour] of [[39,'A',blue],[102,'B',rose],[183,'Σ',mint]]) {
    line(scene,48,y,479,y,'#415779',1.5);
    text(scene,21,y,label,colour,20);
  }
  for(let i=0;i<=4;i++) line(scene,49+107.5*i,10,49+107.5*i,229,'#334565',1,'3 5');
  rect(scene,x-1,8,2,220,'#ececea77');
  paint(a,39,7,blue);
  paint(b,102,7,rose);
  paint(goal,183,5.5,gold,'6 6');
  paint(sum,183,5.5,mint);
  return scene;
}

export function fieldView(t,game,state,probe) {
  const {goal}=game.stage;
  const a=phasor(state[0],state[1]);
  const b=phasor(state[2],state[3]);
  const sum=game.output(state);
  const chart=section('stack');
  const stats=section('well',headings(t));
  for(let i=0;i<2;i++) {
    stats.append(reading(i?'Y':'X',fixed(sum[i]),fixed(goal[i]),Math.abs(sum[i]-goal[i])<1e-7));
  }
  stats.append(reading('I',fixed(energy(sum)),fixed(energy(goal)),Math.abs(energy(sum)-energy(goal))<1e-7));
  const position=node('span','mint');
  const read=node('b','');
  function update(value) {
    chart.replaceChildren(waves(t,a,b,sum,goal,value));
    position.textContent=value*15+'°';
    read.textContent='Σ = '+fixed(sample(sum,value*tau/24));
  }
  update(probe);
  const panel=section('panel',
    section('legend',tag('A',blue),tag('B',rose),tag('Σ '+t(['합','Sum']),mint),tag(t(['점선 목표','Dashed goal']),gold)),
    chart,section('line',position,read),slider(t(['한 주기 살펴보기','Inspect one cycle']),'cycle',0,24,probe),
    section('split',compass(t,a,sum,goal),section('stack',stats,
      node('span','help',t(['노란 원에 합성 화살표의 끝을 맞추세요. X와 Y가 모두 같아야 해요.',
        'Bring the tip of the sum to the gold ring. Both X and Y must match.'])))));
  return {panel,update};
}

export const fieldNotes=[
  ['같은 주파수와 편광으로 나란히 진행하는 두 빛을 한 점에서 비교해요. 한 주기 동안의 전기장을 그렸어요.',
    'Compare two coherent beams of the same frequency and polarization travelling together. The plot shows one field cycle at a point.'],
  ['길이는 진폭이고 반시계 방향 각은 위상이에요. A 끝에 B를 이어 붙이면 합성 화살표가 돼요.',
    'Length is amplitude. The counterclockwise angle is phase. Attach B to the tip of A to find the sum.'],
  ['가로와 세로 성분을 X, Y라 하면 합성파는 X sin(t) + Y cos(t)예요. 상대 세기 I는 X² + Y²예요.',
    'With horizontal X and vertical Y, the wave is X sin(t) + Y cos(t). Relative intensity I is X² + Y².']
];
