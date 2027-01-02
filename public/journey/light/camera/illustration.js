import { measure } from './bench.js';

const gold='#ffcf7e', mint='#86f5de', pink='#ff9c9d', ink='#101828', white='#f8f4e8';
const tau=Math.PI*2;
function line(c,x,y,u,v,color,width=2,dashed=false) {
  c.beginPath();
  c.strokeStyle=color;
  c.lineWidth=width;
  c.setLineDash(dashed?[6,6]:[]);
  c.moveTo(x,y);
  c.lineTo(u,v);
  c.stroke();
  c.setLineDash([]);
}
function dot(c,x,y,r,color) {
  c.beginPath();
  c.fillStyle=color;
  c.arc(x,y,r,0,tau);
  c.fill();
}
function label(c,x,y,text,color=white) {
  c.fillStyle=color;
  c.font='bold 18px system-ui';
  c.textAlign='center';
  c.fillText(text,x,y);
}
function background(c) {
  c.fillStyle='#0b1221';
  c.fillRect(0,0,640,320);
  for(let i=0;i<=640;i+=20) {
    line(c,i,0,i,320,'#1a2940',1);
    if (i<320) line(c,0,i,640,i,'#1a2940',1);
  }
  line(c,12,160,628,160,'#5d789c',1,true);
}
function arrow(c,x,y,h,color) {
  line(c,x,y,x,y-h,color,5);
  const sign=Math.sign(h);
  const head=Math.min(Math.abs(h)*0.4,11);
  line(c,x,y-h,x-head*0.7,y-h+sign*head,color,4);
  line(c,x,y-h,x+head*0.7,y-h+sign*head,color,4);
}

// A tiny paper bird faces right on the object side. Both axes flip on
// projection. The arrow measures the full height of its card.
function bird(c,x,y,h) {
  c.save();
  c.translate(x,y);
  c.scale(h/80,h/80);
  c.fillStyle='#3c7a88';
  c.fillRect(-32,-40,64,80);
  c.fillStyle=white;
  c.beginPath();
  c.ellipse(-3,4,22,14,-0.32,0,tau);
  c.fill();
  dot(c,11,-12,11,white);
  dot(c,14,-15,2.5,ink);
  c.fillStyle=gold;
  c.beginPath();
  c.moveTo(20,-16);
  c.lineTo(31,-10);
  c.lineTo(20,-8);
  c.fill();
  line(c,-2,16,-3,28,gold,3);
  line(c,6,16,5,28,gold,3);
  line(c,-18,7,-4,3,'#598a9b',5);
  c.restore();
}
function box(c,b,p,t) {
  const r=measure(b,p);
  const unit=540/(p.distance+p.depth);
  const hole=50+p.distance*unit;
  const sy=8;
  const screen=590;
  const top=160-b.frame/2*sy;
  const bottom=320-top;
  c.fillStyle='#080c15';
  c.fillRect(hole,top,screen-hole,bottom-top);
  line(c,hole,top,screen,top,'#577493',4);
  line(c,hole,bottom,screen,bottom,'#577493',4);
  line(c,hole,top,hole,157,white,4);
  line(c,hole,bottom,hole,163,white,4);
  line(c,screen,top,screen,bottom,white,4);
  const y=160-p.offset*sy;
  bird(c,51,y,b.height*sy);
  c.save();
  c.beginPath();
  c.rect(hole,top,640-hole,bottom-top);
  c.clip();
  bird(c,screen,160-r.center*sy,r.height*sy);
  c.restore();
  const a=160-r.top*sy;
  const z=160-r.bottom*sy;
  line(c,50,y-b.height*sy/2,screen,a,gold);
  line(c,50,y+b.height*sy/2,screen,z,mint);
  dot(c,hole,160,3,white);
  const y1=160-b.target.bottom*sy;
  const y2=160-b.target.top*sy;
  line(c,615,y1,615,y2,pink,4,true);
  for (const v of [y1,y2]) line(c,602,v,624,v,pink);
  label(c,hole,26,t(['작은 구멍','Pinhole']),gold);
  label(c,562,296,t(['목표 범위','Target']),pink);
  label(c,80,296,t(['원본 카드','Card']),white);
}
function glass(c,b,p,t) {
  const r=measure(b,p);
  const u=490/(p.distance+p.screen);
  const sy=10, x=60+p.distance*u, end=550;
  const y=160-b.height*sy;
  const y1=160-r.chief*sy, y2=160-r.marginal*sy;
  const target=160-b.target.height*sy;
  c.fillStyle='#8cf2ff25';
  c.strokeStyle='#73d3e5';
  c.beginPath();
  c.ellipse(x,160,12,110,0,0,tau);
  c.fill();
  c.stroke();
  line(c,end,42,end,278,white,4);
  arrow(c,60,160,b.height*sy,white);
  arrow(c,end+26,160,b.target.height*sy,pink);
  line(c,60,y,x,y,gold);
  line(c,x,y,end,y2,gold);
  line(c,60,y,end,y1,mint);
  if (r.focused) arrow(c,end,160,r.height*sy,mint);
  else {
    for (const v of [y1,y2]) {
      dot(c,end,Math.max(42,Math.min(278,v)),6,v===y1?mint:gold);
    }
  }
  const f=x+p.focal*u;
  if (f<620) {
    dot(c,f,160,4,gold);
    label(c,f,146,'F',gold);
  }
  if (r.image>0 && r.image<p.screen) dot(c,x+r.image*u,160-r.height*sy,5,white);
  label(c,x,27,t(['볼록렌즈','Lens']),mint);
  label(c,531,303,t(['목표 크기','Target height']),pink);
  label(c,73,303,t(['물체','Object']));
  line(c,565,target,589,target,pink,2,true);
}

