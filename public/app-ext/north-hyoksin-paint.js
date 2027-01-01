// Painted porcelain, stone and terracotta slabs on a single local
// sheet. The clock is a still dial until the two hands are set.
export const tile=[4,4,159,85],pavers=[173,4,128,85];
export const floor=[311,4,88,85],granite=[408,4,75,85],blank=[503,8,0,0];
export const dial=[4,106,143,143],badge=[159,110,63,63];
export const signs=[238,316,394].map(x=>[x,107,68,65]);
export const panels=[163,186,202,62],bars=[378,186,89,60];
export const spray=[472,107,34,59];

function fringe(g,rand,disc,line){
  g.clearRect(468,98,44,78);
  for(let j=0;j<27;j++){
    const x=478+rand()*22,y=111+rand()*46;
    line('#636c37',1.39,489,160,x,y);
    for(let i=0;i<11;i++){
      const tone=['#3b5929','#65853d','#7b9a44','#425c31'][(i+j)%4];
      disc(tone,x+rand()*10-5,y+rand()*11-5,.86+rand()*1.51);
    }
  }
}

export const board=[489,21,20,64];
export const light=[495,213,0,0];

export function* paint(T){
  const page=document.createElement('canvas');
  page.width=320;page.height=160;
  const g=page.getContext('2d');
  // Keep the letter and dial coordinates in the 512 by 256 layout.
  g.scale(.625,.625);
  let seed=53302964;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const fill=(t,x,y,w,h)=>{g.fillStyle=t;g.fillRect(x,y,w,h);};
  const dot=(t,x,y,r)=>{
    g.fillStyle=t;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  };
  function line(t,d,x,y,u,v){
    g.strokeStyle=t;g.lineWidth=d;
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  function words(str,x,y,size,color){
    g.font='bold '+size+'px sans-serif';g.fillStyle=color;
    g.textAlign='center';g.textBaseline='middle';g.fillText(str,x,y);
  }
  fill('#fff',0,0,512,256);
  function* blocks([x,y,w,h],m,n,palette,offset=0){
    fill(palette[0],x-3,y-3,w+6,h+6);
    const a=w/m,b=h/n;
    for(let j=0;j<n;j++){
      const left=j%2?offset:0;
      for(let i=-left;i<m;i++){
        const l=Math.max(i,0),r=Math.min(i+1,m);
        const tone=palette[1+Math.floor(rand()*(palette.length-1))];
        fill(tone,x+l*a+.32,y+j*b+.26,(r-l)*a-.63,b-.67);
        fill('#ffffff43',x+l*a+.45,y+j*b+.19,(r-l)*a-.82,.59);
      }
      if(j%4===3)yield;
    }
  }
  yield* blocks(tile,23,13,['#ad9899','#f3dbd9','#f0dad4','#ebd1c9','#efd6d3']);
  yield* blocks(pavers,6,4,['#746b63','#b5a498','#ac9e94','#b1a297','#b3a499'],.5);
  yield* blocks(floor,4,4,['#87847c','#cecbc4','#d6d3cd','#cfccc3']);
  yield* blocks(granite,3,5,['#4b4244','#847777','#786769','#796866'],.5);
  for(let j=0;j<4400;j++){
    const u=173+rand()*309,v=4+rand()*85;
    fill(j%2?'#fff9f423':'#2d202725',u,v,.4+rand()*.86,.73);
    if(j%880===879)yield;
  }
  g.clearRect(0,99,149,157);g.clearRect(153,103,75,78);
  fill('#aa3034',486,18,26,70);
  for(let j=0;j<3;j++)words('혁신역'[j],499,32+18*j,15,'#ffedcb');
  line('#ffedcb',1.6,499,76,499,82);
  for(const s of [-1,1])line('#ffedcb',1.6,499,76,499+4*s,80);
  const tau=2*Math.PI;
  for(const [r,t]of [[73,'#464347'],[70,'#ddd9cc'],[68,'#f2f0eb']])dot(t,75.5,177.5,r);
  for(let i=1;i<=60;i++){
    const a=i*tau/60,x=Math.sin(a),y=-Math.cos(a),r=i%5?61:58;
    line('#24242a',i%5?1.28:3.14,75.5+65*x,177.5+65*y,75.5+r*x,177.5+r*y);
    if(i%5===0)words(String(i/5),75.5+48*x,177.5+48*y,15,'#212328');
  }
  dot('#403e43',75.5,177.5,4.18);
  yield;
  for(const [i,[x,y,w,h]] of signs.entries()){
    fill('#733c40',x-2,y-2,w+4,h+4);
    fill('#fff4e6',x+1,y+1,w-2,h-2);
    words('혁신역'[i],x+w*.5,y+h*.496,48,'#ba3637');
  }
  dot('#285387',190.5,141.5,31.5);
  dot('#f7ede2',190.5,141.5,27);
  for(const d of [-1,1]){
    line('#ba3433',6,190.5+23*d,130,190.5+d*6,130);
    line('#ba3433',5,190.5+d*6,130,190.5+d*15,151);
    line('#294970',3,190.5,143,190.5+d*21,154);
  }
  const [a,b,w,h]=panels;
  fill('#273b4d',a-2,b-2,w+4,h+4);
  fill('#f8ecd6',a+2,b+2,w-4,h-4);
  words('들어가는 곳',a+w*.5,b+h*.5,26,'#253955');
  for(let i=0;i<22;i++)fill(i%2?'#6b5656':'#987974',377+4.16*i,184,4.2,64);
  yield;
  fringe(g,rand,dot,line);
  const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;
  return map;
}
