// Coordinates relative to the centre spot, in the same metres as the stadium.
// No frame clock, renderer, time-of-day multiplier or network dependencies.
import { HZ, breakAt, secondAt, endAt, interval, finished, attack, lost, stats } from './clock.js';
export const LIVE = 0, KICKOFF = 1, THROW = 2, CORNER = 3, SIX = 4, OFFSIDE = 5, FREE = 6, PENALTY = 7, GOAL = 8;
export const PASS = 1, SHOT = 2, CHIP = 3, TACKLE = 4;
export const teams = ['레드','블루'];
export const roles = ['GK','RB','CB','CB','LB','DM','CM','CM','RW','ST','LW'];
export const shirts = [1,2,4,5,3,6,8,10,7,9,11];
const shape = [[0,-50],[-23,-27],[-8,-31],[8,-31],[23,-27],[0,-19],[-13,-10],[13,-10],[-22,-4],[0,-1],[22,-4]];
const { hypot, max, min, abs, sign } = Math;
export const clip = (x, a, b) => max(a, min(x, b));
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
const box = (p, d) => abs(p.x) <= 20.16 && p.z * d >= 36;
function random(s) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}

// One stint per controller. Keep the counters with the simulation so a
// substitute never inherits a kick and dropped snapshots lose no actions.
export const stint = () => ({ticks:0, active:0, goals:0, passes:0, saves:0, tackles:0});
export const activity = 10*HZ;
export function match(seed = 1) {
  const players = Array.from({length:22}, (_, i) => ({
    i, team: +(i >= 11), role: i % 11, play:null, x:0, z:0, vx:0, vz:0, dx:0, dz:1, energy:1, cool:0, call:0, kick:0, volley:0, power:0
  }));
  const s = { players, tick:-1, seed, fixture:seed>>>0, manual:false, score:[0,0], added:[0,0],
    stats:[stats(),stats()], delivery:0, penaltyFlight:0, goalTick:-1, scorer:-1,
    ball:{}, owner:-1, last:-1, held:0, off:0, restart:0, wait:0 };
  kickoff(s, 0);
  return s;
}
function setPiece(s, type, team, x, z) {
  const d = attack(s, team);
  let taker = s.players[team * 11 + (type === SIX ? 0 : 9)];
  if (type !== KICKOFF && type !== SIX && type !== PENALTY) {
    for (const p of s.players) if (p.team === team && p.role && dist(p,{x,z}) < dist(taker,{x,z})) taker = p;
  }
  if (type===CORNER) s.stats[team].corners++;
  if (type===OFFSIDE) s.stats[1-team].offside++;
  if (type===PENALTY || type===FREE) s.stats[1-team].fouls++;
  s.delivery = s.penaltyFlight = 0;
  s.owner = s.last = taker.i;
  s.held = s.off = 0;
  s.restart = type;
  s.wait = (type===PENALTY ? 7 : type===KICKOFF || type===CORNER || type===FREE ? 5 : 3)*HZ;
  Object.assign(s.ball, {x, z, y:.11, vx:0, vy:0, vz:0});
  const inward = type===THROW || type===CORNER;
  const dx = inward ? -sign(x) : 0, dz = type===CORNER ? -d : type===THROW ? 0 : d;
  Object.assign(taker, {x:x-.52*dx, z:clip(z-.94*dz,-52.85,52.85), vx:0, vz:0, dx, dz, cool:0});
  for (const p of s.players) p.volley = 0;
  distanceRule(s);
}

