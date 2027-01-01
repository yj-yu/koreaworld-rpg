import { entrance, outlet, axis } from './fibre.js';
import { rad } from './optics.js';
import { amber, circle, cyan, fog, gradient, group, ink, ivory, lamp, mark, normal, path,
  ray, rect, red, scene, text, tickLine } from './drawing.js';

function patch(art,x1,x2,y,side) {
  const spot = group(x1,y);
  const width = x2-x1;
  spot.append(rect(0,-5,width,10,'#522e3f',2,red));
  for (let x = 4; x < width-3; x+=8) {
    spot.append(path('M'+x+' -4l-4 7',red,2));
  }
  const h = side*18;
  spot.append(path('M'+(width/2-5)+' '+(h-5)+'l10 10m0 -10l-10 10',red,2.5));
  art.append(spot);
}

function coupling(y,half,done) {
  const ring = group(outlet,y);
  const tone = done ? cyan : amber;
  ring.append(
    path('M0 -15L10 -22H42V22H10L0 15Z',tone,2,ink),
    rect(11,-16,24,32,'#243957',5,'#365877'),
    circle(23,0,7,done ? cyan : '#c49047'),
    rect(-2,-half,12,2*half,tone,2),
    path('M44 -10h10M44 0h15M44 10h10',tone,3)
  );
  return ring;
}

export function waveguide(board,result,label,showNormals) {
  const art = scene(label);
  const height = board.height;
  const clad = gradient(art,'wa-clad',[[0,'#214364'],[50,'#336581'],[100,'#1e3755']]);
  const core = gradient(art,'wa-glass',[[0,'#297987'],[12,'#18586a'],[50,'#143e5a'],[100,'#256473']]);
  const top = axis-height/2;
  const bottom = axis+height/2;
  art.append(rect(entrance,top-45,480,height+90,clad,16,'#4a7294'),
    rect(entrance,top,480,height,core,0,'#93e5ec'),
    rect(entrance,top+4,480,4,'#b0f2ff20'));
  for (let i=0;i<10;i++) {
    art.append(path('M'+(100+i*48)+' '+(top-14)+'l19 -22M'+(100+i*48)+' '+(bottom+36)+'l19 -22',
      '#91c3e420',3));
  }
  art.append(
    path('M80 '+axis+'H560',fog,1,'none',{'stroke-dasharray':'8 8'}),
    path('M80 '+top+' V'+bottom,cyan,3),
    path('M560 '+top+' V'+bottom,cyan,3)
  );
  for (const [side,left,right] of board.faults) patch(art,left,right,axis+height/2*side,side);
  tickLine(art,entrance,outlet,350,16);
  for (const point of result.reflections) {
    if (showNormals) normal(art,point,90,32);
    art.append(circle(point.x,350,5,cyan));
  }
  const start = result.path[0];
  const from = {x:entrance-41,y:start.y-41*Math.tan(result.incidence)};
  ray(art,[from,...result.path]);
  art.append(lamp(from.x,from.y,result.incidence/rad));
  for (const [i,point] of result.reflections.entries()) {
    art.append(circle(point.x,point.y,6,ivory,amber,2));
    const x = Math.max(95,Math.min(545,point.x));
    art.append(text(x,point.y+point.side*27+6,String(i+1),ivory,17));
  }
  const end = result.path.at(-1);
  if (result.reason === 'leak') {
    const dx = Math.min(640-end.x,64);
    const next = {x:end.x+dx,y:end.y+end.side*dx/Math.tan(result.escape)};
    ray(art,[end,next],red,3);
  }
  if (end.x !== outlet) {
    art.append(circle(end.x,end.y,10,'#491d2e',red,2),
      path('M'+(end.x-4)+' '+(end.y-4)+'l8 8m0 -8l-8 8',red,2.5));
  }
  art.append(coupling(board.target,board.half,result.complete));
  mark(art,126,47,'n '+board.clad.toFixed(2),fog);
  mark(art,514,47,'n '+result.core.toFixed(2),cyan);
  const count = result.reflections.length;
  const display = Math.max(count,board.count);
  for (let i=0;i<display;i++) {
    art.append(circle(320+(i-(display-1)/2)*34,388,10,i<count ? cyan : ink,
      i>=board.count ? red : cyan,2.5));
  }
  return art;
}
