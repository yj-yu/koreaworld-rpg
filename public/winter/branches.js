export function branches(c){
  const trees=new Map(),fall=[];
  let scan=0;
  return {update(dt){
    if((scan-=dt)<=0){
      scan=2;
      for(const t of trees.keys())if(Math.hypot(t.x-c.p.x,t.z-c.p.z)>18)trees.delete(t);
      for(const t of c.g.streamer.boulevardTrees||[]){
        if(trees.size>=5)break;
        if(Number.isFinite(t.y)&&Math.hypot(t.x-c.p.x,t.z-c.p.z)<14&&!trees.has(t))trees.set(t,{snow:c.cover});
      }
    }
    const w=c.g.weather?.liveData;
    for(const [t,a] of trees){
      a.snow=Math.min(1,a.snow+c.fall*dt*.09);
      const shed=a.snow>.58 && (w?.windSpeedMs>5||w?.tempC>0);
      for(let i=0;i<5;i++){
        const x=t.x+Math.sin(i*4+t.x)*.82,z=t.z+Math.cos(i*4+t.x)*.82,y=t.y+3.25+i*.19;
        if(shed)fall.push({x,y,z,ground:t.y,v:0});
        else c.fx.add(x,y,z,.28,.09*a.snow,.15,0xecf2fa,i);
      }
      if(shed)a.snow=.02;
    }
    for(let i=fall.length-1;i>=0;i--){
      const a=fall[i];a.v+=9.81*dt;a.y-=a.v*dt;
      if(a.y<a.ground)fall.splice(i,1);
      else c.fx.add(a.x+.04*a.v,a.y,a.z,.084,.055,.063,0xf0f5ff,a.v);
    }
  }};
}
