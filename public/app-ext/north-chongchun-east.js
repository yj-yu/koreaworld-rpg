// Only these three addresses need the blue curtain wall, cast screen
// and ping-pong marker. The entrance glass and granite match the next block.
import { paintHeritage as halls } from './north-sport-village.js';

export function paintHeritage(g,cell,lamps){
  if(![1,2,8,9,10,11,12,13,14,15].includes(cell))return halls(g,cell,lamps);
  let seed=489+cell;
  const unit=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function circle(x,y,r,c){
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  }
  function line(x,y,u,v,w,c){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  function wash(a,b){
    const grad=g.createLinearGradient(0,0,0,256);
    grad.addColorStop(0,a);grad.addColorStop(1,b);
    box(0,0,256,256,grad);
  }
  function label(s,x,y,h,w,c){
    g.save();g.translate(x,y);g.font='bold '+h+'px "Noto Sans KR", sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    g.scale(w/(g.measureText(s)?.width||w),1);g.fillStyle=c;g.fillText(s,0,0);g.restore();
  }
  if(cell===1||cell===2){
    const hall=cell===1;
    if(!lamps){
      wash(hall?'#4c8eb2':'#72a1bd',hall?'#153e58':'#386384');
      for(let i=0;i<27;i++){
        const x=unit()*290,y=unit()*159;
        for(let k=0;k<8;k++)circle(x+unit()*33-16,y+unit()*12,unit()*25,'rgba(202,225,235,.029)');
      }
      if(hall)for(let i=0;i<=103;i++){
        const x=i*2.55,y=229+11*Math.cos(i*.11)+14*Math.sin(i*.29)-unit()*16;
        box(x-2,y,4,260-y,'#183845');
        circle(x,y,unit()*6,'#183845');
      }
    }
    const n=hall?40:6,m=hall?5:8,w=256/n,h=256/m;
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const x=i*w,y=j*h,v=unit();
      if(lamps){
        if(hall?j===3||v>.92:v>.694){
          box(x+1,y+2,w-1.5,h-3,hall?'#2a505c':v>.93?'#dbb374':'#906b48');
          box(x+1,y+h*.67,w-1.6,h*.29,hall?'#142a32':'#4d3928');
        }
      }else{
        box(x,y,w,h,v<.44?'rgba(18,30,49,.087)':'rgba(164,201,241,.093)');
        box(x,y,hall?.4:.95,h,'#264d66');
        box(x,y,w,hall?.94:1.61,'#3a6681');
        if(!hall&&v>.975){
          box(x+2,y+2,w-3,7,'#0b2334');
          box(x+1,y+7,w-2,2,'#a8c5d6');
        }
      }
    }
    return true;
  }
  if(cell===8){
    if(!lamps){
      // Interlocking open panels cast small triple crescents on the wall.
      box(0,0,256,256,'#dadbda');
      for(let i=-1;i<=8;i++)for(let j=-1;j<=8;j++){
        const x=(i+.5*(j&1))*32,y=j*32;
        for(let t=0;t<3;t++){
          const a=t*2*Math.PI/3,u=Math.cos(a),v=Math.sin(a);
          circle(x+7*u,y+7*v,6.8,'#f3f0e8');
          circle(x+7*u,y+7*v-1.25,5.8,'#959a9e');
          circle(x+9*u,y+9*v-1.25,3.77,'#61686c');
          circle(x+4*u,y+4*v,4.62,'#e1e1da');
        }
      }
    }
    return true;
  }
  if(cell===9){
    if(lamps)return true;
    // Repeating lobes in the bronze plaque above the end stair.
    circle(128,128,127,'#774732');circle(128,128,121,'#ae7654');
    circle(128,128,111,'#684130');circle(128,128,103,'#87553d');
    for(let i=0;i<5;i++){
      const angle=i*Math.PI*.4;
      g.save();g.translate(128,128);g.rotate(angle);
      for(const [x,c] of [[4,'#462b24'],[0,'#be8864'],[-3,'#98664b']]){
        g.beginPath();g.arc(x,-58,29,-Math.PI*.24,Math.PI*1.51);g.strokeStyle=c;g.lineWidth=12;g.stroke();
      }
      g.restore();
    }
    circle(128,128,22,'#593629');circle(125,123,20,'#c09272');circle(128,128,17,'#81513a');
    return true;
  }
  if(cell===10){
    if(lamps)return true;
    box(0,0,256,256,'#ed9f9e');box(0,172,256,84,'#58b4ca');
    box(0,163,256,4,'#52a5bf');
    const ink='#271d24';
    // Paddle, ball and arm over the tabletop.
    circle(67,66,9,ink);
    line(59,78,56,114,22,ink);line(50,80,49,54,8,ink);line(49,54,67,43,7,ink);
    line(64,80,78,89,9,ink);line(78,89,92,76,6,ink);
    line(37,116,111,116,6,ink);circle(73,39,7,ink);circle(31,85,3,'#fff9ea');
    label('탁구경기관',150,141,29,163,'#fff5df');
    label('TABLE-TENNIS GYMNASIUM',131,191,14,186,'#122e3e');
    return true;
  }
  if(cell===12){
    if(!lamps){
      box(0,0,256,256,'#e5e1dc');
      for(let i=0;i<32;i++)box(8*i,0,.39,256,'#c4beb2');
      for(let i=0;i<8;i++)box(0,32*i,256,1.28,'#c4beb2');
      const name=Array.from('체육인숙소').join(' ');
      label(name,131,134,143,208,'#68462c');
      label(name,128,127,143,208,'#b7864b');
    }else label('체육인숙소',128,127,143,208,'#775233');
    return true;
  }
  if(cell===14){
    if(!lamps){
      wash('#627c91','#274251');
      for(let i=0;i<24;i++){
        const h=209+9*Math.sin(i*.39)+unit()*18;
        box(11*i,h,12,257-h,'rgba(17,38,39,.25)');
        circle(11*i,h,10+unit()*9,'rgba(15,40,41,.24)');
      }
    }else{
      for(let k=1;k<7;k++)box(13,35*k,221,4,'#563c2b');
    }
    return true;
  }
  if(cell===11||cell===13){
    const porch=cell===11;
    if(lamps){
      wash(porch?'#284136':'#574838','#141b24');
      box(43,37,164,8,porch?'#d6e4c7':'#f2cb82');
    }else{
      wash(porch?'#567467':'#304354',porch?'#488576':'#263340');
      for(let i=0;i<22;i++){
        const x=i*13,y=196+19*Math.cos(i*.16)+unit()*27;
        circle(x,y,13+unit()*22,'rgba(16,43,38,.147)');
        box(x-10,y,21,63,'rgba(20,47,46,.22)');
      }
    }
    const col=lamps?'#1a1917':porch?'#4c3933':'#1e262e';
    for(const x of [0,124,249])box(x,0,7,256,col);
    for(const y of [0,56,249])box(0,y,256,7,col);
    return true;
  }
  if(!lamps){
    // Long seams in the metal covering run from eave to eave.
    box(0,0,256,256,'#ffede3');
    for(let n=0;n<16;n++){
      box(n*16,0,1.5,256,'#996659');
      box(n*16+1.5,0,1.6,256,'#fff7e9');
    }
  }
  return true;
}