// Keep the ball dead, while the rest of the players can still find space,
// mark an opponent or defend the goal line.
function distanceRule(s) {
  const taker = s.players[s.owner], team = taker.team, d = attack(s,team);
  const {x,z} = s.ball, type = s.restart;
  for (const p of s.players) {
    if (p === taker) continue;
    if (type===KICKOFF) p.z = Math.min(-.1,p.z*attack(s,p.team))*attack(s,p.team);
    if (type === PENALTY && !p.role && p.team !== team) {
      p.x = clip(p.x,-3.53,3.53); p.z = 52.46*d;
      continue;
    }
    else if (type === PENALTY && (box(p,d) || p.z*d > 41.5)) p.z = 35*d;
    if (p.team === team && type !== PENALTY) continue;
    if (type===SIX) {
      if (box(p,-d)) p.z = -35.8*d;
      continue;
    }
    const r = type === THROW ? 2 : 9.15;
    if (dist(p,s.ball) < r) {
      const a = Math.atan2(p.x-x, p.z-z);
      p.x = clip(x + Math.sin(a)*r,-33.8,33.8);
      p.z = clip(z + Math.cos(a)*r,-52.3,52.3);
      if (dist(p,s.ball)<r-.01) {
        if (abs(x)>25) p.x = x-sign(x)*r;
        else p.z = z-(sign(z)||d)*r;
      }
    }
  }
}
function kickoff(s, team) {
  for (const p of s.players) {
    const d = attack(s,p.team), [x,z] = shape[p.role];
    Object.assign(p, {x:x*d, z:z*d, vx:0, vz:0, dx:0, dz:d, cool:0, call:0, kick:0, volley:0, power:0});
  }
  setPiece(s,KICKOFF,team,0,0);
}

// Remember positions at the kick. Only penalise involvement on the next touch.
function beyond(s, p) {
  if ([THROW,SIX,CORNER].includes(s.restart)) return 0;
  const d = attack(s,p.team);
  let first = 0, second = 0, mask = 0;
  for (const q of s.players) if (q.team !== p.team) {
    const z = q.z*d;
    if (z >= first) { second = first; first = z; } else second = max(second,z);
  }
  for (const q of s.players) if (q !== p && q.team === p.team && q.z*d > max(second,s.ball.z*d,0)+.03) mask |= 1 << q.i;
  return mask;
}
function target(s, p, human, off) {
  const d = attack(s,p.team);
  let best = human ? -Infinity : -9, choice;
  for (const q of s.players) {
    if (q === p || q.team !== p.team || (!human && (off >> q.i & 1))) continue;
    const x = q.x-p.x, z = q.z-p.z, len = hypot(x,z);
    if (len < 2 || len > 48) continue;
    const aim = (p.dx*x+p.dz*z)/len;
    if (human && aim < .7) continue;
    let space = 10, lane = 5;
    for (const e of s.players) if (e.team !== p.team) {
      space = min(space,dist(e,q));
      const t = clip(((e.x-p.x)*x+(e.z-p.z)*z)/(len*len),.1,1);
      lane = min(lane,hypot(e.x-p.x-t*x,e.z-p.z-t*z));
    }
    const score = human ? 70*aim-len*.26 : z*d*.37+space*.8+lane*1.3-abs(len-15)*.45+
      (q.call ? 23 : 0)+random(s)*6;
    if (score > best) { best = score; choice = q; }
  }
  return choice;
}

function kick(s,p,action,human,power=.5) {
  const b = s.ball, d = attack(s,p.team), line = 52.5*d-p.z;
  s.off = beyond(s,p);
  let x = p.dx, z = p.dz, speed = 17, lift = 1;
  if (s.restart === THROW) { action = PASS; b.y = 2; }
  if (s.restart === PENALTY) action = SHOT;
  s.manual = human;
  s.delivery = action;
  s.penaltyFlight = s.restart===PENALTY ? 2*HZ : 0;
  if (action === SHOT) {
    s.stats[p.team].shots++;
    speed = human ? 18+14*power : 26;
    if (!human) {
      x = (random(s)-.5)*(5.5+abs(line)*.41) - p.x;
      z = line;
    }
    lift = human ? 1.35+4.8*power
      : clip(abs(line)*.19 + random(s)*3.8-1,1,8);
  } else {
    s.stats[p.team].passes++;
    const q = target(s,p,human,s.off);
    if (q) {
      const t = min(dist(q,p)/17,1.45);
      x = clip(q.x+q.vx*t*.76,-31,31)-b.x; z = clip(q.z+q.vz*t*.76,-49,49)-b.z;
      speed = clip(9+hypot(x,z)*.36,10,24);
    } else if (!human) { x = -p.x*.4; z = d*14; }
    if (action === CHIP || s.restart === CORNER || s.restart === SIX) {
      speed = max(speed,18); lift = q ? clip(5.1*hypot(x,z)/speed,3,10) : 8;
    } else if (s.restart === THROW) { speed = min(15,speed); lift = 3; }
    if (!human && !p.role && box(p,-d)) {
      // A striker closing down the keeper must not keep winning a series
      // of point-blank rebounds on the same central clearance.
      const press = s.players.find(q=>q.team!==p.team && dist(q,p)<7);
      if (press) {
        x = (press.x>p.x ? -1 : 1)*22-p.x;
        z = d*31;
        lift = 10;
        speed = 22;
      }
    }
    if (s.restart === THROW || s.restart === CORNER) x = -sign(b.x)*max(abs(x),abs(z)*.2);
    if (s.restart === CORNER) z = -d*max(abs(z),abs(x)*.12);
  }
  const k = speed/(hypot(x,z) || 1);
  Object.assign(b, {vx:x*k, vz:z*k, vy:lift});
  p.cool = 9; p.kick = 8; p.volley = 0;
  s.last = p.i; s.owner = -1; s.held = s.wait = s.restart = 0;
}

