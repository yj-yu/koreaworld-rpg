import { lettering } from './north-hoeryong-walk-type.js';

export function printShop(T){
  if(!globalThis.document?.createElement)return;
  const sheet=document.createElement('canvas');
  sheet.width=512;sheet.height=160;
  const p=sheet.getContext('2d');
  if(!p)return;
  let seed=211;
  const toss=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  p.fillStyle='#fff';p.fillRect(0,0,348,160);
  p.fillStyle='#f7f6f1';p.fillRect(0,0,328,49);
  for(const [x,w,shade]of [[0,122,32],[124,107,54],[233,88,43]]){
    p.save();p.beginPath();p.rect(x,54,w,106);p.clip();
    p.fillStyle='#f4f2ee';p.fillRect(x,54,w,106);
    for(let i=0;i<w*26;i++){
      const d=i<w?9:1.3,alpha=i<w ? .055 : toss()*.22;
      const c=toss()<.36?255:shade;
      p.fillStyle='rgba('+c+','+c+','+c+','+alpha+')';
      p.fillRect(x+w*toss()-d*.4,53+106*toss(),d,d*toss()+.3);
    }
    for(let i=0;i<30;i++){
      p.fillStyle='rgba(77,60,49,'+toss()*.119+')';
      p.fillRect(x+w*toss(),55,.35+2*toss(),18+70*toss());
    }
    p.restore();
  }
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
    p.fillStyle='#b9b5ac';p.fillRect(4+i*38,60+j*31,1,33);
    p.fillStyle='#afa99e';p.fillRect(4,60+j*31,117,1);
    p.fillStyle='#fffcf3';p.fillRect(5,61+j*31,115,1);
  }
  if(typeof Path2D==='function')lettering(p);
  willow(p,toss);
  const map=new T.CanvasTexture(sheet);
  map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
  return map;
}

function willow(p,toss){
  p.lineCap='round';
  for(let i=0;i<67;i++){
    const x=359+141*toss(),twig=24+toss()*117,amp=toss()*7-3;
    const pos=h=>x+amp*h/twig+Math.sin(h*.08+i)*1.67;
    p.beginPath();p.moveTo(x,0);
    for(let h=0;h<twig;h+=5)p.lineTo(pos(h),h);
    p.strokeStyle='#686146';p.lineWidth=1.25;p.stroke();
    for(let h=6;h<twig;h+=3.57+toss()*3.4){
      p.beginPath();p.strokeStyle=['#7a963d','#96a640','#536c31','#587332','#657f35'][Math.floor(toss()*5)];
      p.lineWidth=1.4+toss()*2.9;
      const u=pos(h),v=u+(toss()<.5?-1:1)*(1.7+5*toss());
      p.moveTo(u,h);p.quadraticCurveTo(v,h+3,v,h+5+toss()*7);p.stroke();
    }
  }
}
