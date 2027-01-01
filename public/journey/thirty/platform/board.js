// Paths are drawn in grid units. Buttons below duplicate the numbered
// hotspots for keyboards and small screens. No external fonts or art.
const inks = ['#69e4c6','#ffd082','#c0afff'];
const ns = 'http://www.w3.org/2000/svg';
const size = 52;
const half = size/2;
function svg(name,attrs,parent,label) {
  const node = document.createElementNS(ns,name);
  for (const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
  if (label!=null) node.textContent = label;
  parent?.append(node);
  return node;
}
function line(group,d,stroke,width=3,fill='none') {
  return svg('path',{d,stroke,fill,'stroke-width':width,
    'stroke-linecap':'round','stroke-linejoin':'round'},group);
}
function circle(group,cx,cy,r,fill) {
  return svg('circle',{cx,cy,r,fill},group);
}
function box(group,x,y,width,height,rx,fill) {
  return svg('rect',{x,y,width,height,rx,fill},group);
}
function lettering(group,label,x,y,fill,font=20) {
  return svg('text',{x,y,fill,'font-size':font,'font-weight':800,'text-anchor':'middle'},group,label);
}

function shelter(parent,x,y) {
  box(parent,x-17,y-8,34,24,3,'#132337');
  box(parent,x-15,y-12,30,24,3,'#384f62');
  line(parent,'M'+(x-15)+' '+(y-4)+'h30','#223a54',2);
  line(parent,'M'+(x-12)+' '+(y+7)+'v-6h24v6','#8ba0ab',3);
  box(parent,x-18,y-17,36,11,3,'#547286');
}
function tree(parent,x,y) {
  circle(parent,x+4,y+4,17,'#142e34');
  circle(parent,x,y,17,'#21514e');
  circle(parent,x-6,y-5,10,'#2f7061');
  line(parent,'M'+(x-5)+' '+(y-6)+'l5 7 6 -7','#639985',2);
}
function crossing(parent) {
  box(parent,-25,-24,50,48,1,'#415268');
  for (const x of [-17,-8,1,10]) box(parent,x,-13,5,26,1,'#bccbd3');
  circle(parent,16,-16,7,'#101d26');
  circle(parent,16,-16,4,'#80f9ba');
}
function stair(parent,editable) {
  const ink = editable ? '#f4c779' : '#bac9d5';
  line(parent,'M-16 12 h10 v-9 h10 v-9 h10 v-9',ink,4);
}
function lift(parent) {
  box(parent,-16,-20,32,40,4,'#193453');
  box(parent,-13,-16,26,32,2,'#7393bf');
  line(parent,'M-6 7 V-7 M-10 -3 l4 -5 4 5 M6 -7 V7 M2 3 l4 5 4 -5','#101f32',2);
}
function patch(parent,i,material,active) {
  const frame = box(parent,-22,-22,44,44,7,['#372f37','#4f402e','#245052'][material]);
  frame.setAttribute('stroke',active?'#fff':'#e2b778');
  frame.setAttribute('stroke-width',active?4:1.8);
  if (!material) {
    frame.setAttribute('stroke-dasharray','5 4');
    line(parent,'M-10 -10 L10 10 M-10 10 L10 -10','#b68b7f',2);
  } else if (material===1) stair(parent,true);
  else {
    for (const y of [-9,-3,3,9]) line(parent,'M-14 '+y+'h28','#8ddbcc',4);
  }
  circle(parent,-14,-14,11,active?'#fff':'#ffe0a2');
  lettering(parent,i,-14,-8,'#17273a',17);
}
function endpoint(parent,letter) {
  const start = letter.toUpperCase()===letter;
  const color = inks[letter.toUpperCase().charCodeAt(0)-65];
  if (start) circle(parent,0,0,17,color);
  else {
    box(parent,-18,-17,36,34,6,color);
    box(parent,-13,-13,26,6,2,'#304453');
    for (const x of [-12,6]) box(parent,x,16,6,4,1,'#081620');
  }
  lettering(parent,letter.toUpperCase(),0,start?7:11,'#122535',start?21:18);
}

export function board(model,selected,choose) {
  const {site,plan,focus,tick} = model;
  const width = site.width*size;
  const height = site.map.length*size;
  const root = svg('svg',{viewBox:'-3 -3 '+(width+6)+' '+(height+6),
    class:'ts-p-map','aria-hidden':'true',focusable:'false'});
  const x = i => i%site.width*size+half;
  const y = i => Math.floor(i/site.width)*size+half;
  box(root,0,0,width,height,8,'#142338');
  const faces = svg('g',{},root);
  const path = svg('g',{'pointer-events':'none'},root);
  const signs = svg('g',{},root);
  for (let i=0;i<site.cells.length;i++) {
    const c = site.cells[i];
    const at = {transform:'translate('+x(i)+' '+y(i)+')'};
    const floor = svg('g',at,faces);
    if (c==='#') {
      if (i%3===0) shelter(floor,0,0);
      else tree(floor,0,0);
      continue;
    }
    box(floor,-25,-25,50,50,3,'#334960');
    if (c==='.') {
      circle(floor,0,0,2,'#647a8e');
    } else if (/[1-9]/.test(c)) {
      const cell = svg('g',{...at,cursor:'pointer'},signs);
      const index = Number(c)-1;
      patch(cell,c,plan[index],index===selected);
      cell.addEventListener('click',()=>choose(index));
    } else if (/[a-cA-C]/.test(c)) endpoint(svg('g',at,signs),c);
    else if (c==='~') crossing(floor);
    else if (c==='=') lift(floor);
    else if (c==='^') stair(floor,false);
  }
  const trip = model.report.trips[focus];
  const sequence = [trip.start,...trip.steps.map(step=>step.cell)];
  const ink = inks[focus];
  if (trip.steps.length) {
    const points = sequence.map(i=>x(i)+','+y(i)).join(' ');
    for (const [stroke,w] of [['#10202d',10],[ink,6]]) {
      svg('polyline',{points,stroke,'stroke-width':w,'stroke-linejoin':'round',fill:'none'},path);
    }
    for (const {cell,delay} of trip.steps) {
      if (delay) {
        circle(path,x(cell)+11,y(cell)-14,10,'#141d2d');
        lettering(path,delay,x(cell)+11,y(cell)-9,'#ffdeb1',13);
      }
    }
  }
  const current = sequence[tick];
  if (current!=null) {
    const ring = circle(root,x(current),y(current),22,'none');
    ring.setAttribute('stroke',ink);
    ring.setAttribute('stroke-width',3);
    ring.setAttribute('pointer-events','none');
    ring.setAttribute('stroke-dasharray','4 3');
  }
  return root;
}