function saveShot(s,p) {
  s.stats[p.team].saves++;
  if (p.play?.active) p.play.saves++;
}
function take(s,p) {
  if (s.off >> p.i & 1) return setPiece(s,OFFSIDE,1-p.team,p.x,p.z);
  const last = s.players[s.last], stat = s.stats[p.team];
  if (s.delivery===SHOT && !p.role && p.team!==last.team) saveShot(s,p);
  if ((s.delivery===PASS || s.delivery===CHIP) && p!==last && p.team===last.team) {
    stat.complete++;
    if (s.manual && last.play) last.play.passes++;
  }
  s.manual = false;
  const volley = p.volley;
  s.delivery = s.penaltyFlight = s.off = s.held = 0;
  s.last = s.owner = p.i;
  if (volley) {
    s.ball.y = Math.min(1.55,s.ball.y);
    return kick(s,p,SHOT,true,p.power);
  }
  s.ball.vx = s.ball.vz = s.ball.vy = 0;
}

function loose(s) {
  const b = s.ball, speed = hypot(b.vx,b.vz);
  // Substeps keep fast shots from skipping a keeper, a post or the goal line.
  for (let i=0;i<4;i++) {
    const dt = 1/(HZ*4);
    b.x += b.vx*dt; b.z += b.vz*dt; b.vy -= 9.81*dt; b.y += b.vy*dt;
    if (b.y < .11) { b.y = .11; b.vy = b.vy < -1 ? -b.vy*.52 : 0; }
    const drag = max(0,1-dt*(b.y > .11 ? .14 : 3.7/max(speed,.1)));
    b.vx *= drag; b.vz *= drag;
    if (abs(abs(b.z)-52.5)<.16 && b.vz*b.z>0 &&
      ((abs(abs(b.x)-3.66)<.16 && b.y<2.6) || (abs(b.x)<3.66 && abs(b.y-2.44)<.16))) {
      b.vz *= -.65; b.vx *= .8;
    }
    if (boundary(s)) return;
    for (const p of s.players) {
      if ((p.cool && (p.role || s.last===p.i)) || abs(p.x-b.x)>2.4 || abs(p.z-b.z)>2.4) continue;
      const keeper = !p.role && box(p,-attack(s,p.team)), diving = keeper && p.kick;
      if (b.y > (keeper ? 2.48 : 1.55) || dist(b,p) > (diving ? 2.27 : keeper ? 1.15 : speed>20 ? .53 : .94)) continue;
      if (keeper && speed>18 && random(s)<.47) {
        if (s.delivery===SHOT && p.team!==s.players[s.last].team) saveShot(s,p);
        s.delivery = 0;
        p.cool = 10; s.last = p.i; b.vz *= random(s) < .29 ? .18 : -.28; b.vx = sign(b.x || 1)*12; b.vy = 4;
        return;
      }
      return take(s,p);
    }
  }
}
function boundary(s) {
  const b = s.ball, last = s.players[s.last].team;
  if (abs(b.x)>34.11) {
    setPiece(s,THROW,1-last,sign(b.x)*34,clip(b.z,-52.4,52.4));
  } else if (abs(b.z)>52.61) {
    const d = sign(b.z), team = +(attack(s,0)!==d);
    if (abs(b.x)<3.55 && b.y<2.33) {
      const play = s.players[s.last].play;
      if (team===last && play && (s.delivery ? s.manual : s.owner===s.last && play.active)) play.goals++;
      s.scorer = s.last; s.goalTick = s.tick;
      s.delivery = s.penaltyFlight = 0;
      s.score[team]++; s.restart = GOAL; s.owner = -1; s.wait = HZ*8;
      b.z = 53.5*d; b.y = .11; b.vx = b.vy = b.vz = 0;
    } else if (team !== last) setPiece(s,CORNER,team,sign(b.x || 1)*33.6,d*52.1);
    else setPiece(s,SIX,1-team,sign(b.x)*5.5,d*47);
  } else return false;
  return true;
}

