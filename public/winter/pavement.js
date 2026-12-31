export function pavement(c){
  const a=c.g.streamer.frostGrid;
  const stage=new Float32Array(68);
  let wait=0,row=8;
  return {update(dt){
    if(!a)return;
    const low=c.g.env?.quality==='low';
    wait-=dt;
    if(row===8){
      if(wait>0)return;
      wait=low?.55:.28;row=0;
      const {x,y,z}=c.p;
      stage[0]=Math.round(x/2)*2;stage[1]=y;stage[2]=Math.round(z/2)*2;stage[3]=1;
    }
    // Stage complete rows. Never pair cells from a previous origin with the new one.
    const y=stage[1],end=Math.min(8,row+(dt>=.5?8:low?1:2));
    for(let i=row*8;i<end*8;i++){
      const X=stage[0]+(i%8)*2-7,Z=stage[2]+(i>>3)*2-7;
      const h=c.g.surfaceAt(X,Z,y,1.3);
      const s=c.at(X,Number.isFinite(h)?h:y,Z);
      stage[i+4]=Math.round(31*Math.min(1,s.snow/Math.max(.01,c.cover)))+32*Math.round(s.wet*31)+(s.ice?1024:0);
    }
    row=end;
    if(row===8)a.set(stage);
  },dispose(){if(a)a[3]=0;}};
}
