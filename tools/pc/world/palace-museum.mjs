// Dress the west museum's actual window boxes. The builder already owns
// every bay, wall slope, mullion, sill, door, lamp and glass atlas cell.
// Measure them after the web palace cut and keep those surfaces intact.
import * as T from 'three';
import { palaceGarden } from './landmarks.mjs';
import { stoneBatch } from './palace-paving.mjs';

const mm=v=>Math.round(v*1000)/1000;
const near=(a,b)=>Math.abs(a-b)<.002;
const slope=(a,b,z)=>a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]);

export function readMuseum(doc) {
  const boxes=new Map(),walls=new Map();
  const p=new T.Vector3(),v=[];
  const east=Math.max(...palaceGarden.mus.map(([x])=>x));
  doc.getRoot().listScenes()[0].traverse(n=>{
    const pose=new T.Matrix4().makeRotationY(-palaceGarden.ry).multiply(new T.Matrix4().fromArray(n.getWorldMatrix()));
    for (const prim of n.getMesh()?.listPrimitives()??[]) {
      const kind=prim.getMaterial()?.getName();
      if (!['stone','glass','metal'].includes(kind)) continue;
      const attr=prim.getAttribute('POSITION'),rgb=prim.getAttribute('COLOR_0'),raw=prim.getIndices().getArray();
      for (let i=0;i<raw.length;i+=3) {
        const q=[];
        for (const j of raw.subarray(i,i+3)) {
          p.fromArray(attr.getElement(j,v)).applyMatrix4(pose);
          if (p.x>east+.5) break;
          q.push([mm(p.x),mm(p.y),mm(p.z)]);
        }
        if (q.length!==3) continue;
        q.sort((a,b)=>a[2]-b[2]);
        const y0=Math.min(...q.map(r=>r[1])),y1=Math.max(...q.map(r=>r[1]));
        const z0=q[0][2],z1=q[2][2],h=mm(y1-y0),w=mm(z1-z0);
        if (!h || !w) continue;
        const tint=rgb.getElement(raw[i],[]).slice(0,3);
        if (kind==='stone' && h>6 && w>10) {
          const a=[q[0][0],z0],b=[q[2][0],z1];
          walls.set([a,b,y0,y1].join(),{a,b,y0,y1,tint,bays:[]});
        } else if (q.every(r=>r[0]===q[0][0]) && w<4 && h<5) {
          const key=[kind,y0,y1,z0,z1].join();
          if (!boxes.has(key)) boxes.set(key,{kind,y0,y1,z0,z1,h,w,z:(z0+z1)/2,xs:[],tint});
          const r=boxes.get(key);
          r.xs.push(q[0][0]);
        }
      }
    }
  });
  const items=[];
  for (const row of boxes.values()) {
    const xs=row.xs.sort((a,b)=>a-b);
    if (xs.length!==4 || xs[0]!==xs[1] || xs[2]!==xs[3] || xs[0]===xs[3]) {
      if (row.kind==='glass') throw Error('Open museum glazing');
      continue;
    }
    items.push({...row,x:(xs[0]+xs[3])/2,face:xs[3]});
  }
  for (const pane of items.filter(r=>r.kind==='glass')) {
    const {x,z,y0,y1,w}=pane;
    const wall=[...walls.values()].find(r=>z>r.a[1] && z<r.b[1] && y0>r.y0 && y1<r.y1 && near(slope(r.a,r.b,z),x));
    const match=items.filter(r=>near(r.x,x) && near(r.z,z));
    const frame=match.find(r=>r.kind==='metal' && r.y0<y0 && r.y1>y1 && r.w>w);
    const post=match.find(r=>r.kind==='metal' && r.y0<y0 && r.y1>y1 && r.w<w);
    const bar=match.find(r=>r.kind==='metal' && near(r.w,w) && r.y0>y0 && r.y1<y1);
    if (!wall || !frame || !post || !bar || frame.w<=w) throw Error('Missing gallery frame');
    const head=match.find(r=>r.kind==='stone' && near(r.y0,frame.y1));
    const sill=match.find(r=>r.kind==='stone' && near(r.y1,frame.y0));
    if (!head || !sill && !near(wall.y0,frame.y0)) throw Error('Missing gallery lintel');
    wall.bays.push({pane,frame,post,bar,head,sill});
  }
  const fronts=[...walls.values()].filter(w=>w.bays.length);
  if (fronts.length!==3 || fronts.some(w=>w.bays.length<2)) throw Error('Incomplete museum walls');
  return fronts;
}

