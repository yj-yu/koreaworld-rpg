import { roadBook, journey } from '../public/journey/postcard/road.js';
import { mountRoad, roadArt } from '../public/journey/postcard/screen.js';
import { mount, createArrival } from '../public/journey/postcard/index.js';
import assert from 'node:assert/strict';

function checkArrival(){
  const pos={x:0,z:0}, st={pos,mode:'walk'}, traffic={};
  const watch=createArrival({st,traffic});
  const sample=()=>watch.sample();
  st.tpFrom=[0,0,0,'spawn',0,0];
  assert.equal(sample(),true);
  for(const kind of ['search','travel']){
    st.tpFrom=[500,300,42,kind,0,0];
    pos.x=0;
    assert.equal(sample(),false);
    pos.x=29;
    assert.equal(sample(),false);
    pos.x=30;
    assert.equal(sample(),true);
    pos.x=0;
    assert.equal(sample(),true);
  }
  for(const flight of [{mode:'fly'},{airRide:{}}]){
    Object.assign(st,flight);
    assert.equal(sample(),false);
    pos.z+=500;
    st.mode='walk';
    st.airRide=null;
    assert.equal(sample(),false);
    pos.z+=31;
    assert.equal(sample(),true);
  }
  traffic.busTrip={};
  st.tpFrom=[0,0,55,'travel',pos.x,pos.z];
  assert.equal(sample(),false);
  traffic.busTrip=null;
  assert.equal(sample(),true);
}
checkArrival();

function verify(roadBook,journey){
  const book=roadBook();
  let checks=0;
  function assert(value,label){if(!value)throw Error(label);checks++}
  const start=()=>journey(book);
  function doIt(game,id){
    const n=game.state.events.length;
    const before=JSON.stringify(game.state);
    const candidate=game.preview(id);
    assert(JSON.stringify(game.state)===before,'Preview mutated the active trip');
    assert(game.play(id,n),'Unavailable '+id+' at '+game.state.place+' '+game.state.energy);
    assert(JSON.stringify(game.state)===JSON.stringify(candidate.state),'Preview differs from play');
    assert(!game.play(id,n),'Double tap');
    assert(game.state.won>=0&&game.state.energy>=0&&game.state.energy<=6,'Resource bounds');
    assert(JSON.stringify(journey(book,game.save()).state)===JSON.stringify(game.state),'Replay');
  }
  function job(g){
    const id=g.state.place;
    let best=-1,picks;
    for(let k=0;k<8;k++){
      const seq=[k&1,k>>1&1,k>>2&1];
      const trial=journey(book,g.save());
      doIt(trial,'work');
      for(const c of seq)doIt(trial,'choose'+c);
      const stamp=trial.state.stamps[id];
      assert(stamp.wage===500+300*stamp.quality&&stamp.wage<=1400,'Settlement');
      assert(!trial.play('work',trial.save().length),'Repeat');
      if(stamp.quality>best){best=stamp.quality;picks=seq;}
    }
    assert(best===3,'Unreachable top result '+id);
    doIt(g,'work');
    for(const c of picks)doIt(g,'choose'+c);
  }
  const routes=[
    'job take go:ik job meal go:gw hand job take go:mok meal go:salt hand job take go:mok go:hae meal go:end:bus hand post',
    'job go:jeon job meal go:gw job meal go:mok job meal go:salt job meal go:mok go:hae meal go:end:bus friends',
    'job go:jeon job take meal go:gw job go:hae hand meal job meal go:end:bus table',
    'go:ik go:gw nap go:hae nap go:end:walk letter'
  ];
  const endings=[];
  for(const route of routes){
    const g=start();
    for(const id of route.split(' '))id==='job'?job(g):doIt(g,id);
    assert(g.state.ending===route.split(' ').at(-1)&&!g.actions().length,'Ending');
    endings.push([g.state.ending,g.state.won,g.state.minute]);
  }
  for(const bad of [null,{},['hand'],['go:end'],['take'],['work','choose2'],Array(257).fill('nap')]){
    let rejected=false;
    try{journey(book,bad)}catch{rejected=true}
    assert(rejected,'Bad log');
  }
  const late=start();
  job(late);doIt(late,'take');doIt(late,'go:ik');doIt(late,'sleep');doIt(late,'go:gw');
  const before=late.state.won;
  doIt(late,'hand');assert(before===late.state.won,'Overdue letter');
  return {checks,endings};
}

