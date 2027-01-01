// All artwork uses local coordinates. Station letters correspond to the
// button names even when several routes overlap or colour is unavailable.
const ns = 'http://www.w3.org/2000/svg';
const ink = '#142f3a';
const paper = '#fff6dd';
const blue = '#4dbece';
const lemon = '#f5be57';
const coral = '#ee805f';

function add(parent, tag, attrs) {
  const child = document.createElementNS(ns, tag);
  for (const [key, v] of Object.entries(attrs)) child.setAttribute(key, v);
  parent.append(child);
  return child;
}
function canvas(parent, width, height, label) {
  return add(parent, 'svg', {
    viewBox:'0 0 ' + width + ' ' + height, role:'img', 'aria-label':label,
    'font-family':'system-ui,sans-serif', 'stroke-linejoin':'round', 'stroke-linecap':'round'
  });
}
function rect(svg, x, y, width, height, fill, rx = 0) {
  add(svg,'rect',{x,y,width,height,fill,rx});
}
function path(svg, d, fill = 'none', stroke = ink, width = 2) {
  add(svg,'path',{d,fill,stroke,'stroke-width':width});
}
function oval(svg, cx, cy, rx, ry, fill, stroke = 'none') {
  add(svg,'ellipse',{cx,cy,rx,ry,fill,stroke,'stroke-width':2});
}
function text(svg, x, y, value, fill = ink, size = 14) {
  add(svg,'text',{x,y,fill,'text-anchor':'middle','font-size':size,'font-weight':700}).textContent = value;
}
export function letter(id) {
  return String.fromCharCode(65 + id);
}

export function dish(parent, item, label) {
  const svg = canvas(parent,320,135,label);
  rect(svg,0,0,320,135,'#b1e5d7',12);
  for (let x=12; x<310; x+=16) {
    path(svg,'M'+x+' 13v109','none','#9ad7ca',3);
  }
  rect(svg,14,13,35,38,ink,7);
  text(svg,31,39,letter(item.id),paper,21);
  oval(svg,167,111,75,11,'#70beaf');
  const centers = {tray:55,plate:67,bowl:51,cup:33};
  if (item.kind === 'tray') {
    path(svg,'M84 23h152l30 65v8l-12 10H66L54 96v-8z',blue);
    path(svg,'M84 23h152l30 65-12 9H66l-12-9z',paper);
    path(svg,'M91 32h138l20 50H70z','#ffdfa6');
    path(svg,'M188 32l6 50m-3-26h48');
  } else if (item.kind === 'plate') {
    oval(svg,160,75,96,36,blue,ink);
    oval(svg,160,67,100,36,paper,ink);
    oval(svg,160,67,73,24,'#ffdfa6',ink);
    oval(svg,160,69,64,18,paper);
  } else if (item.kind === 'bowl') {
    path(svg,'M123 95v13q37 13 74 0V95z',paper);
    path(svg,'M76 51C86 130 234 130 244 51Z',blue);
    path(svg,'M91 77q69 36 138 0','none',paper,4);
    oval(svg,160,51,84,23,paper,ink);
    oval(svg,160,51,74,18,'#ffdfa6',ink);
  } else {
    path(svg,'M193 48C270 26 247 96 197 91l1-10c35 0 44-37 0-21Z',paper);
    path(svg,'M114 33l10 72q36 19 72 0l10-72z',blue);
    path(svg,'M118 58q42 22 84 0v31q-42 21-84 0z',paper);
    oval(svg,160,33,46,14,paper,ink);
    oval(svg,160,33,38,9,'#ffdfa6',ink);
  }
  const y = centers[item.kind];
  if (item.action === 'scrape') {
    for (const [x,dy] of [[153,-2],[162,4],[173,0],[141,3]]) oval(svg,x,y+dy,6,3,'#bc542e');
    path(svg,'M147 '+y+'q12 -6 17 0t13 -4','none','#367967',4);
  } else if (item.action === 'reserve') {
    const left = item.kind === 'cup' ? 114 : item.kind === 'tray' ? 75 : 84;
    path(svg,'M'+left+' '+y+'l20 3 -5 9 19 1 -8 12 14 5','none','#a4342c',4);
    path(svg,'M'+(left+16)+' '+(y+13)+'l-12 4','none','#a4342c',3);
  } else {
    path(svg,'M188 13q0 13 12 13-12 0-12 13 0-13-12-13 12 0 12-13Z',paper);
  }
}

export function timeline(parent, game, line, label) {
  const h = game.racks.length * 26 + 26;
  const svg = canvas(parent,320,h,label);
  rect(svg,0,0,320,h,paper,10);
  const limit = game.racks.reduce((sum,r)=>sum+r.wash+r.dry,0);
  const scale = 265 / limit;
  for (let i=0; i<=limit; i+=5) {
    const x = 28 + scale*i;
    path(svg,'M'+x+' 9V'+(h-20),'none','#d8ceb8',1);
    text(svg,x,h-5,i,ink,12);
  }
  for (let i=0; i<game.racks.length; i++) {
    const row = line.rows[i], y = i*26+6;
    if (!row) {
      rect(svg,28,y+7,264,4,'#e7dcc6',2);
      continue;
    }
    text(svg,14,y+15,letter(row.id));
    const x = 28+row.begin*scale;
    rect(svg,x,y,(row.wet-row.begin)*scale,18,blue,4);
    path(svg,'M'+(28+row.wet*scale)+' '+(y+9)+'H'+(28+row.transfer*scale),'none',ink,1);
    rect(svg,28+row.transfer*scale,y,(row.dry-row.transfer)*scale,18,lemon,4);
    text(svg,43+row.dry*scale,y+14,row.dry,ink,12);
  }
}

export function map(parent, game, state, label) {
  const svg = canvas(parent,320,171,label);
  rect(svg,0,0,320,171,'#d4edd9',12);
  const pos = ([x,y]) => [x*38+8,y*33+4];
  for (let i=1; i<=7; ++i) {
    const x=pos([i,0])[0];
    path(svg,'M'+x+' 16V153','none',paper,12);
  }
  for (let i=1; i<=4; ++i) {
    const y=pos([0,i])[1];
    path(svg,'M21 '+y+'H299','none',paper,12);
  }
  const start = pos(game.start);
  const line = (ids, color, closed) => {
    let d='M'+start.join(' ');
    for (const id of ids) {
      const [x,y] = pos(game.racks[id].pos);
      d += 'H'+x+'V'+y;
    }
    if (closed) d+='H'+start[0]+'V'+start[1];
    path(svg,d,'none',color,4);
  };
  const done = new Set();
  for (const {stops} of state.trips) {
    line(stops.map(s=>s.id),'#529c92',true);
    stops.forEach(s=>done.add(s.id));
  }
  if (state.load.length) line(state.load,coral,false);
  game.racks.forEach(({pos:point},id)=>{
    const [x,y]=pos(point);
    rect(svg,x-12,y-9,24,21,done.has(id)?'#236256':ink,3);
    rect(svg,x-15,y-15,30,8,state.load.includes(id)?coral:lemon,3);
    for (const dx of [-8,0,8]) rect(svg,x+dx-2,y-15,4,8,paper);
    text(svg,x,y+7,letter(id),paper,13);
  });
  const [x,y]=start;
  rect(svg,x-16,y-14,32,26,ink,6);
  rect(svg,x-11,y-9,22,4,blue,1);
  oval(svg,x,y+3,6,6,paper);
  oval(svg,x,y+3,4,4,blue);
}
