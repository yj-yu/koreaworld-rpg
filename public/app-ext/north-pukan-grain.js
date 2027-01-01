// A pan between every pair of convex tiles, pegs in the gate,
// alternating cuts of wood and a rosette at the end of each roll.
export function* joinery({rand,g,rect,line,disc,pick}){
  rect('#515252',386,1,101,80);
  for(let j=0;j<8;j++){
    const x=389+12*j;
    rect('#313439',x,2,4.09,78);
    rect('#787872',x+6,2,4.75,78);
    rect('#99968d',x+7,2,1.43,78);
    for(let k=0;k<6;k++){
      const y=3+k*12.4;
      rect('#24232aa0',x,y+2,6.6,1.28);
      rect('#312f3294',x+6,y+5,5.83,1.85);
      rect('#baafa297',x+5.81,y+4,5.68,.94);
      rect('#585656',x+.91,y+1,5,1);
    }
  }
  for(const x of [88,165])rect('#70482e',x,83,6,71);
  for(const y of [83,148])rect('#70482e',94,y,71,6);
  for(let j=0;j<12;j++){
    const x=96+j*6.04;
    rect('#563726',x,88,1.55,61);
    rect('#bc9a72',x,88,.78,61);
  }
  for(const y of [98,102,119,136,140])rect('#916440',92,y,75,1.56);
  const plank=(x,y,w,h,n,palette)=>{
    rect('#543626',x-2,y-2,w+4,h+4);
    const d=w/n;
    for(let i=0;i<n;i++){
      const a=x+d*i;
      rect(pick(palette),a+.4,y,d-.94,h);
      for(let j=0;j<20;j++){
        const u=a+rand()*(d-1),v=y+h*rand();
        line(j%2?'#e7bb803b':'#2117144d',.66*rand()+.32,u,v,u+.54,Math.min(y+h,v+rand()*23));
      }
    }
  };
  plank(176,85,64,67,7,['#3a665a','#487768','#3d625e','#436558']);
  plank(247,85,87,67,4,['#976648','#a0764d','#925e3b']);
  plank(158,159,64,62,6,['#945938','#6c442e','#825339','#845035']);
  plank(412,158,94,63,9,['#58493e','#423732','#4c392e']);
  yield;
  rect('#583929',411,83,98,71);
  for(let i=0;i<8;i++){
    const x=419+i*11.4;
    rect('#ab7749',x-3,87,6.8,62);
    disc('#debc97',x,146,3.12);
  }
  rect('#d6c8ab',66,157,87,65);
  for(let i=0;i<12;i++)rect('#735339',70+i*7.17,158,1.53,62);
  for(let i=0;i<9;i++)rect('#7b5738',68,161+i*6.87,83,1.45);
  rect('#854d25',227,157,84,65);
  for(let i=0;i<15;i++){
    const y=159+i*4.09;
    rect('#af7437',229,y,79,3.18);
    for(let j=0;j<8;j++)rect('#dcb069',229+j*9.71+i%2*3,y,5.81,2.49);
  }
  for(let i=0;i<180;i++){
    const x=317+86*rand(),y=160+58*rand();
    disc(pick(['#b2ac75','#c6c585','#99a36b','#b6b264']),x,y,2+3.7*rand());
  }
}

export function roundel({line,disc}){
  const x=32,y=189;
  disc('#323434',x,y,28);
  disc('#989184',x,y-1,25);
  disc('#555452',x,y,22);
  for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9;
    const pin=(r,t)=>line(t,5.2,x+8*Math.cos(a),y+8*Math.sin(a),x+r*Math.cos(a),y+r*Math.sin(a));
    pin(18,'#343331');pin(15,'#9a9890');
  }
  disc('#b9b1a0',x,y,5.21);disc('#525251',x,y,2);
}