function makeDOM(){
  const storage=new Map();
  return {
    document:{createElement(tag){return {tag,children:[],setAttribute(k,v){this[k]=v},append(node){this.children.push(node)},replaceChildren(...nodes){this.children=nodes}}}},
    storage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
  };
}

function smoke(mount,mountRoad,document,storage,art){
  let n=0;
  const assert=(v,m)=>{if(!v)throw Error(m);n++};
  const root=document.createElement('div');
  const flatten=node=>[node,...node.children.flatMap(flatten)];
  function choose(text){
    const b=flatten(root).find(x=>x.tag==='button'&&flatten(x).some(el=>el.textContent===text));
    if(!b)throw Error('Missing '+text);
    b.onclick();return b;
  }
  const has=text=>flatten(root).some(n=>n.textContent===text);
  const stop=mountRoad(root,{art});
  choose('English');assert(has('Breakfast run'),'en');choose('Korean');
  const stale=choose('첫차 앞 도시락');
  stale.onclick();assert(has('승강장별로 묶기'),'stale');
  choose('이름표부터 확인');choose('단골에게 길 묻기');choose('주문표에 수령 표시');
  choose('기차 → 익산');assert(has('잃어버린 우산'),'next');
  choose('다시 시작');choose('처음부터 다시 시작');assert(has('10,000원'),'reset');
  stop();assert(!root.children.length,'dispose');
  let who='p1',pos={lat:36.32247,lon:127.40329},nav;
  const ctx={current:()=>true,t:t=>t,active:()=>who,position:()=>pos,mode:()=>'foot',navigate:(...a)=>{nav=a}};
  let exit=mount(root,ctx);
  choose('기차 → 익산');
  assert(!has('잃어버린 우산'),'distance');
  choose('지도에 목적지 표시');assert(nav[2]==='익산','pin');
  pos={lat:nav[0],lon:nav[1]};choose('위치 다시 확인');
  assert(has('잃어버린 우산'),'arrival');
  exit();exit=mount(root,ctx);assert(has('7,200원'),'resume');
  who='p2';choose('잃어버린 우산');assert(!has('우산 색 물어보기'),'owner');
  exit();pos={lat:36.32247,lon:127.40329};exit=mount(root,ctx);
  assert(has('10,000원'),'owner balance');
  storage.setItem('seoulworld-rpg.postcard.v1.p2','[false]');
  choose('기차 → 익산');assert(has('저장하지 못했습니다. 여행을 다시 열어 주세요.'),'uncommitted');
  const size=flatten(root).length;
  for(let i=0;i<30;i++)choose('기차 → 익산');
  assert(flatten(root).length===size,'Repeated failed writes grew the page');
  exit();mount(root,ctx);assert(has('여행 기록을 읽을 수 없어 변경하지 않았습니다.'),'damage');
  return n;
}

async function pendingSave(){
  const root=document.createElement('div');
  const flatten=node=>[node,...node.children.flatMap(flatten)];
  const find=label=>flatten(root).find(node=>node.tag==='button'&&
    flatten(node).some(child=>child.textContent===label));
  let release;
  const writes=[];
  const stop=mountRoad(root,{art:roadArt,commit(next){
    writes.push(next);
    if(writes.length===1)throw Error('Unavailable lock');
    return new Promise(resolve=>{release=resolve});
  }});
  const ride=find('기차 → 익산');
  ride.onclick();
  assert.ok(flatten(root).some(node=>node.textContent==='저장하지 못했습니다. 여행을 다시 열어 주세요.'));
  ride.onclick();
  ride.onclick();
  assert.equal(writes.length,2);
  release(false);
  await Promise.resolve();
  assert.equal(find('기차 → 익산'),ride);
  ride.onclick();
  release(true);
  await Promise.resolve();
  assert.deepEqual(writes,[['go:ik'],['go:ik'],['go:ik']]);
  assert.ok(find('잃어버린 우산'));
  find('잃어버린 우산').onclick();
  stop();
  release(true);
  await Promise.resolve();
  assert.deepEqual(root.children,[]);
}