function steer(p,x,z,speed,face) {
  const n = hypot(x,z), k = min(speed/(n || 1),HZ);
  p.vx += clip(x*k-p.vx,-.86,.86);
  p.vz += clip(z*k-p.vz,-.86,.86);
  p.x = clip(p.x+p.vx/HZ,-34,34); p.z = clip(p.z+p.vz/HZ,-52.5,52.5);
  if (face && n>.1) { p.dx = x/n; p.dz = z/n; }
  p.energy = clip(p.energy+(speed>6 && n>.1 ? -.02 : .012)/HZ,0,1);
}
function challenge(s,p,o,human) {
  if (p.cool) return;
  p.cool = HZ; p.kick = 9;
  if (!o || o.team === p.team || dist(p,o)>1.65 || (!o.role && box(o,-attack(s,o.team)))) return;
  const behind = (p.x-o.x)*o.dx+(p.z-o.z)*o.dz<-.5;
  if (random(s)<(behind ? .029 : .004)) {
    const d = attack(s,o.team);
    if (box(o,d)) setPiece(s,PENALTY,o.team,0,41.5*d);
    else setPiece(s,FREE,o.team,o.x,o.z);
  } else if (random(s)<(human ? .83 : behind ? .22 : .5)) {
    if (human && p.play) p.play.tackles++;
    o.cool = 15;
    take(s,p);
  }
}
function position(s,p,o,chase) {
  const d = attack(s,p.team), b = s.ball;
  if (p===o && !p.role) {
    // After a catch, face upfield instead of chasing the held ball back
    // across the goal line. Distribute even under immediate pressure.
    p.dx = 0; p.dz = d;
    steer(p,-p.x, d*3,1.65,false);
    return;
  }
  if (!p.role) {
    const rush = box(b,-d) && abs(b.x)<7 && b.z*d < -47;
    const line = clip(52.5+d*b.z,1,52);
    const x = rush ? b.x : clip(b.x*7/line,-3.45,3.45);
    if (!o && abs(b.vz)>15 && line<7 && !p.cool) p.kick = 9;
    const shot = !o && b.vz*d < -10 && line < 17;
    const meet = shot ? clip(b.x+b.vx*(p.z-b.z)/b.vz,-3.7,3.7) : x;
    steer(p,meet-p.x,(rush && !shot ? b.z : d*(-51+line*.11))-p.z,shot ? 7.4 : 5.6,false);
    return;
  }
  if (p === o) {
    const goal = 52.5-p.z*d;
    const wind = Math.sin(s.tick*.024+p.i*23);
    steer(p, -p.x*(goal<26 ? .84 : .36)+wind*6,d*12,4.56,true);
    return;
  }
  if (p === chase) {
    const lead = min(.68,dist(p,b)/13);
    steer(p,b.x+(o ? o.vx : b.vx)*lead-p.x,b.z+(o ? o.vz : b.vz)*lead-p.z,6.35+p.energy*.8,true);
    return;
  }
  // Stay on the run while a teammate's pass is in the air. A second
  // defender covers the channel behind the presser in the final third.
  const [u,v] = shape[p.role], up = (o || s.players[s.last]).team===p.team;
  if (!up && p.role<=4 && b.z*d < -26 && abs(p.x-b.x)<8) {
    const cover = clip(b.z*d-5,-49,-25);
    steer(p,b.x*.67+u*d*.18-p.x,cover*d-p.z,6.5,true);
    return;
  }
  const wing = u*d*(up ? .96 : .72);
  const x = clip(wing+b.x*.23,-26,26);
  const z = clip(v+14+(up ? 7 : -6)+b.z*d*.64,-47,47);
  steer(p,x-p.x,z*d-p.z,up ? 5.45 : 5.95,true);
}

