import {topAt} from '../carjack/car-climb.js';
export function demister(c){
  const {g}=c;

  return {update(dt){
    const a=g.st.car,f=g.fleet;
    if(g.st.mode!=='drive'||!a?.pos||!f?.currentSpec||f.isAircraft||f.isBoat)return;
    const p=a.pos,u=Math.sin(a.yaw),v=Math.cos(a.yaw),speed=Math.abs(a.speed);
    const {width:w,length:l}=f.currentSpec;
    const put=(x,y,z,b,h,d,col)=>c.fx.add(p.x+v*x-u*z,p.y+y,p.z-u*x-v*z,b,h,d,col,a.yaw);

    const k=c.frost?.()||0;
    if(k<.05)return;
    const h=topAt(f.currentId,-.18*l,0,l/2,w/2);if(!Number.isFinite(h))return;
    for(const sign of [-1,1])put(sign*w*.552,h*.76,.14*l,.093*k,.057*k,.023,0xdbe6ed);
    for(let i=0;i<8;i++){
      const z=-l*(.155+.018*i),y=topAt(f.currentId,z,0,l/2,w/2);
      put(0,y+.018,z,w*.34,.017*k,.051*k,0xcbdbe5);
    }

  }};
}
