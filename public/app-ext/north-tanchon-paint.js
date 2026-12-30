// One small page for the clock face, name tablet, planters and paving.
// The hands move independently. Paint only the face once per visit.
export const slab=[5,136,118,114],board=[138,122,236,46];
export const pine=[385,138,118,112],bed=[135,180,128,67];
export const blank=[484,82,0,0],lamp=[482,112,0,0];
const dial=[5,5,117,117],title=[138,68,251,42],plaque=[405,69,44,56];
const signs=[[135,5,372,23],[135,36,372,23]],slip=[277,182,94,63];
const {PI,sin,cos,hypot}=Math,tau=PI*2;
export function noise(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)/16777216;
}

// Four tapering, slightly inclined characters, 단천청년. Using the
// same strokes on the street side keeps the narrow tablet legible.
function name(g){
  const {min}=Math;
  let index=0;
  function stroke(ax,ay,bx,by,w=5){
    const from=[146+index*59+ax+(ay-20)*.22,108-ay];
    const to=[146+index*59+bx+(by-20)*.22,108-by];
    const u=to[0]-from[0],v=to[1]-from[1];
    const l=min(.49,w/hypot(u,v)*.5);
    g.beginPath();
    g.moveTo(from[0]-l*v,from[1]+l*u);
    g.lineTo(from[0]+l*v-1,from[1]-l*u);
    g.lineTo(to[0]+l*v*.76,to[1]-l*u*.76);
    g.lineTo(to[0]+1.6,to[1]-.8);
    g.lineTo(to[0]-l*v*.69,to[1]+l*u*.69);
    g.closePath();g.fill();
  }
  const upright=()=>stroke(39,37,37,12,5.6);
  const base=()=>{stroke(13,13,12,4.4);stroke(10,4,44,5.9,5.8);};
  const ch=()=>{
    stroke(7,35,20,37,4.7);stroke(2,29,29,31,5.1);
    stroke(17,30,3,14,5.6);stroke(12,24,27,15);
    stroke(26,24,38,25);upright();
  };
  g.fillStyle='#88221d';
  stroke(4,32,27,34);stroke(6,32,5,18,6);stroke(4,18,29,20,5.4);
  upright();stroke(38,24,49,26);base();
  index++;ch();base();
  index++;ch();
  g.strokeStyle='#88221d';g.lineWidth=4.3;
  g.beginPath();g.ellipse(287,100,12,5.25,-.105,0,tau);g.stroke();
  index++;stroke(5,35,6,18,6.6);stroke(5,18,29,20);
  for(const y of [25,32])stroke(24,y,39,y+1,4.5);
  upright();base();
}

export function* print(T){
  const page=document.createElement('canvas');
  page.width=512;page.height=256;
  const g=page.getContext('2d'),rand=noise(1907353221);
  function rect(col,x,y,w,h){g.fillStyle=col;g.fillRect(x,y,w,h);}
  function dot(col,x,y,w,h=w){
    g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill();
  }
  function line(col,x,y,a,b,w){
    g.strokeStyle=col;g.lineWidth=w;
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();
  }
  function type([x,y,w,h],text,size,col){
    g.font='900 '+size+'px "Noto Sans CJK KR",sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    g.strokeStyle=g.fillStyle=col;g.lineWidth=.93;
    g.fillText(text,x+w*.5,y+h*.543,w-4);
    g.strokeText?.(text,x+w*.5,y+h*.543,w-4);
  }
  rect('white',0,0,512,132);
  rect('white',0,132,380,124);
  rect('#edece1',0,0,128,127);
  for(let i=0;i<60;i++){
    const q=tau*i/60,a=sin(q),b=-cos(q),n=i%5===0?45:50;
    line('#253032',63.5+54*a,63.5+54*b,63.5+n*a,63.5+n*b,i%5===0?3.7:1.14);
    if(i%5===0)type([52.5+36*a,55.5+36*b,22,16],String(i/5||12),15,'#222829');
  }
  rect('#eeeede',131,0,381,65);
  type(signs[0],'위대한 령도자 만세!',22,'#8d281c');
  type(signs[1],'영광스러운 조선로동당 만세!',22,'#8d281c');
  rect('#f2efe4',133,64,261,51);
  name(g);
  // A faceless painted figure in the upper frame.
  rect('#c2ac85',402,66,50,62);
  rect('#b6c6c7',406,70,42,54);
  for(let i=0;i<18;i++)rect('#cad5dd2b',407+i,72+i,40-2*i,50-2*i);
  dot('#333836',427,121,18,11);
  rect('#e6dfd3',422,108,10,15);
  rect('#4d4842',425,113,4,11);
  dot('#433b37',427,90,11,14);
  dot('#8e6b59',427,98,9,12.5);
  dot('#ba9072',426.5,96,8.4,12);
  line('#57595a',419,109,424,121,1.8);
  line('#57595a',435,109,430,121,1.8);
  rect('#a2a38c',273,178,101,72);
  rect('#f1e7d3',278,182,92,62);
  type([279,183,90,18],'매표구',14,'#3f5d66');
  for(let j=0;j<6;j++)rect('#789091',282,202+7*j,84,1.35);
  for(let i=0;i<6;i++)rect('#789091',282+16.8*i,202,1.18,36);
  yield;
  for(const [area,col] of [[slab,'#b4afa4'],[board,'#846649'],[bed,'#756451']]){
    const [x,y,w,h]=area;
    rect(col,x-4,y-4,w+8,h+8);
    for(let i=0;i<1690;i++){
      const a=x+w*rand(),b=y+h*rand();
      rect(i%2?'#251c1519':'#f5f2e525',a,b,area===board?rand()*Math.min(42,x+w-a):rand()*3.3,rand()*1.86);
    }
    yield;
  }
  // The outer filaments of each spruce bough are cut out. A solid
  // crown sits behind them so the trees keep their volume from above.
  for(let j=0;j<78;j++){
    const u=444.5,v=139+j*1.293,k=j%2?1:-1;
    const x=u+k*(6+j*.658)*(.74+rand()*.357),y=v+rand()*11;
    const col=j%4===0?'#d6d7bf':j%5===0?'#777f68':'#bac7af';
    line(col,u,v,x,y,1.61+rand()*1.77);
    dot(col,u,v,3+j*.306,2.41);
    for(let i=0;i<9;i++){
      const a=x+(u-x)*i*.095,b=y+(v-y)*i*.095;
      line(col,a,b,a-k*rand()*5,b-2-rand()*9,1.16);
    }
  }
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function signsAtHall(k){
  for(const i of [0,1])k.front((i*2-1)*16.76,8.886,-.119,21.43,1.216,0xffffff,signs[i]);
  k.front(0,12.173,1.414,2.428,2.761,0xffffff,plaque);
  k.front(0,6.166,1.779,2.032,2.032,0xffffff,dial);
  k.front(0,4.204,1.534,3.641,.638,0xffffff,title);
  k.place(0,0,-14.789,180);
  k.front(0,4.204,0,3.641,.638,0xffffff,title);
  for(const u of [-9.15,-4.11]){
    k.place(-1.292,0,u,-90);
    k.front(0,2.348,0,1.55,1.025,0xffffff,slip);
  }
  k.place(0,0,0,0);
}
