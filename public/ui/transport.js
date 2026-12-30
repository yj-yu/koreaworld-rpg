import { MAP, frame } from '../racing/line-math.js';

const el = (tag, cls='', text='') => Object.assign(document.createElement(tag), {className:cls,textContent:text});
const button = (cls,label,onclick) => Object.assign(el('button',cls,label),{type:'button',onclick});
const image = id => Object.assign(el('img'), {src:new URL(`vehicles/${id}.webp`,import.meta.url).href,alt:''});
const stats = pairs => {
  const bar = el('div','tr-stats');
  for (const [k,v] of pairs) {
    const div = el('div');
    div.append(el('small','',k),el('strong','',v));
    bar.append(div);
  }
  return bar;
};
function mark(list,item) {
  for (const b of list.children) b.setAttribute('aria-pressed',String(b===item));
  item.scrollIntoView({block:'nearest',inline:'nearest'});
}

// 두 가지로 열린다. 보통: 가진 차와 파는 차 (market, public/life/own.js). free: 놀이로 아무 차나 고르는 차고, 항공기 포함.
function garagePicker(panel,list,specs,apply,load,dispose,market) {
  const tabs=el('div','tr-tabs'), stage=el('div','tr-stage'), info=el('div','tr-info');
  const canvas=el('canvas'), preview=el('img'), logo=el('div','tr-logo');
  const body=el('div','tr-garage'), foot=el('div','tr-foot'), deal=el('div','tr-deal'), title=panel.querySelector('.ghdr span');
  const cards=[...list.querySelectorAll('[data-veh]')], order=cards.map(c=>c.dataset.veh);
  const kind=id=>['plane','heli'].includes(specs[id].kind)?2:specs[id].kind==='moto'?1:0;
  const inTab=(id,i)=>free?kind(id)===i:i?market.sold(id)&&kind(id)===i-1:market.has(id);
  const tr=s=>globalThis.__i18n?.tr?.(s)??s;
  let current, chosen, clear, revision=0, free=false, tab=0, used=true, loan=false, sure=0;
  const confirm=button('tr-btn tr-primary','차량 선택',()=>act()), sell=button('tr-btn','팔기',()=>twice(sell,()=>market.sell(chosen,name(chosen)).then(ok=>ok&&open(current))));
  const here=button('tr-btn','현재 차량',()=>open(current)), purse=el('span','tr-purse');
  const name=id=>tr(specs[id].name), labels=()=>free?['자동차','이륜차','항공기']:['내 차','자동차','이륜차'];
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label','차량 회전, 드래그 또는 좌우 방향키');
  stage.append(logo,preview,canvas,el('small','','드래그해서 회전'));
  foot.append(purse,here,sell,confirm);
  body.append(stage,info);
  panel.append(tabs,body,list,foot);
  panel.querySelector('#garage-close').textContent='닫기';
  function hide() {
    revision++;
    clear?.();
    clear=null;
    canvas.hidden=true;
  }
  // 큰돈이 오가는 단추는 두 번 눌러야 한다. 4초가 지나거나 다른 차를 고르면 처음으로
  function twice(b,run) {
    if (sure!==b) {sure=b;b.textContent='한 번 더 누르세요';const v=revision;setTimeout(()=>{if (sure===b&&v===revision) {sure=0;offer();}},4000);return;}
    sure=0; b.disabled=true;
    Promise.resolve(run()).catch(()=>false).finally(()=>{b.disabled=false;offer();});
  }
  function act() {
    if (free||market.has(chosen)) return apply(chosen,free);
    twice(confirm,()=>market.buy(chosen,used,loan,name(chosen)).then(ok=>{if (ok) {tab=0;pick(chosen);}}));
  }
  const seg=(pairs,now,set)=>{
    const s=el('div','tr-seg');
    for (const [v,t] of pairs) {const b=button('',t,()=>{set(v);sure=0;offer();});b.setAttribute('aria-pressed',String(v===now));s.append(b);}
    return s;
  };
  const row=(k,v,big)=>{const d=el('div',big?'tr-sum':'');d.append(el('span','',k),el('b','',v));return d;};
  /** 고른 차의 값과 단추 */
  function offer() {
    const own=!free&&market.has(chosen), {won,fill}=market;
    purse.hidden=free; sell.hidden=!own||!market.worth(chosen); here.hidden=!free;
    confirm.disabled=false; deal.replaceChildren();
    if (!free) purse.textContent=fill('지갑 {a}',{a:won(market.cash())});
    if (free) {confirm.textContent=kind(chosen)===2?'항공기 선택':'차량 선택';return;}
    sell.textContent='팔기';
    if (own) {
      const w=market.worth(chosen); confirm.textContent='이 차 타기'; if (!w) return;
      deal.append(row(fill('지금 팔면 (차령 {a}년)',{a:w.age}),won(w.price)));
      if (w.loan) deal.append(row('남은 할부',won(w.debt)),row('월 할부금',won(w.loan.m)));
      const y=market.yearly(chosen);
      deal.append(row('한 해 유지비',won(y.all)),el('small','',fill('보험료 {a}, 자동차세 {b}, 정비비 {c} (추정)',{a:won(y.ins),b:won(y.tax),c:won(y.fix)})));
      return;
    }
    const f=market.offer(chosen,used), why=market.why(chosen,used,loan);
    deal.append(seg([[true,'중고차 (7년)'],[false,'새 차']],used,v=>used=v),seg([[false,'한 번에'],[true,'할부 36개월']],loan,v=>loan=v),
      row('차값',won(f.price)),row('취득세',won(f.tax)),...(loan?[row('월 할부금',won(f.monthly))]:[]),row('지금 낼 돈',won(loan?f.down:f.total),1),
      row('한 해 유지비',won(market.yearly(chosen,used).all)),
      el('small','','유지비는 보험, 세금, 정비비. 2026년 자료로 어림한 추정'));
    if (why) purse.append(el('small','',why));
    confirm.textContent='사기'; confirm.disabled=!!why;
  }
  function pick(id) {
    hide();
    chosen=id; sure=0;
    const s=specs[id], version=revision;
    cards.forEach(card=>{card.hidden=!inTab(card.dataset.veh,tab);});
    mark(tabs,tabs.children[tab]);
    mark(list,cards.find(b=>b.dataset.veh===id));
    logo.textContent=['DRIVE','RIDE','FLIGHT'][kind(id)];
    preview.src=image(id).src;
    preview.alt=s.name;
    info.replaceChildren(el('small','tr-gold',id===current?'현재 차량':!free&&market.has(id)?'내 차':labels()[free?tab:kind(id)+1]),el('h2','',s.name),el('p','',s.desc),
      stats([['최고 속도',Math.round(s.maxSpeed*3.6)+' km/h'],['정원',s.seats+'인'],['전장',s.length+' m']]),deal);
    offer();
    Promise.all([load(id),import('./turntable.js')]).then(([,mod])=>{
      if (version===revision) clear=mod.turntable(canvas,id,dispose);
    }).catch(()=>{}); // Keep the still if the full vehicle pack is unavailable.
  }
  /** 칸을 골라 연다. 그 칸이 비었으면(차를 다 팔았으면) 다음 칸 */
  function open(id) {
    const n=labels().length;
    let i=[...Array(n).keys()].find(j=>inTab(id,j)) ?? 0;
    for (let k=0;k<n&&!order.some(v=>inTab(v,i));k++) i=(i+1)%n;
    tab=i;
    pick(inTab(id,i)?id:order.find(v=>inTab(v,i)));
  }
  for (const card of cards) {
    const id=card.dataset.veh;
    card.title=specs[id].desc;
    card.replaceChildren(image(id),el('span','',specs[id].name));
    card.onclick=()=>pick(id);
  }
  list.onwheel=e=>{
    if (list.scrollWidth>list.clientWidth && Math.abs(e.deltaY)>Math.abs(e.deltaX)) {
      list.scrollLeft+=e.deltaY;
      e.preventDefault();
    }
  };
  return {show(id,all=false){
    free=all; current=id;
    title.textContent=free?'자유 차고 (놀이)':'내 차, 자동차 매장';
    tabs.replaceChildren(...labels().map((label,i)=>button('',label,()=>{const v=order.find(v=>inTab(v,i));if (v) {tab=i;pick(v);}})));
    open(id);
  },hide};
}

