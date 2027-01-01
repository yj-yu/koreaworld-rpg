// Four slopes and their underside meet at two ridge ends. A short hip
// closes the end of each wing. The houses have a longer folded end.
export const tin=0x548680,edge=0x306763,glaze=0x5c9a99;
export const milk=0xf3e5c8,stone=0x878888,cream=0xefcfac,trim=0xfff2df;
export const both=[-1,1];
export function roof(m,x,z,w,d,y,top,hip,tint,across=false){
  const a=w*.5,b=d*.5,c=a-hip;
  const at=(u,h,v)=>across?[x-v,h,z+u]:[x+u,h,z+v];
  const low=[at(-a,y,-b),at(-a,y,b),at(a,y,b),at(a,y,-b)];
  const l=at(-c,top,0),r=at(c,top,0);
  const under=p=>[p[0],p[1]-.117,p[2]];
  function sheet(f,col){
    m.face(f,col);
    m.face(f.map(under).reverse(),0x685643);
  }
  for(let i=0;i<4;i++){
    const p=low[i],q=low[(i+1)%4];
    m.face([p,under(p),under(q),q],edge);
  }
  sheet([low[0],low[1],l],edge);
  sheet([low[1],low[2],r,l],tint);
  sheet([low[2],low[3],r],tin);
  sheet([low[3],low[0],l,r],tint);
  m.block(x,top-.081,z,across?.23:2*c+.24,.143,across?2*c+.24:.23,edge);
}
