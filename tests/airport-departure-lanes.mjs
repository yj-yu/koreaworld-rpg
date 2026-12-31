import assert from 'node:assert/strict';
import {airports,local,point} from '../public/airports/layout.js';
import {hubOf} from '../public/airports/hub-flights.js';
import {boarding,jetX,elbow} from '../public/airports/boarding.js';
import {kioskX,bagDropX} from '../public/airports/kiosk.js';
import {opens,schedule} from '../public/airports/service.js';

const noop=()=>{};
function depart(field,t,lane,stride){
  const {start}=schedule(field,t,1800000000000);
  let now=start*1000;
  const stand={t,d:t.door+jetX,extend:noop,status:noop};
  const gate=boarding(field,[stand],()=>true,noop,{now:()=>now});
  const [x,z]=point(t,t.door+lane,24),pos={x,z,y:field.y};
  const st={mode:'walk',pos,onGround:true};
  const location=()=>{
    const [d,k]=local(t,pos.x,pos.z);
    return [d-t.door,k];
  };
  function step(dx=0,dz=-stride){
    const ox=pos.x,oz=pos.z;
    pos.x+=t.u*dx-t.v*dz;
    pos.z+=t.v*dx+t.u*dz;
    pos.y=gate.walk(pos,ox,oz,st,noop,1/30);
    gate.update(pos);
    const [u,v]=location();
    if(!gate.screened)assert.ok(v>=13.1-1e-6,'wait at security');
    if(v<13.28 && v>8.45)assert.ok(Math.abs(u)<1.12,'stay between scanner walls');
    if(v< -13.7 && v>elbow+2)assert.ok(Math.abs(u)<1.05,'stay inside the bridge');
  }
  // On the lip beside the scanner, waiting is not a valid scan.
  if(Math.abs(lane)>1.12){
    step(0,-10.7);
    for(let i=0;i<50;i++)step(0,0);
    assert.ok(!gate.screened,'outside the scanner');
    step(Math.sign(lane)*.01,-.06);
    assert.ok(Math.abs(location()[0])>Math.abs(lane)+.009,'respect lateral input');
  }
  for(let i=0;i<Math.ceil(43/stride)+60;i++)step();
  const [u,v]=location();
  assert.ok(gate.screened && !gate.booking);
  assert.ok(v>=-16.8-1e-6 && v< -16.5,field.code+' stopped before gate at '+v);
  assert.ok(Math.sign(u)===Math.sign(lane) && Math.abs(u)>.99,'no snap to the centre');
  now=(start+opens+1)*1000;
  for(let i=0;i<Math.ceil(46/stride);i++)step();
  assert.ok(gate.booking && location()[1]<elbow,'cross only after opening');
  for(let i=0;i<Math.ceil(12/stride);i++)step(-stride,0);
  assert.ok(gate.cabin(st),'turn into the cabin');
  gate.clear();
}

// The timber panels start at |x|=2.435 on the lower landing. Walk
// sideways at their centre and verify the player can still climb.
function lowerLanding(field,t,side){
  const stand={t,d:t.door+jetX,extend:noop,status:noop};
  const gate=boarding(field,[stand],()=>true,noop,{now:()=>1800000000000});
  const [x,z]=point(t,t.door,24),pos={x,z,y:field.y};
  const st={mode:'walk',pos,onGround:true};
  function step(dx,dz){
    const ox=pos.x,oz=pos.z;
    pos.x+=t.u*dx-t.v*dz;
    pos.z+=t.v*dx+t.u*dz;
    pos.y=gate.walk(pos,ox,oz,st,noop,1/30);
    gate.update(pos);
    const [d,k]=local(t,pos.x,pos.z);
    return [d-t.door,k];
  }
  const wait=()=>{for(let i=0;i<45;i++)step(0,0);};
  step(0,-6.8);
  step(side*kioskX,0);wait();
  step(side*(bagDropX-kioskX),0);
  step(0,-3.75);wait();
  const pass={...stand.indicators.pass};
  assert.ok(pass.tag);
  step(0,3.75);
  step(-side*bagDropX,0);
  step(0,-5);wait();
  assert.ok(gate.screened);
  const [,k]=local(t,pos.x,pos.z);
  step(0,6.04-k);
  const [u,v]=step(side*3.31,0);
  assert.ok(Math.abs(v-6.04)<1e-6);
  assert.ok(side*u>1.8 && side*u<2.1,'clear of the handrail and wall');
  assert.ok(step(0,-13)[1]<-6.3,'continue up the stairs');
  // Turn back from the lounge to the kiosk without steering. Both
  // narrowings must let a screened passenger through on the way out.
  const stride=side<0 ? .1 : .32;
  let lane=u,along;
  for(let i=0;i<Math.ceil(26/stride);i++){
    const [next,z]=step(0,stride);
    if(z<6)assert.ok(Math.abs(next-u)<1e-6,'maintain lane on the stairs');
    if(z>=6.48 && z<8.45)assert.ok(Math.abs(next)<1.38,'stay inside the landing');
    assert.ok(Math.abs(next-lane)<=stride+1e-6,'no sideways snap');
    lane=next;along=z;
    if(z>8.45 && z<13.28)assert.ok(Math.abs(lane)<1.12);
  }
  assert.ok(along>16.8 && !gate.screened,field.code+' blocked on return at '+along);
  assert.deepEqual(stand.indicators.pass,pass);
  assert.ok(step(0,-8)[1]>=13.09 && !gate.screened,'rescan before re-entry');
  wait();
  assert.ok(gate.screened);
  assert.deepEqual(stand.indicators.pass,pass);

  // Back up a little to steer while still inside the marked lane.
  // Stepping out beside it puts us in the public hall even before the kiosk.
  const [from,at]=step(0,0);
  step(side*.8-from,13.55-at);
  assert.ok(gate.screened,'small correction within the scanner');
  const [outside]=step(side*.65,0);
  assert.ok(side*outside>1.4);
  assert.ok(!gate.screened,'leaving the scanner sideways requires another scan');
  assert.deepEqual(stand.indicators.pass,pass);
  step(-outside,0);
  assert.ok(step(0,-1)[1]>=13.09 && !gate.screened,'no immediate re-entry');
  for(let i=0;i<30;i++)step(0,0);
  assert.ok(!gate.screened,'do not reuse elapsed screening time');
  wait();
  assert.ok(gate.screened && step(0,-2)[1]<12);
  assert.deepEqual(stand.indicators.pass,pass);
  gate.clear();
}

let halls=0;
for(const field of airports)for(const t of field.terminals){
  if(hubOf(field,t))continue;
  halls++;
  for(const side of [-1,1])lowerLanding(field,t,side);
  for(const lane of [1.06,-1.11,1.15,-1.15])for(const stride of [.05,.12,.24])
    depart(field,t,lane,stride);
}
assert.equal(halls,14);
console.log('[PASS] Both edges of the security and boarding lanes in 14 regional terminals');
