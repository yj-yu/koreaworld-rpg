// One local print sheet for the pans, the caked margins and the
// sheds. All the colour and grain are drawn here, including the
// bright shallow streaks between two rows of exposed mud.
export const blank=[509,180,0,0],wet=[4,4,247,105],dry=[259,4,247,105];
export const cartway=[4,117,247,60],mud=[4,185,247,32],salt=[4,225,247,27];
export const roof=[259,117,179,60],side=[259,185,179,67];
export const beam=[446,117,60,60],door=[446,185,60,67];

export function random(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)>>>8)/16777216;
}

export function* print(T){
  const page=document.createElement('canvas');
  page.width=512;page.height=320;
  const g=page.getContext('2d'),r=random(4617728324);
  const rect=(ink,x,y,w,h)=>{
    g.fillStyle=ink;g.fillRect(x,y,w,h);
  };
  const stroke=(ink,x,y,u,v,w)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.strokeStyle=ink;g.lineWidth=w;g.stroke();
  };
  rect('#fff',0,0,512,256);
  for(const start of [2,257]){
    const pale=start===257;
    rect(pale?'#dfd9c9':'#d9d9d4',start,2,251,110);
    // Small clots of salt on the lip and scuff marks in the brine.
    for(let i=0;i<182;i++){
      const x=start+2+r()*228,y=4+102*r();
      const a=2+14*r();
      rect(i%3?'#fffdf338':'#4d3e2e19',x,y,a,.29+r()*1.19);
      if(pale&&i%3===0)rect('#f6f5ee6e',x+1,y-1,a*.67,1.6+r()*1.5);
    }
    for(let i=0;i<290;i++){
      const x=start+r()*247;
      const d=1+6*r()**3;
      const ink=i%4?'#fffdf4ba':'#76604676';
      for(const y of [2,111-d])rect(ink,x,y,1+4*r(),d);
    }
    for(let i=0;i<331;i++){
      const x=start+2+230*r(),y=4+101*r();
      rect(i%3?'#faffff96':'#4a4a4a58',x,y,.4+3.7*r(),.43+r()*.7);
    }
    yield;
  }
  rect('#b7a084',2,115,251,64);
  for(const y of [124,129,162,166]){
    for(let i=0;i<17;i++){
      const x=3+13*i;
      stroke('#69513f43',x,y,x+18,y-1+r()*2,1+r()*2);
    }
  }
  rect('#9b8872',2,183,251,36);
  rect('#eae5d4',2,223,251,31);
  for(let i=0;i<5;i++){
    for(let j=0;j<243;j++){
      const x=3+248*r(),w=.57+r()*2.72,h=.51+r()*1.64;
      const ink=j%2?'#fffff44d':'#45322236';
      rect(ink,x,115+r()*62,w,h);
      rect(ink,x,184+r()*33,w,h);
      rect(j%3?'#ffffffb0':'#91847746',x,224+r()*28,w,h);
    }
    yield;
  }
  for(let i=0;i<32;i++){
    const x=3+7.7*i;
    rect('#493a2c50',x,183,1,5+r()*12);
    rect('#fffdf976',x,212+r()*4,3+r()*7,1.2);
  }
  // Old ridged sheets, a wall of lapped boards and paired doors.
  rect('#dddcd1',257,115,183,64);
  rect('#ad9e89',257,183,183,71);
  for(let i=0;i<30;i++){
    const x=257+6.1*i;
    rect('#6954414a',x,115,1.4,64);
    rect('#fffef6b8',x+1.6,115,.96,64);
    rect('#a5553931',x+.3,117,4.8,r()**3*52);
    rect('#68442827',x+.1,177-r()*9,4.8,2.8);
  }
  for(let j=0;j<11;j++){
    const y=183+j*6.49;
    rect('#4a352d96',257,y,183,1.32);
    rect('#eae2cc93',257,y+1.43,183,.85);
    for(let i=0;i<5;i++){
      const x=257+i*37+7*r();
      rect('#4f392e70',x,y,.69,6.38);
      rect('#ede0b831',x,y+1,26,4.1);
    }
  }
  yield;
  for(const [y,h,tone] of [[115,64,'#c0ab89'],[183,71,'#98866c']]){
    rect(tone,444,y,64,h);
    for(let i=0;i<10;i++){
      const x=444+6.4*i;
      rect('#33271f9f',x,y,.89,h);
      rect('#efdbc44e',x+1.1,y,1.34,h);
      for(let j=0;j<11;j++)
        rect(j%3?'#502d212c':'#f3e3c542',x+5*r(),y+51*r(),.76,9*r());
    }
  }
  for(let i=0;i<2;i++){
    const x=446+i*30;
    rect('#67503e',x,195,30,3);
    rect('#67503e',x,237,30,3);
    stroke('#c8ac7e',x+1,i?196:238,x+29,i?238:196,3.19);
  }
  rect('#2c2923',475,184,1.76,68);
  // The bottom row is only for the sorting shed. A little of
  // the undyed yarn shows through the two faded bands on each sack.
  for(let j=0;j<2;j++){
    const x=2+112*j;
    rect('#eee8d6',x,257,109,60);
    for(const i of [14,20,83,89]){
      rect(j?'#726a52ad':'#566e65d6',x+i,257,i===20||i===83?2:4,60);
    }
    rect('#b8a98a8c',x,263,109,2);
    for(let i=0;i<28;i++){
      rect('#645645a6',x+3.86*i,264,2.46,1);
      rect('#85806657',x+3.86*i,307,2.42,.88);
    }
    for(let i=0;i<450;i++){
      const u=x+104*r(),v=257+58*r();
      rect(i%3?'#fffdee70':'#634d3824',u,v,.36+2.86*r(),.34+1.43*r());
    }
    yield;
  }
  rect('#989783',227,257,282,60);
  for(let j=0;j<46;j++){
    const x=227+5.89*j;
    stroke('#3439364b',x,257,x+4,317,1+r()*2.66);
    stroke('#e3e5c840',x+1,257,x+5,317,.68+r());
  }
  for(let i=0;i<44;i++)rect('#505748ad',228+i*6.35,309,3.86,1.39);
  yield;
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
