import assert from 'node:assert/strict';
import {airports,local} from '../public/airports/layout.js';
import {hubOf} from '../public/airports/hub-flights.js';
import {boarding,jetX,elbow} from '../public/airports/boarding.js';
import {claimLine} from '../public/airports/checkpoint.js';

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

let terminals=0;
for(const field of airports)for(const t of field.terminals) {
  if(hubOf(field,t))continue;
  for(const side of [-1,1]){
    descend(field,t,side*1.17,.1,true);
    descend(field,t,side*2.02,.32,true);
    descend(field,t,side*1.55,.14,false);
  }
  terminals++;
}
assert.equal(terminals,14);
console.log('[PASS] Offset stair descents, bag collection and re-entry at',terminals,'regional halls');
