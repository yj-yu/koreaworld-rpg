import {source} from './north-kimchaek-kit.js';
import {foliagePaint} from './north-munak-leaves.js';

export const white=[499,34,0,0],path=[4,4,56,56],wood=[68,4,32,24];
export const cobs=[108,4,58,56],lime=[68,36,32,24];
export const hemp=[486,4,21,20];
function grain(g,r,b,c,a,e,n,x,z){
  g.fillStyle=c;g.fillRect(b[0]-3,b[1]-3,b[2]+6,b[3]+6);
  for(let i=0;i<n;i++){
    g.fillStyle=i%2?a:e;
    g.fillRect(b[0]+r()*(b[2]-x),b[1]+r()*(b[3]-z),.61+r()*x,.49+r()*z);
  }
}
function* kernels(g,r){
  const [x,y,w,h]=cobs;
  const colors=['#fac461','#ffe199','#f6ce86','#e5b152','#ebb46c'];
  g.fillStyle='#bb7331';g.fillRect(x-3,y-3,w+6,h+6);
  for(let i=0;i<167;i++){
    const length=7+r()*8;
    g.save();
    g.translate(x+1+r()*(w-2),y+1+r()*(h-2));
    g.rotate(r()*3.142);
    g.fillStyle='#995621';
    g.fillRect(-length*.516,-1.241,length,4.69);
    g.fillStyle=colors[i%colors.length];
    g.fillRect(-length*.5,-1.46,length,3.28);
    g.fillStyle='#ffecb4';g.fillRect(-length*.475,-1.51,length*.946,.94);
    g.fillStyle='#c88c38';
    for(let j=1;j<6;j++)g.fillRect(-length*.5+j*length/6,-.7,.48,2.443);
    g.restore();
    if(i%64===63)yield;
  }
}
export const blades=[324,4,43,56],foliage=[378,4,44,56];
export const stalk=[270,4,43,56],reed=[434,4,43,56];
function tuft(g,r,b,tones,wide){
  const [x,y,w,h]=b;
  g.clearRect(x-3,y-3,w+6,h+6);
  for(let i=0;i<51;i++){
    const a=x+3+r()*(w-6),v=a+(r()-.5)*5.46;
    const l=y+2+r()*(i>31?47:29);
    g.fillStyle=tones[r()*tones.length|0];
    g.beginPath();g.moveTo(a,y+h+1);
    const t=l+(h+y-l)*.417;
    g.quadraticCurveTo(a-.586,t,v,l);
    g.quadraticCurveTo(a+wide*.5,t,a+1.284,y+h+1);g.fill();
    if(wide>4){
      g.beginPath();g.ellipse(v,l+3,3.31,6.712,(v-a)*.08,0,6.284);g.fill();
    }
  }
}
function stalks(g,r,b,colors){
  const [x,y,w,h]=b;
  g.clearRect(x-3,y-3,w+6,h+6);
  for(let i=0;i<5;i++){
    const u=x+6+i*7.72,t=y+2+r()*12;
    g.fillStyle=colors[0];g.fillRect(u-1,t,1.973,y+h-t);
    g.fillRect(u-.919,t,2,5.272);
    for(let j=0;j<8;j++){
      const d=(j%2?1:-1)*(i%2?1:-1);
      const e=t+7+j*4.62,v=u+d*(6+r()*7);
      const a=Math.max(x+1,Math.min(x+w-1,v));
      g.fillStyle=colors[1+Math.floor(r()*3)];
      g.beginPath();g.moveTo(u,e);
      g.quadraticCurveTo(a-d*5,e-11,a,e-2);
      g.quadraticCurveTo(a-d*2,e-6,u,e+4);g.fill();
    }
  }
}
export function* paint(T){
  const a=document.createElement('canvas');a.width=512;a.height=64;
  const g=a.getContext('2d'),r=source(83651);
  g.fillStyle='#fff';g.fillRect(0,0,512,64);
  grain(g,r,path,'#b5a087','#796552','#e2caaa',505,2.182,1.573);yield;
  grain(g,r,wood,'#ac8d62','#86674f','#d2b985',53,10.268,.742);
  grain(g,r,lime,'#dddcd0','#c3c2b7','#f5f1df',126,3.11,1.934);yield;
  yield* kernels(g,r);
  tuft(g,r,blades,['#acaf4c','#52752a','#386928','#759332','#699237'],2.288);
  tuft(g,r,foliage,['#40691e','#889b36','#4d7428','#859942'],6.384);yield;
  stalks(g,r,stalk,['#c0bf57','#577626','#628f37','#94aa4a']);
  stalks(g,r,reed,['#ddc686','#9e6d36','#c1904b','#d7ae63']);
  yield* foliagePaint(g);
  grain(g,r,hemp,'#f8eddb','#dac6a7','#fffaed',85,2.455,.531);
  g.fillStyle='#99867139';
  for(let i=0;i<12;i++)g.fillRect(hemp[0]+i*1.826,4,.8,20);
  const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;
  return t;
}
