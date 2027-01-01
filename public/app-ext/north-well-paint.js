import { sandAndGravel } from './north-well-earth.js';
import { tideMarks } from './north-well-wash.js';
// Shared sheet for three kinds of headwall, steps and containers.
// Coordinates leave gutters for minification and a white corner for unpainted parts.
export const blank=[495,366,0,0],cast=[6,6,244,116],paving=[262,6,244,244];
export const rock=[6,134,244,116],plank=[262,390,244,116];
export const iron=[6,262,156,116],cord=[174,262,82,116],tin=[268,262,134,116];
export const water=[414,262,92,80];

export function wellPaint(T,kind){
  let seed=2886233;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=512;
  const c=canvas.getContext('2d');
  const fill=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  const line=(color,w,x,y,u,v)=>{
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  };
  fill('#fff',0,0,512,512);
  function tile([x,y,w,h],base,draw){
    c.save();c.translate(x,y);
    c.beginPath();c.rect(-4,-4,w+8,h+8);c.clip();
    fill(base,-4,-4,w+8,h+8);draw(w,h);
    c.restore();
  }
  function grain(w,h,n,dark,light){
    for(let j=0;j<n;j++)fill(j%3?dark:light,rand()*w,rand()*h,.4+rand()*2,.45+rand()*1.5);
  }
  function fracture(x,y,bias,steps){
    for(let j=0;j<steps;j++){
      const u=x+rand()*10-5+bias,t=y+rand()*6;
      line('#ffefd283',1,x+1,y,u+1,t);
      line('#3c352ac7',.44+rand()*.65,x,y,u,t);x=u;y=t;
    }
  }
  tile(cast,'#b5a792',(w,h)=>{
    for(let j=0;j<130;j++){
      const x=rand()*w,l=rand()**4;
      fill('#f0ecce29',x,0,2+7*rand(),15+56*l);
      line('#5b50342e',.7+rand(),x+1,0,x,49*l);
      fill('#56574429',x,h-12-29*rand(),1+rand()*8,54);
    }
    grain(w,h,2390,'#473b332f','#fef4d393');
    for(let i=0;i<6;i++)fracture(rand()*w,-3,1,5+rand()*14);
    for(let i=0;i<8;i++)fill('#342f3037',-2,h-i*3,w+4,4);
  });
  tile(paving,kind==='path'?'#a39c84':'#bdb4a4',(w,h)=>{
    // Slips of the trowel and a darker patch beside the drain.
    for(let i=0;i<118;i++){
      const x=rand()*w,y=rand()*h;
      line(i%2?'#71634b24':'#f7f3dd51',.3+rand(),x-28,y,x+12,y-2);
    }
    for(let i=0;i<38;i++){
      const x=w*.48+rand()*58,y=rand()*h;
      fill('#443c3014',x,y,18+rand()*14,rand()*53);
    }
    grain(w,h,6816,'#352f2b25','#fffbe180');
    fracture(41,4,3,33);fracture(145,-2,4,37);
    fracture(207,67,-2,22);
    fracture(19,105,3,36);fracture(89,192,-2,23);
    tideMarks(c,kind,rand);
  });
  tile(rock,'#9e9787',(w,h)=>{
    for(let i=0;i<127;i++){
      const x=w*rand(),y=h*rand();
      line(i%2?'#f7e8c530':'#322f2734',1+rand()*5,x-7,y,x+rand()*19,y+rand()*10-5);
    }
    grain(w,h,1640,'#262d2585','#f9ffe98b');
    for(let i=0;i<90;i++){
      const x=rand()*w,y=h-24*rand()**3;
      fill('#49523561',x,y,2+rand()*11,31);
      fill('#9e9b4277',x+1,y-1,rand()*9,3);
    }
    fracture(112,-2,-2,23);fracture(101,31,2,22);
  });
  tile(plank,'#ac7f50',(w,h)=>{
    for(let i=0;i<532;i++){
      const x=w*rand(),y=h*rand();
      line(i%2?'#52311273':'#ffe3a975',.5+rand(),x-40,y,x+36,y+rand()*4-2);
    }
    for(let i=0;i<12;i++){
      const y=i%2?h-i:0+i;
      fill('#37261f54',0,y,w,1);
    }
    for(let i=0;i<2;i++){
      for(let j=0;j<4;j++){
        c.strokeStyle='#56371eac';c.beginPath();
        c.ellipse(62+132*i,76-24*i,5+j*6,2+j*2,.06,0,Math.PI*2);c.stroke();
      }
    }
  });
  tile(iron,'#498a8a',(w,h)=>{
    grain(w,h,1570,'#3a4a412a','#d2fdf427');
    for(let i=0;i<119;i++){
      const x=rand()*w,y=i%3?h-42*rand()**4:34*rand()**3;
      line('#3f312a43',1+rand()*2,x,y,x-.6,y+rand()*30);
      fill('#add1c9',x,y,3,4);
      fill('#744634',x,y,.9+rand()*6,1+rand()*3);
      fill('#d47f42',x,y,.6+rand()*2,1);
    }
  });
  tile(cord,'#5b4330',(w,h)=>{
    for(let j=-20;j<136;j+=8){
      line('#bf8e4e',6,-6,j,w+6,j+11);
      line('#f2cb91',2,-6,j-2,w+6,j+9);
    }
    grain(w,h,377,'#39261a43','#f4ddaa94');
  });
  tile(tin,'#ccd4cf',(w,h)=>{
    for(let j=0;j<w;j++){
      const shade=.21+.14*Math.sin(j*.25)+.075*Math.cos(j*.03);
      fill('rgba(44,55,54,'+shade+')',j,0,1,h);
    }
    grain(w,h,1122,'#45473948','#edfff885');
    for(let i=0;i<64;i++)fill('#50412d91',w*rand(),h-11*rand()**2,.5+rand()*3,1+rand()*3);
  });
  tile(water,'#233432',(w,h)=>{
    for(let j=0;j<160;j++){
      const x=rand()*w,y=rand()*h;
      line(j%6?'#91b5aa43':'#c4e7db88',.5+rand(),x,y,x+rand()*12,y-.9);
    }
  });
  sandAndGravel(c,rand);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
