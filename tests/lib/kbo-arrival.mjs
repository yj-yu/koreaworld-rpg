// Exercise the activity list, visit registry, hand button and real park
// session without a renderer. Only the DOM and terrain streaming are stubbed.
import assert from 'node:assert/strict';
import { THINGS, goThing } from '../../public/ui/things-to-do.js';
import { mountNearby } from '../../public/ui/nearby.js';
import { createVisit } from '../../public/visit/index.js';
import { PLACES, xz } from '../../public/visit/places.js';
import { inside, outside } from '../../public/grounds/kbo/visit.js';
import { frame, surfaceAt } from '../../src/landmarks/ballpark-plan.js';

const activities=THINGS.flatMap(([,rows])=>rows);
const [title,,pins]=activities.find(([name])=>name==='KBO 야구 경기');
const [,,[tour]]=activities.find(([name])=>name==='고척돔 구장 투어');
assert.deepEqual(pins.find(p=>p[3]==='gocheok')?.slice(1),tour.slice(1),'the dome retains its hall entrance');
const noop=()=>{};
function controls(){
  const nodes={};
  const el=()=>({
    dataset:{},style:{setProperty:noop},classList:{toggle:noop,remove:noop,contains:()=>false},
    append:noop,remove:noop,addEventListener:noop,replaceChildren:noop,matches:()=>false,
    querySelector:()=>({}),setAttribute:noop,getAttribute:noop,
    set id(id){nodes[id]=this;},set className(cls){nodes[cls]=this;},
  });
  for(const key of ['use-action','use-more','use-list'])nodes[key]=el();
  globalThis.document={body:el(),head:el(),addEventListener:noop,
    createElement:tag=>tag==='canvas'?{getContext:()=>null}:el(),
    getElementById:key=>nodes[key],querySelector:key=>nodes[key]};
  globalThis.window={addEventListener:noop};
  return nodes;
}

export function checkDomeWatch(T,park){
  const previous={document:globalThis.document,window:globalThis.window,__game:globalThis.__game};
  const nodes=controls(),st={mode:'walk',pos:new T.Vector3(),seat:noop,camYaw:3.04,camPitch:.054,camDist:.045};
  const camera=new T.PerspectiveCamera(57);
  const g=globalThis.__game={st,scene:new T.Scene(),camera,env:{quality:'low'}};
  const hall=st.home={posed:{seat:.455},plan:{group:new T.Group(),diamond:()=>park,tick:noop,dispose:noop}};
  let key;
  window.addEventListener=(type,cb)=>{if(type==='keydown')key=cb;};
  try{
    const session=inside({g,THREE:T},hall);
    session.step(.016,true,true,5);
    const view=()=>[st.camDist,st.camPitch,st.camYaw,camera.fov,camera.zoom];
    session.open();
    assert.ok(session.watching);
    nodes['kb-book'].onclick({stopPropagation:noop});
    let stopped=false;
    key({code:'KeyW',target:{closest:()=>nodes['kbo-view']},stopImmediatePropagation(){stopped=true;},
      preventDefault:()=>assert.fail('leave native button and select controls intact')});
    assert.ok(stopped,'scoreboard focus cannot pass W to the room');
    // A stick can still change poses while the match is in view.
    hall.posed=null;
    Object.assign(st,{camDist:3.6,camPitch:.21,camYaw:1.9});
    camera.zoom=2;camera.fov=37;
    st.airView.next();
    assert.deepEqual(view(),[3.6,.21,1.9,57,1],'already standing');
    session.open();
    hall.posed={seat:.455};
    Object.assign(st,{camDist:.045,camPitch:.054,camYaw:3.241});
    st.airView.next();
    assert.deepEqual(view(),[.045,.054,3.241,57,1],'another seat owns the camera');
    session.open();
    st.camYaw=1;
    st.airView.next();
    assert.deepEqual(view(),[.045,.054,3.241,57,1],'same seat recovers its camera');
    session.open();
    const previousView=st.airView, otherView={};
    Object.assign(st,{camDist:8.45,camPitch:.48,camYaw:.75,seat:()=>true,airView:otherView});
    camera.fov=63;camera.zoom=1.25;
    session.step(.016,true,true,5);
    assert.ok(!session.watching&&st.airView===otherView);
    previousView.next();
    assert.deepEqual(view(),[8.45,.48,.75,63,1.25],'a replacement view keeps its lens');
    hall.plan.dispose();
  }finally{
    Object.assign(globalThis,previous);
  }
}

