import {cabinLength} from './cabin.js';
import {clock,schedule,departure,passengerTrip,itinerary} from './service.js';
import {local, point} from './layout.js';

// Coordinates relative to the public door. The A321 model faces +Z.
// Its first left door is 5.3 m aft of the nose, with a 3.4 m sill.
export const jetX=-10, jetZ=-76, sill=3.45, elbow=jetZ+21-5.3;
export const hallHalf=11;
// Keep the barrier and the overhead progress indicator in the same view.
const scanLine=13.1;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const sign=text=>globalThis.__i18n?.tr?.(text)??text;
const gateHint=()=>sign('여객청사 정문에서 탑승교를 따라 기내로 들어가세요.');
export const floorAt=z=>.12+(sill-.12)*clamp((6-z)/12,0,1);

// A union of walkable rectangles, already inset for the pedestrian.
// Only neighboring landings overlap. The apron under the bridge is separate.
function allowed(x,z,open) {
  const w=Math.abs(x);
  if(z>=19.8)return true;
  if(z>=17.8)return w<2.2;
  if(z>8.7&&z<11.2)return w<1.18;
  if(z>=11.2&&z<13.28)return w<1.18;
  if(z>=16.8)return w<hallHalf-2.88;
  if(z>=13.28)return w<2 || (w>2.7 && w<4.48) || (w>5.18 && w<hallHalf-2.88);
  if(z>6)return w<5.35;
  if(z>-6)return w<2.1;
  if(z>-13.7)return w<6.55;
  if(z>-16.8)return w<1.05;
  if(!open)return false;
  if(z>=elbow-1.03 && w<1.05)return true;
  const dz=Math.abs(z-elbow);
  if(x>=jetX && x<1 && dz<(x<jetX+2.4 ? .43 : 1.02))return true;
  const rear=elbow-z;
  return Math.abs(x-jetX)<(rear<4.65 ? .47:.35) && rear<cabinLength-.36 && rear>-.47;
}

