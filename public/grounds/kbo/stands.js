import { createFlock } from '../../people/flock.js';

// One resident in each group is stepped by the regular actor system.
// Distant seats reuse those dressed shapes and the city's seated clips.
// Keep the street's existing rows intact, even beside a crowded station.
export function stands(stage,parent,seats,slots,count){
  const {levels,THREE}=stage;
  const room=Math.min(seats.length*6,Math.floor(levels.room*.6));
  const first=levels.firstFree+levels.room-room;
  const flock=createFlock({place:levels.place,first,room,members:count});
  const shapes=[],clips=[],dye=[0,0,0],ball=new THREE.Sphere(new THREE.Vector3(),1);
  const rows=[],near=[],offsets=[0,1,-1,2,-2,3];
  parent.updateWorldMatrix(true,false);
  const origin=parent.matrixWorld,turn=parent.rotation.y;
  const level=parent.position.y;
  for(let j=0;j<seats.length;j++){
    const [x,y,z,a=Math.atan2(-x,-18-z),pitch=.57,n=8]=seats[j];
    const c=Math.cos(a+turn),s=Math.sin(a+turn);
    for(let i=0;i<6;i++){
      const step=offsets[i]*(pitch<.46?2:1);
      if(Math.abs(step)>=Math.floor(n/2))continue;
      const off=step*pitch;
      const local=new THREE.Vector3(x+Math.cos(a)*off-.068*Math.sin(a),y,z-Math.sin(a)*off-.068*Math.cos(a));
      const row={p:local.clone().applyMatrix4(origin),local,c,s,a,index:(j+3*i)%count};
      rows.push(row);
      if(!i&&j<count)near[j]=row;
    }
  }
  let next=0;
  const group={
    // Give a detailed actor to the closest seat of each appearance.
    // Exclude this same seat from the instanced crowd, including at rest.
    step(eye,time){
      if(time<next)return;
      next=time+.24;
      const dy=parent.position.y-level;
      const best=near.map(()=>Infinity);
      for(const row of rows){
        const {p,index}=row;
        const d=(eye.x-p.x)**2+(eye.y-p.y-dy)**2+(eye.z-p.z)**2;
        if(d<best[index]){near[index]=row;best[index]=d;}
      }
      for(let i=0;i<count;i++){
        const d=slots.get(25+i)?.d;
        if(!d)continue;
        d.obj.position.copy(near[i].local);d.obj.rotation.y=near[i].a;
      }
    },
    draw(frame){
      if(!parent.visible||frame.out)return;
      // Far lists are triples (shape, first row, count). These store slots
      // are also used by pedestrians. Yield if another batch needs them.
      let last;
      for(const f of levels.flocks)last=f;
      if(last!==group)return;
      for(const list of [frame.farMany,frame.shadowMany]){
        for(let j=1;j<list.length;j+=3)if(list[j]+list[j+1]>first)return;
      }
      flock.begin(frame);
      for(let j=0;j<count;j++){
        const d=slots.get(25+j)?.d,b=d?.body;
        shapes[j]=b?.visible&&b.mesh?b.shape:null;
        if(!shapes[j])continue;
        const clip=clips[j]??=[];
        levels.walks.at(b.info.rig,'sit',0,clip,0,b.info.knees);
        clip[2]=b.position.y-d.base.y;
      }
      const dy=parent.position.y-level;
      for(const row of rows){
        const {p,c,s,index}=row;
        if(row===near[index]||!shapes[index])continue;
        ball.center.copy(p);ball.center.y+=.78+dy;
        if(!frame.frustum.intersectsSphere(ball))continue;
        const clip=clips[index];
        if(!flock.put(index,p.x,p.y+dy+clip[2],p.z,c,s,clip[0],clip[1],1,dye,true))break;
      }
      flock.end(shapes);
    },
  };
  levels.flocks.add(group);
  return {step:group.step,dispose:()=>levels.flocks.delete(group)};
}
