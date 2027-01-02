import { bed, sourceHeight, surface } from './tank.js';
import { rad } from './optics.js';
import { amber, circle, cyan, glint, gradient, group, ink, ivory, lamp, mark, normal,
  path, ray, rect, scene, text, tickLine } from './drawing.js';

function coral(x,y,scale,flip) {
  const reef = group(x,y);
  const branches = group(0,0);
  branches.setAttribute('transform','scale('+(flip ? -scale : scale)+' '+scale+')');
  for (const [d,tone,w] of [
    ['M0 8 Q0 -15 9 -31 Q20 -51 13 -80 M9 -31 Q-13 -35 -12 -60 M16 -53 Q40 -51 36 -71','#225270',13],
    ['M0 8 Q0 -15 9 -31 Q20 -51 13 -80 M9 -31 Q-13 -35 -12 -60 M16 -53 Q40 -51 36 -71','#50acaa',7],
    ['M-3 -18 Q-40 -14 -38 -48 M-32 -28 Q-54 -28 -54 -44','#e48978',8],
    ['M17 3 Q18 -30 42 -30 M32 -28 Q27 -32 30 -40','#efb06f',7]
  ]) branches.append(path(d,tone,w));
  reef.append(branches);
  return reef;
}

function pearl(x,y,met) {
  const item = group(x,y);
  item.append(
    circle(0,0,32,met ? '#8ffee93d' : '#f1b94d16'),
    path('M-29 8Q0 22 29 8Q23 33 0 32Q-23 33 -29 8Z','#e9a6a5',2,'#975f88'),
    path('M-28 9Q-18 17 0 17T28 9 M-13 16L-8 29 M0 17V30 M13 16L8 29','#e5a5ab',2),
    circle(0,-1,16,met ? cyan : '#e8cfba',met ? cyan : amber,2),
    circle(-2,-4,11,ivory),circle(-6,-7,5,'#fff'),
    glint(15,-14,met ? cyan : amber,1.3)
  );
  return item;
}

function hoop(target,index) {
  const {x,y,half,met,blocked} = target;
  const tone = met ? cyan : blocked ? '#9fb9d1' : amber;
  const ring = group(x,y);
  const width = half + 13;
  for (const sign of [-1,1]) {
    const side = group(0,0,sign<0 ? 180 : 0);
    side.append(
      rect(half,-8,width-half,16,ink,4,tone),
      path('M'+(half+2)+' -6v12',tone,3),
      path('M'+width+' 0h8',tone,2)
    );
    ring.append(side);
  }
  ring.append(text(0,-16,String(index+1),tone,20));
  return ring;
}

export function aquarium(board,result,label,showNormals) {
  const art = scene(label);
  const top = gradient(art,'wa-shallows',[[0,'#247485'],[100,'#154967']]);
  const bottom = gradient(art,'wa-deep',[[0,'#164461'],[100,'#0a243f']]);
  art.append(
    rect(0,surface,640,board.seam-surface,top),
    rect(0,board.seam,640,420-board.seam,bottom),
    path('M0 '+surface+'H640','#78dede',3),
    path('M0 '+board.seam+'H640','#73b7c5',1.5,'none',{'stroke-dasharray':'9 6'})
  );
  for (let i=0;i<11;i++) {
    const shaft = group(i*69,surface);
    shaft.append(path('M0 0h26l-105 240Z','none',0,'#b7faf608'));
    art.append(shaft);
  }
  for (let i=0;i<26;i++) {
    art.append(circle((i*i*17+33)%640,135+(i*31)%222,2+i%6,'none','#75c9d04a',1.5));
  }
  art.append(path('M0 365Q79 354 150 380T314 387T526 370T640 365V420H0Z','none',0,'#153958'),
    coral(43,385,.8,false),coral(598,395,1.1,true),coral(123,401,.41,true),
    path('M0 386Q90 374 155 399T341 400T509 384T640 396V420H0Z','none',0,'#0c233c'));
  tickLine(art,120,520,24,20);
  if (showNormals) {
    normal(art,result.path[1],90);
    if (result.path.length === 4) normal(art,result.path[2],90);
    art.append(path('M'+result.entry+' '+surface+' L'+result.ghost+' '+bed,'#d2d9dd',2,'none',{'stroke-dasharray':'8 8'}));
    if (result.ghost > 0 && result.ghost < 640) art.append(circle(result.ghost,bed,7,'none','#cdd5d9',2));
  }
  ray(art,result.path);
  art.append(lamp(result.path[0].x,sourceHeight,90-result.alpha/rad));
  for (const point of result.path.slice(1,-1)) art.append(circle(point.x,point.y,4,ivory));
  for (const [index,hit] of result.hits.entries()) {
    art.append(hit.y === bed ? pearl(hit.x,bed,hit.met) : hoop(hit,index));
  }
  const nearRight = result.entry > 470;
  mark(art,nearRight ? 54 : 586,surface+23,'n '+result.n.toFixed(2));
  mark(art,result.middle > 470 ? 54 : 586,board.seam+23,'n '+board.lower.toFixed(2));
  return art;
}