function stalls(c,i) {
  const colors=['#914947','#345883','#456459','#593f57'];
  c.fillStyle='#192239';
  c.fillRect(0,0,640,320);
  for(let j=0;j<12;j++) {
    const h=24+((i*7+j*17)%45);
    c.fillStyle='#293651';
    c.fillRect(j*56,h,50,120);
    c.fillStyle='#ffd07b';
    for(let k=0;k<4;k++) c.fillRect(j*56+k*10+6,h+10+(k%2)*8,4,7);
  }
  for(let j=0;j<4;j++) {
    c.fillStyle=colors[(i+j)%4];
    c.fillRect(j*160,117,157,132);
    c.fillStyle='#f0c795';
    c.fillRect(j*160+10,152,138,56);
    for(let k=0;k<8;k++) {
      c.fillStyle=k%2?'#ffc87b':'#c56058';
      c.fillRect(j*160+k*20,111,20,29);
      dot(c,j*160+k*20+10,140,10,c.fillStyle);
      dot(c,j*160+k*18+16,197-k%3*5,7,colors[(k+i)%4]);
    }
  }
  for(let j=0;j<10;j++) {
    const x=j*70,y=60+34*Math.sin(Math.PI*j/9);
    line(c,x,y,x+70,60+34*Math.sin(Math.PI*(j+1)/9),'#131927');
    dot(c,x,y+10,8,gold);
  }
  line(c,0,284,640,284,'#ffc87b',4,true);
}
function wheel(c,x,y) {
  dot(c,x,y,27,ink);
  dot(c,x,y,22,'#77839a');
  for(let a=0;a<tau;a+=tau/8) line(c,x,y,x+22*Math.cos(a),y+22*Math.sin(a),white,1);
}
function rider(c,x) {
  const y=253;
  wheel(c,x-41,y);
  wheel(c,x+41,y);
  for(const [a,b,d,e] of [
    [-41,0,-16,-39],[-16,-39,0,0],[0,0,-41,0],
    [0,0,25,-39],[25,-39,-16,-39],[41,0,19,-57],[12,-57,28,-57]
  ]) line(c,x+a,y+b,x+d,y+e,mint,5);
  line(c,x-16,y-43,x-9,y-89,ink,24);
  line(c,x-14,y-51,x+11,y-32,ink,12);
  line(c,x+11,y-32,x,y-3,ink,10);
  line(c,x-9,y-82,x+20,y-57,gold,8);
  dot(c,x-6,y-108,16,'#efb898');
  dot(c,x-9,y-116,14,ink);
}
// Apply the exposure to a single composited scene. Filtering every
// individual window or spoke allocates hundreds of temporary layers.
const buffers=new WeakMap();
function market(output,b,p) {
  let buffer=buffers.get(output);
  if(!buffer) {
    buffer=document.createElement('canvas');
    buffer.width=640;
    buffer.height=320;
    buffers.set(output,buffer);
  }
  const c=buffer.getContext('2d');
  const r=measure(b,p);
  c.save();
  stalls(c,b.level);
  const x=220+b.level*25;
  const n=Math.ceil(r.smear);
  for(let i=0;i<n;i++) {
    c.globalAlpha=1/(i+1);
    rider(c,x+i);
  }
  c.restore();
  output.save();
  output.filter='brightness('+Math.max(0.08,Math.min(4,r.brightness))+')';
  output.drawImage(buffer,0,0);
  output.restore();
  // These dots are a schematic gain cue, not a sensor noise prediction.
  for(let j=0;j<p.iso*190;j++) {
    dot(output,(j*157)%640,(j*j*17+j*97)%320,1.15,'#fffdde66');
  }
}

export function draw(canvas,b,p,t) {
  const c=canvas.getContext('2d');
  c.save();
  c.scale(canvas.width/640,canvas.height/320);
  background(c);
  [box,glass,market][b.mode](c,b,p,t);
  c.restore();
}
