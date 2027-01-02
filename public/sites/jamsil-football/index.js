import { angle, local, plan } from '../jamsil-plan.js';
import { board } from './board.js';
import { pitch } from './pitch.js';
import { Session } from './session.js';
import { PASS, SHOT, CHIP, TACKLE } from './match.js';
import { attack, secondAt, interval, finished } from './clock.js';

const keys = {KeyJ:PASS,KeyK:SHOT,KeyL:CHIP,Space:TACKLE};
export function football(kit,entry,stands) {
  const {g,st} = kit, game = new Session(), field = pitch(kit,entry);
  let back, tracking = false, last = performance.now(), second = false;
  let pressed = null, locking = false;
  const strength = () => pressed==null ? 0 : Math.min(1,.22+(performance.now()-pressed)/990);
  const cancel = () => { pressed = null; };
  function charge() {
    if (back && !interval(game.s) && !finished(game.s)) pressed = performance.now();
  }
  function shoot() {
    if (pressed!=null && back && !document.hidden && !document.body.classList.contains('ui-modal')) {
      game.button(SHOT,strength());
    }
    cancel();
  }
  const career = () => st.duty?.role==='football' ? st.duty.job : null;
  const ui = board(kit,game,{career,watch,follow,leave,find,charge,shoot,cancel,strength});
  const projected = new kit.THREE.Vector3();
  let mine = false;
  const feet = {x:0,z:0};
  function watch() {
    const on = !stands.eye() || game.s.tick<0;
    stands.view(on);
    if (!on) tracking = false;
    if (on) game.start();
  }
  function follow() {
    tracking = !tracking;
    if (tracking) { stands.view(true); game.start(); }
  }
  function enter() {
    stands.stand();
    back = {pos:st.pos.clone(),yaw:st.camYaw,pitch:st.camPitch,eye:stands.eye(),arrival:st.tpFrom};
    tracking = false;
    st.seat = control;
    stands.view(true);
    faceOff();
    followPlayer(1);
    control();
  }
  function faceOff() {
    const p = game.s.players[game.slot], d = attack(game.s,p.team);
    second = game.s.tick>=secondAt(game.s);
    st.camYaw = angle+(d>0 ? Math.PI : 0);
    st.camPitch = .15;
  }
  function leave(restore=true) {
    locking = false;
    cancel();
    career()?.leave();
    game.choose(-1);
    if (!back) return;
    if (st.seat===control) {
      st.seat = null;
      if (restore && stands.eligible() && st.tpFrom===back.arrival) {
        st.pos.copy(back.pos); st.camYaw = back.yaw; st.camPitch = back.pitch;
        g.getPerson?.()?.position.copy(st.pos);
      }
    }
    stands.view(restore && back.eye);
    back = null;
  }
  // Keep corrections visual. Only the elected simulator changes the match.
  // Predict up to one network frame while the next position is in flight.
  function followPlayer(dt) {
    const p = game.s.players[game.slot];
    const lead = game.authority || game.s.restart ? 0 : Math.min(.11,game.age);
    const x = p.x+p.vx*lead, z = p.z+p.vz*lead;
    const a = Math.hypot(x-feet.x,z-feet.z)>2 ? 1 : 1-Math.exp(-32*dt);
    feet.x += (x-feet.x)*a; feet.z += (z-feet.z)*a;
  }
  function control() {
    if (!back || st.tpFrom!==back.arrival || !stands.eligible() || game.slot<0) {
      leave(st.tpFrom===back?.arrival);
      return false;
    }
    const offset = local(feet.x,feet.z);
    st.pos.set(entry.x+offset.x,entry.y+.36,entry.z+offset.z);
    st.yaw = st.camYaw+Math.PI; st.vy = 0; st.onGround = true;
    g.velVec?.set(0,0,0);
    return true;
  }
  control.focusY = 1.58;
  control.jamsilPlayer = true;
  function inputs() {
    const busy = document.body.classList.contains('ui-modal') || document.hidden;
    const down = (a,b) => !busy && !!(g.keys?.has(a) || g.keys?.has(b));
    const f = down('KeyW','ArrowUp')-down('KeyS','ArrowDown');
    const r = down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
    const yaw = Math.PI+st.camYaw-angle, d = Math.max(1,Math.hypot(f,r));
    const x = (f*Math.sin(yaw)-r*Math.cos(yaw))/d, z = (f*Math.cos(yaw)+r*Math.sin(yaw))/d;
    game.keys = {x,z,yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),sprint:down('ShiftLeft','ShiftRight')};
  }
  // Follow while running off the ball. Release the view on the first
  // touch so the next pass or shot goes where the player looks.
  function find() {
    if (!back || interval(game.s) || finished(game.s)) return;
    if (game.s.owner===game.slot) { st.camPitch = .50; return; }
    locking = !locking;
    if (locking) aim();
  }
  function aim() {
    const b = game.s.ball, at = local(b.x,b.z);
    const x = st.pos.x-entry.x-at.x, z = st.pos.z-entry.z-at.z;
    st.camYaw = Math.atan2(x,z);
    const pitch = Math.atan2(st.pos.y-entry.y+(back ? 1.29 : .84)-b.y,Math.hypot(x,z));
    st.camPitch = back ? Math.max(-.42,Math.min(.52,pitch)) : pitch;
  }
  function mark() {
    const b = game.s.ball, at = local(b.x,b.z);
    projected.set(entry.x+at.x,entry.y+.36+b.y+.25,entry.z+at.z);
    const distant = projected.distanceTo(st.pos)>6;
    projected.project(g.camera);
    ui.mark(distant && game.s.tick>=0 && projected.z<1 && projected.z>-1 &&
      Math.abs(projected.x)<1 && Math.abs(projected.y)<1 ? projected : null);
  }
  const claims = e=>!!back && !!(keys[e.code] || e.code==='KeyB' || e.code==='KeyX');
  function key(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target?.closest?.('input,textarea,[contenteditable]') ||
        document.body.classList.contains('ui-modal')) return;
    if (back && e.code==='KeyX') {
      leave();
    } else if (back && keys[e.code]) {
      if (!e.repeat) {
        if (keys[e.code]===SHOT) charge();
        else game.button(keys[e.code]);
      }
    } else if (back && e.code==='KeyB') { if (!e.repeat) find(); }
    else return;
    e.stopImmediatePropagation(); e.preventDefault();
  }
  function release(e) {
    if (e.code==='KeyK' && pressed!=null) shoot();
  }
  function step() {
    const now = performance.now(), dt = Math.min(.2,(now-last)/1000);
    last = now;
    const a = plan(st.pos.x-entry.x,st.pos.z-entry.z);
    const inStadium = (a.x/104)**2+(a.z/122)**2<1 || (a.x>100 && a.x<124 && Math.abs(a.z)<23);
    const here = stands.eligible() && (inStadium || stands.onRoute()) && (!st.seat || stands.seated() || st.seat===control);
    if (!here || (back && (st.seat!==control || back.arrival!==st.tpFrom))) {
      if (back || game.want>=0) leave(false);
      tracking = false;
    }
    game.connect(here ? globalThis.__game?.online?.status?.() : null,now);
    if (back) inputs();
    if (pressed!=null && (interval(game.s) || finished(game.s))) cancel();
    game.step(now);
    if (game.denied) {
      game.denied = false;
      kit.toast('다른 선수가 먼저 참가했어요. 빈 등번호를 골라 주세요.');
    }
    if (back && (game.slot<0 || game.want<0)) leave();
    if (!back && here && game.want>=0 && game.slot===game.want) enter();
    if (back) {
      if (second!==(game.s.tick>=secondAt(game.s))) faceOff();
      followPlayer(dt);
      control();
    }
    if (!stands.seated() || !stands.eye()) tracking=false;
    if (tracking) aim();
    const me = back ? game.slot : -1;
    if (back) career()?.post(game,me);
    const possession = me>=0 && game.s.owner===me;
    if (!back || possession || interval(game.s) || finished(game.s)) locking = false;
    if (locking) aim();
    if (possession!==mine && back) {
      if (possession && game.s.restart) aim();
      if (possession && (game.s.restart || st.camPitch<.45 || st.camPitch===.52)) st.camPitch = .50;
      if (!possession && Math.abs(st.camPitch-.50)<.01) st.camPitch = .15;
    }
    mine = possession;
    ui.update(here,me,stands.eye(),stands.seated(),tracking,locking,now);
    if (here && (back || stands.seated() || (inStadium && a.x<80))) mark();
    else ui.mark(null);
    field.draw(game,me,dt,Math.hypot(a.x,a.z),feet);
    return here && (back || stands.eye());
  }
  const visible = ()=>{ cancel(); game.visible(); };
  (globalThis.__keyClaims ||= new Set()).add(claims);
  document.addEventListener('visibilitychange',visible);
  window.addEventListener('keydown',key,true);
  window.addEventListener('keyup',release,true);
  window.addEventListener('blur',cancel);
  return {step,get playing(){return !!back;},start:()=>game.start(),dispose(){
    leave(false); game.close(); field.dispose(); ui.dispose();
    globalThis.__keyClaims?.delete(claims);
    document.removeEventListener('visibilitychange',visible);
    window.removeEventListener('keydown',key,true);
    window.removeEventListener('keyup',release,true);
    window.removeEventListener('blur',cancel);
  }};
}
