// Separate world on the game's own relay, scoped to the current Together
// channel. It elects one simulator, transfers its last complete world to a
// successor and rejects world frames from other sockets. No chat messages.
import { GOAL, match, tick, clip, stint, activity } from './match.js';
import { HZ, END, finished, endAt, counts } from './clock.js';

const round = v => Math.round(v*1000)/1000;
const between = (n,a,b) => Number.isFinite(n) && n>=a && n<=b;
const int = (n,a,b) => Number.isInteger(n) && between(n,a,b);
const validId = id => typeof id==='string' && /^[a-zA-Z0-9_-]{1,36}$/.test(id);

// The relay allows 48 characters per actor label. A UUID leaves 12
// for a separator and the four bounded counters in base 36.
const fields = ['goals','passes','saves','tackles'];
function label(id, play) {
  if (!id) return '';
  return id+'/'+fields.map((k,i)=>{
    const width = i ? 3 : 2;
    return Math.min(play?.[k] || 0,36**width-1).toString(36).padStart(width,'0');
  }).join('');
}

// univ-world fixed actor rows. Keep the actor count constant even with no
// human players. The ball and two team records follow. pond is the six-field global
// state tuple. Include simulation timers and RNG for a mid-play handover.
export function frame(s,owners) {
  const people = s.players.map(p=>[round(p.x),(p.play?.ticks || 0)/(HZ*60),round(p.z),round(p.vx),(p.play?.active || 0)/HZ,
    round(p.vz),+!!p.role,p.cool,round(p.energy),round(p.dx),p.call/HZ,round(1+p.dz),p.kick,p.volley/HZ,round(p.power),label(owners[p.i],p.play)]);
  const b = s.ball;
  people.push([round(b.x),round(b.y),round(b.z),round(b.vx),Math.abs(round(b.vz)),round(b.vy),+(b.vz<0),
    s.owner+1,0,0,s.last+1,0,s.restart,s.penaltyFlight/HZ,s.delivery,
    ['ball',s.goalTick,s.scorer,...s.added,s.fixture].join('/')]);
  // Fixed, bounded counters. No team names or peer-provided display text.
  for (const stat of s.stats) {
    const tag = counts.map(k=>stat[k].toString(36)).join('/');
    people.push([0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,tag]);
  }
  return {people,birds:[],cars:[],pond:[s.wait/HZ,['jf3',s.tick,s.seed,s.off,s.held].join('/'),...s.score,+s.manual,0]};
}
export function read(world) {
  const rows = world?.people, h = world?.pond;
  if (!Array.isArray(rows) || rows.length!==25 || !Array.isArray(h) || typeof h[1]!=='string') return;
  const [version,...nums] = h[1].split('/'), [time,seed,off,held] = nums.map(Number);
  if (version!=='jf3' || !int(time,-1,END*2) || !int(seed,0,4294967295) || !int(off,0,2**22-1) ||
      !int(held,0,END*2) || !between(h[0],0,8) || !int(h[2],0,100) || !int(h[3],0,100)) return;
  const b = rows[22];
  if (!rows.every(r=>Array.isArray(r) && r.length===16 && r.slice(0,15).every(Number.isFinite) &&
      Math.abs(r[0])<35 && Math.abs(r[2])<=54 && Math.abs(r[3])<40 && Math.abs(r[5])<40) ||
      !between(b[1],0,15) || !between(b[4],0,40) || !int(b[7],0,22) || !int(b[10],1,22) || !int(b[12],0,GOAL) ||
      (b[12] && (!h[0] || (!b[7] && b[12]!==GOAL)))) return;
  const s = match(seed), owners = [];
  if (typeof b[15]!=='string' || !between(b[13],0,2) || !int(b[14],0,3)) return;
  const [tag,when,who,first,second,fixture] = b[15].split('/');
  if (tag!=='ball' || !int(+fixture,0,4294967295) || !int(h[4],0,1) || !int(+when,-1,time) || !int(+who,-1,21) || !int(+first,0,END) || !int(+second,0,END)) return;
  Object.assign(s,{fixture:+fixture,manual:!!h[4],goalTick:+when,scorer:+who,added:[+first,+second],delivery:b[14],penaltyFlight:Math.round(b[13]*HZ)});
  if (time>endAt(s)) return;
  for (let side=0;side<2;side++) {
    const tag = rows[23+side][15];
    if (typeof tag!=='string') return;
    const parts = tag.split('/');
    if (parts.length!==counts.length || !parts.every(v=>/^[0-9a-z]{1,4}$/.test(v))) return;
    counts.forEach((k,i)=>{s.stats[side][k] = parseInt(parts[i],36);});
  }
  for (const p of s.players) {
    const r = rows[p.i];
    if (typeof r[15]!=='string') return;
    const [id,values,extra] = r[15].split('/');
    if (id) {
      if (!validId(id) || owners.includes(id) || extra!==undefined || !/^[0-9a-z]{11}$/.test(values)) return;
      const ticks = Math.round(r[1]*60*HZ), active = Math.round(r[4]*HZ);
      if (!int(ticks,0,Math.max(0,time)) || !int(active,0,activity)) return;
      p.play = {ticks,active};
      fields.forEach((k,i)=>{p.play[k] = parseInt(values.slice(Math.max(0,i*3-1),i*3+2),36);});
    } else if (r[15] || r[1] || r[4]) return;
    if (!int(r[7],0,HZ) || !between(r[8],0,1) || !between(r[10],0,3) || !int(r[12],0,12) || !between(r[13],0,.44) || !between(r[14],0,1) || !between(r[9],-1,1) || !between(r[11],0,2)) return;
    owners.push(id);
    Object.assign(p,{x:r[0],z:r[2],vx:r[3],vz:r[5],cool:r[7],energy:r[8],dx:r[9],call:Math.round(r[10]*HZ),dz:r[11]-1,kick:r[12],volley:Math.round(r[13]*HZ),power:r[14]});
  }
  Object.assign(s.ball,{x:b[0],y:b[1],z:b[2],vx:b[3],vy:b[5],vz:b[6] ? -b[4] : b[4]});
  Object.assign(s,{tick:time,off,held,wait:Math.round(h[0]*HZ),score:h.slice(2,4),owner:b[7]-1,last:b[10]-1,restart:b[12]});
  return {s,owners};
}