// Shoulder contact. Two opponents contesting a pass must not occupy the
// same spot. Split the correction so it never drags a player off the pitch.
function separate(players) {
  for (let i=0;i<players.length;i++) {
    const a = players[i];
    for (let j=i+1;j<players.length;j++) {
      const b = players[j], x = b.x-a.x, z = b.z-a.z;
      if (abs(x)>.58 || abs(z)>.58) continue;
      const n = hypot(x,z);
      if (n>=.58) continue;
      const gap = (.58-n)*.5;
      const dx = n ? gap*x/n : gap, dz = n ? gap*z/n : 0;
      a.x = clip(a.x-dx,-34,34); a.z = clip(a.z-dz,-52.5,52.5);
      b.x = clip(b.x+dx,-34,34); b.z = clip(b.z+dz,-52.5,52.5);
    }
  }
}

function run(p,u) {
  steer(p,u.x,u.z,u.sprint ? 6+p.energy*2 : 4.7,false);
}

function regroup(s,inputs) {
  const remaining = secondAt(s)-s.tick;
  for (const p of s.players) {
    const u = inputs[p.i], d = attack(s,p.team);
    const [x,z] = shape[p.role];
    if (u) run(p,u);
    else if (remaining<22*HZ) steer(p,-x*d-p.x,-z*d-p.z,4,true);
    else steer(p,31-(p.role%3)*1.3-p.x,(-9-(p.role%4)*1.6)*d-p.z,2.6,true);
    p.energy = Math.min(1,p.energy+.005/HZ);
  }
  separate(s.players);
}

function setup(s,taker,inputs) {
  const d = attack(s,taker.team);
  for (const p of s.players) {
    if (p===taker) continue;
    const u = inputs[p.i], defending = p.team!==taker.team;
    if (u) run(p,u);
    else if (!p.role) {
      const x = s.restart===PENALTY ? 0 : clip(s.ball.x*.14,-2.6,2.6);
      steer(p,x-p.x,-50.5*attack(s,p.team)-p.z,4,false);
    } else if (s.restart===THROW && (p.role===6 || p.role===7)) {
      const ahead = p.role===6 ? -9 : 9;
      steer(p,s.ball.x*.75-p.x,clip(s.ball.z+ahead*d+(defending ? d*3 : 0),-48,48)-p.z,5.2,true);
    } else if (s.restart===CORNER && (defending ? p.role<8 : p.role>=6)) {
      const x = ((p.role*7)%13-6)*1.4;
      steer(p,x-p.x,d*(defending ? 46 : 42)-p.z,6,true);
    } else if (s.restart===FREE && defending && p.role<=4 && d*s.ball.z>20) {
      const x = s.ball.x*(1-9.6/Math.max(11,52.5-d*s.ball.z))+(p.role-2.5)*.68;
      steer(p,x-p.x,clip(s.ball.z+9.6*d,-51,51)-p.z,5,true);
    } else if (s.restart!==KICKOFF && s.restart!==PENALTY) {
      position(s,p,taker,null);
    } else p.vx = p.vz = 0;
  }
  distanceRule(s);
  if (s.restart===FREE || s.restart===PENALTY) lost(s,1);
  const u = inputs[taker.i], action = u?.action;
  if (--s.wait<=0 || (action && action!==TACKLE)) {
    kick(s,taker,action===TACKLE ? PASS : action || PASS,!!action,u?.power);
  }
}

