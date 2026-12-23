// A passenger is a guest of the citizen renderer. Keep the same guest
// across the door threshold, with a pose in the current car or platform
// frame. Only their steps relative to that frame are walking motion.
// Leave the centre of each far-side bench free for the player.
export const benches=[-12,-2.4,2.4,12];
const seats=[[2.92,1],[-2.4,-1],[-1.88,1],[12.52,1],[-11.48,-1],[1.88,-1],
  [1.36,1],[-2.92,-1],[-12.52,1],[11.48,-1]];
// Express seats: the row, and the seat centre across the coach. The seat the
// player takes (window side at the middle of a bay, far side) stays free.
const coachSeats=[[3.32,1.135],[-2.4,-.675],[-1.48,.675],[12,-1.135],[-11.08,1.135],[1.48,-1.135],
  [1.48,.675],[-3.32,-1.135],[-12.92,1.135],[11.08,-.675]];
const doors=[4.8,-4.8,9.6,-9.6,0], coachDoors=[9.6,-9.6,0];
const progress=t=>Math.max(0,Math.min(1,t));

export function createCrowd(train,platform,edge,y) {
  const guests=new Map();
  let intercity,hour,age,closed,route,stop,previous;
  function update(h,t,off,run,index) {
    intercity=run.order[index].intercity;
    hour=h; age=t; closed=off;
    const next=run.id+'/'+run.order[index].id;
    if (stop!==next) {
      stop=next;
      route=run.id;
      const from=run.order[index-1] ?? (run.lap && run.order.at(-2));
      previous=from ? route+'/'+from.id+'/in/' : stop+'/out/';
      // Keep the actual pose and clothing records of everyone on board.
      for (const id of guests.keys()) {
        if (!id.startsWith(route+'/seat/') && !id.startsWith(previous)) guests.delete(id);
      }
    }
  }
  function collect(out,eye) {
    if(!route || closed || !platform.visible) return;
    const count=hour>=7 && hour<10 || hour>=17 && hour<20 ? 5 : hour>=22 || hour<6 ? 1 : 3;
    function add(id,frame,x,z,turn,mode) {
      if(!frame.visible) return;
      let q=guests.get(id);
      if(!q) {
        q={id:'metro/'+id,seatHeight:.484};
        guests.set(id,q);
      }
      const yaw=frame.rotation.y, c=Math.cos(yaw), s=Math.sin(yaw);
      const origin=frame.position;
      q.x=origin.x+c*x+s*z;
      q.z=origin.z-s*x+c*z;
      q.platform=frame===platform;
      q.y=origin.y+(q.platform?y:0);
      // Skip the distant platform during the run, or the departing
      // carriage when viewed from the station.
      if ((q.x-eye.x)**2+(q.z-eye.z)**2>48**2) return;
      q.yaw=yaw+turn;
      q.mode=mode;
      out.push(q);
    }
    for(let i=0;i<count*2;i++) {
      const [x,s]=(intercity?coachSeats:seats)[i];
      add(route+'/seat/'+i,train,x,intercity?s:s*1.063,intercity?Math.PI/2:s===1?Math.PI:0,'sit');
    }
    const boarding=intercity?coachDoors:doors;
    for(let i=0;i<Math.min(count,boarding.length);i++) {
      const x=boarding[i];
      const leave=progress((age-.94-i*.085)/2.55);
      const board=progress((age-4-i*.13)/3.25);
      // Waiting passengers stay on the platform. Passengers who have
      // already boarded move with the train, even during acceleration.
      const incoming=stop+'/in/'+i, outgoing=previous+i;
      // Turn to the door as it opens, then pass the boarding queue.
      if(leave===0) add(outgoing,train,x+.43,-.8,Math.PI*progress(age/.8),'stand');
      else add(outgoing,platform,x+.43-.8*progress(leave*4),edge+.9-leave*6,Math.PI,leave<1?'walk':'stand');
      if(board===1) add(incoming,train,x+.43,-.8,0,'stand');
      else add(incoming,platform,x+.43,edge-4.3+board*5.2,0,board>0?'walk':'stand');
      add(stop+'/wait/'+i,platform,x+1.58,edge-2.44,0,'stand');
    }
  }
  return {update,collect};
}