const { document, storage } = makeDOM();
const previous = ['document','localStorage','navigator'].map(k => [k,Object.getOwnPropertyDescriptor(globalThis,k)]);
try {
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{}});
  Object.defineProperty(globalThis,'document',{configurable:true,value:document});
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
  await pendingSave();
  console.log(verify(roadBook,journey),smoke(mount,mountRoad,document,storage,roadArt));
} finally {
  for (const [key,descriptor] of previous) {
    if (descriptor) Object.defineProperty(globalThis,key,descriptor);
    else delete globalThis[key];
  }
}

function nationalTests(roadBook,journey){
  const book=roadBook();
  const starts=Object.keys(book.shifts).filter(id=>id!=='salt');
  const reach=new Set(), traversed=new Set();
  let completions=0;
  function fail(message){throw new Error(message);}
  function play(g,id){if(!g.play(id,g.save().length))fail(`${id} unavailable after ${g.save().join('/')}`);}
  function solve(g){
    const id=g.state.place;
    if(g.state.stamps[id])return;
    if(!g.state.energy)play(g,g.state.won>=1500?'meal':'nap');
    play(g,'work');
    for(let k=0;k<8;k++){
      const picks=[k&1,(k>>1)&1,(k>>2)&1];
      if(book.shifts[id][5](picks).every(Boolean)){
        for(const pick of picks)play(g,'choose'+pick);
        return;
      }
    }
    fail('No complete solution at '+id);
  }
  function visit(log){
    const game=journey(book,log),here=game.state.place;
    reach.add(here);
    if(here==='end'){
      play(game,'letter');
      if(game.state.ending!=='letter'||game.state.won<0)fail('Invalid final state');
      completions++;
      return;
    }
    solve(game);
    for(const [from,to,mode,price,duration,energy] of book.legs){
      if(from!==here||game.state.route.includes(to)&&here!=='salt')continue;
      const branch=journey(book,game.save());
      const fare=to==='salt'?2*price:from==='salt'?0:price;
      while(branch.state.won<fare){
        play(branch,branch.state.energy<2?'nap':'carry');
      }
      while(branch.state.energy<energy)play(branch,branch.state.won>=fare+400?'meal':'nap');
      const {minute,won,energy:strength}=branch.state;
      play(branch,'go:'+to+(to==='end'?':'+mode:''));
      const receipt=branch.state.events.at(-1);
      if(receipt.mode!==mode||branch.state.won!==won-fare||branch.state.energy!==strength-energy||
        branch.state.minute!==minute+duration+receipt.wait)fail('Wrong transport or fare');
      traversed.add([from,to,mode].join('/'));
      visit(branch.save());
    }
  }
  for(const start of starts){
    const game=journey(book);
    play(game,'start:'+start);
    visit(game.save());
  }
  if(journey(book,['start:hae','go:end']).state.won!==8800)fail('Legacy fare');
  if(traversed.size!==book.legs.length||reach.size!==Object.keys(book.places).length)fail('Unreachable route');
  for(const invalid of [['start:end'],['start:salt'],['start:__proto__'],['start:ik','start:gw']]){
    let rejected=false;
    try{journey(book,invalid)}catch{rejected=true}
    if(!rejected)fail('Accepted invalid origin');
  }
  return {starts:starts.length,places:reach.size,legs:traversed.size,completions};
}
console.log(nationalTests(roadBook,journey));