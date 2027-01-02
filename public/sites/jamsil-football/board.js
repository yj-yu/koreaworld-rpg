import { GOAL, PASS, SHOT, CHIP, TACKLE, roles, shirts, teams } from './match.js';
import { HZ, interval, attack, finished, half as halfIndex, timeOf } from './clock.js';

const style = `
#jf {position:fixed;z-index:12;inset:0;pointer-events:none;color:#f6faff;font:650 13px/1.3 system-ui,sans-serif;--ink:#0a192bf5;--mint:#9ff5cb;--red:#c92442;--blue:#145aca}
#jf [hidden],#jf[hidden],.ui-modal #jf {display:none!important}
#jf button {pointer-events:auto;position:relative;cursor:pointer;color:inherit;background:#23384e;border:0;padding:9px 12px;border-radius:8px;font:inherit;touch-action:manipulation;white-space:nowrap}
#jf button:hover,#jf button:focus-visible {filter:brightness(1.25);outline:2px solid white;outline-offset:-2px}
#jf button:disabled {cursor:default;opacity:.55}
#jf button:active {transform:scale(.96)}
#jf .jf-top,#jf .jf-pad {position:absolute;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:5px}
#jf .jf-top {top:max(14px,env(safe-area-inset-top))}
#jf .jf-box,#jf .jf-strip,#jf .jf-actions,#jf .jf-info {display:flex;align-items:center;background:var(--ink);box-shadow:0 4px 16px #0003;border:1px solid #ffffff24;border-radius:13px;overflow:hidden}
#jf .jf-strip {white-space:nowrap;padding:4px;gap:4px}
#jf .jf-strip b {padding:7px 10px;border-radius:8px}
#jf .jf-strip strong {font-size:19px;min-width:18px;text-align:center}
#jf .jf-strip span {color:var(--mint);padding:0 6px;font-variant-numeric:tabular-nums}
#jf .jf-actions {gap:4px;padding:4px}
#jf .jf-time {padding:5px 7px;background:none;font-variant-numeric:tabular-nums;color:var(--mint);line-height:1.35}
#jf .jf-time small {display:block;font-size:10px;color:#b3cadb}
#jf .jf-line {display:grid;grid-template-columns:1fr auto 1fr;align-items:center;text-align:center;font-size:13px;font-variant-numeric:tabular-nums}
#jf .jf-line b {font-size:16px;text-align:left}
#jf .jf-line b:last-child {text-align:right}
#jf .jf-title {display:flex;align-items:center;justify-content:space-around;padding:10px;border-radius:8px;background:linear-gradient(105deg,var(--red) 48%,var(--blue) 52%);font-size:17px}
#jf .jf-title strong {font-size:22px;padding:3px 13px;border-radius:6px;background:#091931}
#jf .jf-bar {width:100%;height:4px;border-radius:5px;background:#5596ff;margin-top:5px}
#jf .jf-bar div {background:#ff5069;height:100%;border-radius:5px}
#jf .jf-charge {height:7px;width:136px;box-sizing:border-box;border:1px solid #fff9;border-radius:5px;background:#102039;overflow:hidden}
#jf .jf-charge div {height:100%;background:linear-gradient(90deg,#72edbf,#ffd670 65%,#ff7050);transform-origin:left}
#jf .jf-bright,#jf [aria-pressed=true] {background:var(--mint);color:#081f25}
#jf .jf-info {padding:6px 12px;gap:8px;white-space:nowrap;font-size:12px}
#jf .jf-box {position:absolute;z-index:2;pointer-events:auto;top:50%;left:50%;transform:translate(-50%,-50%);width:min(344px,92vw);box-sizing:border-box;padding:15px;flex-direction:column;align-items:stretch;gap:12px;max-height:92dvh;overflow-y:auto}
#jf .jf-head {display:flex;align-items:center;justify-content:space-between;font-size:16px}
#jf .jf-sides {display:flex;gap:8px}
#jf .jf-sides button {flex:1}
#jf .jf-red {background:var(--red);color:white}
#jf .jf-blue {background:var(--blue);color:white}
#jf .jf-field {position:relative;display:grid;gap:9px;align-content:space-between;padding:12px 0;border:1px solid #dbffdf8a;border-radius:6px;background:linear-gradient(transparent 49.6%,#dbffdf70 49.6% 50.4%,transparent 50.4%),repeating-linear-gradient(#145749 0 38px,#155e50 38px 76px)}
#jf .jf-field:before {content:"";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:82px;height:82px;border:1px solid #dbffdf80;border-radius:50%}
#jf .jf-row {display:flex;justify-content:space-evenly}
#jf .jf-row button {display:grid;place-items:center;font-weight:800;font-size:17px;line-height:1.16;padding:5px 0;width:54px;box-shadow:0 2px 4px #092a2880;border:1px solid #ffffff59}
#jf .jf-row small {font-size:10px;font-weight:600}
#jf .jf-row button:disabled {background:#142638;opacity:1;color:#c8d5de}
#jf .jf-row button.jf-contract {outline:3px solid var(--mint);outline-offset:2px}
#jf .jf-pro {color:var(--mint);font-variant-numeric:tabular-nums;font-size:13px;text-align:center}
body.explore.mb-port:has(#jf.jf-duty:not([hidden])) {--col-top:calc(var(--mb-t,0px) + 250px)}
body.explore.mb-land:has(#jf.jf-duty:not([hidden])) #quest-hud {top:calc(var(--mb-t,0px) + 144px);max-height:calc(100dvh - 158px)}
body:has(#jf.jf-pro-on:not([hidden])) #quest-hud {visibility:hidden}
#jf .jf-note {font-size:12px;color:#d1e1ed;line-height:1.55}
#jf .jf-pad {bottom:max(18px,env(safe-area-inset-bottom))}
#jf kbd {background:#ffffff24;border-radius:4px;display:inline-block;padding:2px 5px;margin-right:6px;font:700 11px system-ui}
#jf canvas {position:absolute;left:auto;top:auto;right:18px;bottom:22px;width:144px;height:100px;border-radius:10px;background:#062e2ad9;box-shadow:0 2px 10px #0004}
body:has(#jf:not([hidden])) #ui-coach {visibility:hidden!important}
body.photo-mode #jf,body.ui-quiet #jf {display:none}
#jf .jf-mark {position:absolute;transform:translate(-50%,-14px);filter:drop-shadow(0 1px 2px #172b23);border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid #fff}
@media(min-width:1000px) and (max-width:1260px) {body:not(.mb-touch) #jf .jf-top {left:calc(50% - 94px)}}
@media(max-width:999px) {body:not(.mb-touch) #jf .jf-top {top:60px}}
body.mb-touch #jf .jf-top {top:calc(var(--mb-t,0px) + 67px)}
body.mb-touch #jf .jf-strip,body.mb-touch #jf .jf-actions {font-size:12px;gap:3px;padding:3px}
body.mb-touch #jf kbd {display:none}
body.mb-port:has(#jf:not([hidden])) :is(#hud:not(.xp),#explore-plan,#hud-time) {visibility:hidden}
body.mb-port #jf .jf-top {top:calc(var(--mb-t,0px) + 106px)}
body.mb-port #jf .jf-strip b {padding:6px}
body.mb-port #jf .jf-info {white-space:normal;max-width:88vw;text-align:center}
body.mb-port #jf .jf-pad button {white-space:normal}
body.mb-port #jf .jf-box {top:51%}
body.mb-touch #jf .jf-pad {bottom:calc(23px + var(--mb-b,0px));right:calc(16px + var(--mb-r,0px));left:auto;transform:none}
body.mb-touch #jf .jf-pad .jf-actions {display:grid;grid-template-columns:1fr 1fr;gap:5px;background:none;box-shadow:none;border:none}
body.mb-touch #jf .jf-pad button {min-height:52px;width:72px;background:#122942eb;border:1px solid #fff6;border-radius:18px;padding:4px}
body.mb-touch #jf .jf-pad button:last-child {position:absolute;bottom:139px;right:152px;width:58px;min-height:46px}
body.mb-touch #jf .jf-pad button[aria-pressed=true],body.mb-touch #jf .jf-pad button:nth-child(2) {background:#a7f8c7;color:#062e2a}
body.mb-touch #jf canvas {right:auto;left:12px;bottom:calc(229px + var(--mb-b,0px));width:106px;height:74px}
body:has(#jf.jf-playing:not([hidden])) :is(#mb-btn-car,#mb-btn-jump,#mb-ctx,#keys) {display:none!important}
body:has(#jf.jf-playing:not([hidden])) #mb-btn-boost {bottom:146px;right:25px}
body:has(#jf.jf-playing:not([hidden])) #mb-btn-power {bottom:146px;right:97px}
@media(max-height:520px) {
body.mb-touch #jf .jf-top {top:6px}
body.mb-touch #jf .jf-strip b,body.mb-touch #jf .jf-strip button {padding:5px}
body.mb-touch #jf .jf-strip button span {padding:0 2px}
 #jf .jf-field {padding:5px 0;gap:4px} #jf .jf-box {gap:6px;padding:8px} body.mb-touch #jf canvas {bottom:12px;left:50%;transform:translateX(-50%)}}
`;
const events = ['','킥오프','스로인','코너킥','골킥','오프사이드','프리킥','페널티킥','득점!'];
const clock = ticks => {
  const sec = Math.floor(Math.max(0,ticks)/HZ);
  return [Math.floor(sec/60),sec%60].map(v=>String(v).padStart(2,'0')).join(':');
};
const text = (el,value) => { if (el.textContent!==value) el.textContent = value; };
function node(parent,tag,cls='',label='') {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  el.textContent = label;
  parent.append(el);
  return el;
}
function radar(c,s,me,yaw) {
  c.clearRect(0,0,288,200);
  c.strokeStyle='#ffffff96'; c.lineWidth=2;
  c.strokeRect(13,15,262,170);
  c.strokeRect(13,50,41,100); c.strokeRect(234,50,41,100);
  c.beginPath(); c.moveTo(144,15); c.lineTo(144,185); c.stroke();
  const d = attack(s,s.players[me].team);
  function dot(p,r,color) {
    const x = 144+2.5*p.z*d, y = 100-2.5*p.x*d;
    c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fill(); c.stroke();
    if (p.i===me) {
      c.strokeStyle='#adffd4'; c.lineWidth=4;
      c.beginPath(); c.moveTo(x,y); c.lineTo(x+Math.cos(yaw)*20*d,y-Math.sin(yaw)*20*d); c.stroke();
      c.lineWidth=2; c.strokeStyle='#ffffff96';
    }
  }
  for (const p of s.players) dot(p,p.i===me ? 8 : 4.6,p.i===me ? '#adffd4' : p.team ? '#478fff' : '#ff425b');
  dot(s.ball,5,'white');
}

