import { centre, radius, screen } from './prism.js';
import { rad } from './optics.js';
import { circle, cyan, fog, gradient, group, indigo, ink, ivory, lamp, normal, path,
  ray, rect, red, route, scene, text } from './drawing.js';

const colours = [red,indigo];

function docks(art,board,rays) {
  art.append(rect(screen,0,160,420,'#0b192e'),path('M480 0V420',fog,2));
  // Two independent scales keep the docks legible even for targets
  // closer than one rendered pixel on the small-screen view.
  rays.forEach((item,i) => {
    const x = 527+i*70;
    const tone = colours[i];
    const lane = group(x,0);
    lane.append(rect(-25,0,50,420,'#12243d',0,'#304565'));
    for (let y=0; y<=420; y+=10) {
      lane.append(path('M-24 '+y+'h'+(y%50===0 ? 12 : 5),'#476681',1.5));
    }
    if (item.enabled) {
      const y = item.target;
      lane.append(
        rect(-22,y-board.half,44,2*board.half,item.met ? cyan : tone,1),
        rect(-21,y-12,42,24,'none',6,item.met ? cyan : tone)
      );
    }
    if (item.y != null) {
      lane.append(path('M'+(screen-x)+' '+item.y+'H0',tone,1.5,'none',{'stroke-dasharray':'4 4'}),
        circle(0,item.y,6,ink,tone,3));
    }
    const labelY = item.target > 190 ? 37 : 395;
    lane.append(text(0,labelY,i ? '436' : '656',tone,19));
    if (item.met) lane.append(path('M-8 '+(labelY+9)+'l6 6l11 -12',cyan,2));
    art.append(lane);
  });
}

function harbour(art) {
  const sea = gradient(art,'wa-harbour',[[0,'#254963'],[100,'#0e2742']]);
  art.append(
    circle(65,50,27,'#dce2cb'),circle(76,42,24,'#0f1e37'),
    path('M0 358L93 320L130 347L196 326L249 360L308 338L400 356L480 311V420H0Z','none',0,'#1e3853'),
    rect(0,356,480,64,sea)
  );
  for (let i=0;i<31;i++) {
    const x = i*i*17%456, y = 360+i*19%60;
    art.append(path('M'+x+' '+y+'h'+(10+i%14),'#40728a',2));
  }
  const tower = group(93,365);
  tower.append(path('M-18 0L-11 -62H11L18 0Z','#688ca7',2,'#a2afbc'),
    path('M-14 -34L12 -48L14 -30L-16 -14Z','none',0,'#be6a63'),
    rect(-12,-77,24,15,'#ffe3a9',2),
    path('M-16 -78L0 -94L16 -78Z M-16 -62H16','#456180',3,'#7e4b57'),
    path('M-5 -62V-77 M5 -62V-77','#334967',3));
  art.append(tower);
}

export function harbourPrism(board,result,label,showNormals) {
  const art = scene(label);
  harbour(art);
  for (let i=0; i<72; i++) {
    const tick = group(centre.x,centre.y,i*5);
    tick.append(path('M0 -'+(radius+8)+'v'+(i%3===0 ? -9 : -4),'#6783a5',1.7));
    art.append(tick);
  }
  const tri = result.edges.map(e => e.start);
  const glass = gradient(art,'wa-prism',[[0,'#75dddc69'],[50,'#458bbc66'],[100,'#3d53a891']]);
  art.append(
    path(route(tri)+'Z','#91dae6',3,glass),
    path(route(tri.map(p => ({x:p.x*.9+centre.x*.1,y:p.y*.9+centre.y*.1})))+'Z','#afecfa66',1.6),
    circle(centre.x,centre.y,5,'none','#a2dbeb',2),
    circle(tri[0].x,tri[0].y,6,cyan)
  );
  const origin = result.rays[0].path[0];
  if (showNormals) {
    for (const hit of result.rays[0].events) {
      normal(art,hit.point,Math.atan2(hit.normal.y,hit.normal.x)/rad,33);
    }
  }
  for (const [i,item] of result.rays.entries()) {
    ray(art,item.path,colours[i],i ? 2.6 : 4.5);
    for (const hit of item.events) {
      if (hit.reflected) art.append(circle(hit.point.x,hit.point.y,6,ivory,colours[i],2));
    }
  }
  const first = result.rays[0].path[1];
  if (first) art.append(path(route([origin,first]),ivory,3));
  art.append(lamp(origin.x,origin.y,0));
  docks(art,board,result.rays);
  return art;
}
