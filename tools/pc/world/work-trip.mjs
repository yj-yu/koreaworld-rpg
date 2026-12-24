// Exercise the game manager and the HUD cancel control on a new offline
// session. Supply the two positions directly to isolate the fare from path
// finding, driving time and route choice. Do not write a reward here.
export async function taxiTrip({quest}) {
  const g=window.__game;
  const q=await g.ensureQuests();
  const pos=g.st.pos,origin=pos.clone();
  const check=(ok,msg)=>{ if(!ok) throw Error(msg); };
  const summary=()=>{
    const {xp,won,jobsDone,activeKind}=q.stats();
    return {xp,won,count:jobsDone.taxi??0,activeKind};
  };
  check(!q.activeMission,'Use a fresh game');
  const empty=summary();
  await q.startJob('taxi');
  check(q.activeMission?.kind==='taxi','No taxi dispatch');
  document.querySelector('[data-qact="cancel"]')?.click();
  check(JSON.stringify(empty)===JSON.stringify(summary()) && !q.activeMission,'Cancelled dispatch changed progress');
  try {
    await q.startJob('taxi');
    const trip=q.activeMission;
    const {x,z,toX,toZ,phase,fare}=trip;
    check([x,z,toX,toZ,fare].every(Number.isFinite) && fare>0,'Invalid fare');
    pos.x=x;pos.z=z;
    q.update(.25);
    check(q.activeMission?.phase!==phase && q.activeMission?.x===toX &&
      q.activeMission?.z===toZ && summary().won===empty.won,'Failed pickup or early payment');
    // Cover the ground in short steps. One jump would pay the smaller share.
    const n=Math.ceil(Math.hypot(toX-x,toZ-z)/20);
    for(let i=1;i<n-1;i++){ pos.x=x+(toX-x)*i/n;pos.z=z+(toZ-z)*i/n;q.update(.25); }
    pos.x=toX;pos.z=toZ;
    // Discovering a new district can also grant XP. Count that independently.
    q.visitDistrictAt(toX,toZ);
    const before=summary();
    q.update(.25);
    const paid=summary();
    check(!paid.activeKind && !trip.paid.jumped && paid.won-before.won===trip.paid.won && trip.paid.won>=fare && paid.xp>before.xp &&
      paid.count===before.count+1,'Delivery and fare disagree');
    q.update(.5);
    check(JSON.stringify(paid)===JSON.stringify(summary()),'Repeated dropoff rewarded twice');
    const record=JSON.parse(localStorage.getItem(quest));
    check(record.won===paid.won && record.xp===paid.xp && record.jobsDone.taxi===paid.count,
      'Delivery missing in save');
    return {fare,xp:paid.xp-before.xp,completed:paid.count-empty.count};
  } finally {pos.copy(origin);}
}
