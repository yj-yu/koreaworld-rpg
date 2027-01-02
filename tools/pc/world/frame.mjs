import { installParked } from './parked.mjs';

// Deliberately self-contained. This runs only inside the local PC game.
// The original gameplay loop owns motion, activities, weather and time.
// Return only rendering inputs, never a copy of the game singleton or saves.
export function worldFrame(g = globalThis.__game) {
  if (!g || !g.worldFrames) return null;
  const { st, camera } = g;
  if (!['walk', 'drive', 'fly'].includes(st.mode)) return null;
  const pos = st.mode === 'drive' ? st.car.pos : st.pos;
  const finite = (...v) => v.every(Number.isFinite);
  if (!finite(pos.x, pos.y, pos.z)) return null;
  const tile = [Math.floor(pos.x/1000), Math.floor(pos.z/1000)];
  const ox = tile[0]*1000, oz = tile[1]*1000;
  const point = (x, y, z) => [x-ox, y, z-oz];
  const origin = g.manifest.origin;
  const optional = v => Number.isFinite(v) ? v : null;
  const symbol = v => typeof v === 'string' && /^[a-z0-9_-]{1,40}$/i.test(v) ? v : null;
  // IDs persist only during this session. Keep vehicles and pedestrians
  // stable when arrays reorder without serialising a name or account ID.
  const state = globalThis.__koopLocalActors ??= { ids: new WeakMap(), next: 1 };
  const actors = [], gait = [], faces = [], walks = [], vehicleTints = [], seen = new Set();
  function actor(ref, type, model, x, y, z, yaw, speed, scale = 1, pitch=0,roll=0,spin=0,steer=0,signal=0) {
    // A citizen can belong to both live collections during a handoff.
    // Identity, never appearance or coordinates, determines this overlap.
    if (!finite(x,y,z,yaw) || seen.has(ref)) return;
    seen.add(ref);
    if (!state.ids.has(ref)) state.ids.set(ref, state.next++);
    actors.push([state.ids.get(ref),type,symbol(model),...point(x,y,z),yaw,optional(speed),optional(scale),
      pitch,roll,spin,steer,signal]);
    return actors.length;
  }
  const inside=!!(g.home?.active || g.interact?.inside);
  const sceneSample=!inside && globalThis.__koopScenes?.sample(ox,oz);
  const secondary=sceneSample?.labels?null:sceneSample;
  let match;
  if (globalThis.__koopMatch) {
    try {
      if (!inside && (!secondary || secondary.hall)) match=globalThis.__koopMatch(ox,oz,!!secondary?.hall);
    } catch { delete globalThis.__koopMatch; console.warn('경기 동작 생략 / Skipping stadium poses'); }
    // When inside a building, sample() never advances the street serial.
    // Force a fresh asset reference on re-entry, even with the same mesh.
    if (!match) globalThis.__koopScenes?.endMatch?.();
  }
  const isolated=secondary && !(secondary.flags&1);
  function vehicle(a,parked=false) {
    const m = a.motion;
    // Read the actual instance transform. Vehicle placement includes the
    // road plane, turning lean and impacts. Matrices use the game's YXZ order.
    const matrix = a.im?.instanceMatrix?.array, j = a.slot*16;
    let pitch = optional(m[12]) ?? optional(m[10]) ?? 0, yaw = m[9], roll = optional(a.br) ?? 0;
    let y = m[5];
    if (parked || (matrix && matrix.length >= j+16 && Math.abs(matrix[j+12]-m[4]) < .1 &&
        Math.abs(matrix[j+14]-m[6]) < .1 && Math.abs(matrix[j+13]-y) < 5 &&
        Math.abs(Math.hypot(matrix[j+8],matrix[j+9],matrix[j+10])-1) < .001)) {
      pitch = Math.asin(Math.max(-1,Math.min(1,-matrix[j+9])));
      const vertical = Math.abs(matrix[j+9]) > .9999999;
      yaw = vertical ? Math.atan2(-matrix[j+2],matrix[j]) : Math.atan2(matrix[j+8],matrix[j+10]);
      roll = vertical ? 0 : Math.atan2(matrix[j+1],matrix[j+5]);
      y = matrix[j+13];
    }
    const signal = Math.floor(a.im?.sigA?.[a.slot] ?? 0);
    const k=actor(a,'traffic',a.kind,parked?matrix[j+12]:m[4],y,parked?matrix[j+14]:m[6],yaw,m[1],1,pitch,roll,
      (optional(a.wp) ?? 0)*Math.PI*2,optional(a.sa) ?? 0,signal & 31);
    // Read the simulation slot, never the compacted draw order. A parking
    // bay can change livery without changing its location or vehicle type.
    const paint=a.im?.instanceColor?.array, c=a.slot*3;
    if (k && !inside && paint && Number.isInteger(a.slot) && c>=0 && c+2<paint.length) {
      const r=paint[c],g=paint[c+1],b=paint[c+2];
      if ((r!==1 || g!==1 || b!==1) && finite(r,g,b))
        vehicleTints.push([k-1,actors[k-1][0],r,g,b]);
    }
  }
  if (!isolated) {
    for (const a of g.traffic?.agents ?? []) if (a?.active && a.motion) vehicle(a);
    if (g.traffic?.parked?.length) {
      // Local physics runs here. The private browser bridge installs the
      // same reader before evaluating worldFrame without its module scope.
      if (!globalThis.__koopParked && typeof installParked==='function') installParked();
      globalThis.__koopParked?.(g.traffic.parked,vehicle);
    }
  }
  const body=g.residentBody, person=body?.person ?? g.npc?.life?.n;
  if (inside || secondary) globalThis.__koopActivities?.clear?.();
  const fittings=body?.street??g.streetFittings;
  fittings?.begin();
  const street=st.mode==='walk' && !inside ? fittings : null,candidates=[];
  const viewer=st.mode==='walk' && !inside && !secondary ? pos : null;
  const social=globalThis.__koopConversations?.(viewer,person?.uuid,g.worldFrames,g.npc?.scenes,g.weather?.mode,g.npc?.simTime,street?.screen);
  const people=isolated?[]:[g.npc?.active,g.npc?.crowd];
  const guests=secondary && globalThis.__koopScenes.guests;
  if (guests) people.push(guests);
  if (!inside && !isolated && g.streetCrowd?.length) people.push(g.streetCrowd);
  const atDoors=guests?.length && globalThis.__koopDetail?.budget?.level>=2 ? new Map() : null;
  for (const group of people) for (const a of group?.[Symbol.iterator] ? group : []) {
    if (!a || a.ab || (person?.uuid && a.npc?.uuid===person.uuid)) continue;
    // Keep the ordinary 48-row model key as the fallback. The optional
    // layer reads the same phase and transition, never a citizen record.
    const passenger=group===guests;
    const mode = a.gaitMode ?? 0, phase = (passenger?a.phase:mode>0?a.p:a.idlePhase) || 0;
    const row = (mode === 2 ? 32 : mode === 1 ? 0 : 16-mode*4) +
      Math.floor((phase - Math.floor(phase))*(mode > 0 ? 16 : 4));
    const arch = /^kr-[a-z-]+$/.test(a.arch) ? a.arch : 'kr-office-m';
    // Passengers and hopping spectators use the rendered height. Keep the
    // collision foot and the original route in the simulation untouched.
    const y=passenger || (a.buskLift>0 && Number.isFinite(a._gy)) ? a._gy : a.y;
    const k=actor(a, 'citizen', arch + '_' + row, a.x, y, a.z, a.yaw, a.spd, a.hs);
    // The ambient renderer supplies only the palette and the turn of the
    // head. Anonymous walkers have no social identity or resident actions.
    const ambient=group===g.streetCrowd;
    if (ambient && !a.lk) continue;
    if (k && row>=0 && row<48 && Number.isFinite(phase)) {
      if (!ambient || street?.ambient) street?.consider(a,k-1,camera.position,candidates,y);
      const p=(phase-Math.floor(phase))*(mode>0?16:4);
      gait.push([k-1,p-Math.floor(p),optional(a.fadeMode),optional(a.fadePhase),optional(a.fadeWeight)]);
      const step=mode===1 && !passenger && !inside && g.streetWalk?.(a,ambient);
      if (step) walks.push([k-1,step.id,step.old??0,step.weight]);
      // Decode the actual instanced attributes. Use the original, smooth
      // head angle before quantisation. The pose is local to this frame.
      const [stance,mood,time,weather]=ambient?[]:g.npc.visualPose?.(a)??[];
      const q=Number.isFinite(stance)?(stance-Math.round(stance))/.38:0;
      const f=Number.isFinite(mood)?mood-Math.round(mood):0;
      const smile=f<.19?f/.19:-(f-.19)/.19;
      const bounded=(v,min,max)=>Math.max(min,Math.min(max,optional(v)??0));
      const [skin,hair,legs]=Array.isArray(a.lk)||ArrayBuffer.isView(a.lk)?a.lk:[];
      const dressed=[skin,hair,legs,a.c].every(c=>Number.isInteger(c)&&Math.abs(c)<=0xffffff) && a.c>=0;
      const seconds=bounded(time??g.worldFrames/60%10000,0,10000);
      const head=bounded(a.hdY,-1.2,1.2),pose=bounded(q,0,1),mouth=bounded(smile,-1,1);
      const reaction=!ambient?globalThis.__koopDetail?.react?.(a,seconds,head,pose,mouth,viewer,person?.uuid):null;
      faces.push([k-1,reaction?.[0]??head,reaction?.[1]??pose,reaction?.[2]??mouth,
        seconds,bounded(a.wf??1,.5,1.5),
        dressed?skin:0,dressed?hair:0,dressed?a.c:0,dressed?legs:0,weather??0]);
      if (passenger && !reaction) atDoors?.set(a,faces.at(-1));
      if (!ambient) social?.observe(a,faces.at(-1));
    }
  }
  if (atDoors) globalThis.__koopScenes.passDoors?.(atDoors);
  // Delay fitting a bag or standing phone until the gesture budget is known.
  // The callback receives the original actor, with no second lookup.
  const fitGrip=street?.bags || street?.screen ? (a,i)=>street.consider(a,i,camera.position,candidates,actors[i][4],true) : undefined;
  const gestures=social?.finish(seen,point,fitGrip);
  const sun = g.env?.sun, moon = sun?.moon, weather = g.weather;
  // A night preset keeps the astronomical sun under the moon record.
  // The clock can advance even when the sky direction is below its redraw threshold.
  const clockHour = optional(g.clockH?.()) ?? optional(sun?.h);
  // The night preset supplies the actual game date. Between moon redraws
  // keep the same night and follow the game clock across KST midnight.
  let skyTime=optional(moon?.at);
  if (skyTime!==null && clockHour!==null) {
    const day=86400000,elapsed=clockHour*3600000-(skyTime+9*3600000)%day;
    skyTime=Math.round(skyTime+elapsed-Math.round(elapsed/day)*day);
  }
  const wind = weather?.getWindVector?.(pos.x,pos.y,pos.z,{});
  const river=!inside && !secondary ? g.hanRiver?.group?.getObjectByName?.('han-water')?.material?.uniforms : null;
  // Falling rain and snow as public/app-ext/precip.js draws them. Its uniforms hold the rate and how far the shower has faded in.
  // The wind is the one the browser moves its drops with, so read it at the same height.
  let atmosphere;
  if (weather?.root) {
    const falling=weather.mode==='snow' || weather.mode==='rain' ? weather.mode : null;
    const drops=falling && weather.root.visible!==false &&
      weather.root.children?.find(m=>m.visible && m.name==='precip-'+falling);
    const u=drops?.material.uniforms, field=drops ? weather.getWindVector?.(pos.x,pos.y+15,pos.z,{}) : null;
    atmosphere={
      // the share of drops at full quality: a phone or a slow browser draws half of them, the PC version need not
      density:drops ? Math.min(1,Math.max(0,(u.uDense.value-.35)/.65)) : 0,
      opacity:drops ? .85*Math.min(1,u.uAmt.value) : 0, // .85 by eye, as before the browser's rain moved to the graphics card
      north:-field?.z||0, east:field?.x||0,
      film:weather.groundWet, falling:weather.snow, frost:weather.frost, flash:weather.flash,
      dust:weather.dust, yellow:weather.dustY ? 1 : 0
    };
    // Read the rendered atmosphere after both the day cycle and the
    // weather system have adjusted it. Negative near encodes a length.
    const fog=!inside && !secondary && g.scene?.fog;
    if (fog?.isFog && fog.color) {
      const {r,g:green,b}=fog.color;
      if (finite(fog.near,fog.far,r,green,b)) atmosphere.visibility=[fog.near,fog.far,r,green,b];
    }
    if (!inside && !secondary && globalThis.__koopRainbow) {
      const rainbow=globalThis.__koopRainbow(weather.root,camera.position);
      if (rainbow) atmosphere.rainbow=rainbow;
    }
    // The winter plugin swaps in a full 8 by 8 grid after its last
    // row. Keep its centre on the same side of a tile rebase as Player.
    const grid=!inside && !secondary && st.mode!=='fly' && g.streamer?.frostGrid;
    if (grid instanceof Float32Array && grid.length===68 && grid[3]===1 &&
        Math.abs(grid[0]-pos.x)<=32 && Math.abs(grid[2]-pos.z)<=32 && Math.abs(grid[1]-pos.y)<=8)
      atmosphere.pavement={centre:point(grid[0],grid[1],grid[2]),cells:Array.from(grid.subarray(4))};
  }
  const eye = camera.position, q = camera.quaternion;
  const yaw = st.mode === 'drive' ? st.car.yaw : st.yaw;
  // The fleet reports how far its wheels have turned, whichever of the detailed,
  // standard and far models it shows. Avoid integrating speed in the renderer,
  // which would drift while stopped or dropping frames.
  let rig = null;
  if (st.mode === 'drive' && g.fleet?.root) {
    const spin = g.fleet.wheelSpin;
    if (Number.isFinite(spin)) {
      const uniforms = g.fleet.root.children.find(v => v.material?.uniforms?.brake)?.material.uniforms;
      rig = { spin, steer:optional(st.car.steer) ?? 0, brake:uniforms?.brake.value ?? 0 };
    }
  }
  const phase = (st.walkPhase || 0) / (2 * Math.PI);
  const moving = st.mode === 'walk' && ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
    .some(key => g.keys?.has(key));
  // An open stand still sees the outdoor city. Only the person under
  // the camera changes. The original site owns the C toggle and seat.
  const sit=st.seat?.doing?.sit;
  const cycle=st.airView?.inside && typeof st.airView.next==='function';
  const viewerFlags=viewer ? (Number.isFinite(sit) && sit>0 ? 4 : 0) |
    (cycle && g.getPerson?.()?.visible===false ? 2 : 0) | (cycle ? 8 : 0) : 0;
  const row = (secondary?.flags ?? viewerFlags)&4 ? 24 : moving ? (g.keys.has('ShiftLeft') || g.keys.has('ShiftRight') ? 32 : 0)
    + Math.floor(16 * (phase - Math.floor(phase))) : 16;
  const flight = st.mode === 'fly' && st.flyVel;
  let arch='kr-youth-m',scale=1;
  if (body && person?.uuid && st.mode==='walk') {
    const {pickCitizenArchetype,realHs,hashString}=body.look;
    const key=pickCitizenArchetype(person);
    if (Object.hasOwn(body.heights,key) && /^kr-[a-z-]+$/.test(key)) {
      arch=key;
      scale=realHs(person,hashString(person.uuid),body.heights[key]);
    }
  }
  // The shared flight step owns lean, bank and thrust. The optional row
  // carries the rest of its state, see flightBlock in layers.mjs.
  const lean = flight ? st.flight?.tilt ?? Math.min(1.3, Math.hypot(flight.x,flight.z)/30) : 0;
  const thrust = flight ? st.flight?.thrust ?? Math.min(1, Math.hypot(flight.x,flight.y,flight.z)/60) : 0;
  const F = flight && st.flight;
  const motion = F && [F.bank,F.tilt,F.thrust,F.h,F.clear,F.kneel??0,F.hit,F.touch,+F.wet,
    F.acc.x,F.acc.y,F.acc.z,F.gust.x,F.gust.y,F.gust.z,g.flightFx?.feel?.roll??0].map(v=>optional(v)??0);
  // The body as the browser has just posed it: offset from the player's
  // position, turn, then swing and spread of both arms and both legs.
  const figure = F && g.flightFx?.feel?.body, joints = figure?.userData;
  const pose = joints?.la && [figure.position.x-pos.x,figure.position.y-pos.y,figure.position.z-pos.z,
    figure.quaternion.x,figure.quaternion.y,figure.quaternion.z,figure.quaternion.w,
    ...[joints.la,joints.ra,joints.ll,joints.rl].flatMap(l=>[l.rotation.x,l.rotation.z])];
  if (!finite(eye.x,eye.y,eye.z,q.x,q.y,q.z,q.w,yaw,camera.fov)) return null;
  // Sample the already active room. No second simulation, scene walk,
  // model export or serialized DOM in the linked session.
  const visit=!inside && !secondary && !viewerFlags && st.mode==='walk' &&
    globalThis.document?.getElementById?.('royal-hall')?.hallVisit;
  let passage;
  if (visit?.id==='seokjojeon') {
    const {prompt,inside:entered,reading,button,opening,along,across,intensity}=visit;
    passage={eye:!!st.hallEye,prompt,inside:entered,reading,button,opening,along,across,intensity};
  }
  return {
    schema: 1, world: 'seoulworld-rpg', frame: g.worldFrames,
    wardrobe: body?.version?.(),
    ...(globalThis.__koopView && {viewRequest:globalThis.__koopView.request}),
    // Boolean only. No form contents or DOM metadata ever leave the game.
    controlsBlocked: !!(g.modalOpen || g.ui?.isOpen || g.map?.bigOpen ||
      globalThis.document?.activeElement?.matches('input,textarea,select,[contenteditable]') ||
      globalThis.document?.body?.classList.contains('ui-modal')),
    axes: ['east','up','south'], units: 'm', tile,
    lat: origin.lat - pos.z/origin.kz, lon: origin.lon + pos.x/origin.kx,
    player: { mode: st.mode, position: point(pos.x,pos.y,pos.z), yaw, rig,
      camYaw: st.camYaw, camPitch: st.camPitch,
      model: st.mode === 'drive' ? null : st.mode === 'fly' ? 'sky_suit' : arch + '_' + row,
      stride: moving ? phase-Math.floor(phase) : 0,
      scale,
      pitch: st.mode === 'drive' ? optional(st.car.pitch) : lean,
      thrust,
      roll: st.mode === 'drive' ? optional(st.car.roll) : flight ? optional(st.flight?.bank) ?? 0 : 0,
      inside,
      ...(st.mode==='drive' && g.fleet?.isSanitationTruck===true ? {sanitation:true} : {}),
      vehicle: st.mode === 'drive' ? symbol(st.car.id) : null },
    camera: { position: point(eye.x,eye.y,eye.z), quaternion: [q.x,q.y,q.z,q.w],
      verticalFov: camera.fov, aspect: camera.aspect },
    sky: { hour: clockHour, pinned: g.env?.pinnedTod, tod:g.env?.tod,
      ...(skyTime!==null && {utcMs:skyTime}),
      weekday: Number.isInteger(g.weekday)?g.weekday:undefined, altitude: optional(sun?.alt ?? moon?.sunAlt), azimuth: optional(sun?.az ?? moon?.sunAz),
      // Capture the actual facade uniform, including presets and partial
      // loads. Its update cadence can differ from the game clock.
      windowRates: g.streamer?.windowRates,
      ...(!inside && !secondary && {river:{
        ...(Array.isArray(g.hanWater?.pools?.filled) && {filled:g.hanWater.pools.filled}),
        wave:optional(river?.uWave?.value),speed:optional(weather?.liveData?.windSpeedMs),
        live:!!weather?.liveOn,snow:optional(weather?.snow),shade:optional(g.env?.sunShade),
      }}),
      ...(!inside && !secondary && globalThis.__koopMoon && {lunar:globalThis.__koopMoon(g.scene,moon,sun?.lat,sun?.lon)}),
      ...(!inside && !secondary && globalThis.__koopStars && {stars:globalThis.__koopStars(g.scene)}),
      ...(!inside && !secondary && globalThis.__koopTower && {tower:globalThis.__koopTower()}),
      ...(!inside && !secondary && globalThis.__koopSkyline && {skyline:globalThis.__koopSkyline()}),
      night: g.env?.tod === 'night', moonAltitude: optional(moon?.alt),
      moonAzimuth: optional(moon?.az), moonFraction: optional(moon?.frac),
      // Wind farms sample the original weather at ten metres and the
      // monotonic render clock. The local gust below drives precipitation.
      ...(!inside && !secondary && pos.x*pos.x+pos.z*pos.z>21500*21500 && {turbines:[performance.now(),
        optional(+weather?.liveData?.windSpeedMs),optional(+weather?.liveData?.windDirDeg),!!weather?.liveOn]}),
      wind: wind && finite(wind.x,wind.y,wind.z) ? [wind.x,wind.y,wind.z] : [0,0,0],
      weather: symbol(weather?.mode), wet: optional(weather?.wet), snow: optional(weather?.lying ?? weather?.snowCover),
      cloud: optional(weather?.cloudO) },
    ...(motion && {flight:motion}),...(pose && {pose}),
    actors,gait,faces,...(walks.length && {walks}),...(vehicleTints.length && {vehicleTints}),
    ...(gestures && {gestures}),...(social?.bags && {bags:social.bags}),
    ...(street && {candidates}),...(atmosphere && {atmosphere}),
    ...(secondary && {secondary}),
    ...(match && {match}),
    ...(viewerFlags && {viewerFlags}),
    ...(passage && {passage}),
    ...(!inside && !secondary && globalThis.__koopYards && {yards:globalThis.__koopYards(g,point)}),
    ...(sceneSample?.labels && {boards:sceneSample}),
    ...(!inside && !secondary && globalThis.__koopStreet && {fixtures:globalThis.__koopStreet(ox,oz)}),
    ...(!inside && !secondary && st.mode!=='fly' && globalThis.__koopShops && {shops:globalThis.__koopShops(ox,oz,pos)}),
    ...(!inside && !secondary && st.mode!=='fly' && globalThis.__koopWindbreaks &&
      {windbreaks:globalThis.__koopWindbreaks(ox,oz,pos)}),
    ...(!inside && !secondary && globalThis.__koopActivities && {activity:globalThis.__koopActivities(pos.x,pos.y,pos.z,ox,oz)}),
    ...(!inside && !secondary && globalThis.__koopTransport && {rides:globalThis.__koopTransport(pos.x,pos.y,pos.z,ox,oz)}),
  };
}
