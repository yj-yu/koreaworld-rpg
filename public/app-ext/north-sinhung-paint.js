// Local artwork. The same lattice repeats under each of the gables.
// Spare texels around the drawings stop adjacent colours bleeding in.
export const high=[6,6,87,125],low=[102,6,95,125],doors=[206,6,108,125];
export const lattice=[326,6,119,87],paving=[455,7,51,120],tiles=[7,143,192,106];
export const leaves=[208,143,110,105],rail=[329,104,114,50],tails=[329,163,173,32];
export const basin=[328,206,95,45],grass=[441,225,58,23],white=[471,208,0,0];

export function* paint(T){
  const page=document.createElement('canvas');
  page.width=512;page.height=256;
  const g=page.getContext('2d');
  function rect(x,y,w,h,col){
    g.fillStyle=col;g.fillRect(x,y,w,h);
  }
  function stroke(x,y,u,v,col,width=1){
    g.strokeStyle=col;g.lineWidth=width;
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  function dot(x,y,r,col){
    g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  function fade(y,h,...colors){
    const f=g.createLinearGradient(0,y,0,y+h);
    colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));
    return f;
  }
  let seed=8531;
  const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  const frame='#e5ded1',wood='#b3ab95',grey='#787060',wall='#e0d4b5';
  rect(434,200,78,56,'#fff');
  // Glazing, transoms, folds of the curtains and pulls on the doors.
  for(const [x,y,w,h]of [high,low,doors]){
    const gate=x===doors[0],upper=x===high[0];
    rect(x-2,y-2,w+4,h+4,grey);rect(x+1,y+1,w-2,h-2,frame);
    rect(x+5,y+5,w-10,h-10,fade(y,h,'#394a46','#7c9397','#688086','#425656'));
    for(const i of [0,1,2,3]){
      const a=x+6+(w-12)*i/4;
      rect(a,y+8,(w-12)/4,101,gate?'#294344':i%2?'#92b0b72a':'#d6d7b532');
      if(!gate)for(let j=0;j<24;j++){
        const l=a+j*(w-12)/96;
        stroke(l,y+29+rand()*4,l,y+104+rand()*11,j%4?'#acc0bc5c':'#516b6a8c',1);
      }
    }
    stroke(x+10,y+95,x+w-17,y+37,'#dae6d741',6);
    stroke(x+13,y+102,x+w-14,y+43,'#dae6d730',2);
    for(const q of [0,1,2,3,4]){
      const u=x+4+(w-8)*q/4;
      rect(u-1.1,y+4,2.3,h-8,wood);
      if(gate&&q%2)rect(u-1.1,y+23,2.3,94,'#37534d');
    }
    for(const u of [x+4,x+w/2,x+w-4]){
      rect(u-2,y,5,h,grey);rect(u-2,y,3,h,frame);
    }
    for(const v of [y+3,y+h-7,y+22,...(upper?[y+31]:[])]){
      rect(x+1,v,w-2,5,grey);rect(x+1,v,w-2,3,frame);
    }
    if(gate){
      rect(x+5,y+93,w-10,24,wood);
      for(const k of [-1,1]){
        const a=x+w/2+k*24;
        rect(a-18,y+97,36,16,'#665d4d');rect(a-16,y+99,33,13,'#857b68');
        rect(a-17*k,y+68,2,13,'#d6b776');
      }
    }
    yield;
  }
  // Diagonal bars clipped to the pierced end wall.
  rect(323,3,125,93,'#766f5e');
  for(let j=0;j<5;j++)for(let i=0;i<6;i++){
    const x=327+20*i,y=7+17*j;
    for(const [dx,dy]of [[20,0],[0,17],[20,17]]){
      stroke(x+1,y+1,x+dx+1,y+dy+1,grey,3.2);
      stroke(x,y,x+dx,y+dy,frame,2.3);
    }
    stroke(x+20,y,x,y+17,frame,2.3);
    dot(x+10,y+8.5,2.1,wall);
  }
  rect(452,4,57,126,'#767266');
  for(let i=0;i<6;i++)for(let j=0;j<2;j++){
    const x=455+26*j,y=7+20*i;
    rect(x,y,25,19,rand()>.4?'#c4bcab':'#b8b2a3');
    stroke(x,y,x+24,y,frame);
  }
  yield;
  rect(4,139,198,113,fade(143,106,'#26534c','#467f72','#417067','#2c645a'));
  for(let i=0;i<24;i++){
    const x=7+i*8;
    rect(x,141,2.7,110,'#21433e');rect(x+2.8,141,2.7,110,'#4b8474');
    rect(x+3.1,141,1.1,110,'#88aea2');
    for(let j=0;j<9;j++){
      rect(x,143+j*12,8,1,'#11352a6a');
      rect(x+3,144+j*12,3,1,'#dfe7b161');
    }
  }
  yield;
  rect(206,141,114,110,'#425532');
  for(let i=0;i<900;i++){
    const x=208+110*rand(),y=143+105*rand();
    dot(x,y,1+rand()*3,['#314226','#46592d','#74803e','#637439','#a39957'][i%5]);
    if(!(i%200))yield;
  }
  for(const i of [0,1,2,3,4]){
    rect(329+i*27,104,6,50,wood);
    rect(329+i*27,104,3,50,wall);
  }
  for(const y of [104,138,148])rect(329,y,114,6,frame);
  rect(326,161,179,36,'#4f4136');
  for(let i=0;i<10;i++){
    const x=337.5+i*17.3;
    rect(x-5,163,10,19,'#695c48');
    dot(x,184,7.8,'#352f25');dot(x,181,6.9,wall);
    dot(x,181,5,wood);dot(x,181,4.1,frame);dot(x,181,1.8,'#bd9f6b');
  }
  rect(326,203,99,51,fade(206,43,'#736454','#ad9b80','#d3c6ac'));
  for(let j=0;j<4;j++)for(let i=0;i<9;i++)
    stroke(328+i*12,205+j*12,328+i*12+8,205+j*12,'#675a43a0',.8);
  rect(438,222,64,29,'#95aa5f');
  for(let j=0;j<224;j++){
    const x=440+rand()*59,y=225+rand()*23;
    stroke(x,y,x+1,y-1.4,j%3?'#6177478c':'#d0da7a85',.83);
  }
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
  return map;
}
