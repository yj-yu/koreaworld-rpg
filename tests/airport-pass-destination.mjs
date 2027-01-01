import assert from 'node:assert/strict';
import {airports,local,point} from '../public/airports/layout.js';
import {boarding,jetX,elbow} from '../public/airports/boarding.js';
import {aircrew} from '../public/online/aircrew.js';
import {seatByLabel} from '../public/airports/seat-allocation.js';
import {bagReceipt,terminalSlot,schedule,period,opens,departure,followTimetable,timetable} from '../public/airports/service.js';

// A suspended tab can resume a whole slot later. A different destination
// must not consume the old pass, even when the airline reused its number.
const airport=airports.find(a=>a.code==='RSU'), t=airport.terminals[0];
const noop=()=>{};
const previous=timetable();
const {start}=schedule(airport,t,1800000000000);
function journey(checked,change,diagonal=false,seated=false) {
  let now=(start+opens+1)*1000;
  const [x,z]=point(t,t.door,24), pos={x,z,y:airport.y};
  const st={mode:'walk',pos,onGround:true};
  const stand={t,d:t.door+jetX,status:noop,extend:noop,sleeve:{}};
  const gate=boarding(airport,[stand],()=>true,noop,{now:()=>now});
  const notes=[], toast=msg=>notes.push(msg);
  const along=()=>local(t,pos.x,pos.z)[1];
  const step=(dx,dz)=>{
    const ox=pos.x,oz=pos.z;
    pos.x+=dx*t.u-dz*t.v;
    pos.z+=dx*t.v+dz*t.u;
    pos.y=gate.walk(pos,ox,oz,st,toast,.1);
    gate.update(pos);
  };
  const wait=()=>{for(let i=0;i<16;i++)step(0,0);};
  const show=to=>followTimetable(()=>({no:'531',to,time:'11:10'}));
  show('GMP');
  step(0,-6.8);
  step(2.35,0);wait();
  if(checked){
    step(7.14-2.35,0);step(0,-3.75);wait();
    step(0,3.75);step(-7.14,0);
  }else step(-2.35,0);
  assert.equal(stand.indicators.pass.to,'GMP');
  assert.equal(!!stand.indicators.pass.tag,checked);
  step(0,-6);wait();
  step(0,-11-along());
  assert.ok(gate.screened&&!gate.booking);
  notes.length=0;
  const ticket=stand.indicators.pass;
  if(change.startsWith('crew-')||change.startsWith('pilot-')){
    step(0,elbow-along());
    step(jetX,0);
    assert.ok(gate.cabin(st));
    const sent=[], crew=st.airCrew=aircrew(m=>sent.push(m),new Map());
    const vehicleId=terminalSlot(airport,t);
    const claim=()=>gate.use(st,{},toast,()=>assert.fail('unexpected manual flight'),false);
    const cutoff=gate.booking.at*1000;
    now=cutoff-200;
    const seat=seated?seatByLabel('6C'):null;
    if(seated)assert.ok(seat);
    if(seat)assert.ok(st.airCabin.choose(seat));
    try {
      if(change.startsWith('pilot-')){
        const offline=change.endsWith('-offline');
        if(offline)delete st.airCrew;
        else {
          crew.update({[vehicleId]:'peer'});
          gate.update(pos);
          assert.equal(stand.indicators.occupied,true);
          crew.update({});
          gate.update(pos);
          assert.equal(stand.indicators.occupied,false);
        }
        st.car={pos:{set(x,y,z){Object.assign(this,{x,y,z});}}};
        pos.copy=v=>Object.assign(pos,v);
        const toggle=()=>gate.use(st,{selectVehicle:noop},toast,mode=>st.mode=mode,false);
        const receipts=()=>notes.filter(msg=>msg.includes('부친 가방을 받았습니다.'));
        toggle();
        if(!offline)crew.reply({vehicleId,ok:true});
        assert.ok(gate.manual);
        assert.deepEqual(receipts(),[]);
        const cancel=change.startsWith('pilot-cancel');
        if(cancel)toggle();
        now=cutoff;
        step(0,0);
        if(cancel){
          assert.ok(st.airRide);
          assert.equal(st.airTrip.tag??null,ticket.tag);
          assert.deepEqual(receipts(),[]);
        }else{
          assert.equal(st.mode,'drive');
          assert.equal(stand.indicators.pass,null);
          gate.update(pos);
          assert.deepEqual(receipts(),checked?[bagReceipt(ticket.tag)]:[]);
        }
        return;
      }
      if(change==='crew-reply'||change==='crew-denied'||change==='crew-swap')claim();
      if(change==='crew-swap'){
        st.airCrew=aircrew(()=>true,new Map());
        crew.reply({vehicleId,ok:true});
      }
      if(change==='crew-denied')crew.reply({vehicleId,ok:false});
      now=cutoff+(checked?0:100);
      if(change==='crew-reply')crew.reply({vehicleId,ok:true});
      if(change==='crew-offline')delete st.airCrew;
      if(change==='crew-click'||change==='crew-offline')assert.equal(claim(),true);
      if(change==='crew-seat')assert.equal(st.airCabin.act(),false);
      assert.equal(gate.manual,false,change);
      assert.deepEqual(sent.map(m=>m.t),['crew-reply','crew-swap'].includes(change)?['claim','release']:
        change==='crew-denied'?['claim']:[]);
      step(0,0);
      assert.ok(st.airRide);
      assert.equal(st.airRide.seats.mine.label,seat?.label??ticket.label);
      assert.equal(st.airTrip.tag??null,ticket.tag);
      assert.ok(!st.flightPlan);
    } finally { crew.close(); }
    return;
  }
  if(change==='rollback')now-=period*1000;
  else if(change!=='live')now+=period*1000;
  if(change!=='same')show('CJU');
  // The apron windows extend beyond the barrier but are still in the
  // lounge. Merely approaching them must not spend the previous pass.
  if(diagonal){
    step(-5,0);
    step(0,-17.45-along());
    assert.ok(along()< -16.8 && !gate.booking);
    assert.equal(stand.indicators.pass.to,'GMP');
    step(0,-11-along());
    step(5,0);
  }
  // One long frame can pass the ticket barrier and round the bend.
  // The final position is then outside the centre line of the bridge.
  if(diagonal)step(-20,elbow-20-along());
  else step(0,elbow-along());
  if(change==='rollback'){
    assert.ok(!gate.booking && gate.screened && Math.abs(along()+11)<.001);
    assert.equal(stand.indicators.pass,ticket);
    assert.ok(!notes.some(msg=>msg.includes('돌려받')));
    now+=period*1000;
    show('GMP');
    step(0,elbow-along());
    assert.equal(gate.booking.slot,ticket.slot);
  }else if(change!=='same'){
    assert.ok(!gate.booking,'previous GMP pass boarded the CJU flight');
    assert.ok(!stand.indicators.pass);
    assert.ok(Math.abs(along()+11)<.001 && gate.screened);
    assert.equal(notes.filter(msg=>msg.includes('돌려받')).length,checked?1:0);
    assert.ok(!notes.some(msg=>msg.includes('기내 입구')));
    // The walk-up route still works on a fresh approach.
    step(0,elbow-along());
  }
  assert.equal(gate.booking.dest.code,change==='same'||change==='rollback'?'GMP':'CJU');
  if(diagonal&&change==='same'){
    const [d,k]=local(t,pos.x,pos.z);
    assert.ok(d-t.door< -1.05 && Math.abs(k-elbow)<1.04);
    step(t.door+jetX-d,0);
  }else step(jetX,0);
  assert.ok(gate.cabin(st));
  now=(gate.booking.start+departure)*1000;
  step(0,0);
  assert.ok(st.airRide);
  if(change==='rollback' && checked){
    assert.equal(st.airTrip.bag,'sent');
    assert.equal(st.airTrip.tag,ticket.tag);
  }else assert.equal(st.airTrip.bag,'hand','no bag transfers to a different ticket');
}
try{
  for(const checked of [true,false])for(const change of ['slot','live','same','rollback']){
    journey(checked,change);
    journey(checked,change,true);
  }
  for(const checked of [true,false])for(const mode of ['online','offline']){
    journey(checked,'pilot-'+mode);
    journey(checked,'pilot-cancel-'+mode);
  }
  for(const checked of [true,false])for(const change of ['crew-click','crew-offline','crew-reply','crew-swap','crew-denied','crew-seat']){
    journey(checked,change);
    journey(checked,change,false,true);
  }
}finally{followTimetable(previous);}
console.log('[PASS] Regional gate destination checks on slot rollover and timetable updates');
