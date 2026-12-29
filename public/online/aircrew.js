// KoreaWorld does not use the room's vehicle claims for street traffic.
// Reserve one server slot per terminal until departure. The room arbitrates
// simultaneous requests and releases a disconnected client's claim.
export function aircrew(send, peers, id) {
  let request, claims={};
  // The room answers each claim in socket order with just a vehicleId.
  // A release cannot retract a reply already on its way to this terminal.
  let cancelled;
  const owner = id => claims[id];
  function update(next) { if (next) claims=next; }
  function cancel() {
    if (!request) return;
    const {vehicleId, timer} = request;
    if (request.waiting) {
      cancelled ??= new Map();
      cancelled.set(vehicleId, (cancelled.get(vehicleId) || 0) + 1);
    }
    clearTimeout(timer);
    request = null;
    send({t:'release', vehicleId});
  }
  function reserve(vehicleId, decide) {
    cancel();
    if (!send({t:'claim',vehicleId})) return decide(false);
    const timer = setTimeout(() => { cancel(); decide(false); }, 4000);
    request = {vehicleId, decide, timer, waiting:true};
  }
  function reply(m) {
    const skipped = cancelled?.get(m.vehicleId);
    if (skipped) {
      if (skipped === 1) cancelled.delete(m.vehicleId);
      else cancelled.set(m.vehicleId, skipped - 1);
      return;
    }
    if (!request?.waiting || m.vehicleId !== request.vehicleId) return;
    request.waiting = false;
    const {timer, decide} = request;
    clearTimeout(timer);
    if (!m.ok) request = null;
    decide?.(m.ok);
  }
  // Keep the seat locked across the departure clock boundary so a slightly
  // slower peer cannot become a second pilot while pushback begins.
  function depart() {
    if (!request) return;
    request.decide=null;
    request.timer=setTimeout(cancel,4000);
  }
  function close() {
    cancelled = null;
    const pending = request;
    if (!pending) return;
    clearTimeout(pending.timer);
    request = null;
    pending.decide?.(false);
  }
  function captain(room) {
    for (const e of peers.values()) {
      if (e.flight === room && e.has && e.attitude && performance.now()-e.received<3500) return e;
    }
  }
  function passengers(room,visit) {
    for(const e of peers.values()){
      if(!e.has)continue;
      if(e.room===room)visit(e,e.tx,e.tz);
      else if(e.flight===room && e.attitude?.seat)visit(e,e.attitude.seat,-121);
    }
  }
  return {id,passengers,reserve,cancel,reply,close,captain,depart,owner,update};
}

// The room relays x/y/z/yaw plus one finite scalar in [-100,100]. Normal
// speed is inferred from position deltas. Only majet poses use the scalar
// for attitude and gear. The pilot keeps the third look slot for the avatar.
// Gear codes are 0 retracted, 1 extended in flight, 2 taxiing, 3 stopped.
// A pilot can also sit in the cabin on autopilot. The optional seat uses
// less than half a quantization step, preserving the rounded attitude.
export function flightPose(car, gear, seat=0) {
  const quantize = x => Math.max(0,Math.min(1000,Math.round((x||0)*1000)+500));
  return -(1+(gear*1001+quantize(car.pitch))*1001+quantize(car.roll)-seat/1000)/100000;
}
export function attitude(n) {
  if (!(n<0 && n>=-40.08004)) return;
  const bits=Math.round(-n*100000)-1;
  if(bits<0)return;
  const pitch=Math.floor(bits/1001);
  const seat=Math.round((bits+1+n*100000)*1000);
  return {pitch:(pitch%1001-500)/1000, roll:(bits%1001-500)/1000,
    gear:Math.floor(pitch/1001),...(seat>0&&seat<500?{seat}:{})};
}
