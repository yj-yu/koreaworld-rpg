// Mortared foot and pale piers. The nearer pass adds the openwork
// between them. Each gate stays clear of the house contacts.
export const depth=3.87,edge=1.253;
export const bank=i=>i<5?.137:i===10?-.473:0;
export function entrance(m,x,y,d,w,low,run){
  m.block(x,y-.77,d+.718,3.777,.797,1.38,0xa49785);
  for(let j=0;j<2;j++){
    const z=d+1.542+j*.314,t=y-.137-j*.158;
    m.block(x,y-.808,z,2.571,t-y+.808,.34,j?0x958978:0xbaaf9d);
  }
  m.hit(x,d+1.625,2.65,.78,y-.242);
  if(!low)return;
  const z=d+depth,h=y-.61,half=w/2;
  for(const s of [-1,1]){
    const t=h+s*run;
    const mid=x+s*(half+edge)*.5,span=half-edge;
    m.rail(mid,t-.75,z,span-.045,1.113,.264,0xa57956);
    m.rail(mid,t+.953,z,span-.12,.152,.311,0xe3dcc7);
    for(const off of [edge,half-.214]){
      const u=x+s*off;
      m.block(u,t-.68,z,.392,1.872,.479,0xe9e1ce);
      m.block(u,t+1.176,z,.49,.127,.592,0xccc4ae);
    }
    m.hit(mid,z,span+.348,.42,t+1.073);
  }
}
