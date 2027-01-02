import {
  amber, blue, circle, cyan, fog, glint, gradient, group, ink, ivory, lamp,
  normal, path, ray, rect, red, scene, text, tickLine
} from '../../water/drawing.js';
import { ceiling, floor, postDepth, source, stage } from './passage.js';

function skyline(art,waterline) {
  const outline = group(0,waterline);
  outline.append(
    path('M0 -40Q45 -66 113 -22T224 -21Q297 -99 398 -45T511 -24Q610 -84 640 -44V0H0Z',
      'none',0,'#253f58'),
    path('M0 -13L32 -22L105 -30L168 -21L298 -39L505 -16L640 -31V0H0Z',
      'none',0,'#1a314d')
  );
  for (let i=0;i<15;i++) {
    const x = i*46;
    const h = 12+(i*33)%34;
    const house = group(x,-h);
    house.append(rect(0,0,28,h,'#13253f',1));
    for (let y=5;y<h-2;y+=9) {
      for (let j=0;j<3;j++) {
        if ((j+y+i)%3) house.append(rect(4+7*j,y,4,4,(i+j)%3 ? '#b08b5c' : '#506e8b'));
      }
    }
    outline.append(house);
  }
  const tower = group(582,-38);
  tower.append(path('M-7 4L-2 -42H2L7 4Z','#647f91',1,'#547087'),
    path('M0 -43V-87',fog,2),rect(-9,-57,18,15,'#676a80',2,blue),
    rect(-9,-54,18,4,amber,1),circle(0,-86,2.5,red));
  outline.append(tower);
  art.append(outline);
}

function canal(art,y) {
  const water = gradient(art,'wa-night-water',[[0,'#166272'],[58,'#103e5a'],[100,'#0d2743']]);
  art.append(rect(0,y,640,420-y,water));
  for (let i=0;i<32;i++) {
    const x = i*67%640;
    const d = 9+(i*i*3)%49;
    art.append(path('M'+x+' '+y+'l-8 '+d+'h10l7 -'+d+'Z','none',0,'#ffc57317'));
    art.append(path('M'+x+' '+(y+4+i*7%28)+'h'+(8+i%16),'#a3dfe055',2));
  }
  art.append(
    path('M0 '+y+'H640',cyan,2),
    path('M0 380Q69 356 128 391T310 395T450 397T640 374V420H0Z','none',0,'#0d1b33'),
    path('M0 395Q65 417 145 400T276 406T520 393T640 395V420H0Z','none',0,'#1c3a4b')
  );
  for (let i=0;i<20;i++) {
    const x = (i*i*19+21)%632;
    art.append(circle(x,260+i*31%115,1.4+i%6,'none','#62a2ad88',1.4));
  }
}

function boat(x,y,sent) {
  const vessel = group(x,y-2);
  vessel.setAttribute('class',sent ? 'wn-departed' : 'wn-waiting');
  vessel.append(
    path('M-41 -16H41L24 1H-25Z','#ffe0af',1.3,'#cc8066'),
    path('M-17 -16L3 -42L22 -16Z','#f4dab4',1.4,'#fed099'),
    path('M3 -42L22 -16H0Z','none',0,'#fff4d3'),
    path('M-41 -16L-9 -3L41 -16L24 1H-25Z','none',0,'#a85358'),
    path('M-18 -34L-29 -57L-8 -41L2 -54L-3 -37L-13 -31L-22 -26Z','#cfe9e3',1.5,'#80cac4'),
    path('M-29 -57L-13 -31L-8 -41Z','none',0,'#c3efdf'),
    path('M-29 -57L-13 -31L-18 -34Z','none',0,'#5ea5b2'),
    path('M-47 5H-18M3 6H29M12 10H46','#74c2cc',2)
  );
  return vessel;
}

function lantern(target,lit,motif) {
  const shade = group(target.goal,ceiling);
  const tone = lit ? cyan : amber;
  const paper = lit ? '#a1f3d1' : '#ad6c4c';
  if (lit) shade.append(circle(0,-16,42,'#8effc422'),circle(0,-16,31,'#9bffd133'));
  shade.append(
    path('M-15 -34H15L22 -20L14 -4H-14L-22 -20Z',tone,2,paper),
    rect(-15,-38,30,5,ink,2,tone),
    rect(-16,-5,32,5,ink,1),
    path('M-'+target.width+' 0H'+target.width,tone,5)
  );
  if (motif) shade.append(path('M-14 -26L-2 -21L10 -29L5 -18L11 -13L-1 -15L-11 -9L-7 -18Z',ink,1,ink));
  else shade.append(circle(0,-19,10,ink),circle(5,-23,9,paper));
  return shade;
}

function mirror(c,angle,half,label) {
  const item = group(c.x,c.y,angle);
  item.append(
    rect(-half,-4,half*2,10,'#7f9fb5',4,'#214767'),
    path('M-'+half+' 0H'+half,ivory,4),
    circle(-half,0,5,ink,cyan,2),circle(half,0,5,ink,cyan,2)
  );
  const badge = group(0,19,-angle);
  badge.append(circle(0,0,12,ink,blue),text(0,5,label,ivory,16));
  item.append(badge);
  return item;
}

function mailbox(tide,mailed) {
  const slot = group(tide.post,postDepth);
  const tone = mailed ? cyan : amber;
  for (const side of [-1,1]) {
    const x = side*tide.gap;
    const piece = group(x,0);
    piece.append(rect(side<0 ? -26 : 0,-8,26,16,'#133047',4,tone),
      path('M0 -7V7',tone,3));
    slot.append(piece);
  }
  const envelope = group(-45,0);
  envelope.append(rect(-14,-10,28,20,tone,3),
    path('M-13 -8L0 2L13 -8M-13 8L-5 -1M13 8L5 -1',ink,1.8));
  slot.append(envelope);
  return slot;
}

export function painting(game,index,label,guides) {
  const art = scene(label);
  const hardware = stage(game.values);
  const board = game.board;
  const tide = board.tides[index];
  const report = game.report.reports[index];
  const trace = report.path;
  skyline(art,tide.y);
  canal(art,tide.y);
  tickLine(art,100,250,42,15);
  art.append(path('M'+hardware.mount.x+' 42V86','#81abc0',3),
    path('M316 345L283 402H349Z','#607693',3,'#193554'),
    circle(316,344,14,'#263e5e',blue,2));
  if (guides) {
    normal(art,trace[2],90,35);
    if (report.dry) normal(art,trace[4],90,38);
    if (trace.length>4) normal(art,trace[3],hardware.angle-90,32);
  }
  if (tide.post!=null) art.append(mailbox(tide,report.mailed));
  art.append(boat(game.sent ? 538 : 65,tide.y,game.sent));
  ray(art,trace,report.complete ? cyan : amber,3.5);
  art.append(
    lamp(source.x,source.y,0),
    mirror(hardware.mount,hardware.top,26,'A'),
    mirror(floor,hardware.angle,116,'B'),
    lantern(tide,report.complete,board.motif)
  );
  for (const point of trace.slice(2,-1)) art.append(circle(point.x,point.y,4,ivory));
  if (!report.complete) {
    const end = trace.at(-1);
    art.append(circle(end.x,end.y,7,ink,red,2),circle(end.x,end.y,2,red));
  }
  if (game.sent) {
    for (let i=0;i<8;i++) {
      art.append(glint(tide.goal-45+(i*23)%90,10+(i*41)%64,ivory,.75));
    }
  }
  return art;
}
