import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { home } from './ballpark-plan.js';

function canvas(width,height) {
  const el=document.createElement('canvas');
  el.width=width;
  el.height=height;
  return el.getContext('2d');
}
function texture(ctx) {
  const t=new CanvasTexture(ctx.canvas);
  t.colorSpace=SRGBColorSpace;
  t.anisotropy=4;
  return t;
}

// Two small deterministic noise tiles repeated at different scales keep
// the outfield grain visible alongside the much larger mowing pattern.
function grain(c) {
  const tile=canvas(256,256), img=tile.createImageData(256,256);
  let seed=1982;
  for(let j=0;j<img.data.length;j+=4) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const v=seed>>>24;
    img.data.set([v,v,v,255],j);
  }
  tile.putImageData(img,0,0);
  const pattern=c.createPattern(tile.canvas,'repeat');
  c.save();
  c.globalCompositeOperation='soft-light';
  c.fillStyle=pattern;
  for(const size of [1,5,19]) {
    c.setTransform(size,0,0,size,0,0);
    c.globalAlpha=size===1 ? .33 : .075;
    c.fillRect(0,0,2048,2048);
  }
  c.restore();
}
// Rough mineral surface shared across the poured walls and balcony edges.
export function aggregate() {
  const c=canvas(256,256);
  c.fillStyle='#dedbd7'; c.fillRect(0,0,256,256);
  grain(c);
  c.fillStyle='#211f1b29'; c.fillRect(0,0,2,256);
  c.fillStyle='#fffdfb45'; c.fillRect(2,0,2,256);
  const map=texture(c);
  map.wrapS=map.wrapT=RepeatWrapping;
  return map;
}
export function turf(site,plan) {
  const c=canvas(2048,2048);
  c.scale(2048/180,2048/180);
  c.translate(90,90);
  const curve=(x,z,r,start=0,end=2*Math.PI)=>{
    c.beginPath();
    c.arc(x,z,r,start,end);
    c.fill();
  };
  const line=(a,b,w,color)=>{
    c.strokeStyle=color;
    c.lineWidth=w;
    c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
  };
  c.fillStyle='#33683e'; c.fillRect(-90,-90,180,180);
  const stripes=site.form==='fan' || site.form==='open';
  for(let j=-14;j<=14;j+=2){
    c.fillStyle='#83ac553e'; c.fillRect(j*7.15,-90,7.15,180);
    c.fillStyle='#173d2a22';
    if(stripes){
      c.strokeStyle='#bbe58724'; c.lineWidth=6;
      c.beginPath(); c.arc(0,home,(j+15)*6,0,2*Math.PI); c.stroke();
    } else c.fillRect(-90,j*7.15,180,7.15);
  }
  const clay=site.form==='box' ? '#b48a61' : '#ae6743';
  for(const side of [-1,1]) {
    const arc=plan.fences[side<0 ? 0 : 1];
    for(let i=1;i<arc.length;i++)line(arc[i-1],arc[i],9.6,'#995b43');
    for(const s of plan.sections.filter(s=>!s.out && s.side===side))
      line(s.field,s.end,7.1,'#98543a');
    line([0,home],[side*21,home-21],2.2,clay);
  }
  const d=27.432*Math.SQRT1_2;
  c.fillStyle=clay;
  c.beginPath(); c.arc(0,home-18.44,28.96,-Math.PI,0);
  c.lineTo(d+1,home-d+1);c.lineTo(-d-1,home-d+1);c.fill();
  c.save();
  c.translate(0,home); c.rotate(-Math.PI/4);
  c.fillStyle='#528040'; c.fillRect(1.14,-26.35,25.21,25.21);
  c.restore();
  c.fillStyle=clay;
  for(const x of [-1,1])curve(x*d,home-d,4);
  curve(0,home-2*d,3.95);curve(0,home,4.1);curve(0,home-18.44,2.75);
  c.fillStyle='#79433175';curve(0,home-19,1.08);
  for(const side of [-1,1]){
    const pole=plan.fences[side<0?0:1][0];
    line([0,home],pole,.132,'#faf9e4');
    line([side*19.8,home-15.4],[side*25.2,home-20.8],.1,'#faf9e4');
    c.fillStyle=clay;
    curve(11.1*side,home+3,1.95);
    c.strokeStyle='#f4eee1'; c.lineWidth=.105;
    c.strokeRect(side*.37,home-1.11,side*1.22,1.83);
    c.beginPath(); c.arc(11.1*side,home+3,1.65,0,Math.PI*2); c.stroke();
  }
  // Maintenance track, shaded edges and the walk to each dugout.
  for(const side of [-1,1]){
    line([side*16,home+9],[side*41,home-16],7.8,'#9c5b3d');
    line([side*16,home+9],[side*41,home-16],5.2,'#743b2f');
    const shadow=c.createLinearGradient(side*24,home-4,side*28,home);
    shadow.addColorStop(0,'#14121800');shadow.addColorStop(1,'#170c0a9f');
    line([side*17,home+8],[side*37,home-12],6.2,shadow);
  }
  grain(c);
  return texture(c);
}

