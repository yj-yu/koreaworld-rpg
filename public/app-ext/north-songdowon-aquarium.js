// Day and night passes for the aquarium. The ceiling, tank walls and
// exhibition panels all share the same material as the circular building.
import { orbitParts } from './north-orbit.js';

export function animateRides(T,base,motion){
  return orbitParts(T,base,motion,'Songdowon shoal');
}

export function paintHeritage(g,cell,lamps){
  if(!cell||cell>15)return false;
  const {PI,sin,cos}=Math;
  let k=18917+cell;
  const rnd=()=>((k=(Math.imul(k,1664525)+1013904223)>>>0)/4294967296);
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function vertical(x,y,w,h,...colors){
    const gr=g.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>gr.addColorStop(i/(colors.length-1),v));
    rect(x,y,w,h,gr);
  }
  function poly(c,points){
    g.beginPath();g.fillStyle=c;
    g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);
    g.closePath();g.fill();
  }
  function label(s,x,y,w,size,c){
    g.font='900 '+size+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;
    g.fillText(s,x,y,w);
  }
  function arc(y,a,width,c){
    g.beginPath();g.strokeStyle=c;g.lineWidth=width;
    for(let i=0;i<=32;i++){
      const v=y+a*sin(PI*i*.211)+.35*a*cos(PI*i*.41);
      if(i)g.lineTo(i*8,v);else g.moveTo(0,v);
    }
    g.stroke();
  }
  function minnow(x,y,w,c){
    const path=[[-.52,-.23],[-.29,-.035],[-.1,-.169],[.21,-.161],[.47,-.027],[.49,.012],[.18,.167],[-.124,.147],[-.31,.057],[-.5,.232]];
    poly(c,path.map(([a,b])=>[x+a*w,y+b*w]));
    rect(x+.252*w,y-.052*w,.046*w,.046*w,'#154e5c');
  }
  rect(0,0,256,256,'#000');
  if(cell===1){
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=i*32,y=j*32,open=rnd()<.23;
      if(!lamps)rect(x,y,32,32,'#fbf9e9');
      if(lamps&&!open)continue;
      vertical(x+1,y+2,30,28,lamps?'#809c97':'#9ccccd',lamps?'#465b5d':'#38575e');
      rect(x+1,y+8,30,1,lamps?'#000':'#d4dad7');
      rect(x+15,y+2,1.6,28,lamps?'#000':'#9dadad');
    }
  }else if(cell===2){
    if(lamps)return true;
    rect(0,0,256,256,'#207d84');
    for(let i=0;i<9;i++)arc(26*i+21,38,7,i%3?'#64b6b6':'#afd6cf');
  }else if(cell===3){
    if(lamps)return true;
    vertical(0,0,256,256,'#e5efe6','#cadecf','#aec9bf');
    for(let i=0;i<=8;i++)rect(0,i*32,256,1,'#adc5bd');
    for(let i=0;i<5;i++)minnow(34+47*i,144+26*sin(i*4),48+14*cos(i),i%2?'#429197':'#2b787f');
  }else if(cell===4){
    vertical(0,0,256,256,lamps?'#365d5f':'#85c4c1',lamps?'#102936':'#215565');
    for(let i=0;i<4;i++)rect(i*64,0,6,256,lamps?'#000':'#d4deda');
  }else if(cell===5){
    vertical(0,0,256,256,lamps?'#153a3e':'#277e86',lamps?'#051419':'#144951');
    for(let i=0;i<3;i++)label('수족관'[i],64+i*64,127,49,191,lamps?'#e6d8af':'#fffadc');
    for(const x of [19,236]){
      rect(x-6,36,12,182,lamps?'#d8ba76':'#e2c178');
      rect(x-9,61,18,122,lamps?'#183d43':'#31717a');
    }
  }else if(cell===6){
    rect(0,0,256,256,lamps?'#9bcac8':'#dbeddf');
  }else if(cell===7){
    if(lamps)return true;
    rect(0,0,256,256,'#467985');
    for(let i=0;i<6;i++)arc(21+i*31,28,4,'#65a29e');
  }else if(cell===8||cell===12){
    const roof=cell===12;
    vertical(0,0,256,256,...(lamps?['#2d7877','#0c3946','#08222a']:
      roof?['#4eb7c9','#8fdfcb','#399baf']:['#4099a1','#1c8091','#325565']));
    for(let i=0;i<22;i++){
      const x=315*rnd(),t=35+rnd()*94;
      poly('rgba(193,255,238,.083)',[[x,0],[x-17,0],[x-59,t],[x-36,t]]);
    }
    for(let i=0;i<(roof?77:22);i++)arc(i*3.28,3+7*rnd(),.54+rnd()*2,'rgba(196,255,216,.142)');
    if(!roof)for(let i=0;i<250;i++)rect(rnd()*256,rnd()*256,rnd()*1.11,rnd()*2.46,'rgba(201,245,231,.39)');
  }else if(cell>=9&&cell<=11){
    rect(0,0,256,256,lamps?'#76643b':'#cba559');
    rect(4,7,248,242,lamps?'#7e875a':'#ede7bc');
    rect(10,32,81,194,'#296574');
    if(cell===9){
      poly('#91a067',[[24,118],[14,67],[47,88],[79,64],[69,120],[84,174],[55,152],[29,187]]);
      rect(33,39,34,149,'#506644');rect(45,19,11,20,'#babc81');
    }else minnow(52,117,72,cell===10?'#f7be54':'#a1e0e5');
    label(['바다거북','물고기떼','산호초'][cell-9],173,110,139,67,lamps?'#132422':'#254541');
    rect(101,163,139,4,'#4e764f');
  }else{
    const glow=lamps?'#508b96':'#9ddddd';
    vertical(0,0,256,256,glow,lamps?'#17495c':'#297991',lamps?'#081823':'#193c53');
    for(let i=0;i<7;i++)arc(i*4,3,2,'rgba(216,255,244,.47)');
    for(let i=0;i<34;i++){
      const x=rnd()*256,h=154+rnd()*71;
      poly(i%2?'#256059':'#286963',[[x,264],[x+9,h],[x+7,203],[x+19,h+12],[x+8,262]]);
    }
    for(let i=0;i<16;i++){
      minnow(13+rnd()*231,41+rnd()*139,15+rnd()*25,i%4?glow:'#f0be61');
    }
    for(let i=0;i<65;i++){
      const x=rnd()*261-4,y=217+rnd()*40;
      poly(i%2?'#4f6260':'#3c5757',[[x-17,y+22],[x-13,y],[x+8,y-3],[x+20,y+5],[x+17,y+21]]);
    }
  }
  return true;
}