export async function checkArrival(T,site,plan,match){
  const previous={document:globalThis.document,window:globalThis.window,__game:globalThis.__game};
  const nodes=controls(),pos=new T.Vector3(),st={pos,mode:'walk'},scene=new T.Scene();
  const axes=frame(site),[x,z]=xz(site.lat,site.lon);
  const pin=pins.find(([,lat,lon])=>{
    const [u,v]=xz(lat,lon);return Math.hypot(x-u,z-v)<157;
  });
  const floor=(dx,dz)=>surfaceAt(plan,...axes.local(dx,dz),1);
  const entry={x,z,y:0,id:site.id,park:site,nearLoaded:true,nearGroup:{visible:true}};
  let provider;
  const g=globalThis.__game={st,scene,camera:new T.PerspectiveCamera(),map:{},heightAt:()=>0,
    env:{quality:'low'},landmarks:{get:()=>entry},interact:{register:q=>{provider=q;}},
    ensureSearch:async()=>({visit(row){st.tpFrom=[];pos.set(row[3],0,row[4]);}})};
  const visits=createVisit({THREE:T},scene),hand=mountNearby(g);
  try{
    const travel=()=>goThing(g,title,pin);
    assert.ok(await travel());
    const h=floor(pos.x-x,pos.z-z);
    assert.ok(Number.isFinite(h),site.id+' pin outside playable stairs');
    const [u,v]=axes.local(pos.x-x,pos.z-z);
    const tread=(plan.door+plan.approach-v)*plan.steps/plan.approach;
    assert.ok(Math.abs(u)<.5&&tread>.2&&tread<.8,site.id+' near the centre of the first tread');
    const place=PLACES.find(p=>p.id===pin[3]);
    assert.ok(place?.id.endsWith('-'+site.id)&&Math.hypot(pos.x-place.x,pos.z-place.z)<place.r,site.id);
    const kit={G:()=>g,THREE:T,scene,place,clear:noop,onFoot:()=>!st.seat,L:s=>s};
    const news={kind:'visit',d:0,r:3,label:'경기장 소식 보기',run:assert.fail};
    const part=outside(kit,site.id,{near:(x,z,out)=>out.push(news),step:noop,dispose:noop});
    // Leave other places asleep. A nearby bulletin can precede this park.
    for(const p of PLACES)if(Math.hypot(pos.x-p.x,pos.z-p.z)<p.r)visits.live.set(p.id,{id:p.id});
    visits.live.set(place.id,{id:place.id,it:part,kit});
    const tick=()=>scene.userData.nearby.step(.05,pos);
    const scan=()=>{
      const out=[{...news,placeId:'other'}];
      provider.near(pos.x,pos.z,out);
      return st.activityTrip.select(out);
    };
    tick();
    assert.equal(scan()?.icon,'⌛','do not accept stadium news while the park streams');
    entry.parkVisit={match,group:new T.Group(),floor};
    tick();
    const action=scan();
    assert.equal(action?.label,'야구 경기 보기',site.id);
    assert.equal(action.placeId,place.id);
    assert.ok(nodes['kbo-view'].hidden||nodes['kb-open'].hidden,'only one way to start on touch');
    const start=pos.clone(),[dx,dz]=axes.map(0,plan.door+plan.approach+1);
    pos.set(x+dx,0,z+dz);
    action.run();
    assert.ok(!part.watching,'stepping outside invalidates the offer before the next scan');
    pos.copy(start);
    nodes['.ci-prompt']={style:{display:'block'},childNodes:[{textContent:action.label}],
      click:()=>g.interact.current.run()};
    const show=()=>{g.interact.current={...scan(),activity:true};hand.update(.16);};
    show();
    const button=nodes['use-action'];
    assert.equal(button.title,action.label);
    button.onpointerdown({button:0});show();button.onpointerup();button.onclick({detail:1});
    assert.ok(part.watching&&st.seat&&!nodes['kbo-view'].hidden&&!nodes['kb-screen'].hidden);
    st.airView.next();
    assert.ok(!part.watching&&!st.seat);
    assert.ok(nodes['kbo-view'].hidden||nodes['kb-open'].hidden,'no duplicate immediately after closing');
    await travel();
    action.run();
    assert.ok(!part.watching,'previous visitor cannot open the game');
    tick();show();
    assert.ok(hand.use()&&part.watching,'F works on a return visit');
    st.airView.next();
    st.activityTrip=null;
    tick();
    const manual=[];
    provider.near(pos.x,pos.z,manual);
    assert.equal(manual.length,0,'ordinary walk-up uses the park button');
    assert.ok(!nodes['kbo-view'].hidden&&!nodes['kb-open'].hidden);
    pos.set(x+dx,0,z+dz);
    nodes['kb-open'].onclick({stopPropagation:noop});
    assert.ok(!part.watching,'the walk-up button rechecks the stairs before the next scan');
    pos.copy(start);
    nodes['kb-open'].onclick({stopPropagation:noop});
    assert.ok(part.watching,'a walk-up visitor can open the existing button');
    st.airView.next();
    document.pointerLockElement={};
    provider.near(pos.x,pos.z,manual);
    assert.equal(manual[0]?.label,'야구 경기 보기');
    pos.set(x+dx,0,z+dz);
    manual[0].run();
    assert.ok(!part.watching,'a captured keyboard action also checks where you are');
    pos.copy(start);
    manual[0].run();
    assert.ok(part.watching,'keyboard watching still works when on the steps');
  }finally{
    visits.dispose();
    Object.assign(globalThis,previous);
  }
}