export function boarding(field,stands,ready,detach,time=clock) {
  let inside, ticket, flight, passenger, reservation, run, pilot;
  let screened=false,checking=0,arrival=false;
  const current=t=>schedule(field,t,time.now());
  function clear() {
    if(passenger)passenger.hallEye=false;
    inside=ticket=passenger=run=pilot=undefined;
    checking=0;screened=arrival=false;
  }
  function walk(p,oldX,oldZ,st,toast,dt) {
    if(inside && (passenger!==st || ticket!==st.tpFrom || !st.hallEye))clear();
    if(!inside) {
      if(!st.onGround || st.bike || Math.abs(p.y-field.y)>.65)return;
      for(const stand of stands) {
        const {t}=stand, [d,k]=local(t,oldX,oldZ);
        if(Math.abs(d-t.door)>2.35 || k<19 || k>25)continue;
        inside=stand; passenger=st; ticket=st.tpFrom;
        break;
      }
      if(!inside)return;
    }
    const {t}=inside;
    const [d,k]=local(t,oldX,oldZ), [nx,nz]=local(t,p.x,p.z);
    if(Math.abs(d-t.door)>17 || k<elbow-cabinLength || k>26) {clear();return;}
    const service=current(t);
    if(!arrival && run && time.now()>=run.at*1000) {
      if(cabin(st)) {
        const stand=inside, booking=run, manual=pilot;
        clear();
        stand.taken=booking.slot;
        detach(stand,true);
        stand.sleeve.visible=true;
        stand.extend(1);
        if(manual)manual(booking,stand);
        else {
          st.airRide=passengerTrip(st,field,t,booking,toast);
          st.hallEye=true;
          toast(sign('탑승교를 분리합니다. 곧 출발합니다.'));
        }
        return p.y;
      }
      // Nobody is left standing on a moving bridge after a missed flight.
      run=pilot=undefined;
      [p.x,p.z]=point(t,t.door,-11);
      toast(sign('탑승이 마감되어 대기실로 돌아왔습니다.'));
      return field.y+sill;
    }
    const open=ready()&&!inside.away&&(arrival||!!run||screened&&service.open);
    if(!screened && k<=scanLine+.22 && k>=scanLine-.01 && Math.abs(d-t.door)<1.18) {
      checking+=dt;
      if(checking>=1.3) {
        screened=true;
        toast(sign('보안검색 통과. 01번 탑승구로 이동하세요.'));
      }
    } else if(!screened)checking=0;
    // Substeps prevent sprinting through a railing or the bend at low fps.
    const steps=Math.max(1,Math.ceil(Math.hypot(nx-d,nz-k)/.15));
    const dx=(nx-d)/steps,dz=(nz-k)/steps;
    let x=d-t.door,z=k;
    // Roundoff from projecting back out of world coordinates can put a
    // wall-following player a few picometres beyond the inset.
    if(Math.abs(x)<=1.050001)x=clamp(x,-1.049999,1.049999);
    for(let i=0;i<steps;i++) {
      // A wall guides a running player toward the narrow door rather
      // than snagging them on the frame when they round the bend.
      if(x+dx<-1 && dx<0 && x>=jetX+1 && Math.abs(z-elbow)<1.04)
        z+=clamp(elbow-z,dx*.5,-dx*.5);
      if(dz<0 && z<=elbow && Math.abs(x-jetX)<.48)
        x+=clamp(jetX-x,dz,-dz);
      if(dz>0 && z<elbow+1.5 && Math.abs(x)<1.06)
        x+=clamp(-x,-dz,dz);
      const a=x+dx,b=z+dz;
      if(allowed(a,z,open))x=a;
      if(!screened&&b<scanLine)continue;
      if(allowed(x,b,open))z=b;
    }
    if(z>24.95||z>19.8&&Math.abs(x)>2.65) {clear();st.hallEye=false;return;}
    [p.x,p.z]=point(t,t.door+x,z);
    if(z>scanLine+.8 && screened){screened=false;checking=0;}
    if(!arrival && z< -16.8 && !run && open)run=service;
    if(z> -16.7){run=pilot=undefined;arrival=false;}
    if(k>=23 && z<23)st.camPitch=.02;
    if(!arrival && k>elbow+4 && z<=elbow+4)toast(sign('← 왼쪽 기내 입구'));
    if(!arrival && d-t.door>jetX+1 && x<=jetX+1)
      toast(sign('탑승 완료. 기다리면 자동으로 출발합니다.'));
    if(!open && k>-16.7 && z<=-16.7)toast(sign('탑승 준비 중'));
    st.hallEye=true;
    st.vy=0;
    return field.y+floorAt(z);
  }
  function cabin(st) {
    if(arrival || !run || !inside || !ready() || inside.away || passenger!==st || ticket!==st.tpFrom ||
       !st.hallEye || st.mode!=='walk')return;
    const [d,k]=local(inside.t,st.pos.x,st.pos.z);
    if(Math.abs(d-inside.d)<=1 && k<=elbow+.5 && k>=elbow-cabinLength &&
       Math.abs(st.pos.y-field.y-sill)<.2)return inside;
  }
  function block(st,id,toast) {
    if(st.airRide || flight || inside || id==='airliner' && st.pos.y<field.y+12 &&
        st.pos.x>=field.x0 && st.pos.x<=field.x1 && st.pos.z>=field.z0 && st.pos.z<=field.z1) {
      toast(gateHint());
      return true;
    }
    return false;
  }
  function use(st,fleet,toast,setMode,force) {
    if(flight && st.mode==='drive')return true;
    if(st.mode!=='walk')return false;
    if(!inside) {
      // A pilot can return to their own aircraft after landing.
      if(!force && st.car.pos.distanceTo(st.pos)<=9)return false;
      return block(st,fleet.currentId,toast);
    }
    if(force || !cabin(st)) {toast(gateHint());return true;}
    if(pilot)pilot=null;
    else pilot=(booking,stand)=>{
      const car=st.car,t=stand.t;
      const [x,z]=point(t,stand.d,jetZ);
      car.pos.set(x,field.y,z);car.yaw=t.ry+Math.PI;
      fleet.selectVehicle('airliner',true);
      flight={stand,time:0,toast,route:itinerary(field,t,booking.dest)};
      st.camYaw=car.yaw;st.camPitch=.28;
      st.pos.copy(car.pos);
      setMode('drive');
    };
    toast(sign(pilot?'활주로에서 직접 조종합니다.':'승객으로 자동 운항합니다.'));
    return true;
  }
  function pushback(st,dt) {
    if(!flight)return false;
    const {stand,toast,route}=flight, car=st.car;
    if(st.mode!=='drive'||car.id!=='airliner') {
      flight=null;
      return false;
    }
    flight.time+=dt;
    stand.extend(1-.74*clamp(flight.time/1.6,0,1));
    const pose=route.pose(Math.min(flight.time,route.taxi));
    car.pos.set(pose.x,pose.y,pose.z);
    car.yaw=pose.yaw+Math.PI;
    if(flight.time>=route.taxi) {
      st.camYaw=car.yaw;
      flight=null;
      toast(sign('이륙 준비 완료! W 가속, 스페이스바 기수 올리기'));
    }
    return true;
  }
  function reserve(t,remaining) {
    const stand=stands.find(s=>s.t===t);
    if(!stand || !ready())return false;
    reservation={stand,remaining};
    return true;
  }
  function arrive(t,st,toast) {
    clear();
    inside=reservation.stand;
    reservation=null;
    detach(inside,false);
    inside.extend(1);
    passenger=st;ticket=st.tpFrom;
    screened=arrival=st.hallEye=st.onGround=true;
    [st.pos.x,st.pos.z]=point(t,inside.d,elbow);
    st.pos.y=field.y+sill;
    st.camPitch=.02;st.camYaw=t.ry-Math.PI/2;
    toast(sign('도착했습니다. 탑승교를 건너 출구로 이동하세요.'));
  }
  function update(p) {
    if(inside && (passenger.mode!=='walk'||ticket!==passenger.tpFrom||!passenger.hallEye))clear();
    const now=time.now();
    for(const s of stands) {
      const active=s===inside, booking=schedule(field,s.t,now);
      const incoming=reservation?.stand===s;
      const exit=arrival&&active, moving=flight?.stand===s;
      const boarded=active&&!!run;
      const elapsed=booking.elapsed;
      const away=incoming || moving || (!exit && !boarded && elapsed>=departure);
      if(ready() && !!s.away!==away)detach(s,away);
      if(ready()&&!moving) {
        const f=incoming?1-clamp(reservation.remaining/1.6,0,1):
          exit||boarded?1:away?1-clamp((elapsed-departure)/1.6,0,1):clamp((elapsed-2)/4,0,1);
        s.extend(.26+f*.74);
        if(away&&!incoming&&s.taken!==booking.slot)s.idle?.(elapsed-departure);
      }
      s.status?.(booking,{inCabin:active&&!away&&!!(boarded||exit),screened:active&&screened,checking:active?checking:0,
        open:ready()&&!away&&(exit||boarded||booking.open),boarded,exit,
        manual:active&&!!pilot,incoming});
    }
    reservation=null;
  }
  return {walk,block,use,pushback,update,cabin,clear,reserve,arrive,
    get inside(){return !!inside;},get manual(){return !!pilot;},
    get screened(){return screened;},get booking(){return run;}};
}
