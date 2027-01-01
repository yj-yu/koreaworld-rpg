import { guideAt, platformClock } from './platform-log.js';

function shape(root,name,attrs,text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg',name);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  if (text != null) node.textContent = text;
  root.append(node);
  return node;
}
const colors = ['#ffce83','#98e8ed'];
const xy = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);
const badge = i => String.fromCharCode(65+i);
const center = [165,125];
const label = (svg,[x,y],text,fill,size = 13) => shape(svg,'text',{
  x,y:y+4,fill,'font-size':size,'text-anchor':'middle','font-weight':700,
},text);

function diagram(holder,board,cursors,tick,tr) {
  const { n,links } = board.hall;
  const points = board.hub.platforms.map((_,i) => {
    const angle = 2*Math.PI*i/n-Math.PI/2;
    return [165+121*Math.cos(angle),125+96*Math.sin(angle)];
  });
  points.push(center);
  const svg = shape(holder,'svg',{ viewBox:'0 0 330 250',role:'img',
    'aria-label':tr('가상 환승 통로와 두 안내원의 위치','Fictional corridors and guide positions'),
    style:'display:block;width:100%;max-width:440px;margin:auto' });
  shape(svg,'rect',{ width:330,height:250,rx:12,fill:'#132c35' });
  for (const { a,b,stepFree,ticks,closed } of links) {
    const blocked = closed && tick >= closed[0] && tick < closed[1];
    const p = points[a],q = points[b];
    const stroke = blocked ? '#ff9b8e' : stepFree ? '#87c8bb' : '#acafce';
    shape(svg,'line',{ x1:p[0],y1:p[1],x2:q[0],y2:q[1],stroke,'stroke-width':stepFree ? 4 : 2,
      'stroke-dasharray':blocked ? '3 5' : stepFree ? 'none' : '8 5' });
    const mid = xy(p,q,0.5);
    shape(svg,'circle',{ cx:mid[0],cy:mid[1],r:11,fill:'#132c35' });
    label(svg,mid,blocked ? '×' : ticks,stroke);
  }
  points.forEach(([x,y],i) => {
    shape(svg,'circle',{ cx:x,cy:y,r:15,fill:i === n ? '#a4bdd1' : '#f0f7ef' });
    label(svg,[x,y],i === n ? '+' : badge(i),'#152a32',16);
  });
  for (const [i,c] of cursors.entries()) {
    const [x,y] = c.to == null ? points[c.at] : xy(points[c.at],points[c.to],c.fraction);
    const cx = x+(i ? 16 : -16);
    shape(svg,'circle',{ cx,cy:y-12,r:11,fill:colors[i],stroke:'#142733','stroke-width':1.5 });
    label(svg,[cx,y-12],i+1,'#162831');
  }
}

export function stationMap(ui,card,board,state,place) {
  const { add,tr } = ui;
  const wrap = add(card,'div');
  const clock = add(card,'strong');
  const slider = add(card,'input');
  slider.dataset.key = 'platformTime';
  slider.type = 'range';
  slider.min = 0;
  slider.max = Math.max(state.finish,...board.jobs.map(j => j.due));
  slider.step = 1;
  slider.style.width = '100%';
  slider.setAttribute('aria-label',tr('근무 기록 시각','Shift playback time'));
  const statuses = add(card,'div');
  const phases = {
    idle:tr('대기','Idle'),meet:tr('첫인사','Greeting'),wait:tr('승객 대기','Awaiting passenger'),
    gate:tr('통로 개방 대기','Waiting for link'),approach:tr('마중','Approaching'),escort:tr('동행','Escorting'),
  };
  function draw() {
    const tick = Number(slider.value);
    const cursors = state.guides.map((g,i) => guideAt(board.starts[i],g,tick));
    wrap.replaceChildren();
    diagram(wrap,board,cursors,tick,tr);
    clock.textContent = platformClock(tick);
    slider.setAttribute('aria-valuetext',clock.textContent);
    statuses.replaceChildren();
    for (const [i,c] of cursors.entries()) {
      const position = place(c.at)+(c.to == null ? '' : ' → '+place(c.to));
      add(statuses,'small',(i+1)+' / '+phases[c.phase]+(c.id == null ? '' : ' #'+(c.id+1))+' / '+position);
    }
  }
  slider.value = state.finish;
  slider.oninput = draw;
  draw();
  add(card,'small',tr('시간 막대를 움직여 복기하세요. 실선은 계단 없는 통로, 점선은 계단, ×는 통제 중입니다. 숫자 한 칸은 30초입니다.',
    'Scrub to review. Solid links are step-free, dashes are stairs, × marks a closure. Each unit is 30 seconds.'));
  const details = add(card,'details');
  add(details,'summary',tr('통로별 시간과 통제','Links and closure times'));
  for (const { a,b,ticks,stepFree,closed } of board.hall.links) {
    add(details,'div',place(a)+' ↔ '+place(b)+' / '+ticks*30+tr('초',' s')+
      (stepFree ? tr(' / 평면',' / Step-free') : tr(' / 계단',' / Stairs'))+
      (closed ? tr(' / 통제 ',' / Closed ')+closed.map(platformClock).join(' ~ ') : ''));
  }
}
