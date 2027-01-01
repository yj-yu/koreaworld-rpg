import { distance, defense } from './diamond.js';
import { left } from './lineup.js';
import { sideOf } from './teams.js';

// PC and touch call the same role-checked commands. Pointer capture keeps
// steering and the right thumb independent, even while dragging the view.
export function touchline(m,screen,{add,btn,write,hide,tr,actions,events}){
  const deck=add(screen,'div','kb-deck');
  const pick=add(deck,'div','kb-pick');
  const picks=[1,2,3].map(i=>btn(pick,'',tr('견제')+' '+i+'B',()=>m.pickoff(i,actions.now())));
  const manual=btn(deck,'kb-manual','직접 수비',()=>{m.manual=!m.manual;});
  const stick=add(deck,'div','kb-stick'),thumb=add(stick,'i','');
  const field=add(deck,'div','kb-field');
  const aim=add(field,'div','kb-range');
  const grab=btn(field,'kb-grab','포구',()=>m.catchBall());
  const toss=add(field,'div','kb-toss');
  for(const i of [1,2,3,4])btn(toss,'',i===4?'홈':i+'B',()=>m.sendTo(i));
  const run=add(deck,'div','kb-run');
  btn(run,'','귀루',()=>m.run(-1));
  const advance=btn(run,'','다음 루',()=>m.run(1));
  const dive=btn(deck,'kb-dive','귀루',()=>m.dive());
  const challenge=btn(deck,'kb-challenge','비디오 판독',()=>m.challenge());
  const pressed=new Set();
  let finger=null,held=false,sprint=false;
  advance.onpointerdown=e=>{
    advance.setPointerCapture(e.pointerId);sprint=true;m.run(1);
  };
  advance.onlostpointercapture=advance.onpointercancel=advance.onpointerup=()=>{sprint=false;};
  advance.onclick=e=>{if(!e.detail)m.run(1);};
  function steer(e){
    const r=stick.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)*2/r.width,y=(r.top+r.height/2-e.clientY)*2/r.height;
    const k=Math.max(1,Math.hypot(x,y));
    m.steer(x/k,y/k);
    thumb.style.transform='translate('+(x/k*33)+'px,'+(-y/k*33)+'px)';
  }
  stick.onpointerdown=e=>{
    e.stopPropagation();finger=e.pointerId;stick.setPointerCapture(finger);steer(e);
  };
  stick.onpointermove=e=>{if(finger===e.pointerId)steer(e);};
  stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{if(finger===e.pointerId)clear();};
  grab.onpointerdown=e=>{grab.setPointerCapture(e.pointerId);held=true;m.catchBall();};
  grab.onlostpointercapture=grab.onpointercancel=grab.onpointerup=()=>{held=false;};
  function clear(){
    pressed.clear();held=false;sprint=false;finger=null;thumb.style.transform='';m.drive=null;m.holdUntil=-1;
  }
  const has=(a,b)=>Number(pressed.has(a)||pressed.has(b));
  function move(){
    const x=has('KeyD','ArrowRight')-has('KeyA','ArrowLeft'),y=has('KeyW','ArrowUp')-has('KeyS','ArrowDown');
    if(x||y)m.steer(x,y);else m.drive=null;
  }
  window.addEventListener('keyup',e=>{
    if(pressed.delete(e.code))move();
    if(e.code==='Space')held=false;
    if(e.code==='KeyW'||e.code==='ArrowUp')sprint=false;
  },{capture:true,signal:events.signal});
  window.addEventListener('blur',clear,{signal:events.signal});
  return {
    clear,
    input(e){
      const k=e.code;
      if(k==='KeyC'&&m.canChallenge){if(!e.repeat)m.challenge();return true;}
      if(!pick.hidden&&/^Digit[1-3]$/.test(k)&&e.shiftKey){if(!e.repeat)m.pickoff(+k[5],actions.now());return true;}
      if(k==='KeyF'&&!manual.hidden){if(!e.repeat)manual.click();return true;}
      if(m.diving&&['KeyS','Space','ArrowDown'].includes(k)){m.dive();return true;}
      if(m.running&&['KeyW','KeyS','ArrowUp','ArrowDown'].includes(k)){
        sprint=k==='KeyW'||k==='ArrowUp';
        if(!e.repeat)m.run(sprint?1:-1);
        return true;
      }
      if(!m.canMove)return false;
      if(k==='Space'){held=true;m.catchBall();return true;}
      if(/^Digit[1-4]$/.test(k)){m.sendTo(+k[5]);return true;}
      if(/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(k)){pressed.add(k);move();return true;}
      return false;
    },
    step(page){
      const {s,time:t,result:p,role}=m;
      hide(deck,!!page);
      if(page){clear();return;}
      hide(pick,role!==m.pitcher||!!m.pitch||!!m.command||s.over||!s.on.some(Boolean));
      if(!pick.hidden)picks.forEach((b,i)=>hide(b,!s.on[i]));
      hide(manual,!m.canField||!!m.pitch||role===m.pitcher);
      manual.setAttribute('aria-pressed',String(!!m.manual));
      hide(stick,!m.canMove||!!m.actions.gloves[m.index]?.grab);
      hide(field,!m.canMove);
      hide(run,!m.running);
      if(m.running&&sprint)m.roundBase();
      else if(!m.running)sprint=false;
      hide(dive,!m.diving);
      hide(challenge,!m.canChallenge);
      if(m.canChallenge)write(challenge,tr('비디오 판독')+'  '+left(m.book.roster[sideOf(role)],s.half)+'   /   '+Math.max(0,p.duration-t).toFixed(1)+'s');
      if(m.canMove){
        if(held)m.catchBall();
        const loc=defense(m.index,p,t),ball=p.ball(t);
        const range=distance(loc,ball),done=!!m.actions.gloves[m.index]?.throwAt;
        const a=m.heading||[-1,0],v=ball[1]-loc[1],u=ball[0]-loc[0];
        const ang=Math.atan2(v*a[0]-u*a[1],v*a[1]+u*a[0]);
        const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(ang*4/Math.PI)+8)%8];
        hide(toss,!m.holding);
        hide(grab,m.holding||done);
        write(aim,m.holding?tr('송구'):done?tr('송구 완료'):arrow+'  '+range.toFixed(1)+' m / ↥ '+ball[2].toFixed(1)+' m');
        grab.setAttribute('aria-pressed',String(m.holdUntil>=t||range<1.35&&ball[2]<2.45));
      }else if(pressed.size||held||finger!=null)clear();
    },
    hint(touch){
      if(m.canChallenge)return tr('접전 판독 신청')+(touch?'':'   C');
      if(m.diving)return tr('견제구가 오기 전에 귀루')+(touch?'':'   S');
      if(m.running)return tr('진루 또는 귀루')+(touch?'':'   W / S');
      if(m.canMove&&m.actions.gloves[m.index]?.throwAt)return tr('송구 완료');
      if(m.canMove)return m.holding?tr('송구할 베이스 선택')+(touch?'':'   1-4'):
        tr('이동 후 포구를 길게 누르세요')+(touch?'':'   WASD / Space');
      if(!pick.hidden&&!touch)return tr('투구')+'  Space   /   '+tr('견제')+'  Shift+1-3';
      if(!manual.hidden)return tr(m.manual?'직접 수비':'자동 수비')+(touch?'':'   F');
      return '';
    },
  };
}