// Use the same chipped stone profiles as the terrace. Lay them in
// (south, east, up) order so their local top becomes the outer face.
function ashlar(walls) {
  const blocks=[];
  for (const wall of walls) {
    const {a,b,bays,y0,y1}=wall;
    const levels=new Set([y0,y1]);
    for (const {frame,head,sill} of bays) {
      levels.add(frame.y0).add(frame.y1).add(head.y1);
      if (sill) levels.add(sill.y0);
    }
    const courses=[...levels].sort((a,b)=>a-b);
    let row=0;
    function block(z0,z1,low,high,depth,tint) {
      if (z1-z0<.065 || high-low<.065) throw Error('Narrow stone on gallery wall');
      const gain=.925+.062*Math.sin(76.3*blocks.length)+.017*Math.sin(13*row);
      const edge=(z,y)=>[z,slope(a,b,z)+depth,y,z,y];
      const u=z0+.0025,v=z1-.0025,r=low+.002,s=high-.002;
      const q=[edge(u,r),edge(u,s),edge(v,s),edge(v,r)];
      blocks.push([q,tint.map(c=>gain*c),Math.min(q[0][1],q[2][1])-depth-.015]);
    }
    function lay(u,v,low,high) {
      if (near(u,v)) return;
      const count=Math.max(1,Math.round((v-u)/.96));
      const step=(v-u)/count;
      const joint=i=>i===0?u:i===count?v:u+step*(i+(row%2 ? .22 : -.22));
      for (let i=0;i<count;++i) {
        const projecting=near(high,y1) || near(low,y0);
        block(joint(i),joint(i+1),low,high,projecting ? .214 : .158,wall.tint);
      }
    }
    for (let k=1;k<courses.length;++k) {
      const low=courses[k-1],high=courses[k];
      const holes=bays.filter(({head,sill,frame})=>low<head.y1 && high>(sill??frame).y0)
        .sort((a,b)=>a.frame.z0-b.frame.z0);
      const count=Math.max(1,Math.round((high-low)/.485));
      for (let j=0;j<count;++j,++row) {
        const l=low+(high-low)*j/count,h=low+(high-low)*(j+1)/count;
        let from=a[1];
        for (const {head,sill,frame} of holes) {
          const box=low>=head.y0?head:high<=frame.y0?sill:null;
          const inset=box?0:.116;
          const boundary=box??frame;
          lay(from,boundary.z0-inset,l,h);
          if (!box) {
            block(frame.z0-inset,frame.z0,l,h,.198,head.tint);
            block(frame.z1,frame.z1+inset,l,h,.198,head.tint);
          }
          from=boundary.z1+inset;
        }
        lay(from,b[1],l,h);
      }
    }
  }
  const batch=stoneBatch(blocks.length,false);
  for (const stone of blocks) batch.stone(...stone);
  return batch.finish().applyMatrix4(new T.Matrix4().set(
    0,1,0,0,
    0,0,1,0,
    1,0,0,0,
    0,0,0,1));
}

// Mitred bronze profiles around the original metal frame and its four
// lights. The same metric patina as the fountain works above the waterline.
// Do not replace the web painter's day or night glass texture.
function bezels(walls) {
  const pos=[],rgb=[],uv=[],finish=[],ix=[];
  for (const {bays} of walls) for (const {pane,frame,post,bar} of bays) {
    const {face,z0,z1,y0,y1}=pane;
    function surround(left,right,low,high,profile) {
      for (let i=0;i<4;++i) {
        for (let j=0;j<profile.length;++j) {
          const [span,depth,shine,tone]=profile[j],idx=pos.length/3;
          for (const k of [i,(i+1)%4]) {
            const z=(k<2?left-span:right+span);
            const y=(k===0 || k===3?low-span:high+span);
            pos.push(face+depth,y,z);
            uv.push(z-pane.z,y);
            finish.push(depth,shine);
            for (const c of frame.tint) rgb.push(c*tone);
          }
          if (j) ix.push(idx-2,idx,idx+1,idx-2,idx+1,idx-1);
        }
      }
    }
    // Start the rebate behind the glass edge and return behind the
    // dressed jamb. All depths refer to the front surface of this pane.
    const side=(frame.w-pane.w)/2;
    surround(z0,z1,y0,y1,[
      [0,-.017,.11,.42],[.003,.017,.26,.54],[.009,.025,.72,1.4],[.021,.027,.69,1.37],
      [.029,.018,.23,.72],[.061,.017,.32,.79],[.067,.02,.39,1],[.081,.051,.7,1.24],
      [.085,.064,.79,1.5],[side-.008,.065,.49,.94],[side,.055,.42,.78],[side+.003,-.006,.2,.51]
    ]);
    const bead=[[-.024,-.003,.18,.38],[-.018,.008,.59,.89],[-.014,.012,.77,1.55],
                [-.008,.013,.82,1.65],[-.003,.01,.49,.83],[.003,-.003,.14,.44]];
    for (const [left,right] of [[z0,post.z0],[post.z1,z1]])
      for (const [low,high] of [[y0,bar.y0],[bar.y1,y1]]) surround(left,right,low,high,bead);
  }
  const geo=new T.BufferGeometry();
  for (const [name,data,n] of [['position',pos,3],['color',rgb,3],['uv',uv,2],['uv1',finish,2]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,n));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  return geo;
}

export function museumFront(doc) {
  const walls=readMuseum(doc);
  return {masonry:ashlar(walls),frames:bezels(walls)};
}
