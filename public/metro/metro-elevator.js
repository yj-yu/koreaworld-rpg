// The car has opposite doors. Below the paid hall a level passage runs
// beside the staircase to a shared landing, clear of every stair tread.
const X=3.05, top=-5.1;
export function buildElevator({T,root,mesh,face,shell,lights,lamps,path,style}) {
  const {landing,stairEnd,bottom}=path, lower=-bottom, end=stairEnd-1.32;
  const steel=0x8394a0, edge=0x3a464e, wall=style.wall, clad=[0,0,0,style.kind+.25], white=0xf7fbff;
  const car=new T.Group();
  car.name='metro-elevator';
  root.add(car);
  const cabin=[[2.36,.12,2.4,0,-.06,0,0x525d62],[2.38,.13,2.4,0,2.49,0,edge]];
  const doors=[],arrows=[];
  for(const s of [-1,1]) {
    const x=X+s*.765;
    // Frames at the two landings, with separate sliding door panels.
    for(const upper of [true,false]) {
      const z=upper?landing:landing+2.4, b=upper?top:lower;
      const sg=upper?-1:1;
      shell.push([.21,2.23,.21,x,b+1.115,z,steel],[.038,2.22,.235,X+s*.67,b+1.11,z,edge],
        [.51,3.64,.16,X+s*1.124,b+1.82,z,wall,...clad]);
      // Steel frame round a tall safety glass, with a yellow line at eye height.
      const leaf=(depth,extra=[])=>[[.09,2.17,depth,-s*.286,0,0,steel],[.09,2.17,depth,s*.286,0,0,steel],
        [.49,.16,depth,0,1.005,0,steel],[.49,.34,depth,0,-.915,0,steel],
        [.49,1.70,depth*.5,0,.095,0,0x4b606a],[.49,.045,depth*.62,0,.36,0,0xeab638],
        [.012,2.17,depth+.009,-s*.326,0,0,edge],...extra];
      const door=mesh(root,leaf(.045));
      door.position.set(X+s*.331,b+1.085,z);
      // Car doors travel with the passenger. Landing doors remain on
      // their own floor and release only when the cabin is level.
      const inside=mesh(car,leaf(.041,[[.624,.038,.05,0,-1.066,0,edge]]));
      inside.position.set(s*.334,1.095,sg*1.098);
      doors.push({door,inside,s,upper});
      if(s<0) continue;
      cabin.push([.352,.182,.057,0,2.283,sg*1.057,0x121922],
        [.209,.668,.083,sg*.871,1.329,sg*1.038,edge],
        [.133,.155,.098,sg*.871,1.491,sg*1.038,0x111f25]);
      for(let i=0;i<3;i++) cabin.push([.078,.072,.105,sg*.871,1.138+i*.099,sg*1.038,i===0?0xe7b632:steel]);
      const arrow=mesh(car,[-1,1].map(d=>[.114,.027,.029,d*.043,0,0,0x47f490,0,0,d*.61]),lamps);
      arrow.position.set(0,2.283,sg*1.019);
      arrows.push(arrow);
      shell.push([1.78,1.47,.16,X,b+2.905,z,wall,...clad],[1.73,.142,.245,X,b+2.207,z,steel],
        [1.32,.037,.26,X,b+.014,z,edge],[.154,.37,.057,X+.994,b+1.13,z+sg*.1,edge]);
      lights.push([.067,.067,.012,X+.994,b+1.12,z+sg*.136,0xfdc543]);
      face(root,'elevator',1.32,.402,X,b+2.59,z+sg*.102,upper?Math.PI:0).paint('승강기','Elevator');
    }
    cabin.push([.09,2.45,2.4,s*1.16,1.22,0,steel],[.073,.062,2.28,s*1.028,.93,0,edge],
      [.45,2.41,.1,s*.901,1.2,-1.13,steel],[.45,2.41,.1,s*.901,1.2,1.13,steel],
      [1.44,.24,.09,0,2.302,s*1.12,edge],[.94,.034,2.22,s*.51,2.414,0,white]);
  }
  // Shaft backing stops at the door openings.
  const rise=top-lower;
  // The upper door is at the top of the shaft when the platforms are below the hall, at its foot when they are above.
  const down=rise>0;
  shell.push([2.4,Math.abs(rise),.1,X,lower+rise/2+(down?0:2.44),landing-.12,edge],
    [2.4,Math.abs(rise),.1,X,lower+rise/2+(down?2.44:0),landing+2.52,edge]);
  mesh(car,cabin);
  mesh(car,[[1.95,.04,.41,0,2.38,0,white]],lamps);
  const run=end-landing-2.4, mid=end-run/2;
  shell.push([.14,3.46,run,X-1.24,lower+1.63,mid,wall,...clad],
    [2.62,.19,run,X,lower-.096,mid,style.floor,0,0,0,34.25],
    [2.65,.14,run,X,lower+3.3,mid,style.tint,0,0,0,30.25],
    [.14,3.46,run+1.32,4.39,lower+1.63,mid+.66,wall,...clad],
    [2.66,3.46,.15,X,lower+1.63,stairEnd,wall,...clad],
    [1.18,.023,.39,X,top+.016,landing-.5,0xf9bc33]);
  for(const s of [-1,1]) shell.push([.045,.045,run,s*1.12+X,lower+.88,mid,steel]);
  for(let i=0,n=Math.max(1,Math.round(run/2.4));i<n;i++) {
    const z=end-run+(i+.5)*run/n;
    shell.push([.30,.014,1.22,X,lower+3.224,z,0xc9cdcc]);
    lights.push([.24,.014,1.16,X,lower+3.216,z,white]);
  }
  function update(state) {
    car.visible=!!state;
    if(state) {
      car.position.set(X,state.y,landing+1.2);
      for(const arrow of arrows) arrow.rotation.z=state.down===(lower<top)?0:Math.PI;
    }
    for(const {door,inside,s,upper} of doors) {
      const gap=state && (upper?state.y===top:state.y===lower)?state.gap:0;
      door.position.x=X+s*(.331+.674*gap);
      inside.position.x=s*(.334+.674*gap);
    }
  }
  update();
  return {car,update};
}

