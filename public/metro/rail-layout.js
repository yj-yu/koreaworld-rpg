// What stands where in the waiting hall of a mainline station: shop units, benches, columns, desks and the people around them.
// Pure numbers, shared by the drawing (rail-fittings.js), the walking limits (metro-walk.js) and the small map (ui/indoor-map.js).
// x is metres to the side of the central aisle, v metres from the street doors towards the trains (path.hall + v).
// Passengers a day, boardings and alightings of KTX and ordinary trains in 2025: Korail, 역별 승하차 현황 (2025-12-31), unrestricted reuse,
// https://www.data.go.kr/data/15029727/fileData.do . They set the number of windows, machines, shops, seats and people.
// Suseo, Dongtan and PyeongtaekJije are SRT stations outside that table: estimates. Plans of single halls are not published as open data,
// so the arrangement in each hall is an estimate too. The width, depth and roof of a hall come from rail-plans.js.
export const riders={서울:120401,광명:34618,천안아산:25236,오송:27834,대전:50899,김천구미:6574,동대구:51759,경주:9559,울산:12423,부산:49304,
  용산:41311,공주:821,익산:14826,정읍:3237,광주송정:15629,나주:2687,목포:5824,전주:9817,남원:2349,순천:7267,여수엑스포:4071,밀양:5528,
  진영:1475,창원중앙:6935,창원:1664,마산:3452,진주:3248,수서:50000,동탄:17000,평택지제:9000,청량리:16330,양평:3252,만종:3213,진부:991,
  강릉:9948,원주:4357,제천:5152,영주:2213,안동:2755,영등포:19711,수원:32747,오산:550,평택:11423,성환:215,천안:11931,전의:217,조치원:7797,
  부강:261,신탄진:3485,옥천:1082,영동:2543,추풍령:84,김천:4317,구미:8109,왜관:1759,대구:7033,경산:3863,남성현:14,청도:2334,삼랑진:778,
  물금:3072,구포:7006,사상:152};
export const estimated=['수서','동탄','평택지제'];

const {abs,min,max,round,sqrt,ceil,floor,hypot,sign,PI}=Math;
export const NECK=4.55; // half width of the passage with the paid area line
export const SEAT=.6;
// kind: [least width, usual width, passengers a day from which a station has one]. Thresholds are estimates.
const units={tickets:[2.6,0,0],machines:[1.9,0,1500],support:[3,4.4,4000],store:[4,6.4,900],cafe:[4,5.8,2000],toilets:[3,4.6,0],
  lockers:[2.2,3.6,2500],vending:[1.8,2.6,0],bakery:[4,5.6,8000],gifts:[4,5.2,5000],food:[4.4,6.2,9000],pharmacy:[3.4,4.4,20000]};
const order={tickets:['tickets','machines','toilets','support','lockers','food','pharmacy'],
  shops:['store','toilets','cafe','bakery','gifts','lockers','vending','food','pharmacy']};
const step=(n,...pairs)=>{ for(const [from,value] of pairs) if(n>=from) return value; return pairs.at(-1)[1]; };

// Distance from the middle line of a walking route to the nearest edge of a rectangle [x0,v0,x1,v1].
function clear([x0,v0,x1,v1],[a,b],[c,d]) {
  const n=ceil(hypot(c-a,d-b)/.3) || 1;
  let least=Infinity;
  for(let i=0;i<=n;i++) {
    const x=a+(c-a)*i/n,v=b+(d-b)*i/n;
    least=min(least,hypot(max(x0-x,0,x-x1),max(v0-v,0,v-v1)));
  }
  return least;
}
const apart=(a,b,gap)=>a[2]+gap<b[0] || b[2]+gap<a[0] || a[3]+gap<b[1] || b[3]+gap<a[1];
const box=(x,v,w,d)=>[x-w/2,v-d/2,x+w/2,v+d/2];

// Where the walk from a door or the transfer passage turns into the central aisle, and back.
export const turnAt=(span,side)=>({x:side*2.9,v:span-3.7});

