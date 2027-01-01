// The sign at the lodging office shows the two forks and two rows.
// Redraw the game layout in the same view, with the sea at the bottom.
export const board=[349,181,86,70];
export function mapSign({g,rect},lots){
  const [x,y]=board;
  const sky=g.createLinearGradient(x,y,x,y+58);
  sky.addColorStop(0,'#d6ecf8');sky.addColorStop(.48,'#eeefe1');sky.addColorStop(1,'#abd282');
  rect(sky,x-1,y-1,88,72);
  g.fillStyle='#b63821';
  g.textAlign='center';g.textBaseline='middle';g.font='bold 13px sans-serif';
  g.fillText('숙소배치 안내도',x+43,y+10,80);
  for(let i=0;i<24;i++){
    const u=x+3+i*3.48;
    rect(i%2?'#add49e':'#c0d58f',u,y+21+Math.cos(i*1.824)*3,3.6,13);
  }
  rect('#e9c88f',x+7,y+42,73,4);rect('#edce9d',x+38,y+34,13,31);
  rect('#e6cf9c',x+1,y+64,84,5);
  for(const [,u,v]of lots){
    const a=x+44+u*.218,b=y+35+v*.651;
    rect('#f7e1d7',a-1.996,b-.42,4,3.24);
    rect('#855253',a-2.211,b-1.54,4.4,1.668);
    rect('#a65f39',a-.709,b+.55,1.385,2.331);
  }
  rect('#fff3c7',x+37,y+31,14,5);
  rect('#378c98',x+36,y+29,16,3);
}
export function desk(k,x,z,block,read){
  const y=read(x,z)+.146;
  k.place(x,y,z,0);
  k.box(0,-.166,0,1.637,.338,.679,0xada79f);
  for(const s of [1,-1]){
    k.box(.527*s,.402,0,.046,.791,.049,0x325577);
    k.box(.527*s,.045,0,.082,.083,.483,0x284464);
    k.box(s*.756,1.316,0,.052,1.313,.107,0x764537);
  }
  k.box(0,1.316,0,1.488,1.314,.079,0x96543d);
  k.front(0,1.316,.046,1.411,1.195,0xffffff,board);
  k.box(0,.389,0,1.072,.055,.042,0x34557b);
  block(x,y-.336,z,1.633,.663,2.372);
}
export function glassDoors(k,x,z){
  k.place(x,1,z,0);
  for(const s of [-1,1]){
    k.box(s*.773,1.147,0,1.479,.626,.072,0x905e38);
    k.box(s*.773,.243,0,1.479,.469,.072,0x9c673f);
    k.box(s*.773,.286,.044,1.309,.259,.052,0xbc844b);
    k.box(s*.723,1.976,0,.064,.63,.058,0xa97347);
    k.box(s*.173,1.052,.105,.058,.311,.066,0xd5b583);
  }
  k.box(0,1.69,0,3.119,.112,.074,0xb58258);
}
