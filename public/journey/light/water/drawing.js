import { amber, beam, blue, circle, cyan, glint, group, ink, ivory, path, rect, sheet, svg, text } from '../mirror/art.js';

export * from '../mirror/art.js';
export const fog = '#a8bed9';
export const red = '#ff8269';
export const indigo = '#78aaff';

export function gradient(art,id,stops) {
  const fill = svg('linearGradient',{id,x1:'0%',y1:'0%',x2:'0%',y2:'100%'});
  for (const [offset,colour] of stops) {
    fill.append(svg('stop',{offset:offset+'%','stop-color':colour}));
  }
  art.append(fill);
  return 'url(#'+id+')';
}

export function scene(label) {
  const art = sheet(640,420,label);
  art.setAttribute('class','wa-image');
  const sky = gradient(art,'wa-sky',[[0,'#0c1933'],[62,'#183452'],[100,'#113451']]);
  art.append(rect(0,0,640,420,sky));
  for (let i=0;i<45;i++) {
    const x = (i*173+15)%640;
    const y = (i*i*7+54)%420;
    art.append(i%7 ? circle(x,y,1.2,'#6289a5') : glint(x,y,blue,0.58));
  }
  return art;
}

export function route(points) {
  return 'M'+points.map(p => p.x+' '+p.y).join(' L');
}

export function ray(art,points,colour = amber,width = 3.5) {
  if (points.length < 2) return;
  beam(art,route(points),colour,width);
  for (let i=1;i<points.length;i++) {
    const a = points[i-1], b = points[i];
    const dx = b.x-a.x, dy = b.y-a.y;
    if (Math.hypot(dx,dy) < 78) continue;
    const arrow = group(a.x+dx*.53,a.y+dy*.53,Math.atan2(dy,dx)*180/Math.PI);
    arrow.append(path('M-6 -5 L2 0L-6 5',colour,width));
    art.append(arrow);
  }
}

export function lamp(x,y,angle) {
  const item = group(x,y,angle);
  item.append(
    rect(-28,-15,27,30,'#314867',5,'#8babc4'),
    rect(-25,-12,20,6,'#597694',2),
    rect(-10,-17,8,34,ink,2,blue),
    rect(-3,-12,5,24,amber,2),
    circle(1,0,8,'#ffcc7644'),circle(1,0,4,ivory)
  );
  for (let i=-22;i<-11;i+=4) item.append(path('M'+i+' -2v12',ink,2));
  return item;
}

export function normal(art,p,angle,size=40) {
  const lines = group(p.x,p.y,angle);
  lines.append(path('M-'+size+' 0 H'+size,fog,1.8,'none',{'stroke-dasharray':'6 5'}));
  art.append(lines);
}

export function mark(art,x,y,value,tone=cyan) {
  const badge = group(x,y);
  const width = 18 + 11*String(value).length;
  badge.append(rect(-width/2,-15,width,30,ink,8,tone),text(0,6,value,tone,17));
  art.append(badge);
}

export function tickLine(art,start,end,y,step) {
  art.append(path('M'+start+' '+y+' H'+end,'#476584',2));
  for (let x=start; x<=end; x+=step) {
    const tall = (x-start)%(step*5) === 0;
    art.append(path('M'+x+' '+y+'v'+(tall?-10:-5),tall ? fog : '#7591b1',2));
  }
}
