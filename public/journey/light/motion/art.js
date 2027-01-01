import {sample,ticks} from './physics.js';

const cream='#f8f4e8',amber='#ffcd7e',mint='#83f0dc',muted='#526982',navy='#0b1423';
const tau=2*Math.PI;
function dot(c,x,y,r,fill) {
  c.fillStyle=fill;
  c.beginPath();
  c.arc(x,y,r,0,tau);
  c.fill();
}
function line(c,x,y,xx,yy,width,stroke) {
  c.strokeStyle=stroke;
  c.lineWidth=width;
  c.beginPath();
  c.moveTo(x,y);
  c.lineTo(xx,yy);
  c.stroke();
}
function setup(canvas,w,h) {
  canvas.width=w*2;
  canvas.height=h*2;
  const c=canvas.getContext('2d');
  c.scale(2,2);
  c.fillStyle=navy;
  c.fillRect(0,0,w,h);
  return c;
}
function label(c,x,y,text,color=cream,font=20) {
  c.fillStyle=color;
  c.font='bold '+font+'px system-ui';
  c.textAlign='center';
  c.fillText(text,x,y);
}
export function mini(canvas,model,id) {
  const c=setup(canvas,152,100);
  const f=model.frames[id];
  const x=14+124*f.time/model.flight.end;
  const y=77-64*f.y/model.flight.apex;
  line(c,0,87,152,87,3,muted);
  for(let i=0;i<7;i++) line(c,14+i*20,87,14+i*20,94,2,muted);
  dot(c,x,y,10,amber);
  dot(c,x-3,y-3,3,cream);
}
function flight(c,model,p,frame,t) {
  const {flight,frames}=model;
  const x=f=>46+548*f.time/flight.end;
  const y=f=>213-148*f.y/flight.apex;
  line(c,25,231,615,231,4,muted);
  for(let i=0;i<model.count;i++) {
    const left=46+548*i/(model.count-1);
    line(c,left,231,left,239,3,cream);
  }
  const current=p.frames.length?p.frames[frame%p.frames.length]:null;
  for(const id of p.frames) {
    const f=frames[id];
    line(c,x(f),y(f),x(f),231,1,muted);
    dot(c,x(f),y(f),8,muted);
  }
  if(current!==null) {
    const f=frames[current];
    dot(c,x(f),y(f),16,amber);
    dot(c,x(f)-5,y(f)-6,4,cream);
    label(c,320,32,t(['필름 칸','Film frame'])+' '+(frame%p.frames.length+1)+' / '+p.frames.length,mint);
  } else label(c,320,119,t(['아래에서 첫 사진을 고르세요.','Choose the first photograph below.']));
  label(c,320,270,t(['시간이 지나는 방향','Time runs this way'])+' →');
}
function wheelFace(c,x,y,r,n,phase,marked) {
  dot(c,x,y,r+6,muted);
  dot(c,x,y,r,navy);
  for(let k=0;k<n;k++) {
    const a=tau*(k+phase)/n-Math.PI/2;
    const xx=x+r*Math.cos(a),yy=y+r*Math.sin(a);
    const color=marked && !k?amber:mint;
    line(c,x,y,xx,yy,5,color);
    dot(c,xx,yy,6,color);
  }
  dot(c,x,y,12,cream);
}
function wheelFrame(c,model,p,frame,t) {
  const {spokes}=model;
  const s=sample(spokes,p.rpm,p.fps);
  const phase=frame*s.step;
  // Continuous reference at the centre of the exposure and comparison
  // sample. Separating these views distinguishes true and apparent spin.
  wheelFace(c,160,128,89,spokes,phase,true);
  wheelFace(c,480,128,89,spokes,phase,false);
  label(c,160,261,t(['기준 살 표시','Marked spoke']),amber);
  label(c,480,261,t(['같은 무늬','Identical spokes']),mint);
  line(c,320,30,320,230,2,muted);
}

function trace(c,model,x,first,last,tint) {
  const at=i=>{
    const p=model.at(i);
    return {x:x+p.x*114,y:128-94*p.y};
  };
  c.strokeStyle=tint;
  c.lineWidth=3;
  c.beginPath();
  for(let n=0;n<=32*(last-first);n++) {
    const v=at(first+n/32);
    if(n) c.lineTo(v.x,v.y);
    else c.moveTo(v.x,v.y);
  }
  c.stroke();
  for(let i=first;i<=last;i++) {
    const p=at(i);
    dot(c,p.x,p.y,3,cream);
  }
  const start=at(first),end=at(last);
  dot(c,start.x,start.y,9,amber);
  c.fillStyle=cream;
  c.fillRect(end.x-7,end.y-7,14,14);
  c.strokeStyle=navy;
  c.lineWidth=2;
  c.strokeRect(end.x-7,end.y-7,14,14);
}

function light(c,model,p,frame,t) {
  trace(c,model,160,model.open,model.close,'#dca9ff');
  trace(c,model,480,p.open,p.close,mint);
  const q=model.at(frame%ticks);
  for(const x of [160,480]) {
    c.beginPath();
    c.arc(x+q.x*114,128-94*q.y,13,0,tau);
    c.strokeStyle=amber;
    c.stroke();
  }
  label(c,160,262,t(['기준 궤적','Reference']), '#dca9ff');
  label(c,480,262,t(['시험 촬영','Your exposure']),mint);
  line(c,320,30,320,230,2,muted);
}
export function preview(canvas,b,p,frame,t) {
  const c=setup(canvas,640,288);
  [flight,wheelFrame,light][b.mode](c,b.model,p,frame,t);
}
