// Original sound design. Distances, sound levels and rhythms are illustrative.
// Loaded only from the opt-in city mixer during a northern visit.
import { seaWalk } from '../app-ext/north-land.js';
import { biquad, closeLoop, rng, seedOf, FADE_S, SND_SR } from './city-sounds-core.js';

const { abs, cos, sin, PI, hypot, min, max, round } = Math;
const clamp = x => min(1, max(0, x));
const quantize = v => round(v * 100) / 100;

function offset(site, u, v) {
  const a = site.angle * PI / 180, c = cos(a), s = sin(a);
  return { x: site.x + u * c - v * s, z: site.z + u * s + v * c };
}

// Project onto the real bends of the sea walk so the sound follows the
// wall instead of getting loud near the centre and quiet at the ends.
function edge(site, p) {
  const x = p.x - site.x, z = p.z - site.z;
  let d2 = Infinity, target;
  for (let i = 1; i < seaWalk.length; i++) {
    const [u,v] = seaWalk[i-1], dx = seaWalk[i][0] - u, dz = seaWalk[i][1] - v;
    const len2 = dx * dx + dz * dz;
    const t = clamp(((x-u) * dx + (z-v) * dz) / len2);
    const a = u + dx*t, b = v + dz*t, dist = (x-a)**2 + (z-b)**2;
    if (dist >= d2) continue;
    d2 = dist;
    const scale = 4 / Math.sqrt(len2);
    target = { x: site.x+a-dz*scale, z: site.z+b+dx*scale };
  }
  return target;
}

export function createAmbience(sites) {
  const byKey = key => sites?.find(s => s.key === key);
  const park = byKey('mansuFountainPark'), pier = byKey('walkway');
  // Same translated park frame as poolEdge() in py-cultural.mjs.
  const cascade = park && offset(park, 9.198654-48.01, 216.28-189.803802);
  const pavement = ['station','square','okryugwan'].map(byKey).filter(Boolean);
  const fields = ['reedGP','hillGP','pineGP'].map(byKey).filter(Boolean);
  function mix(p, { mode, alt=0, tod, wx }={}, camera) {
    const distance = q => hypot(p.x-q.x, p.z-q.z);
    const right = camera?.matrixWorld?.elements;
    function pan(q) {
      if (!right) return 0;
      const side = ((q.x-p.x)*right[0] + (q.z-p.z)*right[2]) / max(4, distance(q));
      return round(side*12)/20;
    }
    const level = mode==='drive' ? .35 : mode==='fly' ? clamp(1-alt/40) : 1;
    const night = tod==='night', snow = wx==='snow', wet = wx==='rain' || wx==='storm';
    if (pier && distance(pier)<465) {
      const wall = edge(pier,p), a = clamp(1-distance(wall)/83);
      if (a>0) return {
        city:'KP coast', level,
        gains:{ surf:quantize(a*(wet ? .63 : .44)), wash:quantize(a*a*(wet ? .42 : .31)) },
        pan:{ wash:pan(wall) }
      };
    }
    if (cascade && distance(cascade)<86) {
      const a = clamp((82-distance(cascade))/72), side = pan(cascade);
      return {
        city:'KP cascade', level,
        gains:{ rush:quantize(a*.42), drops:quantize(a*a*.38) },
        pan:{ rush:side*.52, drops:side }
      };
    }
    for (const q of fields) {
      const d = distance(q);
      if (d>165) continue;
      const a = clamp((162-d)/100)*(snow ? .59 : wet ? 1.21 : 1);
      const forest = q.key==='pineGP';
      return {
        city:forest?'KP pines':'KP meadow', level,
        gains:{ wind:quantize(a*.4), [forest?'needles':'reeds']:quantize(a*.26) }
      };
    }
    for (const q of pavement) {
      const d = distance(q);
      if (d>180) continue;
      const a = clamp((177-d)/119);
      return {
        city:'KP street', level,
        gains:{ street:quantize(a*(night ? .105 : .235)), murmur:quantize(a*a*(night ? .02 : (wet || snow) ? .15 : .31)) },
        pan:{ murmur:pan(q)*.48 }
      };
    }
    return null;
  }
  return { mix, render, prepare };
}

// Build both short loops in a single temporary worker. Moving away, muting,
// or finishing the pair releases it. Older WebViews can use the per-tick path.
function prepare(city, keys, sr) {
  if (typeof Worker === 'undefined') return null;
  let worker, data, timer;
  function stop() {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
  }
  function failed(e) { e?.preventDefault?.(); stop(); }
  try {
    worker = new Worker(new URL('./city-sounds-north-worker.js', import.meta.url), { type:'module' });
    worker.onmessage = e => { data = e.data; stop(); };
    worker.onerror = worker.onmessageerror = failed;
    worker.postMessage({ city, keys, sr });
    timer = setTimeout(stop, 6000);
  } catch { stop(); }
  return {
    stop,
    take(key) { return worker ? null : data?.[key] || render(key, city, sr); }
  };
}

// Slightly different lengths keep the two beds from restarting together.
// Pair stays below the four eight-second buffers of the city scenes.
const seconds = { street:11.5, murmur:7.1, surf:10.9, wash:7.3, rush:6.4, drops:9.1, wind:9.7, needles:8.3, reeds:7.1 };