// Reuse the city people and their poses at the ticket machines and
// station guides. Keep the walking lane and the readers free.
export function concourseGuests(room,station,hall) {
  const {half,origin}=room;
  const visitors=[];
  function visitor(x,z,turn) {
    const c=Math.cos(origin.yaw),s=Math.sin(origin.yaw);
    visitors.push({id:'metro/'+station.id+'/hall/'+visitors.length,mode:'stand',
      x:origin.x+c*x+s*(hall+z),z:origin.z-s*x+c*(hall+z),
      y:origin.y-5.1,yaw:origin.yaw+turn,platform:true});
  }
  const plan=station.hub?.plan;
  if(plan) {
    const z=plan.depth;
    // Queue at the staffed end, outside the seats and transfer aisle.
    visitor(plan.tickets*(half-3.3),z-1.62,.03);
    visitor(-half+1.62,z*.32,.25);
    if(half>14) visitor(-plan.tickets*(half-3.5),z-1.85,-.12);
    if(half>16) for(const k of [-1,1]) {
      visitor(k*4.3,z*.34,.16);
      visitor(k*11.4,z-1.85,-.17);
    }
    if(half>22) for(const k of [-1,1]) {
      visitor(k*13.6,z*.64,2.7);
      visitor(k*14.3,z*.65,-2.81);
      visitor(k*(half-4),z*.73,-.27);
    }
    return visitors;
  }
  visitor(-half+1.41,7.48,.06);
  if(half>10) visitor(6.05,7.39,.22);
  if(half>13) visitor(-6.7,7.46,.3);
  if(half>16) visitor(half-1.2,7.49,-.05);
  if(half>20) visitor(-15.25,7.41,.14);
  if(station.hub?.style==='seoul') {
    for(const side of [-1,1]) {
      visitor(side*4.8,10.8,.15);
      visitor(side*8.6,18.2,-.36);
      visitor(side*13.3,21.6,2.9);
      visitor(side*13.9,22,-2.4);
      visitor(side*11.5,28.3,.07);
      visitor(side*16.1,11,-.7);
    }
  }
  return visitors;
}

// One transparent batch under the feet. The platform markings are raised
// slightly, so keep the shadow on top of the ribs, clear of the door sill.
export function footShadows(T,scene) {
  const geometry=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      void main() {
        p=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      void main() {
        vec2 q=vec2(abs(p.x)-.19,p.y);
        float shoe=1.-smoothstep(.015,.34,length(q*vec2(1.68,1.)));
        float shade=1.-smoothstep(.08,1.,length(p));
        gl_FragColor=vec4(.046,.06,.074,.28*shade+.32*shoe);
      }`
  });
  const batch=new T.InstancedMesh(geometry,material,51);
  batch.name='metro-foot-shadows';
  batch.frustumCulled=false;
  batch.count=0;
  scene.add(batch);
  const mat=new T.Matrix4();
  function add(x,y,z,yaw,offset) {
    mat.makeRotationY(yaw);
    mat.setPosition(x+Math.sin(yaw)*offset,y,z+Math.cos(yaw)*offset);
    batch.setMatrixAt(batch.count++,mat);
  }
  function update(crowd,player,yaw) {
    batch.count=0;
    if(crowd) for(const q of crowd) {
      add(q.x,q.y+(q.platform ? .037 : .009),q.z,q.yaw,q.mode==='sit' ? .392 : .034);
    }
    if(player) add(player.x,player.y+.037,player.z,yaw,.04);
    if(batch.count) batch.instanceMatrix.needsUpdate=true;
  }
  function dispose() {
    batch.removeFromParent();
    batch.dispose();
    geometry.dispose();
    material.dispose();
  }
  return {update,dispose};
}
