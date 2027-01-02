import {scanSeconds} from './checkpoint.js';
import {seatByLabel} from './seat-allocation.js';
import {seatLocation,drawTicketRow} from './seat-guidance.js';
import {monitors,cabinLength} from './cabin.js';
import {sill,jetX,elbow} from './boarding.js';
import {closes,period,schedule,boardRow,timetableVersion} from './service.js';

// One changing texture for the scanner, departure board and cabin clock.
// Leave the fixed airport/runway atlas alone during the countdown.
export function gateDisplays(T,root,stand,pt,field) {
  const hub=stand.hub, t=hub?{door:0}:stand.t, canvas=document.createElement('canvas');
  // The hub has its own security and departures displays. Keep only the
  // gate and cabin bands in its canvas and use the same logical row IDs.
  const first=hub?1:0, bands=hub?2:5;
  canvas.width=768; canvas.height=192*bands;
  const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  const g=new T.BufferGeometry(),pos=[],uv=[],index=[];
  function panel(row,x,z,y,w,span=1) {
    const i=pos.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
      pos.push(...pt(t,t.door+x+(u-.5)*w,z,y+v*w*span/4));
      uv.push(u,1-(row-first+span*(1-v))/bands);
    }
    index.push(i,i+1,i+2,i,i+2,i+3);
  }
  if(hub)panel(1,4.4,-17.9,hub.deck+1.55,4.2);
  else {
    panel(0,0,10.69,2.54,4.38);
    panel(1,0,-15.26,sill+2.21,5.18);
    for(const side of [-1,1])panel(1,side*2.26,-14.26,sill+.78,1.31);
    for(const side of [-1,1])panel(3,side*4.83,-15.386,sill+2.19,3.44,2);
  }
  const hallIndices=index.length;
  for(const z of monitors)panel(2,jetX,elbow-z+.067,sill+1.89,1.01);
  panel(2,jetX,elbow-cabinLength+.16,sill+1.31,1.32);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(index);
  const screen=new T.Mesh(g,new T.MeshBasicMaterial({map:texture}));
  root.add(screen);
  stand.screen=screen;

  // The scanner and barrier move every frame. The canvas usually changes
  // just once a second. Compare scalars rather than joining a key per tick.
  const last={};
  const tr=s=>globalThis.__i18n?.tr?.(s)??s;
  const green='#65f3c1',amber='#ffd267';
  const label=(text,x,y,size,color,width=700)=>{
    ctx.fillStyle=color;ctx.font='bold '+size+'px sans-serif';
    ctx.fillText(text,x,y-first*192,width);
  };
  stand.status=(run,state)=>{
    const {screened,checking,open,boarded,exit,manual,occupied,incoming}=state;
    // A single texture also serves the public monitors. Only show the local
    // traveller's seat preference and bag status, never the claim number.
    const pass=!hub&&!exit&&!incoming?state.pass:null;
    const checked=!!pass?.tag;
    // Both the seating and its monitors are behind the fuselage.
    stand.cabin.material.visible=!!state.inCabin;
    g.setDrawRange(0,state.inCabin?Infinity:hallIndices);
    stand.moveCheckpoint(checking,state.arrival,state.reclaim);
    stand.barrier.visible=!open;
    // Only the active hub has a visible screen. Keep the last painted
    // state untouched so revealing a changed gate redraws immediately.
    if(hub && !screen.visible)return;
    const {t}=stand,step=Math.min(10,Math.floor(checking/scanSeconds*10));
    const english=document.documentElement?.lang==='en';
    // A refreshed table can reuse its picker and the first departure
    // while changing either of the following flights.
    // The lower two bands carry the departure list. Keep them intact
    // during scanner progress, seat changes and countdowns.
    const refresh=last.english!==english || last.version!==timetableVersion || last.real!==run.real ||
      last.slot!==run.slot || last.number!==run.number || last.to!==run.dest?.code ||
      last.time!==run.time || last.open!==open || last.exit!==exit || last.boarded!==boarded ||
      (!exit && last.closed!==(run.elapsed>=closes));
    const steady=!refresh &&
       last.screened===screened && last.step===step && last.gate===run.gate &&
       last.manual===manual && last.occupied===occupied && last.incoming===incoming &&
       last.passSlot===pass?.slot && last.passNumber===pass?.number &&
       last.passTo===pass?.to && last.seat===pass?.label && last.checked===checked;
    if(steady && (exit || last.left===run.left && last.next===run.next))return;
    last.closed=run.elapsed>=closes;
    last.version=timetableVersion;last.real=run.real;
    last.english=english;last.slot=run.slot;last.left=run.left;
    last.screened=screened;last.step=step;last.open=open;
    last.gate=run.gate;last.next=run.next;last.boarded=boarded;
    last.exit=exit;last.manual=manual;last.occupied=occupied;last.incoming=incoming;
    last.number=run.number;last.to=run.dest?.code;last.time=run.time;
    last.passSlot=pass?.slot;last.passNumber=pass?.number;last.passTo=pass?.to;
    last.seat=pass?.label;last.checked=checked;
    // Reuse one private next departure during the closed part of a cycle.
    // The stand clock and any printed pass must remain independent.
    if(refresh)last.upcoming=null;
    if(!run.hub && !boarded && !exit && run.elapsed>=closes) {
      const current=run;
      run=last.upcoming??=schedule(field,t,(current.start+period)*1000);
      run.next=current.next;
      run.left=current.left+period;
    }
    const valid=pass && pass.slot===run.slot && pass.number===run.number && pass.to===run.dest.code;
    // A clock correction can reopen an earlier flight. Only the scanner
    // shows the later ticket. The gate still describes the aircraft here.
    const waiting=pass && pass.slot>run.slot;
    const seat=valid?tr('탑승권 좌석')+'  '+pass.label:waiting?tr('탑승 준비 중'):pass?tr('수속 만료'):'';
    // A ticking clock changes only the gate and cabin bands. The scanner
    // above them keeps the exact same pass, bag and progress pixels.
    const top=!hub&&steady?192:0;
    ctx.fillStyle='#0a1b31';ctx.fillRect(0,top,canvas.width,hub||refresh?canvas.height:576-top);
    ctx.textBaseline='middle';ctx.textAlign='left';
    for(let row=top?1:first;row<3;row++){
      ctx.fillStyle=(row===0?screened:open)?green:amber;
      ctx.fillRect(0,(row-first)*192,13,192);
    }
    if(!hub&&!steady){
      label(english?'SECURITY  /  01':'보안검색   SECURITY',36,52,pass?39:53,'white',pass?352:700);
      label(tr(screened?'통과 ↑':step?'검색 중':'노란 선에서 잠시 정지'),36,132,39,screened?green:amber,pass?352:700);
    }
    if(pass&&!steady){
      ctx.fillStyle='#19354c';ctx.fillRect(410,16,338,143);
      const held=valid||waiting;
      const place=held&&seatByLabel(pass.label);
      label(held?pass.number+'  '+pass.to:seat,426,place?39:53,37,held?'white':amber,304);
      label(held?pass.label+(checked?'   ✓ '+tr('수하물 접수'):''):run.number+'  '+run.dest.code,
        426,place?78:122,36,held?green:'white',304);
      if(place){
        label(seatLocation(place,tr),426,114,29,'white',304);
        drawTicketRow(ctx,place,582,135);
      }
    }
    if(!hub&&!steady){ctx.fillStyle=green;ctx.fillRect(16,174,749*(screened?1:step/10),10);}
    const no=String(run.gate||1).padStart(2,'0'), name=a=>english?a.en:a.name.replace('국제','').replace('공항','');
    const dest=name(run.dest);
    const headline=run.number+'   '+dest+'   '+run.dest.code;
    const gate=exit?tr('↑ 나가는 곳'):incoming?tr('도착 준비 중'):boarded?
      tr(hub?'탑승 마감까지':'출발까지')+' '+Math.max(0,run.left)+'s':open?
        tr('탑승 가능합니다')+'   '+Math.ceil(run.shut??closes-run.elapsed)+'s':tr('다음 탑승')+'   '+run.next+'s';
    label(exit||incoming?no+'    '+field.code:no+'    '+headline,36,246,52,'white',pass?463:700);
    label(gate,36,331,39,open?green:amber,488);
    ctx.textAlign='right';
    if(pass)label(seat,738,246,36,valid?green:amber,219);
    if(!exit && !incoming)label(run.time,738,331,39,'white');
    ctx.textAlign='left';
    label(exit?tr('도착했습니다'):headline,36,433,48,'white');
    label(exit?tr('탑승교로 이동하세요'):tr(occupied?'조종사와 함께 출발':manual?'직접 조종':'자동 출발')+'   '+Math.max(0,run.left)+'s',36,520,52,green);
    // A hub builds its departure board separately. Only rows 1 and 2
    // have panels in this mesh.
    if(hub||!refresh){texture.needsUpdate=true;return;}
    // Use the gate's timetable even when the slot rolls over before boarding.
    label(english?'DEPARTURES':'출발 안내   DEPARTURES',27,622,38,'white');
    ctx.textAlign='right';
    label(field.code+'   KST',735,622,31,amber);
    ctx.textAlign='left';
    for(let i=0;i<3;i++){
      const flight=i?boardRow(field,t,run,i):run;
      const y=672+i*94,accent=i?'#cadaee':open&&!exit?green:amber;
      ctx.fillStyle=i%2?'#102137':'#19354c';
      ctx.fillRect(0,y,768,87);
      ctx.fillStyle=accent;ctx.fillRect(0,y,9,87);
      label(flight.time,25,y+43,36,accent);
      label(flight.number,222,y+43,36,'white');
      label(name(flight.dest),392,y+43,31,'white',250);
      label(flight.dest.code,662,y+43,32,accent);
    }
    texture.needsUpdate=true;
  };
}
