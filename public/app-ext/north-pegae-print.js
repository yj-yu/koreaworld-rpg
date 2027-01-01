// Lettering on the buildings, the course board and the red rope net.
export const centre=[10,2,274,37],booth=[289,2,112,37],station=[405,2,105,37];
export const front=[2,43,181,28],store=[187,43,128,28],rent=[319,43,111,28];
export const out=[434,43,76,28],guide=[2,76,99,49],table=[105,76,93,49];
export const glow=[405,109,0,0],mesh=[205,78,62,46],dial=[276,76,49,49];

export function print(T){
  const a=document.createElement('canvas');a.width=512;a.height=128;
  const p=a.getContext('2d');
  const rect=(x,y,w,h,c)=>{p.fillStyle=c;p.fillRect(x,y,w,h);};
  const white='#faf7e6',blue='#145488',red='#a63021';
  rect(0,0,512,128,'white');
  function text(s,x,y,h,w,col){
    p.font='900 '+h+'px sans-serif';p.textAlign='center';p.textBaseline='middle';
    p.fillStyle=col;p.fillText(s,x,y,w);
  }
  function sign(area,str,tone,col=white){
    const [x,y,w,h]=area;
    rect(x-1,y-1,w+2,h+2,tone);
    rect(x+1,y+1,w-2,h-2,col);rect(x+2,y+2,w-4,h-4,tone);
    text(str,x+w*.5,y+h*.524,h-7,w-8,col);
  }
  sign(centre,'베 개 봉 스 키 장',blue);
  sign(booth,'매표소',red);
  sign(station,'삭도승강장','#125953');
  sign(front,'스키종합편의',white,red);
  sign(store,'스키보관소','#264a56');
  sign(rent,'스키대여',blue);
  sign(out,'출구',white,blue);
  rect(1,75,101,51,'#a3c8db');
  for(let j=0;j<41;j++){
    const x=j*2.4+3,y=104-25*Math.sin(j*.061);
    rect(x,y,3,124-y,'#4a7063');
    rect(x,y,3,2.6,white);
  }
  for(let i=0;i<34;i++){
    const y=81+i,x=57-i*1.04;
    rect(x,y,i*.136+2,2,white);
    rect(x+7,y,1.4,2,red);
    if(i%6===0)rect(x+6,y,4,2,blue);
  }
  rect(2,113,99,12,'#24548a');text('베개봉스키장',51,119,10,88,white);
  rect(104,75,95,51,'#eee0b9');rect(104,75,95,14,blue);
  text('리용안내',151,82,12,82,white);
  text('가동시간',151,98,11,82,'#29333b');
  text('08:00 - 17:00',151,114,11,82,red);
  p.clearRect(202,74,68,54);
  for(let y=77;y<=125;y+=8)rect(204,y,64,1.9,'#ed4325');
  for(let x=204;x<=268;x+=8)rect(x,77,1.8,49,'#e6391d');
  rect(276,76,49,49,white);
  for(let i=0;i<12;i++){
    const t=i*Math.PI/6;
    rect(299+20*Math.sin(t),99+20*Math.cos(t),i%3?2:3,3,'#223843');
  }
  const map=new T.CanvasTexture(a);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
