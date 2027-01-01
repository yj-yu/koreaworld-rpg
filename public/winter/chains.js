export function chains(c){
  const {g}=c,ids=new Set();let phase=0;
  c.chained=()=>ids.has(g.fleet?.currentId);
  c.controls.set('Period',()=>{
    if(!(Math.abs(g.st.car?.speed)<.1))return g.toast?.('정차 후 스노체인을 조작하세요.');
    const id=g.fleet.currentId;
    if(!ids.delete(id))ids.add(id);
    g.toast?.(c.chained()?'스노체인을 감았습니다.':'스노체인을 풀었습니다.');
  });
  return {update(dt){
    const k=g.fleet?.snowAxles,a=g.st.car;
    if(!k?.w||g.st.mode!=='drive'||!c.chained())return;
    const r=g.fleet.currentSpec?.wheelRadius||Math.min(.49,k.w*.414);
    phase=(phase+a.speed*dt/r)%(2*Math.PI);
    for(const w of [-k.w,k.w])for(const axle of [k.f,k.b])for(let i=0;i<10;i++){
      const t=phase+i*Math.PI/5,h=axle+r*Math.sin(t),u=Math.sin(a.yaw),v=Math.cos(a.yaw);
      c.fx.add(a.pos.x+w*v-h*u,a.pos.y+r*(1+Math.cos(t)),a.pos.z-w*u-h*v,.14,.012,.014,0x969b9d,a.yaw);
    }
  }};
}