export function railLayout(station,{half,mouths,connection},span,hall) {
  const {style,plan}=station.hub, seoul=style==='seoul';
  const n=riders[station.name] ?? 2000, tiny=half<15;
  const mid=span/2, deep=min(2.5,span*.17), front=span-deep;
  const doors=mouths.map(m=>m.x), port=connection && (connection.side || 0);
  const ways=[[[0,0],[0,span]]];
  for(const x of doors) {
    const t=turnAt(span,sign(x));
    ways.push(abs(x)>3.4?[[x,0],[t.x,t.v]]:[[x,0],[x*.8,span]],[[x,0],[x,min(3,mid)]]);
  }
  if(port) {
    const t=turnAt(span,port);
    ways.push([[port*half,mid],[t.x,t.v]],[[0,mid],[port*half,mid]]);
  }
  ways.push([[-2.9,span-3.7],[2.9,span-3.7]]);
  const solids=[], things=[];
  const open=(r,gap=.85,near=.35)=>ways.every(([a,b])=>clear(r,a,b)>gap) && solids.every(s=>apart(r,s,near));
  const add=(kind,x,v,w,d,more)=>{ const r=box(x,v,w,d); solids.push(r); const t={kind,x,v,w,d,...more}; things.push(t); return t; };

  // Shop units along the wall towards the trains, in the order people need them.
  const lead=plan?.tickets ?? -1, shops=[], edge=half-(seoul?6.6:.45), room=edge-5.35;
  const placed=new Set();
  for(const side of [lead,-lead]) {
    let left=room;
    const row=[];
    for(const kind of order[side===lead?'tickets':'shops']) {
      const [least,usual,from]=units[kind];
      if(placed.has(kind) || n<from || kind==='vending' && !tiny && n>900) continue;
      const want=kind==='tickets'?step(n,[60000,10],[30000,7],[8000,5],[2000,3],[0,2])*1.42+.3
        :kind==='machines'?step(n,[60000,8],[30000,6],[8000,4],[3000,3],[0,2])*.86+.35:n>=2000 && room>11.4 && room<15?least+.2:usual;
      // Leave room for what no station goes without.
      const need=side===lead?kind==='tickets' && n>=1500 && left>6.7?2.1:0:kind==='store' && !placed.has('toilets')?3.2:0;
      const w=min(want,left-need);
      if(w<least-.01) continue;
      placed.add(kind);
      row.push({kind,w});
      left-=w+.16;
    }
    const grow=row.length?min(left/row.length,1.1):0;
    let x=5.35;
    for(const u of row) {
      const w=u.w+(['tickets','machines'].includes(u.kind)?0:grow);
      shops.push({kind:u.kind,side,x:side*(x+w/2),w,d:u.kind==='machines'?.95:deep});
      x+=w+.16;
    }
    // The blank end of the wall takes posters.
    if(half-.4-x>1.9) shops.push({kind:'wall',side,x:side*(x+(half-.5-x)/2),w:half-.5-x,d:.2});
  }
  for(const s of shops) if(s.kind!=='wall') solids.push([s.x-s.w/2,span-s.d,s.x+s.w/2,span]);

  // Columns keep the bay of the roof but step aside from a walking route.
  const columns=[];
  if(plan) {
    const outer=max(...doors.map(abs));
    const pier=min(half-1.5,max(outer+3,half*.69));
    for(const side of [-1,1]) for(const v of [span*.2,span*.7]) {
      let at=null;
      for(const du of [0,.5,-.5,1,-1,1.5,-1.5,2,-2,3,-3,4,-4,5,-5]) for(const dv of [0,-.8,.8]) {
        const x=side*min(half-1.5,pier+du);
        if(!at && open(box(x,v+dv,1.1,1.1),.7)) at={x,v:v+dv};
      }
      if(at) { columns.push(at); solids.push(box(at.x,at.v,.75,.75)); }
    }
  } else {
    for(const side of [-1,1]) solids.push(box(side*11,mid+4,1.18,1.12));
    for(const side of [-1,1]) for(let z=3;z<span+30;z+=6) {
      // The gallery columns count from the street front, not from the head of the stairs.
      const v=z-(seoulRun(station.hub.rise));
      if(v>0 && v<span) solids.push(box(side*34.15,v,.85,.79));
    }
  }

  const reach=half-(seoul?8:1.7);
  // Information desk between the doors and the trains.
  if(n>=5000) {
    let best;
    for(let v=span*.3;v<span-deep-3;v+=.6) for(let x=4;x<reach-2;x+=.6) for(const side of [-lead,lead]) {
      const r=box(side*x,v,3.8,2.2), cost=x+abs(v-span*.5)*.6+(side===lead?.1:0);
      if((!best || cost<best.cost) && open(r,.95,1)) best={x:side*x,v,cost};
    }
    if(best) add('desk',best.x,best.v,3.4,1.7);
  }
  // Benches back to back, both sides alike where the floor allows it.
  const want=min(200,max(tiny?8:12,round(n/170)));
  const seats=[];
  let count=0;
  const rows=[];
  for(let v=2.7;v<=span-deep-1.9;v+=2.55) rows.push(v);
  rows.sort((a,b)=>abs(a-span*.45)-abs(b-span*.45));
  const across=[];
  for(const v of rows) for(const k of [8,6,4,3]) across.push([v,k]);
  function bench(x,v,k) {
    if(count>=want || !open(box(x,v,k*SEAT+.1,1.32),.8,1.05)) return;
    const b=add('bench',x,v,k*SEAT+.1,1.32,{n:k});
    count+=2*k;
    for(let i=0;i<k;i++) for(const s of [-1,1]) seats.push({x:x+(i-(k-1)/2)*SEAT,v:v+s*.34,turn:s>0?0:PI,s});
    return b;
  }
  for(const [v,k] of across) for(let x=reach-k*SEAT/2;x>k*SEAT/2+1;x-=.5) for(const side of [-1,1]) bench(side*x,v,k);
  // Bins, plants and screens in the gaps that are left.
  const bins=things.filter(t=>t.kind==='bench').slice(0,step(n,[20000,4],[4000,2],[0,1]));
  for(const b of bins) for(const s of [1,-1]) {
    const x=b.x+s*(b.w/2+.95);
    if(abs(x)<half-1 && open(box(x,b.v,1.3,.45),.7,.2)) { add('bins',x,b.v,1.24,.42); break; }
  }
  for(const s of [-1,1]) for(const v of [1.1,span-deep-1.1]) {
    const x=s*(half-(seoul?6.4:.62));
    if(open(box(x,v,.8,1.5),.6,.2) && !(port===s && abs(v-mid)<3)) add('plant',x,v,.62,1.3);
  }
  // Against the glass front, between the doors.
  const list=['guide',...(n>=700?['atm']:[]),'aed',...(placed.has('vending')?[]:['vend']),...(placed.has('machines')?[]:['kiosk']),'phone'];
  const width={guide:2.1,atm:1.1,aed:.6,vend:1.9,kiosk:1.6,phone:1.2};
  for(const kind of list) {
    const w=width[kind];
    spot: for(let x=3.3+w/2;x<half-.7-w/2-(seoul?5:0);x+=.4) for(const side of [lead,-lead]) {
      const r=box(side*x,.42,w,.7);
      if(doors.some(d=>abs(d-side*x)<(seoul?4.3:2.1)+w/2) || solids.some(s=>!apart(r,s,.12))) continue;
      add(kind,side*x,.42,w,.62);
      break spot;
    }
  }
  // Lit posters and boards on the end walls.
  const posters=[];
  if(!seoul) for(const side of [-1,1]) for(let v=2.6;v<span-deep-1.3;v+=3.4)
    if(!(port===side && abs(v-mid)<3.1)) posters.push({side,v});

  const layout={station,n,half,span,hall,deep,front,lead,seoul,doors,ways,solids,things,shops,columns,seats,posters};
  layout.people=people(layout);
  return layout;
}
export const seoulRun=rise=>8+abs(rise)*2.35;

