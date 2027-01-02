export function thaw(c){
  const {g}=c, tiles=new Map();
  // Integrate thermal exposure once for each shade and deck class.
  // A tile visited for the first time inherits the entire weather history.
  const bins=Array.from({length:6},()=>({melt:0,water:0,ice:null}));
  let probes=0,last=0;
  function advance(){
    const dt=c.time-last;if(!(dt>0))return;
    last=c.time;
    const h=g.clockH?.()??g.hour??12;
    // cloudO is a sky overlay, normally zero while rain or snow is drawn.
    const live=g.weather?.liveData;
    const cloud=g.weather?.liveOn&&live?.live&&Number.isFinite(live.cloudPct)
      ? Math.max(0,Math.min(1,live.cloudPct/100)) : g.weather?.cloudO||0;
    const sun=Math.max(0,Math.sin((h-6)*Math.PI/12))*(1-cloud);
    // During snowfall, groundStep already limits fresh cover by air temperature.
    // Only excess local heat melts it again. Old snow still thaws in warm air.
    const air=g.weather?.liveData?.tempC??-3,base=c.fall>0?Math.max(0,air):0;
    bins.forEach((a,i)=>{
      const temp=air+(i%2?5*sun:0)-(i>=4?2:0);
      const before=a.melt,extra=Math.max(0,temp-base);
      a.melt=Math.min(1,Math.max(0,a.melt+dt*(extra/160-c.fall/42)));
      const meltwater=Math.max(0,a.melt-before)*(c.cover??1);
      a.water=Math.min(1,Math.max(g.weather?.groundWet||0,a.water*Math.exp(-dt/(temp<0?420:110))+meltwater));
      if(a.water>.02)c.moist=true;
      if(temp>1)a.ice=false;
      else if(temp<0)a.ice=a.water>.1||(g.weather?.groundWet||0)>.14||!!g.weather?.icy;
    });
  }
  return {
    update(){probes=0;c.moist=false;advance();},
    sample(s,x,y,z){
      if(s.clean)return;
      const key=Math.floor(x/3)+':'+Math.floor(z/3)+':'+Math.round(y/2);
      let a=tiles.get(key);
      if(!a){
        if(probes>=5){advance();const a=bins[1];s.snow*=1-a.melt;s.wet=Math.max(s.wet,a.water);s.ice=a.ice??s.ice;return;}
        if(tiles.size>=512)tiles.delete(tiles.keys().next().value);
        tiles.set(key,a={probe:-1,bin:1});
      }
      if(c.time>=a.probe && probes<5){
        probes++;a.probe=c.time+4;
        const h=g.clockH?.()??g.hour??12,angle=(h-6)*Math.PI/12;
        const alt=Math.max(0,Math.sin(angle)),delta=y-(g.heightAt?.(x,z)??y);
        let sun=1;
        for(const r of [4,10,21]){
          if(sun<=0)break;
          const roof=g.streamer.collider.roofAt?.(x+.8*r*Math.cos(angle),z+.6*r,Infinity);
          if(roof>y+r*alt*.7)sun=0;
        }
        if(alt>0)a.bin=delta < -2?2:(delta>2?4:0)+Number(sun>0);
      }
      advance();
      const b=bins[a.bin];
      s.snow*=1-b.melt;s.wet=Math.max(s.wet,b.water,g.weather?.groundWet||0);
      s.ice=b.ice??s.ice;
    },
    dispose(){tiles.clear();}
  };
}