export function signs(site) {
  const c=canvas(1024,1024);
  const rect=(x,y,w,h,color)=>{ c.fillStyle=color; c.fillRect(x,y,w,h); };
  function text(x,y,label,h,w,color='#f7f7ea') {
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
    c.font='bold '+h+'px system-ui,sans-serif';c.fillText(label,x,y,w);
  }
  rect(0,0,1024,1024,'#102431');
  // A live-looking but neutral pregame board. No sponsor artwork or team marks.
  const grad=c.createLinearGradient(0,0,989,370);
  grad.addColorStop(0,site.accent); grad.addColorStop(.56,'#142235'); grad.addColorStop(1,'#040e1e');
  c.fillStyle=grad;c.fillRect(0,0,1024,422);
  for(let i=0;i<48;i++) rect(26+i*21,15,13,4,i%2 ? '#cccbb8' : site.accent);
  text(496,88,site.name,72,940);
  rect(30,144,964,235,'#07101e');
  const heads=['1','2','3','4','5','6','7','8','9','R','H','E'];
  for(let i=0;i<heads.length;i++){
    const x=273+60*i;
    text(x,186,heads[i],35,50,i>8?'#f9bc58':'#ebf9ff');
    for(const y of [263,337])text(x,y,i>8?'0':'-',43,45,'#ffde8a');
  }
  for(let i=0;i<2;i++)text(139,261+74*i,i?'홈':'원정',40,163);
  for(const y of [221,298])rect(42,y,938,2,'#66889b');
  for(let y=0;y<420;y+=4)rect(0,y,1024,1,'#00000024');
  rect(0,422,1024,130,site.accent);
  text(512,488,site.name,86,952);
  rect(0,552,512,104,'#193748'); text(256,604,'중앙 출입구',66,469);
  rect(512,552,512,104,'#116654');text(768,604,'나가는 곳  ↑',67,470);
  for(let side=0;side<2;side++){
    const x=side*512;
    rect(x,656,512,98,site.accent);
    text(x+256,704,side?'3루  관람석':'1루  관람석',58,460);
  }
  rect(0,754,1024,96,'#0d332e');
  for(const [i,d] of [site.fence[0],site.fence[2],site.fence[4]].entries())text(168+i*336,802,String(d)+' m',64,280,'#fff6a8');
  rect(0,850,1024,76,'#132236');
  text(512,887,site.city+'    B A S E B A L L    P A R K',49,982);
  rect(0,926,1024,98,'#162125');
  for(let i=0;i<16;i++) {
    rect(64*i+2,929,60,90,'#2d4145');
    text(64*i+32,974,String(i+1).padStart(2,'0'),39,60);
  }
  return texture(c);
}

// Alpha mipmaps keep the fine twine from shimmering beyond the front rows.
export function netting() {
  const c=canvas(32,32);
  c.fillStyle='#fff';
  c.fillRect(0,0,1.4,32);
  c.fillRect(0,0,32,1.4);
  const map=texture(c);
  map.wrapS=map.wrapT=RepeatWrapping;
  return map;
}
