// Three addresses on Chongchun Street share the hall door, stone and
// paving textures. The dark vestibules and mirrored glazing differ.
import { paintHeritage as hall } from './north-sport-village.js';

export function paintHeritage(g,cell,lamps){
  if(![1,2,8,9,10,11,12,13,15].includes(cell))return hall(g,cell,lamps);
  let seed=432+cell*29;
  const unit=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function wash(a,b){
    const s=g.createLinearGradient(0,0,0,256);
    s.addColorStop(0,a);s.addColorStop(1,b);box(0,0,256,256,s);
  }
  function ball(x,y,r,c){
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  function line(u,v,x,y,w,c){
    g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(u,v);g.lineTo(x,y);g.stroke();
  }
  function label(text,y,w,h,c){
    g.save();g.translate(128,y);
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;
    g.font='bold 94px "Noto Sans KR", sans-serif';
    g.scale(w/(94*text.length),h/94);g.fillText(text,0,0);g.restore();
  }

  if(cell===1||cell===2||cell===13){
    const blue=cell===2,smoke=cell===1,n=smoke?6:4;
    if(!lamps){
      if(smoke)wash('#354142','#182022');
      else if(blue)wash('#1b4f75','#568599');
      else wash('#456578','#7695a1');
      for(let i=0;i<46;i++){
        const x=unit()*264,y=unit()*60+157;
        box(x,y,21,256-y,'rgba(18,37,32,.13)');
        ball(x,y,7+unit()*25,'rgba(13,38,39,.136)');
      }
      for(let j=-44;j<280;j+=86)line(j,187,j+114,21,22,'rgba(186,220,224,.036)');
    }
    for(let i=0;i<n;i++){
      const w=256/n,x=i*w,t=unit();
      if(lamps){
        if(t>.65){
          box(x+3,16,w-6,227,smoke?'#70513a':'#726c54');
          box(x+7,27,w-14,7,'#e1d7b7');
          if(t>.76)box(x+5,85,w-10,144,'#3d3933');
        }
      }else{
        box(x,0,w,256,'rgba(174,212,213,'+(t*.153)+')');
        box(x,0,2.5,256,smoke?'#10181d':'#203d46');
        box(x+2.5,0,1.35,256,'#798a93');
      }
    }
    if(smoke)for(let i=0;i<5;i++)box(0,i*51,256,2.4,lamps?'#120e0e':'#142126');
    if(cell===13){
      const y=134;
      box(0,y,256,3,lamps?'#090a0b':'#354f57');
      if(!lamps){
        box(65,y,62,113,'#1e2a34');box(65,y,62,79,'#73909c');
        box(65,y+76,62,3,'#b4cad1');
      }
    }
    return true;
  }
  const factory='평양체육기자재공장';
  if(cell===8){
    if(!lamps)box(0,0,256,256,'#eee9dc');
    const c=lamps?'#402d15':'#604128';
    label(factory.slice(0,-2),92,242,68,c);
    label(factory.slice(-2),177,83,69,c);
  }else if(cell===9){
    if(lamps)return true;
    // Cast ball on the diagonal stripe. Grooves leave a three-part seam.
    ball(128,128,128,'#472d26');ball(128,128,118,'#b79968');ball(128,128,110,'#584435');
    for(let i=0;i<3;i++){
      g.save();g.translate(128,128);g.rotate(i*Math.PI*2/3);
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-18,-42,36,-89);
      g.strokeStyle='#b99b70';g.lineWidth=11;g.stroke();g.restore();
    }
  }else if(cell===10){
    if(!lamps)box(0,0,256,256,'#a4312b');
    label(factory,123,242,149,lamps?'#713327':'#fff1d6');
  }else if(cell===11){
    // Small windows in the recessed brick elevation.
    if(!lamps)box(0,0,256,256,'#793d3c');
    for(let i=0;i<8;i++){
      const x=32*i,t=unit();
      if(!lamps){
        box(x+5,42,23,146,'#502224');
        box(x+6,48,21,134,t>.66?'#404749':'#232d2e');
        box(x+16,48,1.21,134,'#121e22');box(x+5,188,23,6,'#a26865');
      }else if(t>.79)box(x+7,51,19,129,'#a17b56');
    }
  }else if(cell===12){
    if(lamps)return true;
    box(0,0,256,256,'#dc883e');
    for(const y of [34,93,152,211]){
      g.strokeStyle='#493430';g.lineWidth=5;g.beginPath();g.moveTo(0,y);
      g.bezierCurveTo(80,y-41,171,y+41,256,y);g.stroke();
    }
    box(126,0,4,256,'#493430');
  }else if(!lamps){
    box(0,0,256,256,'#af693f');
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      const u=unit();
      box(i*16+.79,j*16+.84,14.9,14.8,'rgb('+Math.floor(198+u*27)+','+Math.floor(120+u*25)+',73)');
      box(i*16+.83,j*16+.81,14.5,.84,'#edaa75');
    }
  }
  return true;
}
