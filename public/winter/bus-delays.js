// In-game estimates in seconds, in addition to the existing wet speed rule.
export function busDelays(c){
  let k=0,wait=0;
  c.delay=(a,stop)=>!k||a.emg||a.sr||a.pursuit||a.edge?.tun?0:
    k*(stop?(a.isBus?3.2:0):a.isBus?.85:.48);
  return {update(dt){
    if((wait-=dt)>0)return;
    wait=1;
    const p=c.p,L=c.g.toLL?.(p.x,p.z);
    // Broad capital region envelope, narrowed by district data when available.
    if(L&&(L[0]<36.86||L[0]>38.32||L[1]<124.55||L[1]>127.87)){k=0;return;}
    const name=c.g.areaAt?.(p.x,p.z)?.sido;
    const metro=name?/서울|경기|인천/.test(name):!!L;
    k=metro?Math.min(1,Math.max(0,(c.fall-.45)*2))*c.cover:0;
  }};
}
