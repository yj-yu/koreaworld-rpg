export function tyres(c){
  const {g}=c, fitted=new Set();
  c.controls.set('Comma',()=>{
    if(!(Math.abs(g.st.car?.speed)<.1))return g.toast?.('정차한 뒤 타이어를 교체하세요.');
    const id=g.fleet.currentId;
    if(!fitted.delete(id))fitted.add(id);
    g.toast?.(fitted.has(id)?'겨울용 타이어를 장착했습니다.':'일반 타이어를 장착했습니다.');
  });
  c.traction=s=>{
    const active=fitted.has(g.fleet?.currentId);
    const k=s.ice?(active?.26:.2):s.snow>.35?(active?.52:.4):s.mu;
    return c.chained?.()&&(s.ice||s.snow>.35)?Math.min(.68,k+.16):k;
  };
  return {};
}