// Share of the busiest hour (estimate): the first trains leave after five, the last arrive around midnight.
export function busyAt(h) {
  h=((h%24)+24)%24;
  return h<1?.12:h<4.5?.03:h<6?.3:h<7?.6:h<10?1:h<16?.75:h<20?1:h<22?.6:.35;
}
const noise=k=>{ const a=Math.sin(k*127.1+11.7)*43758.5453; return a-floor(a); };

// Fixed places in the order in which they fill up: staff, someone at a window, then the seats and those who stand and wait.
function people({n,seats,shops,things,span,deep,lead,columns,half}) {
  const list=[], all=min(30,round(3+sqrt(n)*.15));
  const put=(x,v,turn,more)=>list.push({x,v,turn,...more});
  const of=kind=>shops.find(s=>s.kind===kind);
  const t=of('tickets'), desk=things.find(q=>q.kind==='desk');
  if(t) {
    const windows=floor((t.w-.2)/1.42) || 1, first=t.x-(windows-1)*.71;
    // At most one window in three is staffed outside the holidays.
    if(n>=300) for(let i=0;i<windows;i+=3) put(first+i*1.42,span-deep+1.15,PI,{duty:'ticket'});
    put(first,span-deep-.62,.05);
    if(n>6000) { put(first+.1,span-deep-1.55,-.08,{bag:1}); put(first+4.26<t.x+t.w/2?first+4.26:first-.1,span-deep-(windows>3?.62:2.5),.1); }
  }
  if(desk) { put(desk.x,desk.v+.15,PI,{duty:'info'}); put(desk.x+.7,desk.v-1.35,.2,{bag:1}); }
  for(const kind of ['store','cafe','bakery','food','gifts','pharmacy']) {
    const s=of(kind);
    if(!s) continue;
    put(s.x+(kind==='store'?s.w/2-1.05:-.5),span-deep+(kind==='store'?.95:1.3),PI,{duty:'shop'});
    if(kind!=='store') put(s.x-.45,span-deep-.6,.06);
  }
  const m=of('machines');
  if(m) put(m.x-m.w/2+.6,span-1.55,.04,{bag:1});
  // Watching the board, clear of the routes.
  for(const c of columns) put(c.x-sign(c.x)*.85,c.v-.2,c.v<span/2?.25*-sign(c.x):-.3,{bag:noise(c.x*3)<.5?1:0});
  const staff=list.filter(p=>p.duty), rest=list.filter(p=>!p.duty);
  // Seats fill with gaps: strangers leave one free where they can.
  const sat=seats.map((s,i)=>({...s,seat:i,k:noise(i*3.7+n)})).sort((a,b)=>a.k-b.k), taken=[];
  for(const s of sat) {
    if(taken.length>=max(2,all*.6)) break;
    if(taken.some(q=>q.s===s.s && abs(q.v-s.v)<.1 && abs(q.x-s.x)<SEAT*1.5)) continue;
    taken.push(s);
  }
  const mixed=[];
  for(let i=0;i<max(taken.length,rest.length);i++) { if(taken[i]) mixed.push(taken[i]); if(rest[i]) mixed.push(rest[i]); }
  const guests=mixed.slice(0,all);
  return {staff,guests,walkers:min(8,round(sqrt(n)/28)),half};
}

