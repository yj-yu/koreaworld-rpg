// An estimated crossing of Chongjin's Pohang Plaza. These are short
// sightlines across the paving, separate from the surveyed cycleways.
import {cyclists} from './north-cycles.js';

export function plazaTrips(site) {
  const {sin,cos,PI}=Math;
  const yaw=site.angle*PI/180,c=cos(yaw),s=sin(yaw);
  const deck=site.y-.10;
  const world=(u,v,a,b)=>({
    x:site.x+c*u-s*v,z:site.z+s*u+c*v,
    dx:c*a-s*b,dz:s*a+c*b
  });
  // Both directions keep right. Measure the two arcs independently so
  // the tyre speed stays constant through the turn beside the exhibits.
  function gallery(dir) {
    const r=15-dir*.87,bend=r*PI/2;
    return {deck,length:63+bend+92,sample(d){
      d-=63;
      if(d<0)return world(31.6+r,d-22.8,0,dir);
      if(d>=bend)return world(31.6+bend-d,r-22.8,-dir,0);
      const u=cos(d/r),v=sin(d/r);
      return world(31.6+r*u,-22.8+r*v,-dir*v,dir*u);
    }};
  }
  function garden(dir) {
    const a=2.76*PI/180,dx=cos(a),dz=sin(a);
    return {deck,length:118,sample(d){
      return world((d-58)*dx-dir*.87*dz,31.2+(d-58)*dz+dir*.87*dx,dir*dx,dir*dz);
    }};
  }
  const south=gallery(1);
  return [
    {path:south,dir:1,phase:43,speed:3.24,seed:2},
    {path:south,dir:1,phase:126,speed:3.24,seed:1},
    {path:gallery(-1),dir:-1,phase:67,speed:3.08,seed:0},
    {path:garden(1),dir:1,phase:28,speed:3.47,seed:3},
    {path:garden(-1),dir:-1,phase:67,speed:3.18,seed:6}
  ];
}

// Estimate time to the next crossing in the rider's local frame. Read
// nearby walkers at most eight times a second. Never change their state.
function yieldSpace(trip,p,distance,dt,elapsed,pos,game) {
  const {dx,dz}=p;
  if(trip.scan==null||elapsed>=trip.scan){
    let first=2,target=0;
    function consider(x,z,vx,vz) {
      const u=x-p.x,v=z-p.z;
      if(u*u+v*v>64)return;
      const t=(u*dx+v*dz)/(trip.speed-vx*dx-vz*dz);
      if(t<-.46||t>1.55||t>=first)return;
      const at=trip.path.sample(distance+trip.dir*trip.speed*t);
      const side=(z+vz*t-at.z)*at.dx-(x+vx*t-at.x)*at.dz;
      if(Math.abs(side)>.84)return;
      // Keep the passing side when the pedestrian is directly ahead.
      const right=Math.abs(side)<.09 ? !(trip.aim<0) : side<0;
      target=right?Math.min(.92,.84+side):Math.max(-.74,-.84+side);
      first=t;
    }
    if(pos.y==null||Math.abs(pos.y-trip.path.deck)<1.8)consider(pos.x,pos.z,0,0);
    const crowd=game.npc?.ambient?.sim;
    if(crowd)for(let i=0;i<crowd.N;i++){
      if(!crowd.ch[i]?.plaza||crowd.fade[i]<.15 ||
         Math.abs(crowd.x[i]-p.x)>8||Math.abs(crowd.z[i]-p.z)>8)continue;
      const speed=crowd.st[i]===crowd.STATES.WALK?crowd.v[i]:0;
      consider(crowd.x[i],crowd.z[i],speed*Math.sin(crowd.yaw[i]),speed*Math.cos(crowd.yaw[i]));
    }
    if(trip.scan==null||elapsed>trip.scan+.35){
      trip.offset=first<.85?target:0;
      trip.drift=0;
    }
    trip.aim=target;trip.scan=elapsed+.125;
  }
  // Point the bars along the turn and ease back toward the lane.
  const gap=trip.aim-trip.offset;
  const rate=Math.max(-1.03,Math.min(1.03,gap*4.4));
  trip.drift+=(rate-trip.drift)*Math.min(1,dt*7);
  const side=trip.offset+=trip.drift*dt;
  p.x-=dz*side;p.z+=dx*side;
  p.dx-=dz*trip.drift/trip.speed;p.dz+=dx*trip.drift/trip.speed;
}

export function plazaCyclists({T,scene,site}) {
  return cyclists({T,scene,trips:plazaTrips(site),steer:yieldSpace,name:'KP plaza cyclists'});
}
