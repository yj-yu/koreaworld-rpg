// Artwork is drawn from the actual piece boundaries. Printed emblems and
// letters distinguish scraps even when their colours look alike.
const palettes = [
  ['#86314b','#254d66','#296356','#714771','#9d4c23','#35448b'],
  ['#903d29','#225d45','#403d72','#80435b','#275b7e','#73431b'],
  ['#156162','#8a3152','#3a4676','#963b17','#2b533b','#794b71'],
  ['#314873','#77416e','#276145','#913447','#245264','#7b4228'],
];
const ns = 'http://www.w3.org/2000/svg';
export const ink = (month,id)=>palettes[Math.floor((month%12)/3)][id];
export const letter = i=>String.fromCharCode(65+i);

function draw(svg,name,attrs,value) {
  const node = document.createElementNS(ns,name);
  for (const [key,val] of Object.entries(attrs)) node.setAttribute(key,val);
  if (value!=null) node.textContent = value;
  svg.append(node);
  return node;
}

function fabric(width,height) {
  const svg = document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 '+width+' '+height);
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('preserveAspectRatio','none');
  return svg;
}

function icon(frame,id) {
  const gold = '#ffd79d';
  const pen = {fill:'none',stroke:gold,'stroke-width':2};
  switch (id) {
    case 0:
      for (let i=0;i<6;i++) draw(frame,'ellipse',{...pen,cx:0,cy:-6,rx:3,ry:6,transform:'rotate('+i*60+')'});
      draw(frame,'circle',{r:4,fill:gold});
      break;
    case 1:
      draw(frame,'path',{...pen,d:'M-14 7 Q-9 -10 0 4 Q8 -13 14 7 M-10 10 Q-6 -1 0 10 Q6 -1 10 10 M-5 -4 Q0 -14 5 -4'});
      break;
    case 2:
      draw(frame,'path',{...pen,d:'M-11 10 Q-15 -10 11 -10 Q14 12 -11 10 L8 -7 M-5 -3 V5 H5'});
      break;
    case 3:
      draw(frame,'path',{...pen,d:'M0 -14 L11 0 0 14 -11 0 Z M0 -14 V14 M-11 0 H11'});
      break;
    case 4:
      draw(frame,'circle',{r:6,fill:gold});
      for (let i=0;i<8;i++) draw(frame,'path',{...pen,d:'M0 -9 V-13',transform:'rotate('+i*45+')'});
      break;
    case 5:
      draw(frame,'path',{...pen,d:'M-14 8 L-4 -10 7 8 Z M2 0 L7 -7 14 8 H7 M-9 0 L-5 2 -2 -1'});
      break;
  }
}

export function swatch(month,id) {
  const svg = fabric(36,36);
  draw(svg,'rect',{width:36,height:36,rx:6,fill:ink(month,id)});
  icon(draw(svg,'g',{transform:'translate(18 18)'}),id);
  return svg;
}

function tile(svg,month,id,x,y) {
  const frame = draw(svg,'g',{transform:'translate('+x+' '+y+')'});
  const fill = id===-2 ? '#5f6260' : id===-1 ? '#f1e0bb' : ink(month,id);
  draw(frame,'rect',{width:50,height:50,fill});
  if (id===-2) {
    draw(frame,'circle',{cx:25,cy:25,r:13,stroke:'#b9b59f',fill:'#283641','stroke-width':4});
    draw(frame,'path',{d:'M19 19 L31 31 M31 19 L19 31',stroke:'#b9b59f','stroke-width':2});
  } else if (id===-1) {
    draw(frame,'rect',{x:1,y:1,width:48,height:48,stroke:'#ad916a',fill:'none','stroke-dasharray':'3 3'});
  } else {
    for(let i=1;i<=9;i++) {
      draw(frame,'path',{d:'M0 '+i*5+'h50 M'+i*5+' 0v50',stroke:'#fff9d0',opacity:.055});
    }
    icon(draw(frame,'g',{transform:'translate(25 25)'}),id);
  }
  return frame;
}

const text = (svg,x,y,content,fill,size=16)=>draw(svg,'text',{
  x,y,fill,'font-size':size,'font-family':'system-ui,sans-serif',
  'font-weight':750,'text-anchor':'middle'
},content);

