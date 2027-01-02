import {check,position} from './capture.js';

const gold='#ffcd7e',mint='#83f0dc',ink='#111c35',paper='#fff7dd';
const tau=2*Math.PI;
function stroke(c,x,y,u,v,color,width=1) {
  c.beginPath();
  c.strokeStyle=color;
  c.lineWidth=width;
  c.moveTo(x,y);
  c.lineTo(u,v);
  c.stroke();
}
function shape(c,color,...points) {
  c.beginPath();
  c.fillStyle=color;
  for(const [x,y] of points) c.lineTo(x,y);
  c.closePath();
  c.fill();
}
function circle(c,x,y,r,color) {
  c.beginPath();
  c.fillStyle=color;
  c.arc(x,y,r,0,tau);
  c.fill();
}
function box(c,x,y,w,h,color) {
  c.fillStyle=color;
  c.fillRect(x,y,w,h);
}
function roof(c,x,y,width) {
  box(c,x+10,y,width-20,36,'#b26054');
  box(c,x+17,y,width-34,36,'#423756');
  for(let i=20;i<width-18;i+=11) {
    box(c,x+i,y+6,6,22,gold);
    stroke(c,x+i,y+17,x+i+6,y+17,'#833e38',2);
  }
  shape(c,'#142842',[x-8,y-7],[x+5,y-5],[x+23,y-16],[x+width-23,y-16],
    [x+width-5,y-5],[x+width+8,y-7],[x+width,y+3],[x,y+3]);
  stroke(c,x+21,y-17,x+width-21,y-17,mint,2);
  stroke(c,x,y+2,x+width,y+2,'#4b9b95',3);
}
function skyline(c,level) {
  const sky=c.createLinearGradient(0,0,0,170);
  sky.addColorStop(0,['#342559','#142b50','#191c4c','#0d1537'][level]);
  sky.addColorStop(1,['#fdb87d','#a46a88','#5e629d','#256789'][level]);
  box(c,-320,0,920,196,sky);
  circle(c,122+level*35,36,16,paper);
  for(let n=0;n<70;n++) {
    const x=(n*137)%920-320;
    circle(c,x,8+n*n%65,n%3===0?1.3:0.8,'#fff7ddbc');
  }
  for(let j=0;j<2;j++) {
    c.beginPath();
    c.moveTo(-320,168);
    for(let x=-320;x<=600;x+=6) {
      c.lineTo(x,94+j*16+10*Math.sin(x/37+j)+7*Math.sin(x/19)+2*Math.sin(x/6));
    }
    c.lineTo(600,168);
    c.fillStyle=j===0?'#35416d':'#293352';
    c.fill();
  }
  for(let n=0;n<31;n++) {
    const x=n*30-320;
    const y=85+13*(n%3)+16*Math.cos(n*5);
    box(c,x,y,27,160-y,n%2?'#192647':'#213054');
    for(let i=0;i<3;i++) for(let j=0;j<5;j++) {
      if((n+3*i+2*j)%4===0) box(c,x+4+7*i,y+7+j*9,4,5,'#ffdb98');
    }
  }
  box(c,-320,151,920,50,'#172440');
  if(level===0) {
    for(let i=-2;i<7;i++) roof(c,i*96-34,137+(i%2)*7,93);
  }
  if(level===1) {
    box(c,-320,146,920,55,'#16466a');
    stroke(c,-320,137,600,137,'#758599',5);
    for(let x=-320;x<600;x+=64) {
      box(c,x,138,10,12,ink);
      circle(c,x,130,3,gold);
      stroke(c,x,133,x,138,ink,2);
      for(let j=0;j<4;j++) stroke(c,x-j*2,153+8*j,x+4+j*2,153+8*j,'#f4d6a5aa');
    }
  }
  if(level===2) {
    for(let i=-2;i<5;i++) {
      const x=i*142;
      box(c,x,80,10,90,ink);
      box(c,x+92,80,10,90,ink);
      roof(c,x-5,65,112);
      stroke(c,x+5,98,x+97,98,mint,4);
      stroke(c,x+5,105,x+97,105,'#e89daf',4);
    }
  }
  if(level===3) {
    for(let i=-5;i<9;i++) {
      const x=i*70;
      stroke(c,x,113,x,159,ink,4);
      circle(c,x,109,11,'#254863');
      circle(c,x+9,120,9,'#27556a');
      const y=164+Math.sin(i)*4;
      circle(c,x+28,y,9,ink);
      box(c,x+16,y+6,24,22,ink);
      circle(c,x+52,y+5,7,ink);
      box(c,x+45,y+11,15,18,ink);
    }
    for(let i=-20;i<40;i++) {
      const y=43+13*Math.sin(i/4);
      stroke(c,i*16,y,(i+1)*16,43+13*Math.sin((i+1)/4),ink);
      circle(c,i*16,y+3,3,i%2?mint:gold);
    }
  }
}
function lantern(c,x,y,r) {
  const glow=c.createRadialGradient(x,y,1,x,y,r*3);
  glow.addColorStop(0,'#ffe7b6');
  glow.addColorStop(1,'#ffb55800');
  circle(c,x,y,r*3,glow);
  circle(c,x,y,r,gold);
  box(c,x-r*0.6,y-r-2,r*1.2,3,'#ae5a4a');
  box(c,x-r*0.6,y+r-1,r*1.2,3,'#ae5a4a');
  stroke(c,x,y-r,x,y+r,paper,2);
}
function actor(c,scene,x) {
  const {level,y}=scene;
  if(level===0) {
    shape(c,paper,[x-18,y],[x-4,y-3],[x-8,y-15],[x+9,y-5],[x+18,y-9],[x+10,y+3],[x-14,y+9]);
    shape(c,mint,[x-18,y],[x+6,y+1],[x-8,y+11]);
  } else if(level===1) {
    shape(c,'#a05650',[x-25,y],[x+25,y],[x+11,y+10],[x-14,y+10]);
    stroke(c,x,y,x,y-26,ink,3);
    lantern(c,x,y-18,7);
    for(let i=0;i<3;i++) stroke(c,x-6-i*3,y+16+7*i,x+6+i*3,y+16+7*i,gold,2);
  } else if(level===2) {
    shape(c,paper,[x-14,y],[x,y-16],[x+14,y],[x,y+17]);
    shape(c,'#ffa087',[x-14,y],[x,y-16],[x,y]);
    shape(c,mint,[x+14,y],[x,y+17],[x,y]);
    circle(c,x,y,3,ink);
    stroke(c,x,y+17,x-18,y+28,paper);
  } else lantern(c,x,y,11);
}
function context(canvas,w,h) {
  const c=canvas.getContext('2d');
  if(canvas.width!==w*2 || canvas.height!==h*2) {
    canvas.width=w*2;
    canvas.height=h*2;
  }
  c.setTransform(2,0,0,2,0,0);
  c.clearRect(0,0,w,h);
  return c;
}

