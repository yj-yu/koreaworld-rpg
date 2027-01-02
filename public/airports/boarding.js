import {cabinPrompt,seatPlan,targetSeat} from './seats.js';
import {seatByLabel} from './seat-allocation.js';
import {scanSeconds,beltSeconds,claimLine} from './checkpoint.js';
import {cabinLength,aisle} from './cabin.js';
import {bagReceipt,clock,schedule,standSchedule,departure,passengerTrip,itinerary,flightRoom,terminalSlot} from './service.js';
import {local, point} from './layout.js';
import {showArrivalGuide} from './arrival-guide.js';
import {regionalCheckIn} from './check-in.js';

// Coordinates relative to the public door. The A321 model faces +Z.
// Its first left door is 5.3 m aft of the nose, with a 3.4 m sill.
export const jetX=-10, jetZ=-76, sill=3.45, elbow=jetZ+21-5.3;
export const hallHalf=11;
// Keep the barrier and the overhead progress indicator in the same view.
const scanLine=13.1, scannerHalf=1.12, gateHalf=1.05, bridgeStart=-19;
const stairHalf=2.1, landingEnd=6.48;
// A step exactly on the one-metre cabin boundary can round either way
// when projected back from world coordinates. Use the same limit at takeoff.
const projectionError=1e-7, doorReach=1+projectionError;
// Touching either gate edge does not cross it. Keep the same strict
// comparison after a terminal's rotation into world coordinates.
const gateEntry=-16.8-projectionError, gateRelease=-16.7+projectionError;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const sign=text=>globalThis.__i18n?.tr?.(text)??text;
const gateHint=()=>sign('여객청사 정문에서 탑승교를 따라 기내로 들어가세요.');
const slope=z=>sill+(7.4-sill)*clamp((z+57)/38,0,1);
export const floorAt=(z,x=0,hub)=>hub?slope(z):Math.abs(x)>2.5 && z<=5.3 ? sill : .12+(sill-.12)*clamp((6-z)/12,0,1);

// A union of walkable rectangles, already inset for the pedestrian.
// Only neighboring landings overlap. The apron under the bridge is separate.
function allowed(x,z,open) {
  const w=Math.abs(x);
  if(z>=19.8)return true;
  if(z>=17.8)return w<2.2;
  if(z>=8.45 && z<13.28)return w<scannerHalf;
  if(z>=16.8)return w<hallHalf-2.88;
  if(z>=13.28)return w<2 || (w>2.7 && w<4.48) || (w>5.18 && w<hallHalf-2.88);
  // The lower landing stops at the stair rails, before the timber panels.
  if(z>6)return w<1.38 || (z<landingEnd && w<stairHalf);
  // Follow either side of the stairwell back from the top landing.
  // The upper floor and the stairs overlap in Z but not in X.
  if(z>-6.3)return w<stairHalf || (z<1.95 && w>2.9 && w<9.65);
  if(z>-13.7)return w<6.55;
  // Space beside the gate desks reaches the apron windows. It is on
  // the lounge side of the ticket barrier even when boarding is closed.
  if(z>-17.94 && w>3.37 && w<6.55)return true;
  if(z>-16.8)return w<gateHalf;
  if(!open)return false;
  if(z>=elbow-1.03 && w<gateHalf)return true;
  const dz=Math.abs(z-elbow);
  if(x>=jetX && x<1 && dz<(x<jetX+2.4 ? .43 : 1.02))return true;
  const rear=elbow-z;
  return Math.abs(x-jetX)<Math.min(.47,aisle(rear,-.47));
}

