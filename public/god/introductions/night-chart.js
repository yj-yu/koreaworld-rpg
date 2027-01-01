import { platformClock } from './platform-log.js';

function mark(parent,tag,attrs,text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg',tag);
  for (const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
  if (text != null) node.textContent = text;
  parent.append(node);
  return node;
}

export function nightChart(parent,tr,board,plan) {
  const svg = mark(parent,'svg',{
    role:'img','aria-label':tr('승객별 도착, 인계, 출발 마감','Passenger arrivals, handoffs and connections'),
    viewBox:'0 0 330 176',style:'display:block;width:100%;max-width:580px;margin:auto',
  });
  mark(svg,'rect',{ width:330,height:176,rx:10,fill:'#122632' });
  const end = Math.max(...board.jobs.map(j => j.due),...plan.legs.map(l => l.time));
  const horizon = Math.max(12,Math.ceil(end/4)*4);
  const x = tick => 30+tick*267/horizon;
  const line = (a,b,c,d,stroke,width = 1) => mark(svg,'line',{
    x1:a,y1:b,x2:c,y2:d,stroke,'stroke-width':width,
  });
  const label = (a,b,text,fill,anchor = 'middle') => mark(svg,'text',{
    x:a,y:b,fill,'font-size':12,'font-weight':600,'text-anchor':anchor,
  },text);
  for (let tick = 0; tick <= horizon; tick += horizon/4) {
    line(x(tick),29,x(tick),161,'#354b59');
    label(x(tick),19,platformClock(board.offset+tick).slice(0,5),'#b8d4d9');
  }
  for (const [i,leg] of plan.legs.entries()) {
    const job = board.jobs[i];
    const ready = job.ready+(i ? 0 : plan.delay);
    const y = 47+i*34;
    label(16,y+4,'#'+i,i ? '#e9e9e6' : '#ffd47e');
    line(x(0),y,x(horizon),y,'#465d66');
    line(x(ready),y,x(leg.meet),y,'#98b2ce',4);
    line(x(leg.meet),y,x(leg.time),y,'#81dec2',9);
    if (leg.hold) line(x(job.due),y+7,x(leg.time),y+7,'#ff9279',4);
    mark(svg,'circle',{ cx:x(ready),cy:y,r:4,fill:'#f7f6e9',stroke:'#102b39' });
    line(x(job.due),y-11,x(job.due),y+11,'#ffd47e',2);
    label(314,y+4,['1','2','+'][leg.guide],'#daf4ed');
  }
}