const backdrops=new WeakMap();

// The skyline never moves during the preview. Keep one small background
// for each mounted screen. A new scene or a detached canvas releases it.
function background(canvas,c,level) {
  let picture=backdrops.get(canvas);
  if(!picture || picture.level!==level) {
    const layer=document.createElement('canvas');
    const ctx=context(layer,440,192);
    ctx.translate(105,0);
    skyline(ctx,level);
    picture={level,layer};
    backdrops.set(canvas,picture);
  }
  c.drawImage(picture.layer,0,0,440,192);
}

export function panorama(canvas,scene,time,p) {
  const c=context(canvas,440,192);
  const camera=position(scene,time,p.pan,p.offset/4);
  background(canvas,c,scene.level);
  c.save();
  c.translate(105,0);
  scene.marks.forEach((x,i)=>{
    stroke(c,x,20,x,180,'#f4e1b69e');
    c.fillStyle=paper;
    c.textAlign='center';
    c.font='bold 14px system-ui';
    c.fillText(i+1,x,17);
  });
  actor(c,scene,camera.x);
  c.strokeStyle=mint;
  c.lineWidth=2;
  c.strokeRect(camera.center-53,5,106,180);
  c.restore();
}

export function negatives(canvases,scene,p) {
  const results=check(scene,p);
  for(const [i,shot] of results.entries()) {
    const c=context(canvases[i],160,180);
    c.save();
    c.translate(80-shot.center,-6);
    skyline(c,scene.level);
    const n=Math.min(12,Math.ceil(shot.blur*2));
    for(let j=0;j<=n;j++) {
      c.globalAlpha=1/(j+1);
      actor(c,scene,shot.x+(j-n/2)*1.5);
    }
    c.restore();
    if(shot.ev!==0) {
      c.globalAlpha=1-2**(-Math.abs(shot.ev)/2);
      box(c,0,0,160,180,shot.ev>0?'#fff':'#000');
      c.globalAlpha=1;
    }
    for(const sign of [-1,1]) {
      const x=80+sign*scene.zone;
      stroke(c,x,4,x,26,mint,2);
      stroke(c,x,154,x,176,mint,2);
    }
  }
}