// Keep a person out of the furniture. Slide along whichever axis stays free, and round the end of something met head on.
const BODY=.3, ROUND=.8;
function hit(layout,x,v) {
  return layout.solids.find(([x0,v0,x1,v1])=>x>x0-BODY && x<x1+BODY && v>v0-BODY && v<v1+BODY);
}
export const blocked=(layout,x,v)=>!!hit(layout,x,v);
export function slide(layout,x,v,nx,nv) {
  const s=hit(layout,nx,nv);
  if(!s || blocked(layout,x,v)) return [nx,nv];
  const dx=nx-x, dv=nv-v, along=abs(dv)>=abs(dx)?0:1; // the free axis: 0 is x, 1 is v
  if(along ? abs(dv)<abs(dx)*.3 : abs(dx)<abs(dv)*.3) {
    const at=along?v:x, low=s[along]-BODY-.01, high=s[along+2]+BODY+.01, to=at-low<high-at?low:high, far=abs(to-at);
    if(far<ROUND) {
      const u=at+sign(to-at)*min(far,abs(along?dx:dv));
      if(!blocked(layout,along?x:u,along?u:v)) return along?[x,u]:[u,v];
    }
  }
  if(!blocked(layout,nx,v)) return [nx,v];
  if(!blocked(layout,x,nv)) return [x,nv];
  return [x,v];
}

// The seat someone standing at x, v and looking along dx, dv means.
export function aimBench(layout,x,v,dx,dv,busy) {
  let best=null, least=1.15;
  layout.seats.forEach((s,i)=>{
    const d=hypot(s.x-x-dx*.45,s.v-v-dv*.45);
    if(d<least && hypot(s.x-x,s.v-v)<1.5 && !busy(i)) { least=d; best={...s,i}; }
  });
  return best;
}
