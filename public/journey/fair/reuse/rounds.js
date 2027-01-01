// Fictional recipients. Each request has a preferred type and an acceptable
// substitute. The cart fits two ordinary consignments or one heavy pair.
export const names=[
  ['동네 책방','Bookshop'],['공동 부엌','Shared kitchen'],['어린이 극장','Children’s theatre'],
  ['골목 쉼터','Rest stop'],['마을 회관','Village hall'],['주말 장터','Weekend market'],
];
export const uses=[
  [['책 보따리','Book wraps'],['낭독대','Reading stand'],['독서 모임 찻잔','Reading club cups']],
  [['앞치마','Aprons'],['조리대 선반','Kitchen shelving'],['점심 그릇','Lunch bowls']],
  [['인형극 막','Puppet curtains'],['무대 발판','Stage steps'],['간식 접시','Snack plates']],
  [['그늘막','Sunshade'],['평상','Bench'],['물컵','Water cups']],
  [['방석 덮개','Cushion covers'],['바둑 탁자','Game table'],['잔치 그릇','Banquet bowls']],
  [['장바구니','Shopping bags'],['판매대','Sales stand'],['시식 접시','Tasting plates']],
];
function shuffle(list,random) {
  for(let i=list.length-1;i>0;i--){
    const j=random(i+1);
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
export function round(seed,level,stars) {
  let s=seed;
  const random=n=>{
    s=(Math.imul(s,1664525)+1013904223)>>>0;
    return Math.floor(s/4294967296*n);
  };
  const coords=shuffle([[1,1],[4,1],[7,1],[1,5],[4,5],[7,5]],random);
  const order=shuffle([0,1,2,0,1,2],random);
  const customers=coords.map(([x,y],id)=>({
    id,x,y,first:order[id],second:(order[id]+1+random(2))%3,
    need:1+random(3),close:12+random(19)+(3-level)*3,
  }));
  return {customers,level,stars,bridge:1+3*random(3),depot:{x:4,y:3}};
}
export function value(plan,trade,id) {
  const c=plan.customers[id];
  if (!c || ![c.first,c.second].includes(trade))return 0;
  return (c.first===trade?5:2)+Math.min(c.need,plan.stars[trade]);
}
// Crossing the canal is only possible at the one marked bridge. The depot
// sits on the north bank. Loading and unloading take one minute per stop.
export function distance(plan,a,b) {
  const dx=(a.y>3)!==(b.y>3)?Math.abs(a.x-plan.bridge)+Math.abs(b.x-plan.bridge):Math.abs(a.x-b.x);
  return Math.abs(a.y-b.y)+dx;
}
export function drive(plan,clients,path) {
  if(clients.length!==3||new Set(clients).size!==3||clients.some((id,i)=>!value(plan,i,id)))return null;
  let load=0,time=0,score=0,point=plan.depot;
  const visited=new Set(),log=[];
  for(const k of path){
    const unload=k===3;
    if(unload && !load) return null;
    if(!unload && (![0,1,2].includes(k)||visited.has(k)))return null;
    const to=unload?plan.depot:plan.customers[clients[k]];
    load=unload?0:load+(k===1?2:1);
    if(load>3)return null;
    time+=distance(plan,point,to)+1;
    const late=!unload && time>to.close;
    if(!unload) {
      visited.add(k);
      score+=value(plan,k,to.id)-(late?3:0);
    }
    log.push({k,from:point,to,time,late});
    point=to;
  }
  const done=visited.size===3&&!load;
  return {load,time,log,done,visited,score,merit:score*5-time};
}
export function routes(plan,clients,path=[]) {
  const state=drive(plan,clients,path);
  if (!state)return [];
  if (state.done)return [{...state,path,clients}];
  return [0,1,2,3].flatMap(k=>routes(plan,clients,[...path,k]));
}
export function optimize(plan,limit=[]) {
  let best=null;
  function visit(ids) {
    if(ids.length===3){
      for(const trip of routes(plan,ids)){
        if(!best||trip.merit>best.merit)best=trip;
      }
      return;
    }
    const i=ids.length;
    for(const {id} of plan.customers){
      if(limit[i]!=null&&limit[i]!==id)continue;
      if(!ids.includes(id)&&value(plan,i,id))visit([...ids,id]);
    }
  }
  visit([]);
  return best;
}
export function receipt(plan,clients,path) {
  const trip=drive(plan,clients,path);
  if(!trip?.done)return null;
  const gap=optimize(plan).merit-trip.merit;
  const stars=gap===0?3:gap<=12?2:1;
  return {clients:[...clients],time:trip.time,score:stars+plan.stars.reduce((a,b)=>a+b,0)};
}
