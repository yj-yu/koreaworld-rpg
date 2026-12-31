import assert from 'node:assert/strict';
import {airports,local} from '../public/airports/layout.js';
import {hubOf} from '../public/airports/hub-flights.js';
import {boarding,jetX,elbow} from '../public/airports/boarding.js';
import {claimLine} from '../public/airports/checkpoint.js';
import {schedule} from '../public/airports/service.js';

const noop=()=>{};
function descend(field,t,lane,stride,checked) {
  const stand={t,d:t.door+jetX,extend:noop,status:noop};
  const gate=boarding(field,[stand],()=>true,noop,{now:()=>1800000000000});
  const p={}, st={mode:'walk',pos:p,airTrip:checked?{bag:'sent',tag:'KO000001'}:null};
  const at=()=>local(t,p.x,p.z);
  let receipts=0;
  const toast=message=>{
    if(!message.includes('KO000001'))return;
    receipts++;
  };
  function move(dx,dz) {
    const ox=p.x,oz=p.z;
    p.x+=t.u*dx-t.v*dz;
    p.z+=t.v*dx+t.u*dz;
    p.y=gate.walk(p,ox,oz,st,toast,1/30);
    gate.update(p);
  }
  assert.ok(gate.reserve(t,0));
  gate.arrive(t,st,toast);
  move(-jetX,0);
  move(0,-10-elbow);
  move(lane,0);
  // Enter the stairwell off-centre. No lateral correction on the stairs.
  move(0,15);
  assert.ok(Math.abs(at()[0]-t.door-lane)<1e-5);
  if(!checked){
    // Steering sideways on the landing must still follow player input.
    move(0,1.4);
    move(Math.sign(lane)*.2,.3);
    assert.ok(Math.abs(at()[0]-t.door-lane-Math.sign(lane)*.2)<1e-5);
    assert.ok(at()[1]<6.48);
  }
  for(let i=0;i<Math.ceil(20/stride)&&at()[1]<20;i++){
    const before=at()[0];
    move(0,stride);
    const [x,z]=at();
    assert.ok(Math.abs(x-before)<=stride+1e-5,'no snapping');
    if(z>=8.45&&z<13.28)assert.ok(Math.abs(x-t.door)<1.12,'stay inside scanner');
    assert.equal(receipts,checked&&z>=claimLine?1:0);
  }
  assert.ok(at()[1]>=20,field.code+' stopped before exit in lane '+lane);
  assert.equal(receipts,checked?1:0);
  assert.ok(!stand.indicators.reclaim && !gate.screened);
  // Re-entering still requires a fresh security check.
  move(0,-12);
  assert.ok(at()[1]>=13.09 && !gate.screened);
}