// In this room a pose represents one input, never a client-written position.
// x/z are movement axes, yaw is the aim, y is the requested shirt (0 watches).
// Repeat the last button edge until the next one, so a short press survives
// the difference between display, physics and relay rates.
export function command(p) {
  const raw = Math.round(p.speed*1e5), code = Math.floor(raw/1000);
  if (!validId(p.id) || !int(p.y,0,22) || !between(p.yaw,-Math.PI,Math.PI) ||
      !between(Math.hypot(p.x,p.z),0,1.001) || !int(code,0,5119)) return;
  return {id:p.id,slot:p.y-1,x:p.x,z:p.z,yaw:p.yaw,sprint:!!(code&1),start:!!(code&2),
    power:(raw%1000)/999,action:Math.floor(code/4)%5,serial:Math.floor(code/20)};
}

export class Session {
  constructor(seed = Date.now()>>>0) {
    this.seed = seed;
    this.s = match(seed);
    this.power = .5;
    this.owners = Array(22).fill('');
    this.keys = {x:0,z:0,yaw:0,sprint:false};
    this.want = -1;
    this.id = 'local';
    this.host = 'local';
    this.room = '';
    this.rows = [];
    this.seen = new Map();
    this.serial = this.action = this.debt = this.next = this.retry = this.age = 0;
  }
  get slot() { return this.id ? this.owners.indexOf(this.id) : -1; }
  get ready() { return !!this.id; }
  get authority() { return this.ready && this.id===this.host; }
  choose(i) {
    if (!int(i,-1,21) || (i>=0 && (this.owners[i] || this.want>=0 || !this.ready || finished(this.s)))) return false;
    this.want = i;
    this.action = 0;
    if (i>=0) this.start();
    if (this.authority) this.assign();
    this.next = 0;
    return true;
  }
  start() {
    if (this.s.tick<0) this.request = true;
    if (finished(this.s) && this.authority) {
      const fixture = (this.s.fixture+1)>>>0;
      this.s = match(this.s.seed);
      this.s.fixture = fixture;
      for (const [i,id] of this.owners.entries()) if (id) this.s.players[i].play = stint();
      this.debt = 0;
      this.request = true;
    }
    this.next = 0;
  }
  button(action,power=.5) {
    if (this.slot<0) return;
    this.action = action;
    this.power = clip(power,0,1);
    this.serial = (this.serial+1)%256;
    this.next = 0;
  }
  pose() {
    const {x,z,yaw,sprint} = this.keys;
    return {t:'pose',x,z,y:this.want+1,yaw,speed:(this.serial*20+this.action*4+(this.request ? 2 : 0)+Number(sprint)+Math.round(this.power*999)/1000)/100};
  }
  assign() {
    const requests = this.rows.filter(r=>r.id!==this.id);
    requests.push(command({...this.pose(),id:this.id}));
    requests.sort((a,b)=>a.id<b.id ? -1 : 1);
    const inputs = [];
    for (const [i,id] of this.owners.entries()) {
      if (id && !requests.some(r=>r.id===id && r.slot===i)) {
        this.owners[i] = '';
        const p = this.s.players[i];
        p.play = null; p.volley = p.call = 0;
        if (i===this.s.last) this.s.manual = false;
      }
    }
    for (const r of requests) {
      if (r.start && this.s.tick<0) this.s.tick = 0;
      if (r.slot<0 || (this.owners[r.slot] && this.owners[r.slot]!==r.id)) continue;
      const fresh = !this.owners[r.slot];
      if (fresh) this.s.players[r.slot].play = stint();
      this.owners[r.slot] = r.id;
      inputs[r.slot] = {...r,action:!fresh && this.seen.get(r.id)!==r.serial ? r.action : 0};
    }
    this.seen = new Map(requests.map(r=>[r.id,r.serial]));
    if (this.s.tick>=0) this.request = false;
    return inputs;
  }
  receive(m) {
    if (m.t==='welcome' && validId(m.id)) this.id = m.id;
    if (m.t==='welcome' || m.t==='state') {
      const was = this.authority;
      this.host = m.host;
      this.rows = (m.players || []).filter(Boolean).map(command).filter(Boolean);
      if (!was && this.authority) {
        this.seen = new Map(this.rows.map(r=>[r.id,r.serial]));
        this.debt = this.next = 0;
      }
    }
    if ((m.t==='welcome' || m.t==='world') && m.world) {
      const copy = read(m.world);
      if (!copy) return;
      Object.assign(this,copy);
      this.age = 0;
      if (this.s.tick>=0) this.request = false;
      if (this.want>=0 && this.owners[this.want] && this.owners[this.want]!==this.id) { this.want = -1; this.denied = true; }
    }
  }
  send(m) {
    if (this.ws?.readyState===1 && this.ws.bufferedAmount<32768) this.ws.send(JSON.stringify(m));
  }
  visible() { this.send({t:'visible',value:!document.hidden}); }
  connect(status,now) {
    const room = status?.state==='online' ? status.room : '';
    if (room!==this.room) {
      this.close();
      this.owners.fill('');
      this.rows = [];
      this.id = this.host = room ? '' : 'local';
      if (this.room || room) this.s = match(++this.seed>>>0);
      this.room = room;
      this.request = this.want>=0;
      this.retry = this.debt = this.next = 0;
    }
    if (!room || this.ws || now<this.retry) return;
    this.retry = now+3000;
    const url = new URL(status.endpoint,location.href);
    url.searchParams.set('room','seoulworld-jf3-'+room);
    url.searchParams.set('name','jamsil');
    let ws;
    try { ws = this.ws = new WebSocket(url); } catch { return; }
    this.heard = now;
    ws.onmessage = e => {
      if (this.ws!==ws) return;
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (!m) return;
      this.heard = performance.now();
      this.receive(m);
      if (m.t==='welcome') { this.visible(); this.send(this.pose()); }
    };
    ws.onclose = () => {
      if (this.ws!==ws) return;
      this.ws = null; this.id = ''; this.retry = performance.now()+1600;
    };
  }
  step(now) {
    const dt = Math.max(0,now-(this.at ?? now));
    this.at = now;
    this.age += dt/1000;
    if (this.ws && (!this.authority || this.rows.length>1) && now-this.heard>10000) this.ws.close();
    if (!this.ready) return;
    if (this.authority) {
      this.debt += dt*HZ/1000;
      if (this.s.tick<0 || finished(this.s)) this.debt = Math.min(this.debt,1);
      // A slow render frame can contain multiple real ticks. Consume each
      // button only once, and bound catch-up work per animation frame.
      if (this.debt>=1) {
        const inputs = this.assign();
        for (let i=0;i<250 && this.debt>=1;i++,this.debt--) {
          tick(this.s,inputs);
          if (!i) for (const u of inputs) if (u) u.action = 0;
        }
      }
    }
    if (this.room && now>=this.next) {
      // Slow down on a static scoreboard. A button or roster change wakes it.
      this.next = now+(this.s.tick<0 || finished(this.s) ? 500 : 95);
      this.send(this.pose());
      if (this.authority) this.send({t:'world',world:frame(this.s,this.owners)});
    }
  }
  close() {
    const socket = this.ws;
    this.ws = null;
    socket?.close();
  }
}
