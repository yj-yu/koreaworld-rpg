export function defrost(c){
  const ice=new Map(),{g}=c;
  c.frost=()=>ice.get(g.fleet?.currentId)||0;
  return {update(dt){
    const id=g.fleet?.currentId;
    if(!id || !g.st.car?.pos)return;
    const t=g.weather?.liveData?.tempC??-2;
    const rate=g.st.mode==='drive'?-.065:t>0?-.018:Math.min(1,(1-t)/6)/85;
    ice.set(id,Math.min(1,Math.max(0,c.frost()+rate*dt)));
  }};
}