// The real map with the course on it. The picture, its frame and the way come from scripts/bake-race-maps.mjs.
function courseMap(c) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'), pts=c.checkpoints;
  svg.setAttribute('viewBox','0 0 640 280');
  svg.setAttribute('aria-label','코스 지도');
  const way=c.way?Array.from({length:c.way.length/2},(_,i)=>[c.way[i*2],c.way[i*2+1]]):pts.map(p=>[p.x,p.z]), F=frame(way);
  const at=([x,z])=>[320+(x-F.x)*F.scale,140+(z-F.z)*F.scale].map(v=>+v.toFixed(1));
  function shape(tag,attrs,text) {
    const n=document.createElementNS(svg.namespaceURI,tag);
    for (const [key,v] of Object.entries(attrs)) n.setAttribute(key,v);
    if (text) n.textContent=text;
    svg.append(n);
  }
  if (c.way) shape('image',{href:new URL(`../racing/maps/${c.id}.webp`,import.meta.url).href,x:320-MAP.w/2,y:140-MAP.h/2,width:MAP.w,height:MAP.h});
  for (const [stroke,width] of [['#081426',10],['#ffda79',5]]) shape('polyline',{points:way.map(at).join(' '),stroke,'stroke-width':width,fill:'none','stroke-linejoin':'round','stroke-linecap':'round'});
  const first=at(way[0]), last=at(way[way.length-1]);
  pts.slice(1,-1).forEach(p=>{const [cx,cy]=at([p.x,p.z]);shape('circle',{cx,cy,r:5,fill:'#ffda79',stroke:'#132333','stroke-width':3});});
  for (const [[cx,cy],name,fill,other] of [[first,'출발','#ffda79',last],[last,'도착','white',first]]) {
    const below=cy>other[1]||cy===other[1]&&fill==='white';
    shape('circle',{cx,cy,r:10,fill,stroke:'#132333','stroke-width':3});
    shape('text',{x:cx,y:cy+(below?30:-18),fill:'white',stroke:'#081426','stroke-width':4,'paint-order':'stroke','font-size':18,'font-weight':700,'text-anchor':'middle'},name);
  }
  return svg;
}
// cup: 상금 레이스의 규칙과 지갑 (racing/cup.js). way: own 내 차로, lent 빌린 차로, time 상대 없이 기록만
let way='own', mount=null, gathering=0;
function racePicker(modal,list,circuits,times,pbs,fmtT,start,cup,meet) {
  const card=modal.querySelector('.rc-card'), opt=card.querySelector('.rc-opt');
  const detail=el('div','tr-course'),foot=el('div','tr-foot'),body=el('div','tr-races');
  let selected;
  const go=button('tr-btn tr-primary','레이싱 시작',()=>start(selected.id,way==='time'?undefined:way==='lent'?'lent':mount)), purse=el('span','tr-purse tr-cash');
  // 같은 서버 사람들과 함께: 고른 코스와 차급으로 모으거나, 누가 모으는 레이스에 들어간다 (racing/meet.js)
  const crew=button('tr-btn tr-crew','',()=>meet.host(selected.id,way==='lent'?'lent':cup.entry(mount).key,way==='own'?mount:null));
  const calls=el('div','tr-calls');
  const mine=cup.cars(); if (!mine.includes(mount)) mount=mine[0]||null;
  if (way==='own'&&!mount) way='lent';
  const row=(k,v,big)=>{const d=el('div',big?'tr-sum':'');d.append(el('span','',k),el('b','',v));return d;};
  card.querySelector('h2').textContent='스트리트 레이싱';
  card.querySelector('#rc-close').textContent='닫기';
  opt.querySelector('span').textContent='추천 시간대 적용';
  foot.append(opt,purse,crew,go);
  const side=el('div','tr-side');
  side.append(calls,list);
  body.append(side,detail);
  function gatherings() {
    const open=meet.online?meet.open():[];
    crew.textContent=cup.fill(meet.online?'함께 달릴 사람 모으기':'함께하기 켜기');
    calls.hidden=!open.length;
    calls.replaceChildren(...open.map(r=>{
      const d=el('div','tr-call'),text=el('div'),b=button('tr-btn',cup.fill('함께 나가기'),()=>meet.join(r.id));
      text.append(el('b','',cup.fill('{a}님이 레이스를 모아요',{a:r.host})),el('small','',[r.name,cup.fill('{a}명',{a:r.n}),cup.fill('{a}초 남음',{a:r.left})].join(', ')));
      b.disabled=r.full; d.append(text,b); return d;
    }));
  }
  clearInterval(gathering); gathering=setInterval(()=>modal.style.display==='none'||!modal.style.display?clearInterval(gathering):gatherings(),1000); gatherings();
  card.querySelector('.tr-races')?.remove();
  card.querySelector('.tr-foot')?.remove();
  card.append(body,foot);
  // 무엇으로 나갈지와 그때의 돈
  function offer(box,c) {
    const {won,fill}=cup, e=way==='time'?null:cup.entry(way==='lent'?c.vehicle:mount,way==='lent'), why=way==='time'?'':cup.why(e,c.id);
    const seg=el('div','tr-seg'), car=el('div','tr-car'), about=el('div'), deal=el('div','tr-deal');
    for (const [v,t] of [['own','내 차로'],['lent','빌린 차로'],['time','혼자 기록 재기']]) {
      const b=button('',t,()=>{way=v;offer(box,c);}); b.setAttribute('aria-pressed',String(v===way)); b.disabled=v==='own'&&!mine.length; seg.append(b);
    }
    const id=way==='own'?mount:c.vehicle, label=globalThis.__game?.fleet?.specs?.[id]?.name||'';
    about.append(el('b','',label),el('small','',e?.lent?'빌린 차. 상해도 물어내지 않아요':e?e.name:'상대 없이 달려요. 돈은 오가지 않아요'));
    car.append(image(id),about);
    if (way==='own'&&mine.length>1) car.append(button('tr-btn tr-swap','다른 내 차',()=>{mount=mine[(mine.indexOf(mount)+1)%mine.length];offer(box,c);}));
    if (e) {
      const first=cup.first(e,c.id);
      deal.append(row('참가비',won(e.fee)),row('1등 / 2등 / 3등',e.prize.map(v=>won(v)).join(' / ')),...(first?[row('이 코스 첫 우승',fill('{a} 더',{a:won(first)}),1)]:[]),
        el('small','',e.lent?'같은 차 5대와 겨뤄요. 상금은 코스마다 하루 한 번':'같은 급 5대와 겨뤄요. 부딪히면 끝나고 수리비를 내요. 상금은 코스마다 하루 한 번'));
    }
    box.replaceChildren(seg,car,...(e?[deal]:[]));
    purse.textContent=fill('지갑 {a}',{a:won(cup.cash())}); if (why) purse.append(el('small','',why));
    crew.hidden=!e||!!globalThis.__koopDuty?.role; purse.hidden=!e; go.disabled=!!why; go.textContent=e?fill('참가비 {a} 내고 출발',{a:won(e.fee)}):'레이싱 시작';
  }
  for (const c of circuits) {
    const km=(c.lengthM/1000).toFixed(2)+' km', time=(times[c.recTod] || '').replace(/^[^가-힣A-Za-z]+/u,'');
    const level=['하','중','상'][c.difficulty.split('★').length-2], pb=pbs[c.id];
    const en=document.documentElement.lang==='en', name=en?c.nameEn:c.nameKo;
    const b=button('rc-item','',()=>{
      selected=c;
      mark(list,b);
      const enter=el('div','tr-enter');
      detail.replaceChildren(el('h2','',name),el('p','',en?c.descEn:c.descKo),courseMap(c),enter,
        stats([['거리',km],['목표 시간',fmtT(c.parSec).slice(0,5)],['체크포인트',c.checkpoints.length-1+'개'],['개인 기록',pb!=null?fmtT(pb):'없음']]));
      offer(enter,c);
      detail.scrollTop=0;
    });
    b.append(el('b','',name),el('small','',[km,cup.fill(time),cup.fill('난이도 '+level)].join('　')));
    list.append(b);
  }
  list.firstElementChild?.click();
}

export { garagePicker, racePicker };