export function board({tr,fill},game,actions) {
  const root = node(document.body,'div');
  root.id = 'jf'; root.hidden = true;
  node(root,'style','',style);
  const box = (p,k) => node(p,'div','jf-'+k);
  const button = (p,label,fn,k='')=>{
    const el = node(p,'button',k,tr(label));
    el.type='button'; el.onclick=()=>{ el.blur(); fn(); };
    return el;
  };
  for (const event of ['pointerdown','pointerup','touchstart','mousedown','click','wheel']) root.addEventListener(event,e=>e.stopPropagation());
  const top = box(root,'top'), strip = box(top,'strip');
  const timeButton = button(strip,'',()=>{ record.hidden=false; },'jf-time');
  const time = node(timeButton,'div');
  const caption = node(timeButton,'small','',tr('경기 통계'));
  node(strip,'b','jf-red',tr(teams[0]));
  const red = node(strip,'strong');
  node(strip,'i','','|');
  const blue = node(strip,'strong');
  node(strip,'b','jf-blue',tr(teams[1]));
  const exit = button(strip,'',actions.leave);
  node(exit,'kbd','','X');
  node(exit,'span','',tr('경기 나가기'));
  const controls = box(top,'actions');
  const watch = button(controls,'1인칭 관람',actions.watch);
  const follow = button(controls,'공 따라보기',actions.follow);
  const contract = () => actions.career?.()?.player?.slot ?? -1;
  const join = button(controls,'선수 참가',()=>{
    if (contract()>=0) team = +(contract()>=11);
    menu.hidden=false;
  },'jf-bright');
  const again = button(controls,'다음 경기',()=>game.start(),'jf-bright');
  const info = box(top,'info');
  const earnings = box(top,'info');
  const gauge = box(top,'charge'), meter = node(gauge,'div');
  const record = box(root,'box');
  record.hidden = true;
  const heading = box(record,'head');
  const phase = node(heading,'strong');
  button(heading,'닫기',()=>{record.hidden=true;});
  const title = box(record,'title');
  node(title,'b','',tr(teams[0]));
  const total = node(title,'strong');
  node(title,'b','',tr(teams[1]));
  const stats = [['control','점유율'],['shots','슈팅'],['saves','선방'],['passes','패스 성공'],['corners','코너킥'],['offside','오프사이드'],['fouls','반칙 수']].map(([key,label])=>{
    const item = node(record,'div'), line = box(item,'line');
    const left = node(line,'b');
    node(line,'span','',tr(label));
    const right = node(line,'b'), bar = node(box(item,'bar'),'div');
    return s=>{
      const [a,b] = s.stats;
      const part = a[key]+b[key] ? a[key]/(a[key]+b[key]) : .5;
      const value = (team,share) => key==='control' ? share+'%' : key==='passes' ?
        team.complete+' / '+team.passes : String(team[key]);
      const share = Math.round(part*100);
      text(left,value(a,share)); text(right,value(b,100-share));
      bar.style.width = share+'%';
    };
  });
  const personal = box(record,'pro');
  const footnote = box(record,'note');
  let shown = '', refreshed = 0;
  const menu = box(root,'box');
  menu.hidden = true;
  const head = box(menu,'head');
  node(head,'strong','',tr('잠실 주경기장 축구'));
  button(head,'닫기',()=>{ menu.hidden=true; });
  const sides = box(menu,'sides');
  let team = 0;
  const tabs = teams.map((t,i)=>button(sides,t,()=>{team=i;lineup();}));
  const field = box(menu,'field'), places = [];
  for (const line of [[10,9,8],[7,5,6],[4,3,2,1],[0]]) {
    const row = box(field,'row');
    for (const index of line) {
      const el = button(row,'',()=>{
        if (game.choose(index+team*11)) menu.hidden=true;
      });
      node(el,'span','',String(shirts[index]));
      places[index] = {el,label:node(el,'small')};
    }
  }
  const signed = box(menu,'pro');
  function lineup() {
    const slot = contract();
    signed.hidden = slot<0;
    if (slot>=0) {
      const spot = tr(teams[+(slot>=11)])+' #'+shirts[slot%11]+' '+roles[slot%11];
      text(signed,spot+' / '+tr(game.owners[slot] ? '계약한 자리에 다른 선수가 있어요.' : '이 자리에서만 보수를 받아요.'));
    }
    tabs.forEach((t,i)=>{ t.className = i===team ? team ? 'jf-blue' : 'jf-red' : ''; t.setAttribute('aria-pressed',String(i===team)); });
    places.forEach(({el,label},i)=>{
      const slot = i+team*11, occupied = !!game.owners[slot];
      el.dataset.slot = slot;
      el.className = team ? 'jf-blue' : 'jf-red';
      el.classList.toggle('jf-contract',slot===contract());
      el.disabled = occupied || !game.ready;
      text(label,occupied ? tr('참가 중') : roles[i]);
    });
  }
  node(menu,'div','jf-note',tr('등번호를 골라 한 선수로 뛰세요. 빈자리는 AI가 맡습니다. 전후반 각 45분, 휴식 15분입니다.'));
  node(menu,'div','jf-note',tr('시선으로 조준하세요. 슛을 길게 눌렀다 놓으면 더 강하게 찹니다.'));
  const pad = box(root,'pad'), row = box(pad,'actions');
  const labels = [];
  for (const [key,action,label] of [['J',PASS,'패스'],['K',SHOT,'슛'],['L',CHIP,'로빙 패스'],['Space',TACKLE,'태클']]) {
    const el = button(row,'',()=>game.button(action));
    if (action===SHOT) {
      el.title = tr('길게 눌러 슛 강도를 조절하세요.');
      el.onpointerdown = e=>{
        if (e.button!==0) return;
        el.setPointerCapture(e.pointerId); actions.charge();
      };
      el.onpointerup = actions.shoot;
      el.onpointercancel = actions.cancel;
      el.oncontextmenu = e=>e.preventDefault();
      el.onclick = e=>{el.blur(); if (!e.detail) game.button(SHOT);};
    }
    node(el,'kbd','',key);
    labels.push(node(el,'span','',tr(label)));
  }
  const find = button(row,'',actions.find);
  node(find,'kbd','','B');
  node(find,'span','',tr('공 보기'));
  const marker = box(root,'mark');
  const map = node(root,'canvas');
  map.width=288; map.height=200;
  const c = map.getContext('2d');
  let next = 0;
  function mark(at) {
    marker.hidden = !at || !menu.hidden || !record.hidden;
    if (at) {
      marker.style.left = (50+50*at.x)+'%';
      marker.style.top = (50-50*at.y)+'%';
    }
  }
  function update(show,me,eye,seated,tracking,locking,now) {
    root.hidden = !show;
    if (!show) {menu.hidden=record.hidden=true;return;}
    const s = game.s, live = s.tick>=0, end = finished(s), playing = me>=0;
    const half = interval(s), second = halfIndex(s);
    root.classList.toggle('jf-playing',playing);
    const pro = actions.career?.(), paid = playing && contract()===me;
    root.classList.toggle('jf-duty',!!pro);
    root.classList.toggle('jf-pro-on',!!pro && (playing || !menu.hidden || !record.hidden));
    earnings.hidden = !playing || !pro?.player || end || half;
    if (!earnings.hidden) text(earnings,paid ? pro.status(now) : tr('자유 참가 경기는 보수가 없어요.'));
    const period = !live ? '잠실 축구' : end ? '후반 종료' : half ? '하프타임' : second ? '후반' : '전반';
    const stamp = timeOf(s);
    const clockText = tr(period)+(live ? ' '+clock(half ? stamp.remaining : stamp.clock) : '');
    text(time,clockText);
    text(caption,stamp.extra && !half ? '+'+clock(stamp.extra)+'  '+tr('기록') : tr('경기 통계'));
    if (period!==shown) {
      record.hidden = !half && !end;
      if (half || end) menu.hidden = true;
      shown = period;
    }
    if (!record.hidden && now>=refreshed) {
      personal.hidden = !paid;
      if (paid) {
        const p = s.players[me].play;
        text(personal,[['개인 득점',p.goals],['패스 성공',p.passes],['태클 성공',p.tackles],['선방',p.saves]]
          .map(([k,n])=>tr(k)+' '+n).join(' / '));
      }
      text(phase,clockText);
      text(total,s.score.join(' : '));
      for (const update of stats) update(s);
      text(footnote,half ? tr('휴식이 끝나면 진영을 바꿔 후반을 시작합니다.') :
        end ? tr('경기가 종료되었습니다.') : tr('전후반 각 45분, 휴식 15분입니다. 득점과 반칙으로 지연된 시간은 추가합니다.'));
      refreshed = now+200;
    }
    const power = actions.strength();
    gauge.hidden = !power;
    if (power) meter.style.transform = 'scaleX('+power+')';
    text(red,String(s.score[0])); text(blue,String(s.score[1]));
    controls.hidden = playing; exit.hidden = !playing;
    if (find.ariaPressed!==String(locking)) find.setAttribute('aria-pressed',String(locking));
    watch.hidden = eye && live && seated;
    text(watch,tr(eye && live ? '3인칭 전환' : '1인칭 관람'));
    follow.hidden = !seated;
    follow.setAttribute('aria-pressed',String(tracking));
    join.hidden = end; join.disabled = !game.ready || game.want>=0;
    again.hidden = !end || !game.authority;
    if (end || playing) menu.hidden = true;
    if (!menu.hidden) lineup();
    top.hidden = !menu.hidden || !record.hidden;
    pad.hidden = map.hidden = !playing || end || half || !record.hidden;
    const note = [];
    if (!game.ready) note.push(tr('경기 연결 중'));
    else if (game.want>=0 && !playing) note.push(tr('선수 배정 중'));
    if (live && !end && !half && s.restart) {
      const team = s.restart===GOAL ? +(attack(s,0)!==Math.sign(s.ball.z)) : s.players[s.last].team;
      const number = s.restart===GOAL && s.scorer>=0 && s.players[s.scorer].team===team ? ' '+shirts[s.scorer%11] : '';
      note.push(tr(teams[team])+number+' '+tr(events[s.restart]));
    }
    if (game.ready && game.room && !playing) note.push(fill('같은 방 {n}명',{n:Math.max(1,game.rows.length)}));
    if (playing && !end && !half) {
      const p = s.players[me], b = s.ball;
      const yaw = game.keys.yaw, mine = s.owner===me;
      const dir = Math.atan2(b.x-p.x,b.z-p.z)-yaw;
      const arrow = ['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(dir*4/Math.PI)%8+8)%8];
      note.push(tr(teams[p.team])+' '+shirts[me%11]+' '+roles[me%11]);
      note.push(mine ? tr('공 소유') : arrow+' '+Math.round(Math.hypot(b.x-p.x,b.z-p.z))+' m');
      text(labels[0],tr(mine ? '패스' : '패스 요청'));
      text(labels[3],tr(p.role ? '태클' : '선방'));
      if (now>=next) {next=now+60; radar(c,s,me,yaw);}
    }
    if (playing && !half && !end) {
      const pace = Math.round(s.players[me].energy*100);
      if (pace<75) note.push(fill('체력 {n}%',{n:pace}));
    }
    if (playing && !half && !end && game.s.players[me].volley) note.push(tr('바로 슛'));
    text(info,note.join('   /   ')); info.hidden=!note.length;
  }
  return {update,mark,dispose(){root.remove();}};
}
