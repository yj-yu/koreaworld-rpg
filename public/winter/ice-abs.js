export function ice_abs(c){
  let wait=0;
  return {update(dt){
    wait-=dt;
    const m=c.g.fleet?.motion;
    if(wait<=0&&c.g.st.mode==='drive'&&(m?.tcs||m?.abs)){
      c.g.st.rumble?.(m.abs?3:1);wait=.23;
    }
  }};
}