export function tick(s, inputs = []) {
  if (s.tick<0 || finished(s)) return;
  const edge = s.tick<breakAt(s) ? breakAt(s) : endAt(s);
  if (s.tick+1===edge && (s.restart===PENALTY || s.penaltyFlight)) lost(s,1);
  if (s.penaltyFlight) s.penaltyFlight--;
  s.tick++;
  if (s.tick===breakAt(s) || finished(s)) {
    s.restart = s.wait = s.delivery = s.off = 0; s.owner = -1;
    for (const p of s.players) {
      p.vx = p.vz = p.kick = p.volley = 0;
      if (p.play) p.play.active = 0;
    }
    Object.assign(s.ball,{vx:0,vy:0,vz:0,y:.11});
    if (!finished(s)) s.ball.x = s.ball.z = 0;
    return;
  }
  if (interval(s)) return regroup(s,inputs);
  if (s.tick===secondAt(s)) kickoff(s,1);
  const o = s.players[s.owner], b = s.ball;
  if (s.restart === GOAL) {
    lost(s,1);
    if (!--s.wait) kickoff(s,+(attack(s,0)===sign(b.z)));
    return;
  }
  for (const p of s.players) {
    if (p.cool) p.cool--;
    if (p.kick) p.kick--;
    if (p.call) p.call--;
    if (p.volley) p.volley--;
    const u = inputs[p.i];
    if (u) {
      // Allow time to hold a defensive line or watch a shot in flight.
      if (p.play) {
        const moving = (u.x && p.x*sign(u.x)<34) || (u.z && p.z*sign(u.z)<52.5);
        if (u.action || (moving && !(s.restart && p===o))) p.play.active = activity;
        if (p.play.active) { p.play.active--; p.play.ticks++; }
      }
      p.dx = Math.sin(u.yaw); p.dz = Math.cos(u.yaw);
      if (p!==o && u.action===PASS) p.call = HZ*3;
      if (!s.restart && p!==o && u.action===SHOT) {
        p.volley = 11;
        p.power = u.power ?? .5;
      }
    }
  }
  if (s.restart) return setup(s,o,inputs);
  const press = [null,null], closest = [Infinity,Infinity];
  let call = false;
  for (const p of s.players) {
    if (p.team===o?.team) { call ||= p.call>0; continue; }
    if (inputs[p.i] || !p.role || p.cool) continue;
    const r = dist(p,b);
    if (r < closest[p.team]) { closest[p.team] = r; press[p.team] = p; }
  }
  for (const p of s.players) {
    const u = inputs[p.i];
    if (!u) position(s,p,o,press[p.team]);
    else run(p,u);
  }
  separate(s.players);
  if (o) {
    s.held++;
    s.stats[o.team].control++;
    Object.assign(b, {x:o.x+.88*o.dx,z:o.z+.88*o.dz,y:.11});
    if (boundary(s)) return;
    const u = inputs[o.i];
    if (u) {
      if (u.action && u.action!==TACKLE) kick(s,o,u.action,true,u.power);
    } else {
      const goal = 52.5-attack(s,o.team)*o.z, gap = closest[1-o.team];
      if (o.role && abs(o.x)<13 && (goal<4 || (goal<22 && s.held>14 && random(s)<.015))) kick(s,o,SHOT,false);
      else if (s.held > 9 && (call || (gap<2.9 && random(s)<.195) || s.held>HZ*(o.role ? 4.5 : 1.6))) {
        kick(s,o,!o.role || random(s)<.08 ? CHIP : PASS,false);
      }
    }
  }
  for (const p of s.players) {
    if (p.i===s.owner || p.cool) continue;
    const u = inputs[p.i], holder = s.players[s.owner];
    if (!p.role && box(p,-attack(s,p.team)) && holder?.team!==p.team) {
      // A keeper can smother a dribble at the attacker's feet as well
      // as intercepting a shot. Test the ball, not the attacker's body.
      if (u?.action===TACKLE) p.kick = 11;
      if (holder && (u ? p.kick && dist(p,b)<1.65 : dist(p,b)<1.28 && s.held>5)) {
        if (p.play?.active) p.play.tackles++;
        holder.cool = 12;
        take(s,p);
      }
      continue;
    }
    if (u ? u.action===TACKLE : holder && p.team!==holder.team && dist(p,holder)<1.48 && s.held>6) {
      if (!p.role && !holder) p.kick = 11;
      else challenge(s,p,holder,!!u);
      if (s.restart) return;
    }
  }
  if (s.owner<0) loose(s);
}
