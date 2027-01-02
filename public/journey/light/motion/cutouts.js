import {frames,cols,rows} from './drum.js';

export const paints=['#82f0db','#ffcd7e','#ff9eab'];
const tau=2*Math.PI;
const paper='#142339';
function polygon(c,coords,fill) {
  c.fillStyle=fill;
  c.beginPath();
  for(const [x,y] of coords) c.lineTo(x,y);
  c.closePath();
  c.fill();
}
function disk(c,x,y,r,fill) {
  c.fillStyle=fill;
  c.beginPath();
  c.arc(x,y,r,0,tau);
  c.fill();
}
function fish(c) {
  polygon(c,[[-9,4],[-20,11],[-20,-10],[-9,-4]],paints[0]);
  c.fillStyle=paints[0];
  c.beginPath();
  c.ellipse(1,0,16,10,0,0,tau);
  c.fill();
  polygon(c,[[-1,-5],[-9,1],[-1,6]],'#218491');
  disk(c,9,-2,2.5,paper);
}
function star(c) {
  const points=Array.from({length:10},(_,i)=>{
    const a=i*tau/10-Math.PI/2;
    const r=i%2?8:19;
    return [r*Math.cos(a),r*Math.sin(a)];
  });
  polygon(c,points,paints[1]);
  disk(c,0,-6,2,paper);
}
function kite(c) {
  polygon(c,[[0,-19],[14,-3],[0,17],[-14,-3]],paints[2]);
  polygon(c,[[0,-19],[14,-3],[0,-3]],'#fff3ce');
  polygon(c,[[0,-3],[-14,-3],[0,17]],'#fff3ce');
  disk(c,0,-3,3,paper);
}
function place(c,frame,i) {
  const p=frame[i];
  c.save();
  c.translate(25+50*p.x,25+50*p.y);
  c.rotate(tau*p.a/8);
  [fish,star,kite][i](c);
  c.restore();
}
export function stage(canvas,film,index,active,onion,editing) {
  const c=canvas.getContext('2d');
  c.save();
  c.scale(canvas.width/600,canvas.height/400);
  c.fillStyle=paper;
  c.fillRect(0,0,600,400);
  if(editing) {
    for(let x=0;x<cols;x++) for(let y=0;y<rows;y++) disk(c,x*50+25,y*50+25,2,'#516789');
    if(onion) {
      c.globalAlpha=0.23;
      place(c,film[(index+frames-1)%frames],active);
      place(c,film[(index+1)%frames],active);
      c.globalAlpha=1;
    }
  }
  for(let i=0;i<3;i++) if(i!==active) place(c,film[index],i);
  place(c,film[index],active);
  if(editing) {
    const p=film[index][active];
    c.strokeStyle=paints[active];
    c.lineWidth=2;
    c.strokeRect(p.x*50+2,p.y*50+2,46,46);
  }
  c.restore();
}