function edge(svg,p,q,stroke,width,dashes='none') {
  draw(svg,'line',{
    x1:p[0]*50,y1:p[1]*50,x2:q[0]*50,y2:q[1]*50,
    stroke,'stroke-width':width,'stroke-dasharray':dashes
  });
}

function stitchLine(svg,ends,highlight) {
  edge(svg,...ends,'#2b2620',5);
  edge(svg,...ends,highlight ? '#fff' : '#ffe0a5',highlight ? 3 : 2,highlight ? 'none' : '5 4');
}

function route(svg,thread) {
  const {strips,state,focus,start,reverse} = thread;
  if (reverse) {
    let previous = start;
    for (const {from,to} of state.path) {
      const elbow = [from[0],previous[1]];
      edge(svg,previous,elbow,'#793d21',4,'4 2');
      edge(svg,elbow,from,'#793d21',4,'4 2');
      previous = to;
    }
  }
  for(const [i,ends] of strips.entries()) {
    if (state.used & (1<<i)) stitchLine(svg,ends,false);
    else if (focus===i) stitchLine(svg,ends,true);
    else edge(svg,...ends,'#fcf7db',1.8,'2 3');
  }
  if (focus!==null) {
    strips[focus].forEach(([x,y],i)=>{
      draw(svg,'circle',{cx:x*50,cy:y*50,r:10,fill:'#fff',stroke:'#482c27','stroke-width':1.5});
      text(svg,x*50,y*50+5,i+1,'#3b2831',14);
    });
  }
  const [x,y] = state.tip;
  draw(svg,'circle',{cx:x*50,cy:y*50,r:12.5,fill:'none',stroke:'#ffc63e','stroke-width':4});
  if (focus===null || !strips[focus].some(([u,v])=>u===x&&v===y)) {
    draw(svg,'circle',{cx:x*50,cy:y*50,r:6,fill:'#ffd75a',stroke:'#482b19','stroke-width':2});
  }
}

function trim(svg,board,delivery) {
  const right=board.width*50, bottom=board.height*50;
  if (delivery===0) {
    draw(svg,'path',{d:'M'+right*.24+' 0 V-14 Q'+right*.24+' -58 '+right*.5+' -58 T'+right*.76+' -14 V0',fill:'none',stroke:'#b26b41','stroke-width':10});
  } else if (delivery===1) {
    draw(svg,'rect',{x:-5,y:-5,width:right+10,height:bottom+10,stroke:'#e0ba83','stroke-width':8,rx:8,fill:'none'});
    draw(svg,'rect',{x:4,y:4,width:right-8,height:bottom-8,stroke:'#ffeed0','stroke-width':2,'stroke-dasharray':'3 4',fill:'none'});
  } else {
    draw(svg,'path',{d:'M4 -7 L'+right*.5+' -43 '+(right-4)+' -7',stroke:'#efddaf','stroke-width':3,fill:'none'});
    draw(svg,'rect',{x:-12,y:-10,width:right+24,height:11,rx:5,fill:'#c28654'});
    for (let x=8;x<right;x+=16) {
      draw(svg,'path',{d:'M'+x+' '+bottom+' l-3 10 h6 z',fill:'#eabb71'});
    }
  }
}

export function picture(board,month,thread=null,delivery=null) {
  const {width,height,cells,pins} = board;
  const svg = fabric(width*50,height*50);
  if (thread) {
    const top=delivery===0 ? 70 : delivery===2 ? 55 : 18;
    svg.setAttribute('viewBox',[-18,-top,width*50+36,height*50+top+18].join(' '));
    svg.setAttribute('preserveAspectRatio','xMidYMid meet');
  }
  cells.forEach((id,i)=>{
    const x=i%width, y=Math.floor(i/width);
    const frame=tile(svg,month,thread?.reverse ? -1 : id,x*50,y*50);
    if (thread) return;
    if(id>=0 && cells.indexOf(id)===i) {
      draw(frame,'rect',{width:16,height:17,fill:'#191e22',rx:3});
      text(frame,8,13,letter(id),'#fff',13);
    }
    if(id===-1 && pins[i]!=null) {
      draw(frame,'path',{d:'M25 3 L47 25 25 47 3 25 Z',fill:ink(month,pins[i])});
      text(frame,25,31,letter(pins[i]),'#fff',18);
    }
  });
  if (thread) route(svg,thread);
  if (delivery!==null) trim(svg,board,delivery);
  return svg;
}