export function liftRide(t,down) {
  const {landing,stairEnd,bottom}=t.path, end=stairEnd-1.32;
  const lower=-bottom, from=down?top:lower, to=down?lower:top;
  const upper={x:X,z:landing-.88}, side={x:X,z:end};
  const car={x:X,z:landing+1.2}, foot={x:X,z:landing+3.24};
  const start={x:t.x,z:t.z}, finish={x:0,z:down?stairEnd:landing-1.35};
  const state={down,y:from,gap:0};
  const stops=[];
  let point=start;
  function add(p,y,gap,duration) {
    stops.push({p,y,gap,duration:duration??Math.max(.1,Math.hypot(p.x-point.x,p.z-point.z)/3.4)});
    point=p;
  }
  if(!down) add(side,from,0);
  const outside=down?upper:foot;
  // Approach the upper door parallel to the barrier. The lower cabin
  // opens straight onto the return passage.
  if(down && start.z<landing-2.1) add({x:start.x,z:landing-2.1},from,0);
  add(outside,from,0);
  add(outside,from,1,.55);
  add(car,from,1);
  add(car,from,0,.55);
  add(car,to,0,1+Math.abs(to-from)/3);
  add(car,to,1,.55);
  add(down?foot:upper,to,1);
  add(down?foot:upper,to,0,.55);
  if(down) add(side,to,0);
  add(finish,to,0);
  let elapsed=0,prev={p:start,y:from,gap:0};
  state.step=dt=>{
    elapsed+=dt;
    while(stops.length && elapsed>=stops[0].duration) {
      prev=stops.shift();
      elapsed-=prev.duration;
    }
    const next=stops[0] || prev;
    const u=Math.min(1,elapsed/next.duration);
    t.x=prev.p.x+(next.p.x-prev.p.x)*u;
    t.z=prev.p.z+(next.p.z-prev.p.z)*u;
    state.y=prev.y===next.y?prev.y:prev.y+(next.y-prev.y)*u*u*(3-2*u);
    state.gap=prev.gap+(next.gap-prev.gap)*u;
    return !stops.length;
  };
  return state;
}
