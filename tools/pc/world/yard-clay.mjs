import { Vector3 } from 'three';
import { ridges } from './yard-ridges.mjs';

// Read the fall line from each complete tile patch. Two bands that
// share a seam use the same number of rolls across their changing width.
const pitch=.275,course=.312;
function edge(a,b) {
  return [a,b].map(p=>p.toArray().map(n=>Math.round(n*1000)).join(',')).sort().join('/');
}
function courses(faces) {
  const entries=new Map(faces.map(p=>[edge(p.a,p.b),p]));
  for (const p of faces) {
    p.next=entries.get(edge(p.c,p.d));
    p.rolls=Math.max(2,Math.round(p.w/pitch));
    const centre=p.at(.5,1);
    // At the shoulder the lower pitch often has more panels than the
    // upper one. Look for a supporting course even on a partial edge.
    p.end=!p.next && !faces.some(other=>{
      if (p===other) return false;
      const line=other.b.clone().sub(other.a);
      const u=line.dot(centre.clone().sub(other.a))/line.lengthSq();
      if (u<-.02 || u>1.02) return false;
      return other.a.clone().addScaledVector(line,u).distanceToSquared(centre)<.026;
    });
  }
  for (const p of faces) if (p.next) {
    p.rolls=p.next.rolls=Math.max(p.rolls,p.next.rolls);
  }
  // At the hip and gable junction the wide upper panels run in a single plane.
  // Project the exact subdivisions below up to the ridge to avoid open
  // holes where a half round tile would otherwise end over a trough.
  const middle=faces.filter(p=>p.next),reached=new Set(),joined=[];
  for (const p of faces) {
    const rise=p.a.clone().sub(p.c);
    if (p.end || p.next || p.b.clone().sub(p.d).distanceTo(rise)>.002) {
      joined.push(p);
      continue;
    }
    const line=p.d.clone().sub(p.c);
    const project=q=>line.dot(q.clone().sub(p.c))/line.lengthSq();
    const hits=middle.filter(s=>{
      if ([s.a,s.b].some(q=>p.at(project(q),1).distanceTo(q)>.002)) return false;
      const k=project(s.at(.5,0));
      return k>-.001 && k<1.001;
    });
    if (!hits.length) joined.push(p);
    for (const s of hits) if (!reached.has(s)) {
      reached.add(s);
      const c=s.a,d=s.b,a=c.clone().add(rise),b=d.clone().add(rise);
      joined.push({a,b,c,d,rolls:s.rolls,l:p.l,end:false,
        at:(u,v)=>c.clone().lerp(d,u).addScaledVector(rise,1-v)});
    }
  }
  return joined;
}

// Curved pan, raised half round cover and the pan on the next joint.
// Each value is a width fraction and a height above the bed in metres.
const half=[[0,.017],[.135,.020],[.25,.032],[.31,.052],[.33,.068],[.358,.088],[.415,.101],[.5,.106]];
const section=[...half,...half.slice(1,-1).reverse().map(([u,y])=>[1-u,y])];
function cap(layer,centre,axis,across,r,gain) {
  layer.turn(centre,axis,across,18,[
    [r*.94,-.030,0x292c2c],[r,.003,0x44494b],[r*.94,.012,0x696c6c],
    [r*.82,.012,0x696c6c],[r*.76,.004,0x35393b],[r*.51,.005,0x43484a,.31],
    [r*.47,.013,0x6a6b67,.33],[r*.23,.016,0x484e50],[0,.020,0x777774]
  ],gain);
}

export function clay(faces,layer,paint) {
  const up=new Vector3(0,1,0);
  const fitted=courses(faces);
  let caps=0,count=0,rafters=0;
  for (const {a,b,c,d,rolls,l,end,at} of fitted) {
    const across=d.clone().sub(c).normalize();
    const axis=at(.5,1).sub(at(.5,0));
    axis.addScaledVector(across,-axis.dot(across)).normalize();
    const flip=across.clone().cross(axis).y<0;
    const rows=Math.max(1,Math.round(l/course));
    const width=Math.min(d.distanceTo(c)/rolls,b.distanceTo(a)/rolls);
    const size=Math.min(1,width/.14),r=.052*size;
    const seed=Math.round(a.x*1021+a.y*751+a.z*83);
    const lip=end ? .053/l : 0;
    let last;
    const sectionCount=rolls*section.length;
    const strip=(v,raise,shade,thickness=1)=>{
      const points=[];
      for (let i=0;i<=sectionCount;i++) {
        const tile=Math.floor(i/section.length),[f,h]=section[i%section.length];
        const pos=at((tile+f)/rolls,v);
        pos.y+=h*thickness*size+raise;
        const variation=1+.068*Math.sin(seed+tile*808.61+Math.floor(v*rows+.02)*19.17);
        const tint=h>.060?0x4d5152:0x404448;
        points.push(layer.vertex(pos,tint,variation*shade));
      }
      if (last) layer.join(last,points,flip);
      last=points;
    };
    strip(0,.001,.55);
    for (let i=0;i<rows;i++) {
      const v=(i+1)/rows*(1+lip);
      strip(v-.004/l,.016,.98);
      strip(v,.016,1.13);
      // Separate the small overhang and return from both curved faces.
      last=undefined;
      strip(v,.016,.86);
      strip(v,.001,.55);
      last=undefined;
      if (end || i+1<rows) strip(v,.001,.55);
    }
    count+=rolls*rows;
    if (end) {
      strip(1+lip,-.045,.44,.23);
      last=undefined;
      strip(1+lip,-.045,.44,.23);
      strip(1,-.07,.40,.12);
      // The decorated mouths follow the eave, not the incline of the
      // last course. The underside is only present on the wider roofs.
      const out=axis.clone();
      out.y*=.18;
      out.normalize();
      for (let i=0;i<rolls;i++) {
        const pos=at((i+.5)/rolls,1+lip).addScaledVector(up,.063*size);
        cap(layer,pos.addScaledVector(out,.012),out,across,r,1+.09*Math.cos(seed+i*31.23));
        if (l>1 && i>0) {
          const p=at(i/rolls,1);
          p.y-=.139;
          const R=Math.min(.071,width*.34);
          paint.turn(p,out,across,14,[[R,-.48,0x273d32],[R,-.04,0x40574a],
            [R,.016,0x295e52],[R*.95,.023,0x428370],[R*.72,.023,0xe1d3b6],
            [R*.50,.024,0xdec8a4],[R*.46,.024,0xa44431],[0,.025,0x913932]]);
          rafters++;
        }
        caps++;
      }
    }
  }
  return {courses:count,caps,rafters,...ridges(faces,layer)};
}
