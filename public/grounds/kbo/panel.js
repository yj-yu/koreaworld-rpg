import { teams, hosts, positions, slot, sideOf, orderOf } from './teams.js';
import { pitchCode, location, side } from './rules.js';
import { touchline } from './touchline.js';
import { badge, number, packStaff, left } from './lineup.js';
import { record, totals } from './book.js';
import { clamp } from './diamond.js';

const words={
  error:'실책',hbp:'몸에 맞는 공',picked:'견제사',returnSafe:'귀루 성공',insidePark:'그라운드 홈런',stretchOut:'추가 진루 아웃',
  relief:'투수 교체',pinchHit:'대타',pinchRun:'대주자',replace:'수비 교체',upheld:'원심 유지',reversed:'판정 번복',
  ball:'볼',strike:'스트라이크',foul:'파울',miss:'헛스윙',walk:'볼넷',strikeout:'삼진',
  sacFly:'희생 플라이',sacBunt:'희생 번트',choice:'야수 선택',doublePlay:'병살',caught:'도루 실패',stolen:'도루 성공',
  ground:'땅볼 아웃',fly:'뜬공 아웃',single:'안타',double:'2루타',triple:'3루타',homer:'홈런',
};
const types=['직구','슬라이더','커브','체인지업','투심'];
const color=n=>'#'+n.toString(16).padStart(6,'0');
const hide=(el,value)=>{if(el.hidden!==value)el.hidden=value;};
const write=(el,value)=>{if(el.textContent!==String(value))el.textContent=value;};
// Several labels have unrelated avatar and navigation translations.
const baseballTerms={'기록':'Stats','볼':'Ball','종료':'Final','코스':'Target'};
const tr=s=>globalThis.__i18n?.on?(baseballTerms[s]??globalThis.__i18n.tr(s)):s;
const digits=(s,n)=>tr(s).replace('{n}',n);

