export function chill(c){
  let x=c.g.st.pos.x,z=c.g.st.pos.z,t=0;
  return {update(dt){
    const {g,p}=c,a=g.st,kit=a.winterKit;
    const resting=a.mode==='walk'&&a.onGround&&!a.seat&&!a.bike&&!g.modalOpen&&!g.traffic?.riding&&
      g.weather?.liveData?.tempC<-2&&!(kit?.hot>c.time||kit?.gloves>c.time||kit?.umbrella>c.time);
    t=resting&&Math.hypot(x-p.x,z-p.z)<.001?t+dt:0;
    x=p.x;z=p.z;
    if(t>8){g.hands?.react?.('cold_step',{seconds:3.6});t=-12;}
  }};
}