// Use the shared citizen renderer. Create only the occupied terminal's
// staff and passengers and keep their seats clear of the walking lane.
function occupants(field,t) {
  const people=[];
  function add(dx,dz,h,yaw,age,sex,col,seatHeight) {
    const [x,z]=point(t,t.door+dx,dz);
    people.push({id:'airport/'+field.code+'/'+t.label+'/'+people.length,x,z,y:field.y+h,
      yaw:t.ry+yaw,age,sex,col,duty:col!=null,mode:seatHeight?'sit':'stand',seatHeight});
  }
  for(const side of [-1,1]) {
    add(side*4.55,11.46,.12,Math.PI+side*.38,34,side>0?'남자':'여자',0x244163);
    add(side*1.97,-16.18,sill,0,28,side>0?'여자':'남자',0x287582);
    add(side*7.44,-14.26,sill,-side*Math.PI/2,44,'남자',null,.52);
    add(side*7.44,-10.26+side*.8,sill,-side*Math.PI/2,23,'여자',null,.52);
  }
  add(-6.55,4.41,sill,Math.PI,29,'남자',0x744831);
  add(7.35,2.59,sill,0,26,'여자',null,.7);
  return people;
}

export function boarding(field,stands,ready,detach,time=clock) {
  let inside, ticket, flight, passenger, reservation, run, pilot, left=null;
  let cabinRow, approach, secondsToDock;
  let screened=false,checking=0,arrival=false;
  let leavingHall=false,claimTag,arrivalSlot,arrivalTrip;
  const current=(t,ms=time.now())=>schedule(field,t,ms);
  const checkIn=regionalCheckIn(time);
  const seatLabel=(t,st)=>t.hub?st.airTrip?.seat:checkIn.seat;
  function cancelPilot() {
    if(passenger?.flightPlan?.phase==='seat')passenger.flightPlan=null;
    pilot?.crew?.cancel();
    pilot=null;
  }
  function leaveCabin(){
    passenger?.airCabin?.close();
    if(passenger)passenger.airCabin=null;
  }
  function enterCabin(st,t,toast){
    const plan=seatPlan(st,flightRoom(field,t,run),run,time,toast);
    let near;
    plan.act=choice=>{
      if(st.airCabin!==plan || pilot || !cabin(st) || time.now()>=run.at*1000)return false;
      if(plan.mine)plan.release();
      else if(near){
        if(choice&&(choice.row!==near.row||choice.side!==near.side))return false;
        if(plan.choose(choice||near))toast(plan.mine.label+' '+sign(plan.mine.cls.name));
      }else return false;
      return true;
    };
    const printed=seatLabel(t,st);
    const prompt=cabinPrompt(plan.act,plan,printed,policy=>{
      if(policy==='cancel'){
        plan.cancelCompanion();
        toast(sign('동행석 선택을 취소했습니다.'));
        return;
      }
      const picked=plan.chooseCompanion(undefined,policy);
      if(picked)toast(sign(policy==='together'?'동행석 {0}을 선택했습니다.':'분리석 {0}을 배정했습니다.').replace('{0}',picked.label));
      else toast(sign(policy==='together'?'인접한 동행석이 없어 분리석을 선택하세요.':'선택 가능한 좌석이 없습니다.'));
    });
    plan.offer=(x,z)=>{
      near=pilot||plan.mine?null:targetSeat(x,z,st.camYaw-t.ry-Math.PI,plan);
      prompt?.offer(pilot?undefined:plan.mine?'일어나기':near?.cls.sit,!plan.mine,near,pilot?undefined:z);
    };
    plan.dock({
      dispose(){
        // The seat plan travels with the flight. Only its ground controls
        // capture the departure stand, its prompt and the airport scene.
        plan.act=plan.offer=undefined;
        prompt?.dispose();
      },
      position(seat){
        const [x,z]=point(t,inside.d+seat.x,elbow-seat.z);
        return {x,y:field.y+sill,z,yaw:t.ry};
      },
      place(seat,prev){
        [st.pos.x,st.pos.z]=point(t,inside.d+(seat?.x||0),elbow-(seat||prev).z);
        st.camPitch=.12;st.camYaw=t.ry+Math.PI;
        st.yaw=t.ry;st.vy=0;st.walkPhase=0;
      }
    });
    st.airCabin=plan;
    plan.refresh();
    if(printed)toast(sign('내 자리는 {0}입니다.').replace('{0}',printed));
  }
  function clear() {
    reservation=null;
    checkIn.reset();
    if(inside?.indicators){
      inside.indicators.pass=null;
      inside.indicators.reclaim=inside.indicators.arrival=false;
    }
    claimTag=arrivalSlot=arrivalTrip=undefined;
    leaveCabin();
    cancelPilot();
    if(passenger)passenger.hallEye=false;
    inside=ticket=passenger=run=cabinRow=undefined;
    checking=0;screened=arrival=leavingHall=false;
  }
  function walk(p,oldX,oldZ,st,toast,dt) {
    if(inside && (passenger!==st || ticket!==st.tpFrom || !st.hallEye))clear();
    if(!inside) {
      if(!st.onGround || st.bike || Math.abs(p.y-field.y)>.65)return;
      for(const stand of stands) {
        const {t}=stand, [d,k]=local(t,oldX,oldZ);
        // The outdoor collider can slide a walker around either glass edge
        // after they pass the front of the door. Cover the full vestibule
        // but only take over inside the walkable opening behind the glass.
        if(stand.hub || stand.wrecked || k<17.8 || k>25 ||
           (k<19.8 ? Math.abs(d-t.door)>=2.2 : Math.abs(d-t.door)>2.65))continue;
        inside=stand; passenger=st; ticket=st.tpFrom;
        break;
      }
      if(!inside)return;
    }
    const {t}=inside, hold=globalThis.__game?.npc?.room?.ease(p.x-oldX,p.z-oldZ) ?? 1; // held by somebody: npc/room-help.js
    if(hold<1){p.x=oldX+(p.x-oldX)*hold;p.z=oldZ+(p.z-oldZ)*hold;}
    // Project both ends of the step without allocating coordinate pairs
    // during each frame in the hall, jet bridge and parked cabin.
    const ox=oldX-t.x,oz=oldZ-t.z,px=p.x-t.x,pz=p.z-t.z;
    const d=ox*t.u+oz*t.v,k=oz*t.u-ox*t.v;
    const nx=px*t.u+pz*t.v,nz=pz*t.u-px*t.v;
    if(Math.abs(d-t.door)>17 || k<elbow-cabinLength || k>26) {clear();return;}
    if(!arrival && run && time.now()>=run.at*1000) {
      // This frame's requested step has not passed collision yet. Freeze
      // the last accepted position before deciding who made the flight.
      p.x=oldX;p.z=oldZ;
      if(cabin(st)) {
        const stand=inside, booking=run;
        const manual=pilot?.ready && pilot.crew===st.airCrew && pilot;
        if(manual){
          manual.crew?.depart();
          pilot=null;
        }
        const seats=st.airCabin;
        // Whoever is still standing takes the seat printed on the boarding pass.
        const label=!manual&&!seats?.mine&&seatLabel(t,st);
        const spot=!manual&&{x:d-stand.d,z:elbow-k};
        const assigned=!manual&&seats?.depart(spot,label);
        if(assigned&&assigned.label!==label)
          toast(sign('기존 좌석이 사용 중이라 {0}석으로 변경했습니다.').replace('{0}',assigned.label));
        const bagTag=checkIn.tag;
        st.airCabin=null;
        clear();
        stand.taken=booking.slot;
        detach(stand,true);
        stand.sleeve.visible=true;
        stand.extend(1);
        if(manual){
          seats?.depart();
          manual.start(booking,stand,seats);
          // A self-flown aircraft skips the passenger baggage belt.
          if(bagTag)toast(bagReceipt(bagTag),true);
        }
        else {
          st.airRide=passengerTrip(st,field,t,booking,toast,time,spot,seats,bagTag);
          st.hallEye=true;
          toast(sign('탑승교를 분리합니다. 곧 출발합니다.'));
        }
        return p.y;
      }
      // Nobody is left standing on a moving bridge after a missed flight.
      cancelPilot();run=cabinRow=undefined;
      if(t.hub){[p.x,p.z]=point(t,0,-16.4);left={t,missed:true};clear();st.hallEye=true;return field.y+t.deck;}
      [p.x,p.z]=point(t,t.door,-11);
      checkIn.missed(toast);
      return field.y+sill;
    }
    if(st.airCabin?.mine){
      p.x=oldX;p.z=oldZ;st.vy=0;st.walkPhase=0;
      if(Math.hypot(nx-d,nz-k)>.001)st.airCabin.release();
      st.airCabin.offer(0,elbow-k);
      return field.y+sill;
    }
    // The bridge latch only needs a fresh departure while approaching
    // the gate. An occupied cabin already owns its departure.
    const service=screened&&!arrival&&!run&&Math.min(k,nz)<-13.6?standSchedule(field,inside,time.now()):null;
    const open=ready()&&!inside.away&&(arrival||!!run||service?.open);
    if(!screened && k<=scanLine+.22 && k>=scanLine-.01 && Math.abs(d-t.door)<scannerHalf) {
      checking+=dt;
      if(checking>=scanSeconds) {
        leavingHall=false;
        screened=true;
        toast(sign('보안검색 통과. 01번 탑승구로 이동하세요.'));
      }
    } else if(!screened)checking=0;
    else checking=Math.min(beltSeconds,checking+dt);
    // The centre lane from security to the gate and the straight bridge
    // are convex. Keep both ends of each step in the same clear stretch
    // so a long frame cannot skip a barrier, a cue or a cabin transition.
    if(screened&&!pilot&&!st.airCabin){
      const centre=!run&&!arrival&&!t.hub&&!leavingHall&&!claimTag&&
        k<=scanLine&&nz<=scanLine&&k> -13.6&&nz> -13.6;
      // Use the full stair width only above the first scanner narrowing.
      const half=centre&&k<landingEnd&&nz<landingEnd?stairHalf-1e-6:gateHalf-1e-6;
      if(Math.abs(d-t.door)<half&&Math.abs(nx-t.door)<half&&
         (centre || open&&(arrival||run)&&!leavingHall&&k<bridgeStart&&nz<bridgeStart&&k>elbow+4&&nz>elbow+4)){
        st.vy=0;
        return field.y+floorAt(nz,nx-t.door,t.hub);
      }
    }
    // Substeps prevent sprinting through a railing or the bend at low fps.
    // Stationary and normal walking frames need only one collision step.
    const travelX=nx-d, travelZ=nz-k;
    // On the unobstructed centre line, a single collision step also
    // handles long frames. Still process gate, bag and exit events below.
    const straight=screened&&!t.hub&&k>elbow+4&&nz>elbow+4&&
      (open||Math.min(k,nz)>-13.6)&&Math.abs(d-t.door)<gateHalf-1e-6&&Math.abs(nx-t.door)<gateHalf-1e-6;
    const steps=straight||travelX*travelX+travelZ*travelZ<.15*.15?1:Math.ceil(Math.hypot(travelX,travelZ)/.15);
    const dx=travelX/steps,dz=travelZ/steps;
    let x=d-t.door,z=k;
    // Roundoff from projecting back out of world coordinates can put a
    // wall-following player a few picometres beyond the inset.
    if(Math.abs(x)<=1.050001)x=clamp(x,-1.049999,1.049999);
    for(let i=0;i<steps;i++) {
      // A wall guides a running player toward the narrow door rather
      // than snagging them on the frame when they round the bend.
      if(x+dx<-1 && dx<0 && x>=jetX+1 && Math.abs(z-elbow)<1.04)
        z+=clamp(elbow-z,dx*.5,-dx*.5);
      // At the forward stop the aisle extends slightly beyond the door.
      // Guide both arrivals and passengers turning back before pushback.
      if(dx>0 && x<jetX+1 && Math.abs(z-elbow)<.5)
        z+=clamp(elbow-z,-dx*.5,dx*.5);
      if(dz<0 && z<=elbow && Math.abs(x-jetX)<.48)
        x+=clamp(jetX-x,dz,-dz);
      if(dz>0 && z<elbow+1.5 && Math.abs(x)<1.06)
        x+=clamp(-x,-dz,dz);
      const a=x+dx,b=z+dz;
      if(a!==x && allowed(a,z,open))x=a;
      if(!screened&&b<scanLine)continue;
      if(allowed(x,b,open))z=b;
      // Two short lips narrow the straight path to the jet bridge.
      // Slide only a blocked forward step, never an explicit sideways input.
      else if(dz<0 && !t.hub && !arrival && Math.abs(dx)<1e-7){
        const w=Math.abs(x);
        if(z>=13.28 && b<13.28 && w<1.18)
          x-=Math.sign(x)*Math.min(-dz,w-scannerHalf+.001);
        else if(z>=-13.7 && b<=-13.7 && w<scannerHalf)
          x-=Math.sign(x)*Math.min(-dz,w-gateHalf+.001);
      }
      // Passing an exit row toward the nose, slide off the corner of
      // the narrower seat row only when a straight step was blocked.
      else if(dz>0 && z<elbow-.5 && Math.abs(dx)<1e-7 && Math.abs(x-jetX)<.47)
        x+=clamp(jetX-x,-dz,dz);
      // Arrivals and passengers returning to check-in share two narrowings.
      // Slide a blocked forward step inward, leaving steering untouched.
      else if(screened && !t.hub && dz>0 && z>6 && z<8.45 && Math.abs(dx)<1e-7 && Math.abs(x)<stairHalf)
        x+=clamp(-x,-dz,dz);
    }
    // The gate releases the stand as soon as the passenger reaches the
    // lounge. Keep directions separate from that boarding state. A long
    // step can cross both the gate and the street doors in one frame.
    if(arrival && !t.hub && z>gateRelease){
      leavingHall=true;
      if(z< -6)toast(sign('중앙 계단을 내려가 정문으로 곧장 나가세요.'));
    }
    if(leavingHall && z>=19.8-projectionError){
      leavingHall=false;
      showArrivalGuide(field.code,toast);
    }
    // The gate was released in the lounge. Keep the tag until the
    // passenger crosses the landside end of the belt, even in a long step.
    if(claimTag && z>=claimLine-projectionError){
      const tag=claimTag;
      claimTag=undefined;
      toast(bagReceipt(tag),true);
    }
    if(z>24.95||z>19.8&&Math.abs(x)>2.65) {clear();st.hallEye=false;return;}
    const along=t.door+x;
    p.x=t.x+along*t.u-z*t.v;
    p.z=t.z+along*t.v+z*t.u;
    // Back at the wall of a big terminal: hub-walk.js takes the next step.
    if(t.hub && z>-18.4){left={t,arrived:arrival,slot:arrivalSlot,trip:arrivalTrip};clear();st.hallEye=true;return field.y+t.deck;}
    // Allow a short step back within the lane, but not a detour into the
    // public hall beside the scanner. A new scan never costs a second ticket.
    if(screened && z>scanLine && (z>scanLine+.8 || Math.abs(x)>=scannerHalf)){
      screened=false;checking=0;
    }
    if(!t.hub&&!screened&&!arrival)checkIn.scan(x,z,dt,current,t,toast,st.airCrew?.id);
    // A long diagonal step may already have rounded the bend. Only the
    // lounge windows beside the barrier can be outside the lane before
    // the straight bridge, so keep those visitors on the public side.
    if(!arrival && !run && open && z<gateEntry && (Math.abs(x)<gateHalf || z<bridgeStart)){
      if(!t.hub && !checkIn.validate(service,toast)){
        [p.x,p.z]=point(t,t.door,-11);
        st.vy=0;
        return field.y+sill;
      }
      // The stand ticks its clock in place. Only take a private snapshot
      // when the passenger crosses the barrier, even after a long wait.
      run={...service};
    }
    // A passenger can back through the gate and turn around before the
    // straight bridge. Retire the arrival only once they enter that span.
    if(leavingHall && run && z<bridgeStart-projectionError){
      leavingHall=false;
      claimTag=undefined;
    }
    if(pilot && !cabin(st))cancelPilot();
    if(z>gateRelease){
      run=cabinRow=undefined;
      arrival=false;
    }
    if(k>=23 && z<23)st.camPitch=.02;
    if(arrival && k<elbow-.5 && z>=elbow-.5 && x<jetX+1)
      toast(sign('앞쪽 출입문에서 탑승교로 나가세요.'));
    if(!arrival && k>elbow+4 && z<=elbow+4)toast(sign('← 왼쪽 기내 입구'));
    if(!open && Math.abs(x)<1.05 && k>-16.7 && z<=-16.7)toast(sign('탑승 준비 중'));
    st.hallEye=true;
    if(run&&!arrival&&Math.abs(x-jetX)<=doorReach&&z<=elbow+.5){
      if(!st.airCabin){
        toast(sign('탑승 완료. 기다리면 자동으로 출발합니다.'));
        enterCabin(st,t,toast);
      }
      st.airCabin.offer(x-jetX,elbow-z);
    }else leaveCabin();
    st.vy=0;
    return field.y+floorAt(z,x,t.hub);
  }
  function cabin(st) {
    if(arrival || !run || !inside || !ready() || inside.away || passenger!==st || ticket!==st.tpFrom ||
       !st.hallEye || st.mode!=='walk')return;
    const [d,k]=local(inside.t,st.pos.x,st.pos.z);
    if(Math.abs(d-inside.d)<=(st.airCabin?.mine?1.5:doorReach) && k<=elbow+.5 && k>=elbow-cabinLength &&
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
  // The room key stays fixed for a terminal. Only its owner changes
  // during the walk from the check-in desk to the cockpit.
  let crewTerminal,crewKey;
  function crewSlot() {
    if(crewTerminal!==inside.t){
      crewTerminal=inside.t;
      crewKey=terminalSlot(field,crewTerminal);
    }
    return crewKey;
  }
  function occupied() {
    return !pilot && !!inside && !!passenger.airCrew?.owner(crewSlot());
  }
  function use(st,fleet,toast,setMode,force) {
    if(flight && st.mode==='drive')return true;
    if(run?.dest.abroad && !force && cabin(st)){toast(sign('국제선은 승객으로만 탈 수 있습니다.'));return true;}
    if(st.mode!=='walk')return false;
    if(!inside) {
      // A pilot can return to their own aircraft after landing.
      if(!force && st.car.pos.distanceTo(st.pos)<=9)return false;
      return block(st,fleet.currentId,toast);
    }
    if(force || !cabin(st)) {toast(gateHint());return true;}
    // A delayed input can run before the first walk after departure.
    if(time.now()>=run.at*1000)return true;
    if(pilot){
      cancelPilot();
      toast(sign('승객으로 탑승합니다.'));
      return true;
    }
    if(occupied()){
      toast(sign('조종사가 있습니다. 기내에서 기다리면 함께 출발합니다.'));
      return true;
    }
    const crew=st.airCrew;
    // Keep the passenger seat until the cockpit is actually awarded.
    if(!crew)st.airCabin?.release();
    pilot={crew,ready:!crew,start(booking,stand,seats){
      const car=st.car,t=stand.t;
      const [x,z]=point(t,stand.d,jetZ);
      car.pos.set(x,field.y,z);car.yaw=t.ry+Math.PI;
      fleet.selectVehicle('airliner',true);
      flight={stand,time:0,lastTime:0,toast,route:itinerary(field,t,booking.dest)};
      st.flightPlan={from:field,to:booking.dest,phase:'fly'};
      st.camYaw=car.yaw;st.camPitch=.28;
      st.pos.copy(car.pos);
      setMode('drive');
      if(crew)st.airPilot={run:booking,seats,net:{room:flightRoom(field,t,booking)},ticket:st.tpFrom,gear:2};
    }};
    // The flight this player has taken on (public/jobs/pilot.js).
    st.flightPlan={from:field,to:run.dest,phase:'seat'};
    if(!crew)toast(sign('활주로에서 직접 조종합니다.'));
    else {
      const requested=pilot;
      crew.reserve(crewSlot(),ok=>{
        if(requested!==pilot)return;
        if(!ok || time.now()>=run.at*1000 || crew!==st.airCrew){
          cancelPilot();
          toast(sign('조종석을 예약할 수 없어 승객으로 탑승합니다.'));
          return;
        }
        st.airCabin?.release();
        pilot.ready=true;
        toast(sign('조종석을 예약했습니다. 출발까지 기내에서 기다리세요.'));
      });
    }
    return true;
  }
  function pushback(st,dt) {
    if(!flight)return false;
    const {stand,toast,route}=flight, car=st.car;
    if(st.mode!=='drive'||car.id!=='airliner') {
      flight=null;
      return false;
    }
    if(st.airPilot) {
      // Follow the passenger clock during pushback. After a backwards
      // correction, count only new ticks until the schedule catches up.
      const scheduled=time.now()/1000-st.airPilot.run.at;
      flight.time=scheduled<flight.time
        ? flight.time+Math.max(0,Math.min(dt,scheduled-flight.lastTime))
        : scheduled;
      flight.lastTime=scheduled;
    } else flight.time+=dt;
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
    // During the last 45 seconds only the bridge extension changes on
    // most frames. Reuse the stand lookup, never a previous reservation.
    reservation=null;
    if(!ready())return false;
    if(approach?.t!==t){
      approach=stands.find(s=>s.t===t||t.hub&&s.hub?.t===t.hub);
      if(!approach)return false;
      if(approach.t!==t)approach.move(t);
    }
    reservation=approach;
    secondsToDock=remaining;
    return true;
  }
  function arrive(t,st,toast,slot,trip=st.airTrip) {
    const stand=reservation;
    clear();
    // Keep the incoming flight through the bridge walk. The stand itself
    // is already following the next departure, not the arriving aircraft.
    arrivalSlot=slot;
    if(t.hub)arrivalTrip=trip;
    inside=stand;
    detach(inside,false);
    inside.extend(1);
    passenger=st;ticket=st.tpFrom;
    screened=arrival=st.hallEye=st.onGround=true;
    checking=beltSeconds;
    // Loading the stand can outlast a local ticket. Only consume the pass
    // the arriving flight still owns, as on a fallback at the public door.
    const regional=!t.hub&&trip===st.airTrip;
    const label=regional&&trip?.seat;
    const row=label&&seatByLabel(label);
    [st.pos.x,st.pos.z]=point(t,inside.d,elbow-(row?.z||0));
    st.pos.y=field.y+sill;
    st.camPitch=row ? .08 : .02;
    st.camYaw=row?t.ry+Math.PI:t.ry-Math.PI/2;
    if(row){st.yaw=t.ry;st.walkPhase=0;st.vy=0;}
    // Hub belts use the original ticket. A regional walk retains just
    // the claim number, or true for older tickets without a number.
    if(regional&&trip?.bag==='sent')claimTag=trip.tag||true;
    if(regional){
      st.airRecord={
        flightKey:trip?.flightKey??null,
        seat:trip?.seat??row?.label??null,
        companion:trip?.companion??null,
        companionPolicy:trip?.companionPolicy??null,
        arrived:true
      };
      st.airTrip=null;
    }
    if(row){
      toast(sign(claimTag?'통로를 따라 앞으로 이동하세요. 부친 가방은 1층 중앙 벨트에서 찾으세요.':'도착했습니다. 통로를 따라 기내 앞쪽으로 이동하세요.'));
      return;
    }
    toast(sign(claimTag?'탑승교를 건너 1층 중앙 벨트에서 부친 가방을 찾으세요.':'도착했습니다. 탑승교를 건너 출구로 이동하세요.'));
  }
  function update(p) {
    if(inside && (passenger.mode!=='walk'||ticket!==passenger.tpFrom||!passenger.hallEye))clear();
    const now=time.now(), loaded=ready();
    for(let i=0;i<stands.length;i++) {
      const s=stands[i];
      s.wrecked; // paints a burnt jet
      const active=s===inside, booking=standSchedule(field,s,now);
      const incoming=reservation===s;
      const exit=arrival&&active, moving=flight?.stand===s;
      const boarded=active&&!!run;
      const elapsed=booking.elapsed;
      const away=incoming || moving || (!exit && !boarded && elapsed>=departure);
      if(loaded && !!s.away!==away)detach(s,away);
      if(loaded&&!moving) {
        const f=incoming?1-clamp(secondsToDock/1.6,0,1):
          exit||boarded?1:away?1-clamp((elapsed-departure)/1.6,0,1):clamp((elapsed-2)/4,0,1);
        s.extend(.26+f*.74);
        if(away&&!incoming&&s.taken!==booking.slot)s.idle?.(elapsed-departure);
      }
      if(!s.status)continue;
      // A stand reads its instruments synchronously. Keep its own scratch
      // row so adjacent gates never share a passenger or scanner state.
      const panel=s.indicators??={};
      panel.inCabin=active&&!away&&!!(boarded||exit);
      panel.screened=active&&screened;
      panel.checking=active?checking:0;
      panel.pass=active&&!s.hub&&!exit&&!incoming?checkIn.pass:null;
      panel.open=loaded&&!away&&(exit||boarded||booking.open);
      panel.boarded=boarded;
      panel.exit=exit;
      panel.arrival=active&&!s.hub&&(arrival||leavingHall&&!boarded&&!checkIn.pass);
      panel.reclaim=panel.arrival&&!!claimTag;
      panel.manual=active&&!!pilot?.ready;
      panel.occupied=active&&occupied();
      panel.incoming=incoming;
      // A late timetable download can replace a regional flight mid-boarding.
      // Keep its ticket intact and tick a separate monitor row until exit.
      // The replacement's onward flights don't belong to this ticket.
      if(boarded&&!s.hub&&(run.slot!==booking.slot||run.number!==booking.number||
         run.dest!==booking.dest||run.time!==booking.time)){
        const row=cabinRow??={...run,real:false};
        row.elapsed=now/1000-run.start;
        row.left=Math.ceil(run.at-now/1000);
        row.open=booking.slot===run.slot&&booking.open;
        row.next=booking.next;
        s.status(row,panel);
      }else s.status(booking,panel);
    }
    reservation=null;
  }
  /** A traveller whose pass is right steps from a big terminal onto the bridge (hub-walk.js). */
  function board(stand,st){
    clear();
    inside=stand;passenger=st;ticket=st.tpFrom;screened=true;checking=beltSeconds;
    run=current(stand.t);
    st.hallEye=true;
  }
  return {walk,block,use,board,ready,get stand(){return inside;},get left(){return left;},set left(v){left=v;},pushback,update,cabin,clear,reserve,arrive,
    // Jets standing at the gates, for the hum of their power units.
    get parked(){return ready()?stands.filter(s=>!s.away).map(s=>point(s.t,s.d,jetZ)):[];},
    get visitors(){
      // Entering the bridge does not remove the staff behind the player.
      if(!inside || inside.hub || cabin(passenger))return;
      return inside.people??=occupants(field,inside.t);
    },
    // Who comes in for somebody on the floor or for the player (npc/room-help.js): the hall of a smaller terminal, not the bridge or the cabin.
    indoor(){
      const at=inside, who=passenger;
      if(!at || at.hub || cabin(who))return null;
      const {t}=at, [,k]=local(t,who.pos.x,who.pos.z), [x,z]=point(t,t.door,0);
      if(k<-17.9 || k>19)return null;
      const look=()=>{const a=-Math.sin(who.camYaw),b=-Math.cos(who.camYaw);return [a*t.u+b*t.v,b*t.u-a*t.v];};
      return {kind:'terminal',where:{type:'airport',code:field.code},scene:globalThis.__game?.scene,at:{x,y:field.y,z,yaw:Math.atan2(-t.v,t.u)},
        call:(([x,z])=>({x,y:field.y,z}))(point(t,t.door,24)),
        hit:(x,z)=>z<-17.9 || !allowed(x,z,false),level:(x,z,y)=>{const h=floorAt(z,x);return Math.abs(h-y)<.6?h:null;},
        me:()=>({y:who.pos.y-field.y,look:look()}),
        out(){
          if(inside!==at)return;
          const [x,z]=point(t,t.door,27);clear();
          who.pos.set(x,field.y,z);who.vy=0;
        }};
    },
    get inside(){return !!inside;},get occupied(){return occupied();},get manual(){return !!pilot;},
    get screened(){return screened;},get booking(){return run;}};
}