export function panel(match,actions){
  const doc=document,root=doc.createElement('div'),events=new AbortController();
  root.id='kbo-view';
  const style=doc.createElement('link');
  style.rel='stylesheet';style.href=new URL('./park.css',import.meta.url).href;doc.head.append(style);
  function add(parent,tag,cls,text=''){
    const el=doc.createElement(tag);
    el.className=cls;el.textContent=text;parent.append(el);
    return el;
  }
  function btn(parent,cls,text,fn){
    const b=add(parent,'button',cls,tr(text));b.type='button';
    b.onclick=e=>{e.stopPropagation();fn();};return b;
  }
  const open=btn(root,'kb-open','야구 경기 보기',()=>actions.open());
  const screen=add(root,'section','kb-screen');
  const strip=add(screen,'header','kb-strip');
  const teamsBox=add(strip,'div','kb-clubs');
  const clubs=[0,1].map(()=>{
    const row=add(teamsBox,'div','kb-club');
    return [add(row,'b',''),add(row,'strong','')];
  });
  const progress=add(strip,'div','kb-inning'),inning=add(progress,'b','');
  const diamond=add(progress,'div','kb-diamond');
  const bags=[0,1,2].map(()=>add(diamond,'i',''));
  const count=add(strip,'div','kb-count');
  const lights=['B','S','O'].map((c,i)=>{
    const line=add(count,'div','',c);
    return Array.from({length:i?2:3},()=>add(line,'i',''));
  });
  const tags=add(screen,'div','kb-tags');
  const live=add(tags,'span','kb-live'), job=add(tags,'span','');
  const actionBar=add(screen,'nav','kb-nav');
  const roster=btn(actionBar,'kb-lineup','선수 참여',()=>{page=page?'':'lineup';rebuild();});
  const speed=btn(actionBar,'kb-rate','1×',()=>{actions.cycle();});
  btn(actionBar,'kb-exit','관람 종료',()=>actions.close());
  const stats=btn(tags,'kb-book','기록',()=>{page=page==='book'?'':'book';current=side(match.s);rebuild();});
  let magnification=1;
  const zoom=btn(tags,'kb-zoom','⊕ 1×',()=>{
    magnification=magnification===1?1.7:magnification===1.7?2.6:1;
    actions.zoom?.(magnification);
    write(zoom,'⊕ '+magnification+'×');
  });
  zoom.setAttribute('aria-label',tr('관람석 확대'));
  const ticker=add(screen,'div','kb-play');
  const income=add(ticker,'div','kb-income');
  const who=add(ticker,'div','kb-who');
  const call=add(ticker,'strong','kb-call');
  const how=add(ticker,'div','kb-how');
  const timer=add(ticker,'div','kb-time'),fill=add(timer,'i','');
  const controls=add(screen,'div','kb-input');
  const box=add(controls,'div','kb-grid');
  const right=add(controls,'div','kb-right');
  const pitchTypes=add(right,'div','kb-types');
  const pitches=types.map((name,i)=>btn(pitchTypes,'',name,()=>{type=i;paint();}));
  const batting=add(right,'div','kb-types kb-swings');
  const swings=['컨택','강공','번트'].map((name,i)=>btn(batting,'',name,()=>{styleId=i;paint();}));
  const tactics=add(screen,'div','kb-tactics');
  const advance=btn(tactics,'kb-steal','도루 시도',()=>match.stealBase());
  const fielding=add(tactics,'div','kb-bags');
  const targets=['자동','1B','2B','3B','홈'].map((name,i)=>btn(fielding,'',name,()=>match.aim(i)));
  const go=btn(right,'kb-go','투구',()=>{});
  const pad=touchline(match,screen,{add,btn,write,hide,tr,actions,events});
  const dialog=add(screen,'section','kb-dialog');
  let page='',current=1,type=0,zone=12,mode='',grid=[],size=5,notice='',until=0,listing='';
  let styleId=0,bookKey='',on=false,held=null,drawn=null;
  const note=s=>{notice=tr(s);until=performance.now()+1150;};
  function pick(n){
    if(!match.choose(n)){note('다른 사람이 맡고 있어요');return;}
    page='';rebuild();
  }
  const label=n=>!n?tr('관람'):orderOf(n)===0?tr('투수'):digits('{n}번 타자',orderOf(n));
  const nameOf=(role,book=match.book)=>{
    const club=teams[match.s.clubs[sideOf(role)]];
    return badge(number(book.roster,role))||(globalThis.__i18n?.on?club.english:club.names)[orderOf(role)].replaceAll('_',' ');
  };
  function showBook(s,book){
    const inning=s.half>>1;
    const table=(header,rows)=>{
      const el=add(dialog,'table','kb-table');
      const row=(cells,tag,active)=>{
        const r=add(el,'tr',active?'kb-current':'');
        for(const v of cells)add(r,tag,'',v);
      };
      row(header,'th');
      rows.forEach(([cells,active])=>row(cells,'td',active));
    };
    const columns=Array.from({length:Math.max(9,inning+1)},(_,i)=>i+1);
    table(['',...columns,'R','H','E','BB'],s.clubs.map((id,i)=>{
      const line=book.lines[i],arm=totals(book,slot(1-i,0));
      const errors=Array.from({length:10},(_,j)=>totals(book,slot(i,j)).e).reduce((a,b)=>a+b,0);
      return [[teams[id].code,...columns.map(n=>line[n-1]??(
        n===inning+1&&i===side(s)?0:s.over&&!side(s)&&i&&n===inning+1?'X':'')),s.score[i],arm.h,errors,arm.bb],i===side(s)&&!s.over];
    }));
    if(book.partial)add(dialog,'p','',tr('득점은 전체 경기 기준입니다. 세부 기록은 합류 후 확인한 투구만 포함합니다.'));
    const tabs=add(dialog,'div','kb-tabs');
    s.clubs.forEach((id,i)=>{
      const b=btn(tabs,'',teams[id].code,()=>{current=i;rebuild();});
      b.setAttribute('aria-pressed',String(i===current));
    });
    const arm=book.players[slot(current,0)],team=teams[s.clubs[current]];
    add(dialog,'div','kb-arm',nameOf(slot(current,0),book)+'   '+arm.p+' P   /   '+arm.h+' H   '+arm.hr+' HR   '+arm.bb+' BB   '+arm.k+' K   '+arm.hbp+' HBP');
    table([tr('타순'),'POS','AB','H','HR','RBI','BB','K','SB','HBP','E'],team.order.map((pos,i)=>{
      const role=slot(current,i+1),b=book.players[role];
      return [[String(i+1)+(role===match.role?' *':''),positions[pos],b.ab,b.h,b.hr,b.rbi,b.bb,b.k,b.sb,b.hbp,b.e],!s.over&&role===match.batter];
    }));
    add(dialog,'div','kb-arm',tr('남은 판독')+'   '+left(book.roster[current],s.half));
    for(const c of book.changes.filter(c=>sideOf(c.role)===current)){
      const n=c.outgoing||(globalThis.__i18n?.on?team.english:team.names)[orderOf(c.role)].replaceAll('_',' ');
      add(dialog,'p','',(1+(c.half>>1))+'  '+tr(words[c.reason])+'   '+n+' → '+c.incoming+'   /   '+(orderOf(c.role)?c.stats.h+' / '+c.stats.ab+'  /  '+c.stats.rbi+' RBI':c.stats.p+' P  /  '+c.stats.k+' K'));
    }
    add(dialog,'div','kb-arm',tr('최근 투구'));
    for(const p of book.history){
      const row=add(dialog,'div','kb-history');
      add(row,'b','',(p.half%2?'▼':'▲')+(1+(p.half>>1))+'  '+digits('{n}번 타자',p.order+1));
      add(row,'span','',p.speed?tr(types[p.type])+' '+p.speed+' km/h':tr('견제'));
      add(row,'strong','',tr(words[p.kind])+(p.steal?' / '+tr(words[p.steal]):'')+(p.runs?' +'+p.runs:''));
      if(p.review)add(row,'small','',tr(words[p.review]));
      if(p.exit)add(row,'small','',tr('타구')+'   '+p.exit.speed+' km/h   '+p.exit.angle+'°   '+p.exit.metres+' m');
    }
  }
  function contract(){
    const job=match.career?.(), player=job?.player;
    if(!player)return;
    const {club,order}=player,team=teams[club],s=match.s;
    const id=job.role(match),mine=id&&id===match.role;
    const card=add(dialog,'div','kb-contract');
    const title=teams[club].code+'   /   '+label(slot(0,order))+(order?'   '+positions[team.order[order-1]]:'');
    const heading=add(card,'div','',title);
    add(heading,'small','',tr('통산 기록')+'   '+player.games+' G   /   '+(order?
      player.hits+' H   '+player.hr+' HR   '+player.rbi+' RBI':player.bf+' BF   '+player.so+' K'));
    if(!s.over&&id){
      const busy=!mine&&match.owners.has(id);
      const join=btn(card,'',mine?'출전 중':busy?'참여 중':'계약 선수로 출전',()=>pick(id));
      join.disabled=!!(busy||mine);
      if(busy)add(card,'small','',tr('다른 사람이 맡고 있어요'));
    }else if(!match.online||match.leader&&(match.count===1||s.over)){
      const home=team.park===match.park.id?club:s.clubs[1];
      const away=home!==club?club:s.clubs[0]===club?s.clubs[1]:s.clubs[0];
      const target=slot(home===club?1:0,order);
      const start=btn(card,'','1회부터 출전',()=>{
        if(match.owners.has(target)&&match.role!==target)return;
        if(actions.restart(away,home))pick(target);
      });
      start.disabled=match.owners.has(target)&&target!==match.role;
      if(start.disabled)add(card,'small','',tr('다른 사람이 맡고 있어요'));
      else if(!s.over)add(card,'small','',tr('진행 중인 경기를 새 경기로 바꿉니다.'));
    }else add(card,'small','',tr('다음 경기에서 소속 구단이 출전하면 합류하세요.'));
  }
  function rebuild(){
    dialog.hidden=!page;
    if(!page){dialog.replaceChildren();return;}
    const scroll=dialog.scrollTop;
    dialog.replaceChildren();
    dialog.classList.toggle('kb-box',page==='book');
    const s=match.s;
    const bar=add(dialog,'div','kb-line');
    add(bar,'strong','',tr(page==='book'?'경기 기록':'경기 참가 명단'));
    btn(bar,'','닫기',()=>{page='';rebuild();});
    if(page==='book'){

      if(match.shown!==match.s){
        const book=match.book;
        const copy=JSON.parse(JSON.stringify(book));
        record(copy,s,match.result);
        showBook(match.shown,copy);
      }else showBook(s,match.book);
      dialog.scrollTop=scroll;
      return;
    }
    contract();
    const tabs=add(dialog,'div','kb-tabs');
    s.clubs.forEach((id,i)=>{
      const b=btn(tabs,'',tr(teams[id].name)+'  '+tr(i?'홈':'원정'),()=>{current=i;rebuild();});
      b.setAttribute('aria-pressed',String(i===current));
    });
    const team=teams[s.clubs[current]];
    const list=add(dialog,'div','kb-list');
    for(let j=0;j<=9;j++){
      const role=slot(current,j),busy=match.owners.has(role);
      const b=btn(list,'','',()=>pick(role));
      b.dataset.role=role;
      add(b,'b','',label(role));
      add(b,'span','',positions[j?team.order[j-1]:0]+'  '+badge(number(match.book.roster,role)));
      if(busy)add(b,'small','',tr(role===match.role?'나':'참여 중'));
      b.disabled=busy&&match.role!==role;
      b.setAttribute('aria-pressed',String(role===match.role));
    }
    btn(dialog,'kb-watch','관람석에서 보기',()=>pick(0));
    if(!s.over&&(!match.online||match.role&&sideOf(match.role)===current)){
      const form=add(dialog,'div','kb-subs'),el=add(form,'select','');
      el.setAttribute('aria-label',tr('교체할 선수'));
      const bench=match.book.roster[current];
      for(let j=0;j<=9;j++){
        const id=slot(current,j),n=j?bench.bench.length:bench.arms;
        if(n>=3||match.online&&match.owners.has(id)&&id!==match.role)continue;
        const opt=add(el,'option','',positions[j?team.order[j-1]:0]+'  '+nameOf(id)+' → '+badge((j?4:1)+n));
        opt.value=id;
      }
      if([...el.options].some(o=>+o.value===match.role))el.value=match.role;
      const sub=btn(form,'','선수 교체',()=>{
        if(match.changePlayer(+el.value)){note(match.mine?'선수 교체':'교체 요청');rebuild();}
        else note('다음 투구 전에 교체하세요');
      });
      sub.disabled=!el.options.length||!!match.pitch;
      form.hidden=!el.options.length;
      if(!form.hidden)add(dialog,'small','',tr('투구 전 교체, 재출전 불가 (RP 구원투수 / UT 야수)'));
    }
    add(dialog,'p','',tr('한 자리를 맡아 투타와 주루, 수비를 직접 합니다. 조작하지 않으면 이동을 돕습니다.'));
    const details=add(dialog,'details','');
    add(details,'summary','',tr('2026년 3월 28일 실제 선발 명단'));
    const names=globalThis.__i18n?.on?team.english:team.names;
    for(const [i,n] of names.entries())add(details,'div','kb-player',label(slot(current,i))+'   '+positions[i?team.order[i-1]:0]+'   '+n.replaceAll('_',' '));
    add(details,'p','',tr('개막전 기록입니다. 경기 속 선수는 가상 인물이며 대진과 결과는 모의 경기입니다.'));
    if(!match.online||match.leader&&(match.count===1||s.over)){
      const group=add(dialog,'div','kb-fixture');
      const select=(t,ids,id)=>{
        const wrap=add(group,'label','',tr(t));
        const el=add(wrap,'select','');
        for(const k of ids){const op=add(el,'option','',tr(teams[k].name));op.value=k;}
        el.value=id;return el;
      };
      const home=select('홈',hosts(match.park.id),s.clubs[1]),away=select('원정',teams.map((_,i)=>i),s.clubs[0]);
      const restart=btn(group,'kb-start','1회부터 새 경기',()=>{
        if(actions.restart(+away.value,+home.value)){page='';rebuild();}
      });
      home.onchange=away.onchange=()=>{restart.disabled=home.value===away.value;};
    }
    add(dialog,'p','',tr(match.online?'이 방에서 같은 구장에 들어온 사람들과 경기합니다.':'함께하기에서 같은 방에 접속한 뒤 같은 구장에 들어오면 함께 경기할 수 있어요.'));
  }
  function paint(){
    grid.forEach((el,i)=>el.setAttribute('aria-pressed',String(zone===i)));
    swings.forEach((el,i)=>el.setAttribute('aria-pressed',String(styleId===i)));
    pitches.forEach((el,i)=>el.setAttribute('aria-pressed',String(type===i)));
  }
  function drawGrid(next){
    if(mode===next)return;
    mode=next;controls.hidden=!mode;
    if(!mode)return;
    const throwing=mode==='pitch';
    pitchTypes.hidden=!throwing;
    batting.hidden=throwing;
    size=throwing?5:3;
    zone=(size*size-1)/2;
    box.style.setProperty('--size',size);
    box.replaceChildren();
    grid=Array.from({length:size*size},(_,i)=>{
      const x=i%size,y=Math.floor(i/size);
      const b=btn(box,throwing&&(x===0||x===4||y===0||y===4)?'kb-wide':'','',()=>{zone=i;paint();});
      b.setAttribute('aria-label',tr('코스')+' '+(y+1)+' / '+(x+1));
      return b;
    });
    write(go,tr(throwing?'투구':'스윙'));paint();
  }
  function hit(){
    if(page||!on||!mode)return;
    const now=actions.now();
    if(mode==='pitch'){
      if(!match.throw(pitchCode(type,4-zone%5,Math.floor(zone/5)),now))note('다음 공을 준비하세요');
    }else if(!match.swing(zone,now,styleId))note('투구가 시작되면 스윙하세요');
  }
  go.onpointerdown=e=>{e.preventDefault();hit();};
  go.onclick=e=>{if(!e.detail)hit();};
  const key=e=>{
    if(!on||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.code==='Escape'){if(page){page='';rebuild();}else actions.close();}
    else if(e.code==='KeyK'){roster.click();}
    else if(e.code==='KeyV'&&!match.role&&!page&&!e.repeat)zoom.click();
    else if(e.code==='KeyB'&&!e.repeat){stats.click();}
    else if(page&&e.target.closest?.('#kbo-view')){
      // Keep native button and select keys, but do not walk behind the panel.
      e.stopImmediatePropagation();return;
    }
    else if(!page&&pad.input(e)){}
    else if(!page&&e.code==='Space'&&!e.repeat)hit();
    else if(!page&&e.code==='KeyZ')actions.cycle();
    else if(!page&&!e.repeat&&e.code==='KeyR')match.stealBase();
    else if(!page&&match.canField&&!mode&&/^Digit[0-4]$/.test(e.code))match.aim(Number(e.code[5]));
    else if(!page&&mode){
      const dx=+['ArrowRight','KeyD'].includes(e.code)- +['ArrowLeft','KeyA'].includes(e.code);
      const dy=+['ArrowDown','KeyS'].includes(e.code)- +['ArrowUp','KeyW'].includes(e.code);
      zone=clamp(Math.floor(zone/size)+dy,0,size-1)*size+clamp(zone%size+dx,0,size-1);
      if(mode==='pitch'&&/^Digit[1-5]$/.test(e.code))type=Number(e.code[5])-1;
      if(mode==='bat'&&/^Digit[1-3]$/.test(e.code))styleId=Number(e.code[5])-1;
      paint();
    }
    e.preventDefault();e.stopImmediatePropagation();
  };
  window.addEventListener('keydown',key,{capture:true,signal:events.signal});
  // Drag the view while staying at the same seat, mound or batter's box.
  screen.onpointerdown=e=>{
    if(e.target.closest('button,select,.kb-dialog'))return;
    held=[e.clientX,e.clientY];screen.setPointerCapture(e.pointerId);
  };
  screen.onpointermove=e=>{
    if(!held)return;
    actions.pan(e.clientX-held[0],e.clientY-held[1]);held=[e.clientX,e.clientY];
  };
  screen.onpointercancel=screen.onlostpointercapture=screen.onpointerup=()=>{held=null;};
  screen.ondblclick=e=>{if(!e.target.closest('button'))actions.center();};
  for(const type of ['pointerdown','touchstart','touchmove','mousedown','click','wheel'])root.addEventListener(type,e=>e.stopPropagation());
  doc.body.append(root);root.hidden=true;
  screen.hidden=dialog.hidden=controls.hidden=tactics.hidden=true;
  return {
    get menu(){return !!page;},
    toggle(enabled){
      pad.clear();
      magnification=1;write(zoom,'⊕ 1×');
      on=enabled;
      open.hidden=on;screen.hidden=!on;page='';rebuild();
      doc.body.classList.toggle('kb-playing',on);
    },
    show(value){if(root.hidden===value)root.hidden=!value;},
    step(){
      if(!on)return;
      const {s,time:t,preview:p,result,role}=match, shown=match.shown;
      pad.step(page);
      hide(zoom,!!role);
      if(role&&magnification!==1){magnification=1;actions.zoom?.(1);write(zoom,'⊕ 1×');}
      const b=role===match.batter,arm=role===match.pitcher;
      const sent=!!match.command;
      const ready=!s.over&&!page&&!sent;
      drawGrid(ready&&arm&&!match.pitch?'pitch':ready&&b&&!match.bat?'bat':'');
      const run=!page&&!!match.canRun,defend=!page&&!mode&&match.canField&&!match.pitch;
      hide(tactics,!run&&!defend);
      hide(advance,!run);hide(fielding,!defend);
      if(run)advance.setAttribute('aria-pressed',String(!!match.attempt));
      if(defend)targets.forEach((el,i)=>{
        const val=String(match.target===i);
        if(el.getAttribute('aria-pressed')!==val)el.setAttribute('aria-pressed',val);
      });
      const career=match.career?.();
      const receipt=career?.paid(match),contractRole=career?.role(match);
      hide(income,!receipt);
      if(receipt)write(income,receipt);
      const event=result&&t>=result.call?result.kind:match.last;
      const playing=p&&t>=-p.pitch.flight;
      const speedText=p?.pick?tr('견제'):playing?tr(types[p.pitch.type])+'  '+p.pitch.speed+' km/h':'';
      write(live,match.online?digits('함께하기 {n}명',match.count):tr('모의 경기'));
      write(job,(role?teams[s.clubs[sideOf(role)]].code+'  ':'')+label(role)+' '+badge(number(match.book.roster,role)));
      write(roster,tr(role?'역할 변경':'선수 참여'));
      const pro=!!role&&role===contractRole;
      if(job.classList.contains('kb-pro')!==pro)job.classList.toggle('kb-pro',pro);
      if(speed.hidden!==match.online)speed.hidden=match.online;
      write(speed,actions.speed()+'×');
      if(drawn!==shown){
        drawn=shown;
      write(inning,shown.over?tr('종료'):(side(shown)?'▼ ':'▲ ')+(1+(shown.half>>1)));
      clubs.forEach(([name,score],i)=>{
        const team=teams[shown.clubs[i]];
        write(name,team.code);name.style.borderColor=color(team.away);
        write(score,shown.score[i]);
      });
      for(let i=0;i<3;i++){
        bags[i].classList.toggle('lit',!!shown.on[i]);
        lights[i].forEach((a,j)=>a.classList.toggle('lit',j<[shown.balls,shown.strikes,shown.outs][i]));
      }
      }
      const team=teams[s.clubs[side(s)]],n=s.next[side(s)];
      write(who,shown.over?tr('경기 종료'):team.code+'   '+digits('{n}번 타자',n+1)+'   '+positions[team.order[n]]+(speedText?'   /   '+speedText:''));
      const diff=shown.score[0]-shown.score[1];
      const outcome=diff?teams[s.clubs[diff>0?0:1]].code+' '+tr('승리'):tr('무승부');
      const detail=result&&t>=result.call?result:match.book.history[0];
      const desc=event?tr(words[event])+(detail?.steal?' / '+tr(words[detail.steal]):''):tr('경기 시작');
      const field=p?.field;
      const currentCall=shown.over?outcome:result&&t>=result.call?
        (field?.wall?tr('펜스 반사')+'  /  ':'')+desc+(result.runs?'  +'+result.runs:''):
        playing?t<0?tr('투구 중'):field&&result?tr('인플레이'):tr('포구'):desc;
      const replay=match.replay;
      const race=result?.race;
      const disputed=race&&t>=result.call?(race.bag===4?tr('홈'):race.bag+'B')+' '+tr(race.call?'아웃':'세이프'):'';
      const message=replay?replay.done?tr(words[result.review])+' / '+desc:
        tr('비디오 판독')+'  '+(result.race.bag===4?tr('홈'):result.race.bag+'B')+'   ×0.25':
        match.holding?tr('포구 성공'):disputed&&!shown.over?disputed+' / '+desc:currentCall;
      write(call,performance.now()<until?notice:message);
      const hint=mode==='pitch'?'코스와 구종을 고르고 투구':mode==='bat'?'공이 흰 선에 닿을 때 스윙':run?'투구 전 도루를 선택하세요':defend?'공을 잡으면 던질 곳을 고르세요':role?'내 차례 외에는 자동 진행':'화면을 끌어 둘러보세요';
      const keys=doc.body.classList.contains('mb-touch')?'':mode==='pitch'?'   WASD / 1~5 / Space':mode==='bat'?'   WASD / 1~3 / Space':run?'   R':defend?'   0~4':role?'   K / B / Esc':'   K / B / V / Esc';
      const advice=pad.hint(doc.body.classList.contains('mb-touch'));
      write(how,replay?tr('도착 시간 차이')+'  '+Math.round(Math.abs(result.race.margin)*1000)+' ms':
        advice||(shown.over?tr('선수 참여 메뉴에서 새 경기를 시작하세요'):tr(hint)+keys));
      hide(timer,!mode||mode==='pitch'&&!match.online);
      if(mode){
        const f=mode==='pitch'?clamp((-t-(match.online?2.1:.95))/4):clamp(1+(t+.052)/1.2)*.88;
        fill.style.transform='scaleX('+f+')';
        timer.classList.toggle('kb-aim',mode==='bat');
        if(mode==='bat'&&match.pitch&&t>-.39){
          const {x,y}=location(match.pitch);
          grid.forEach((el,i)=>el.classList.toggle('kb-pitch',i===(y-1)*3+x-1&&x>0&&x<4&&y>0&&y<4));
        }else for(const el of grid)el.classList.remove('kb-pitch');
      }
      const members=[contractRole,...s.clubs,packStaff(match.book.roster),+!!match.pitch,match.count,+match.leader,+match.online,+s.over,...match.owners.keys()].join();
      const posted=match.t+'-'+Number(shown!==s);
      if(members!==listing||bookKey!==posted){
        const changed=members!==listing;
        listing=members;bookKey=posted;
        if(page&&(changed||page==='book'))rebuild();
      }
    },
    dispose(){events.abort();doc.body.classList.remove('kb-playing');root.remove();style.remove();},
  };
}
