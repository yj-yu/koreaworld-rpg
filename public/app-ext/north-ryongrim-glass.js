// Four storeys of paired sashes. Keep the warm glass slots on the
// distant wall too, so returning from a flight preserves the lit rooms.
const glass=[0x40565a,0x364f58,0x45626a,0x364955,0x587379,0x566a6b];
const enamel=0xe4e2d4,shade=0x787e7a,white=0xf7f3e7;
export function sash(f,u,b,z,w,seed,near,h=1.31){
  const a=u-w/2,d=u+w/2,t=b+h;
  const {pane,panel,face}=f;
  panel(a-.085,d+.085,b-.1,t+.1,z+.055,seed%6?shade:0x87a5a9);
  pane(u,b,z+.115,w,h,glass[(seed*19+Math.floor(seed/5))%6]);
  if(!near)return;
  const tile=(x,v,y,r,c)=>panel(x,v,y,r,z+.166,c,true);
  tile(u-.032,u+.032,b,t,enamel);
  tile(a,d,t-.34,t-.29,white);
  tile(a-.035,a+.028,b,t,enamel);
  tile(d-.028,d+.035,b,t,enamel);
  tile(a-.102,d+.102,b-.093,b+.02,0xc3c6bf);
  face([[a-.102,b+.02,z+.166],[d+.102,b+.02,z+.166],
    [d+.102,b+.02,z+.062],[a-.102,b+.02,z+.062]],white,true);
  if(seed%9===3){
    // One casement stands ajar. Its visible outer face catches the sky.
    const q=[[a+.04,b+.04,z+.184],[u-.08,b+.04,z+.392],
      [u-.08,t-.36,z+.392],[a+.04,t-.36,z+.184]];
    face(q,0x7c9ca5,true);
    face(q.slice().reverse(),0x516775,true);
    panel(u-.113,u-.046,b+.037,t-.357,z+.398,enamel,true);
  }else if(seed%4===1){
    const c=seed%3?0xd2bf9c:0xa1bec1;
    face([[a+.049,b+.028,z+.135],[a+w*.16,b+.028,z+.135],
      [u-.092,t-.35,z+.135],[a+.049,t-.35,z+.135]],c,true);
  }
}