function retrace(field,t,action,checked){
  const stand={t,d:t.door+jetX,extend:noop,status:noop,sleeve:{}};
  let now=(schedule(field,t,1800000000000).start+10)*1000;
  const gate=boarding(field,[stand],()=>true,noop,{now:()=>now});
  const pos={},st={mode:'walk',pos,airTrip:checked?{bag:'sent',tag:'KO123456'}:null};
  const notes=[],toast=text=>notes.push(text);
  const receipts=()=>notes.filter(text=>text.includes('KO123456')).length;
  const guides=()=>notes.filter(text=>text.includes(field.code+' 여행')).length;
  function move(dx,dz){
    const {x,z}=pos;
    pos.x+=t.u*dx-t.v*dz;
    pos.z+=t.v*dx+t.u*dz;
    pos.y=gate.walk(pos,x,z,st,toast,.05);
    now+=50;
    gate.update(pos);
  }
  const along=z=>move(0,z-local(t,pos.x,pos.z)[1]);
  assert.ok(gate.reserve(t,0));
  gate.arrive(t,st,toast);
  move(-jetX,0);
  if(action==='lounge-edge'){
    // Touching the lounge edge is not a new departure. Retracing the
    // incoming bridge must preserve both the bag and the arrival guide.
    along(-16.701);
    along(-16.7);
    assert.ok(stand.indicators.exit,field.code+' at lounge edge');
    along(-19.001);
    assert.ok(!gate.booking);
    along(20);
    assert.equal(receipts(),Number(checked));
    assert.equal(guides(),1);
    return;
  }
  along(-15.3);
  if(action==='booking-edge'){
    along(-16.799);
    along(-16.8);
    assert.ok(!gate.booking,field.code+' at gate entry');
    along(-16.801);
    assert.ok(gate.booking);
    along(-16.7);
    assert.ok(gate.booking,field.code+' before gate release');
    along(-16.699);
    assert.ok(!gate.booking);
    assert.equal(stand.indicators.reclaim,checked);
    return;
  }
  assert.equal(stand.indicators.reclaim,checked);
  // Cross the gate in small steps and stop in the vestibule at -17.55.
  for(let i=0;i<9;i++)move(0,-.25);
  assert.ok(gate.booking);
  assert.ok(!stand.indicators.arrival && !stand.indicators.reclaim);
  // A foot on the threshold still belongs to the vestibule. The same
  // local step projects to either side of -19 at different airports.
  if(action==='threshold'||action==='cross'){
    along(-19);
    if(action==='cross'){
      move(0,-.001);
      along(20);
      assert.equal(receipts()+guides(),0,field.code+' crossed the bridge');
      return;
    }
  }
  if(action==='fly'||action==='bridge'){
    along(-19.25);
    if(action==='bridge'){
      along(20);
      assert.equal(receipts()+guides(),0);
      return;
    }
    along(elbow);
    move(jetX,0);
    assert.ok(gate.cabin(st));
    now=gate.booking.at*1000;
    move(0,0);
    assert.ok(st.airRide);
    assert.equal(st.airTrip.bag,'hand');
    assert.equal(st.airTrip.tag,null);
    assert.equal(receipts()+guides(),0);
    st.airRide.seats.close();
    return;
  }
  if(action==='miss')now=gate.booking.at*1000;
  if(action==='threshold')along(-15);
  else for(let i=0;i<10;i++)move(0,.25);
  assert.ok(!gate.booking && stand.indicators.arrival);
  assert.equal(stand.indicators.reclaim,checked);
  along(claimLine-.1);
  assert.equal(receipts()+guides(),0);
  if(action==='threshold'){
    along(claimLine-.001);
    assert.equal(receipts(),0);
    along(claimLine);
    assert.equal(receipts(),Number(checked),field.code+' at the claim line');
    move(0,-.001);
    move(0,.002);
  }else move(0,.2);
  assert.equal(receipts(),Number(checked));
  assert.ok(!stand.indicators.reclaim);
  // A brief return to the scanner is not another security clearance.
  along(15);
  along(13.2);
  for(let i=0;i<(action==='rescan'?30:5);i++)move(0,0);
  assert.equal(gate.screened,action==='rescan');
  assert.equal(guides(),0);
  if(action==='threshold'){
    along(19.799);
    assert.equal(guides(),0,field.code+' inside the street door');
    along(19.8);
    assert.equal(guides(),1,field.code+' at the street door');
  }
  along(20);
  along(19);
  along(20);
  assert.equal(receipts(),Number(checked));
  assert.equal(guides(),action==='rescan'?0:1);
}

let terminals=0;
for(const field of airports)for(const t of field.terminals) {
  if(hubOf(field,t))continue;
  for(const action of ['return','miss','bridge','fly','rescan','threshold','cross','lounge-edge','booking-edge'])for(const checked of [true,false])
    retrace(field,t,action,checked);
  for(const side of [-1,1]){
    descend(field,t,side*1.17,.1,true);
    descend(field,t,side*2.02,.32,true);
    descend(field,t,side*1.55,.14,false);
  }
  terminals++;
}
assert.equal(terminals,14);
console.log('[PASS] Stair descents, bag collection, bridge returns and onward departures at',terminals,'regional halls');
