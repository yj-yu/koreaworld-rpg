import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import {flightView} from '../public/airports/flight-view.js';
import {cabinShape,seats} from '../public/airports/cabin.js';
import {seatPlan} from '../public/airports/seats.js';
import {airports} from '../public/airports/layout.js';
import {beltOn,cell} from '../public/airports/cabin-screens.js';

// Exercise the actual camera, prompt and single texture together. Keep
// the same altitude, position and clock to isolate changes of flight phase.
const labels=[],lamp=[];
const noop=()=>{};
const ctx=new Proxy({
  fillText(text){labels.push(text);},
  fillRect(x,y,w,h){if(x===76&&w===34&&h===8)lamp.push(this.fillStyle);},
  createLinearGradient(){return {addColorStop:noop};}
},{get:(obj,k)=>obj[k]??noop});
function element(){
  return {
    style:{},children:[],classList:{contains:()=>true},
    getContext:()=>ctx,blur:noop,
    append(child){this.children.push(child);},
    replaceChildren(){this.children=[];},
    remove(){this.removed=true;}
  };
}
const saved=globalThis.document,game=globalThis.__game;
globalThis.document={createElement:element,body:element(),documentElement:{lang:'ko'}};
try{
  const field=airports.find(a=>a.code==='RSU'),dest=airports.find(a=>a.code==='CJU');
  const model=new T.Group(),camera=new T.PerspectiveCamera(),target=new T.Vector3();
  const place=seats.find(s=>s.label==='16C');
  const plan=seatPlan({},'test',{at:0},{now:()=>25000});
  assert.ok(plan.choose(place));
  const ride={field,stage:'taxi',run:{number:'KO318',dest},route:{duration:128},elapsed:25,seats:plan};
  const st={airRide:ride,pos:{...field.terminals[0],y:870},camYaw:0,camPitch:0};
  const view=flightView(T,st,model,false,noop);
  const box=document.body.children[0];
  const button=()=>box.children[0].children[0];
  const draw=(dt=.016)=>view.apply(camera,target,dt);
  const keys=new Set();
  draw();
  const screens=model.getObjectByName('cabin-screens'),tex=screens.material.map;
  const {index,attributes:{position,uv}}=screens.geometry;
  const {displays}=cabinShape(T,true);
  assert.equal(index.count,displays.length*6);
  // Compare the actual mirrored cabin with each atlas cell, including
  // the last panel. A bad diagonal can mix two adjacent seat screens.
  for(const [i,[[a,b,c,d],name]] of displays.entries()){
    const v=i*4,[u0,v0,u1,v1]=cell(name);
    assert.deepEqual(index.array.slice(6*i,6*i+6),new Uint16Array([v,v+1,v+2,v,v+2,v+3]));
    assert.deepEqual(position.array.slice(3*v,3*v+12),new Float32Array([...b,...a,...d,...c]));
    assert.deepEqual(uv.array.slice(2*v,2*v+8),new Float32Array([u0,1-v1,u1,1-v1,u1,1-v0,u0,1-v0]));
  }
  const version=tex.version;
  assert.ok(labels.includes('활주로로 이동'));
  assert.equal(lamp.at(-1),'#35404a');
  assert.equal(button().textContent,'일어나기');
  // The fleet advances the trip after processing input, before drawing.
  view.step(.016,new Set(['KeyW']));
  assert.equal(plan.net.x,0);
  ride.stage='roll';
  draw();
  assert.equal(view.at,'seat');
  assert.equal(plan.net.x,seats.indexOf(place)+1);
  assert.equal(tex.version,version+1);
  assert.equal(lamp.at(-1),'#ffd267');
  const locked=button();
  assert.ok(locked.disabled);
  assert.equal(locked.textContent,'좌석벨트 착용 중');
  const held=new Set(['KeyW']);
  for(let frame=0;frame<90;frame++){
    view.step(.016,held);
    draw();
    assert.equal(button(),locked);
    assert.equal(view.at,'seat');
  }
  assert.equal(tex.version,version+1,'no repeated upload while inputs stay the same');
  assert.ok(view.act());
  assert.equal(view.at,'seat');
  view.next();
  draw();
  assert.ok(button().disabled);
  view.next();
  draw();
  assert.ok(box.hidden);
  view.next();
  ride.stage='cruise';
  draw();
  assert.equal(lamp.at(-1),'#35404a');
  assert.ok(!button().disabled);
  const standButton=button();
  standButton.onclick({stopPropagation:noop});
  standButton.onclick({stopPropagation:noop});
  assert.equal(view.at,'up');
  view.step(.016,keys);
  assert.equal(plan.net.x,0);
  // One thumb is still on the stick when the other chooses a seat.
  // The new assignment must survive the next movement tick.
  const virtual=new Set(['KeyW']);
  let resets=0;
  globalThis.__game={mobile:{enabled:true,releaseLeftStick(){virtual.clear();resets++;}}};
  draw();
  const windowButton=button();
  const aisleButton=box.children[0].children[2];
  assert.ok(windowButton.textContent.startsWith('16A'));
  windowButton.onclick({stopPropagation:noop});
  // Before the next draw the old seat choices are still on screen.
  // Neither a second finger nor a repeated tap should stand us back up.
  aisleButton.onclick({stopPropagation:noop});
  assert.equal(view.at,'seat');
  windowButton.onclick({stopPropagation:noop});
  assert.equal(plan.mine.label,'16A');
  view.step(.016,virtual);
  assert.equal(view.at,'seat','the held stick must not undo a touch seat choice');
  assert.equal(resets,1);
  view.next();
  draw();
  assert.equal(view.seat,plan.mine);
  assert.equal(view.at,'seat');
  button().onclick({stopPropagation:noop});
  assert.equal(view.at,'up');
  assert.equal(resets,1,'standing does not clear independent controls');
  draw();
  globalThis.__game.mobile.enabled=false;
  button().onclick({stopPropagation:noop});
  view.step(.016,held);
  assert.equal(view.at,'up','physical movement keys still stand up');
  assert.equal(resets,1);
  ride.stage='approach';
  document.documentElement.lang='en';
  draw();
  assert.equal(view.at,'seat');
  assert.equal(plan.mine,view.seat);
  assert.equal(plan.net.x,seats.indexOf(place)+1);
  assert.ok(button().disabled);
  assert.ok(labels.includes('Approach'));
  for(const stage of ['roll','climb','approach','land'])assert.ok(beltOn(stage));
  for(const stage of ['release','push','taxi','cruise','arrive','dock','manual',undefined])
    assert.ok(!beltOn(stage));
  ride.stage='dock';
  ride.elapsed=129;
  draw();
  assert.ok(labels.includes('Docking')&&labels.includes('0:00'));
  assert.ok(!button().disabled);
  // A human pilot sends attitude, so the three passenger readouts use
  // distance between screen updates. Vertical movement is not ground speed.
  const clock=globalThis.performance;
  let time=1000;
  try{
    globalThis.performance={now:()=>time};
    ride.manual=true;
    ride.stage='manual';
    const sample=(ms,x,y,z,kmh)=>{
      time+=ms;st.pos.x+=x;st.pos.y+=y;st.pos.z+=z;
      labels.length=0;
      draw(1);
      assert.deepEqual(labels.filter(t=>String(t).endsWith(' km/h')),Array(3).fill(kmh+' km/h'));
    };
    sample(0,0,0,0,0);
    sample(1500,180,45,-240,720);
    const moving=tex.version;
    draw(.5);
    assert.equal(tex.version,moving,'motion must not force an extra atlas upload');
    time+=1000;
    st.pos.x+=1;
    draw(1);
    assert.equal(tex.version,moving,'a speed change inside one map cell must reuse the atlas');
    for(let i=0;i<8;i++){
      time+=1000;
      st.pos.x+=1;
      draw(1);
    }
    assert.equal(tex.version,moving,'slow taxiing should share a map refresh');
    sample(1000,1,0,0,4);
    sample(1000,0,35,0,0);
    sample(1000,10000,0,0,0);
    sample(5000,200,-40,0,0);
    sample(1000,45,0,0,162);
    ride.canExit=true;
    sample(1000,4,0,0,0);
    ride.manual=false;
    draw(1);
    assert.ok(labels.includes('0:00'));
  }finally{
    globalThis.performance=clock;
  }
  let released=0;
  tex.addEventListener('dispose',()=>released++);
  view.dispose();
  assert.equal(released,1,'the screen mesh owns the shared cabin texture');
  assert.ok(box.removed);
  assert.equal(model.children.length,0);
}finally{
  if(game===undefined)delete globalThis.__game;else globalThis.__game=game;
  if(saved===undefined)delete globalThis.document;
  else globalThis.document=saved;
}
console.log('[PASS] Cabin belt, screen and seat controls across takeoff, cruise and landing');
