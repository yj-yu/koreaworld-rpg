export function thaw(c){
  const {g}=c, tiles=new Map();
  let probes=0;
  return {
    update(){probes=0;},
    sample(s,x,y,z){
      if(s.clean)return;
      const key=Math.floor(x/3)+':'+Math.floor(z/3)+':'+Math.round(y/2);
      let a=tiles.get(key);
      if(!a){
        if(probes>=5)return;
        if(tiles.size>=512)tiles.delete(tiles.keys().next().value);
        tiles.set(key,a={t:c.time,probe:-1,melt:0,ice:s.ice});
      }
      if(c.time>=a.probe && probes<5){
        probes++;a.probe=c.time+4;
        const h=g.clockH?.()??g.hour??12,angle=(h-6)*Math.PI/12;
        const alt=Math.max(0,Math.sin(angle)),delta=y-(g.heightAt?.(x,z)??y);
        let sun=alt*(1-(g.weather?.cloudO||0));
        for(const r of [4,10,21]){
          if(sun<=0)break;
          const roof=g.streamer.collider.roofAt?.(x+.8*r*Math.cos(angle),z+.6*r,Infinity);
          if(roof>y+r*alt*.7)sun=0;
        }
        a.gain=(delta < -2?0:sun*5)-(delta>2?2:0);
      }
      const temp=(g.weather?.liveData?.tempC??-3)+a.gain;
      const dt=Math.min(12,c.time-a.t);a.t=c.time;
      a.melt=Math.min(1,Math.max(0,a.melt+dt*(Math.max(0,temp)/160-c.fall/42)));
      s.snow*=1-a.melt;s.wet=Math.max(s.wet,a.melt,g.weather?.groundWet||0);
      if(temp>1 || (s.snow<.04 && s.wet<.14))a.ice=false;
      else if(temp<0 && (s.wet>.14 || s.ice))a.ice=true;
      s.ice=a.ice;
    },
    dispose(){tiles.clear();}
  };
}
