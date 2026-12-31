import { Vector3 } from 'three';

// Recover the three kinds of ridge from shared edges. A hip is the
// two-stage boundary between perpendicular eaves. Its high end meets
// a gable rake. Two rakes at the same peak identify the main ridge.
const key=p=>p.toArray().map(x=>Math.round(1000*x)).join(',');
function layout(faces) {
  const offsets=new Map(),hips=[],rakes=[],starts=new Set(),peaks=new Map();
  for (const f of faces) if (f.next) {
    const cross=f.b.clone().sub(f.a).normalize();
    for (const [a,b,c] of [[f.a,f.c,f.next.c],[f.b,f.d,f.next.d]]) {
      const id=[a,b,c].map(key).join('/');
      if (offsets.has(id) && Math.abs(cross.dot(offsets.get(id)))<.35) {
        hips.push([a,b,c]);
        starts.add(key(a));
      } else offsets.set(id,cross);
    }
  }
  for (const f of faces) if (!f.next && !f.end) {
    for (const [a,c] of [[f.a,f.c],[f.b,f.d]]) if (starts.has(key(c))) {
      rakes.push([a,c]);
      if (!peaks.has(key(a))) peaks.set(key(a),{start:a,count:0});
      peaks.get(key(a)).count++;
    }
  }
  // A crown can span several panels. Follow their common high edge.
  const next=new Map();
  for (const f of faces) if (!f.next && !f.end && Math.abs(f.a.y-f.b.y)<.002) {
    for (const [a,b] of [[f.a,f.b],[f.b,f.a]]) {
      if (!next.has(key(a))) next.set(key(a),new Map());
      next.get(key(a)).set(key(b),b);
    }
  }
  const crowns=[];
  for (const [first,{start,count}] of peaks) {
    if (count!==2 || next.get(first)?.size!==1) continue;
    let at=first;
    const used=new Set();
    while (next.has(at) && !used.has(at)) {
      used.add(at);
      const choices=[...next.get(at).entries()].filter(([id])=>!used.has(id));
      if (choices.length!==1) break;
      const [end,b]=choices[0];
      if (peaks.has(end)) {
        if (end>first && peaks.get(end).count===2) crowns.push([start,b]);
        break;
      }
      at=end;
    }
  }
  return {hips,rakes,crowns};
}

const up=new Vector3(0,1,0);
function lay(layer,course,crown=false) {
  const a=course[0],b=course.at(-1);
  const side=b.clone().sub(a).cross(up).normalize();
  const axis=b.clone().sub(a).normalize();
  const span=a.distanceTo(b);
  const start=crown ? -.2/span : 0,stop=1+(crown ? .2 : .025)/span;
  const n=Math.ceil((stop-start)*span/.315);
  const r=crown ? .169 : .122;
  // The browser's straight crest sits above a concave roof. Let the
  // mortar follow the actual intermediate edge, even on a short eave.
  const base=t=>{
    const s=a.clone().lerp(b,t);
    if (course.length===3) s.y+=(course[1].y-(a.y+b.y)/2)*(1-Math.abs(2*t-1));
    return s.y-.032;
  };
  const seat=t=>{
    const p=a.clone().lerp(b,t);
    p.y+=crown ? .20+.109*(2*t-1)**2 : .179+.039*t;
    return p;
  };
  // A flat grey bedding course, a lip on either side and the
  // overlapping curved cover tiles. The ridge and eave share one draw.
  const bed=[[-.89,0,0x36393b],[-.89,.70,0x716f67],[-1,.79,0x47494b],[-1,.93,0x676967],
    [-.81,1,0x454746],[.81,1,0x454746],[1,.93,0x676967],[1,.79,0x47494b],[.89,.70,0x716f67],[.89,0,0x36393b]];
  const roll=[[-.84,-.08],[-.84,.17],[-.69,.47],[-.44,.69],[-.23,.78],[0,.805],
    [.23,.78],[.44,.69],[.69,.47],[.84,.17],[.84,-.08]];
  let previous;
  const row=(t,cover,scale=1,tint=1)=>{
    const p=seat(t),floor=base(t);
    const profile=cover?roll:bed;
    const section=(u,v,c=0x515659)=>{
      const q=p.clone().addScaledVector(side,u*r*scale);
      q.y=cover?p.y+r*scale*v:floor+(p.y-floor)*v;
      return layer.vertex(q,c,tint);
    };
    const edge=profile.map(args=>section(...args));
    if (previous) layer.join(previous,edge,false,!cover);
    if (t===start || t===stop) {
      const face=profile.map(args=>section(...args));
      layer.seal(face,section(0,cover ? .28 : .54,0x434649),t===start);
    }
    previous=edge;
  };
  for (let i=0;i<=n;i++) row(i===n?stop:start+(stop-start)*i/n,false);
  previous=undefined;
  row(start,true,1,.74);
  for (let i=1;i<=n;i++) {
    const t=i===n?stop:start+(stop-start)*i/n;
    const light=.98+.068*Math.sin(21.148*i+a.x);
    row(t-.012/span,true,1.06,light);
    row(t-.004/span,true,1.067,1.15*light);
    row(t,true,1,.67*light);
  }
  for (const end of crown?[false,true]:[true]) {
    const dir=axis.clone().multiplyScalar(end?1:-1);
    const hub=seat(end?stop:start).addScaledVector(up,r*.20);
    layer.turn(hub,dir,side,24,[[r*.81,-.045,0x3a4044],[r*.86,.009,0x55595b],
      [r*.79,.022,0x85827b],[r*.64,.015,0x363839],[r*.46,.019,0x4e5358,.24],
      [r*.37,.031,0x827f76,.26],[r*.21,.036,0x494d51],[0,.049,0x777974]]);
  }
  return n;
}

export function ridges(faces,layer) {
  const {hips,rakes,crowns}=layout(faces);
  let covers=0;
  for (const path of [...hips,...rakes]) covers+=lay(layer,path);
  for (const path of crowns) covers+=lay(layer,path,true);
  return {hips:hips.length,rakes:rakes.length,crowns:crowns.length,covers};
}