export function render(kind, city, sr=SND_SR) {
  const duration = seconds[kind];
  if (!duration) throw Error('Unknown ambient layer '+kind);
  const n = round(duration*sr), fade = round(FADE_S*sr), raw = new Float32Array(n+fade);
  const r = rng(seedOf(city+'/'+kind)), noise = () => 2*r()-1;
  // Interpolate envelopes in blocks of 5 ms. The filters keep running
  // through the gaps so a gust or wave starts without a click.
  const block = max(1,round(sr/200));
  function air(sample, envelope) {
    let level = envelope(0);
    for (let i=0;i<raw.length;i+=block) {
      const end = min(i+block,raw.length), step = (envelope(end/sr)-level)/(end-i);
      for (let j=i;j<end;j++) {
        level += step;
        raw[j] = level * sample(noise());
      }
    }
  }
  function gust(t) {
    return .55 + .19*sin(1.78*t+.33) + .17*sin(3.33*t+.94) + .09*sin(5.38*t);
  }
  if (kind==='street') {
    // A quiet electric drive and tyres pass behind the pavement sound.
    const low=biquad('bp',147,.97,sr), tyres=biquad('bp',985,.82,sr);
    const base=biquad('lp',162,.73,sr);
    let phase=0;
    for (let i=0;i<raw.length;i++) {
      const t=i/sr, x=(t-4.9)*.65, d=1/Math.sqrt(1+x*x);
      const v=noise(), hum=1-.032*x*d;
      phase+=2*PI*218*hum/sr;
      raw[i]=base(v)*1.32 + d*d*(low(v)*.58 + tyres(v)*.23 +
        .021*sin(phase)+.009*sin(3*phase)+.005*sin(5*phase));
    }
  } else if (kind==='murmur') {
    // Sources at different pitches take short turns. The two changing
    // resonances are synthetic vowel colours. There are no spoken words.
    const colour=[[540,1480],[330,2060],[610,1050],[470,900],[380,1360]];
    for (let person=0;person<15;person++) {
      const hz=98+112*r(), speed=.119+.089*r(), tone=.85+.27*r();
      let phase=r(), at=-r();
      while (at<duration+FADE_S) {
        const count=3+Math.floor(9*r()), slope=.36*r()-.24;
        for (let j=0;j<count;j++) {
          const [a,b]=colour[Math.floor(colour.length*r())];
          const chest=biquad('bp',a*tone,3.2,sr), mouth=biquad('bp',b*tone,4.7,sr);
          const len=speed*(.68+.76*r()), samples=round(len*sr);
          const energy=.33+.67*r(), pitch=hz*(.87+.21*r()+slope*j/count);
          const start=round(at*sr), breath=r()<.38 ? .33 : .14;
          const bend=.27*(r()-.5);
          for (let k=0;k<samples && k+start<raw.length;k++) {
            if (k+start<0) continue;
            const t=k/samples;
            phase+=pitch*(1+.17*t-.17*t*t+bend*t)/sr;
            if (phase>1) phase--;
            const u=phase<.46 ? phase/.46 : min(1,(phase-.46)/.14);
            const pulse=4*u*(1-u)*(phase<.46 ? .32 : -1);
            const excitation=pulse*(.44+min(.56,t*1.95))+breath*noise()*(1.3-.85*t);
            raw[k+start]+=energy*min(1,t*6,(1-t)*3)*
              (.74*chest(excitation)+.71*mouth(excitation)+pulse*.035);
          }
          at+=len*(.84+.27*r());
        }
        at+=.28+1.55*r();
      }
    }
  } else if (kind==='surf'||kind==='wash') {
    const wash = kind==='wash', bed = biquad('bp',wash?1960:210,wash ? .64 : .91,sr);
    const fizz = biquad('bp',wash?4300:660,1.1,sr);
    const arrivals = [];
    for (let t=-1.6;t<duration+FADE_S;t+=1.5+r()*1.45) {
      arrivals.push([t,.49+.5*r(),.67+.68*r()]);
    }
    air(v => bed(v)+.34*fizz(v), t => {
      let level = .116;
      for (const [at,amp,length] of arrivals) {
        const u = (t-at)/length;
        if (u>0 && u<2.1)
          level += amp * min(1,u*(wash?15:4)) * Math.exp(-(wash?2.9:1.55)*u) * (1-.16*cos(22*u));
      }
      return level;
    });
  } else if (kind==='rush') {
    const base = biquad('bp',480,.72,sr), spray = biquad('bp',2650,1.16,sr);
    air(v => base(v)+.42*spray(v),t => .71+.28*gust(t)+.04*noise());
  } else if (kind==='drops') {
    // Short, weak rising tones from bubbles in the plunge pool.
    for (let at=0;at<raw.length;at+=round(sr*(.004+.057*r()**2))) {
      const hz = 340+2040*r()**2, life = .021+.062*r(), gain = .12+.48*r();
      const step = 2*PI*hz/sr, count = round(sr*life);
      let phase = 0;
      for(let i=0;i<count && i+at<raw.length;i++) {
        const a = i/count;
        phase += step*(1+.22*a);
        raw[at+i] += gain * min(1,a*15) * (1-a)**3 * (sin(phase)+.14*noise());
      }
    }
  } else if (kind==='wind') {
    const rumble = biquad('bp',188,.91,sr), mid = biquad('bp',435,1.2,sr);
    air(v => rumble(v)+.27*mid(v), gust);
  } else {
    const pine = kind==='needles';
    const rustle = biquad('bp',pine?1240:3670,pine?1.05:.88,sr);
    const edge = biquad('bp',pine?2170:1610,pine?1.55:2.7,sr);
    let leaves=0;
    air(v => rustle(v)+.33*edge(v),t => {
      leaves=.953*leaves+.047*noise();
      return gust(t+.55)*(pine ? .82+.15*sin(9*t) : .45+leaves+.14*sin(11*t));
    });
  }
  return closeLoop(raw, n, fade);
}
