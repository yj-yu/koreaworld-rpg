// Three versions of the northern figures. The baked figure is the normal
// one. Close up, hair strands, fingers, eyelids, laces, seams and cloth
// folds are laid on that same body. Far away a shorter triangle list from
// people-far.bin reads the same vertices, so poses and seasons still apply.
import {plainView} from '../lib/plain-view.js';
import {show,baseOf} from '../lib/tier-set.js';

const {hypot,min,max,abs,sin,cos,PI,round}=Math;
export const NEAR=7,FAR=24;
const add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{const l=hypot(...v)||1;return v.map(x=>x/l);};
const flat=(v,n)=>unit(add(v,n,-dot(v,n)));

// The rows of the baked list are keyed by figure. A row holds the size of
// the index it was cut from, so an edited figure falls back to its own mesh.
let far=null,asked=false;
export function readFar(bytes){
  const d=new DataView(bytes),h=d.getUint32(0,true);
  const list=new Uint16Array(bytes,4+h);
  for(let i=1;i<list.length;i++)list[i]+=list[i-1];
  far={rows:JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,h))),list};
}
function ask(){
  if(asked)return;
  asked=true;
  fetch('north/people-far.bin').then(r=>{
    if(!r.ok)throw Error('Northern far figures '+r.status);
    return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
  }).then(readFar).catch(error=>{console.warn('KP figures',error);setTimeout(()=>{asked=false;},30000);});
}

function borrow(T,base,index){
  const g=new T.BufferGeometry();
  for(const key in base.attributes)g.setAttribute(key,base.attributes[key]);
  for(const key in base.morphAttributes)g.morphAttributes[key]=base.morphAttributes[key];
  g.morphTargetsRelative=base.morphTargetsRelative;
  g.setIndex(new T.BufferAttribute(index,1));
  g.boundingSphere=base.boundingSphere;
  return g;
}

function distant(T,base,key){
  const row=far?.rows[key];
  if(!far)ask();
  if(!row||row[0]!==base.index.count)return null;
  return borrow(T,base,far.list.slice(row[1],row[1]+row[2]+row[3]));
}

// Every bead, limb and panel of a figure is its own island of triangles.
function islands(base,k){
  const p=base.attributes.position,c=base.attributes.color,ix=base.index.array,n=p.count;
  const points=Array.from({length:n},(_,i)=>[p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k]);
  const up=Int32Array.from({length:n},(_,i)=>i),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i;};
  const same=new Map();
  points.forEach((q,i)=>{const key=q.map(v=>round(v*2000)).join();if(same.has(key))up[find(i)]=find(same.get(key));else same.set(key,i);});
  for(let i=0;i<ix.length;i+=3){up[find(ix[i])]=find(ix[i+1]);up[find(ix[i+2])]=find(ix[i+1]);}
  const all=new Map();
  for(let i=0;i<ix.length;i+=3){
    const r=find(ix[i]);
    let e=all.get(r);
    if(!e)all.set(r,e={tris:[],lo:[1e9,1e9,1e9],hi:[-1e9,-1e9,-1e9],rgb:[c.getX(ix[i]),c.getY(ix[i]),c.getZ(ix[i])]});
    const t=[ix[i],ix[i+1],ix[i+2]];
    e.tris.push(t);
    for(const j of t)for(let q=0;q<3;q++){e.lo[q]=min(e.lo[q],points[j][q]);e.hi[q]=max(e.hi[q],points[j][q]);}
  }
  const list=[...all.values()];
  for(const e of list){
    e.mid=e.lo.map((v,q)=>(v+e.hi[q])/2);e.size=e.hi.map((v,q)=>v-e.lo[q]);
    e.count=e.tris.length;e.light=e.rgb[0]+e.rgb[1]+e.rgb[2];
  }
  return {points,list};
}

// The same patch of cloth receives many rays and attached points.
// Compute its edges once per close-up build, in the original face order.
function surface(island,points){
  return island.surface??=island.tris.map(t=>{
    const a=points[t[0]],e=sub(points[t[1]],a),f=sub(points[t[2]],a),nn=cross(e,f);
    const D=dot(nn,nn);
    return {t,a,e,f,nn,D,length:Math.sqrt(D),span:max(hypot(...e),hypot(...f))};
  });
}

function trimmings(base,k){
  const {points,list}=islands(base,k),out=[],faces=[];
  let seed=7919;
  const rnd=()=>((seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296;
  // Colours are a multiple of the cloth below, so a new season carries over.
  const put=(island,p,n,tone,t)=>out.push({island,p,n,tone,t})-1;
  const tri=(a,b,c)=>{
    const [p,q,r]=[a,b,c].map(i=>out[i].p),n=cross(sub(q,p),sub(r,p));
    if(dot(n,out[a].n)<0)faces.push(a,c,b);else faces.push(a,b,c);
  };
  // First hit on one island only. A hand in a pocket never catches a seam.
  function hit(island,from,dir){
    let best=null,near=1e9;
    for(const face of surface(island,points)){
      const {a,e,f}=face,h=cross(dir,f),D=dot(e,h);
      if(abs(D)<1e-12)continue;
      const s=sub(from,a),u=dot(s,h)/D;
      if(u<-1e-5)continue;
      const q=cross(s,e),v=dot(dir,q)/D;
      if(v<-1e-5||u+v>1.00001)continue;
      const w=dot(f,q)/D;
      if(w<0||w>=near)continue;
      near=w;best=face;
    }
    if(!best)return null;
    const n=unit(best.nn);
    return {p:add(from,dir,near),n:dot(n,dir)>0?n.map(x=>-x):n,t:best};
  }
  // A raised cord along points on the surface.
  function cord(island,path,w,h,tone,closed=false,taper=false){
    let last=null,first=null;
    const row=(q,i)=>{
      const a=path[closed?(i+path.length-1)%path.length:max(0,i-1)],b=path[closed?(i+1)%path.length:min(path.length-1,i+1)];
      const side=unit(cross(q.n,sub(b.p,a.p))),f=taper?sin(PI*(.12+.76*i/(path.length-1))):1;
      return [put(island,add(add(q.p,side,-w*f),q.n,.0003),unit(add(q.n,side,-.8)),tone,q.t),
        put(island,add(q.p,q.n,h*f),q.n,tone,q.t),put(island,add(add(q.p,side,w*f),q.n,.0003),unit(add(q.n,side,.8)),tone,q.t)];
    };
    const join=(a,b)=>{for(let j=0;j<2;j++){tri(a[j],a[j+1],b[j]);tri(a[j+1],b[j+1],b[j]);}};
    path.forEach((q,i)=>{if(!q){last=null;return;}const r=row(q,i);if(last)join(last,r);first??=r;last=r;});
    if(closed&&last&&last!==first)join(last,first);
  }
  const line=(island,from,dir,w,h,tone)=>{const q=from.map(p=>hit(island,p,dir)).filter(Boolean);if(q.length>1)cord(island,q,w,h,tone);};
  function ring(island,y,w,h,tone,n=26){
    const c=[island.mid[0],y,island.mid[2]],q=[];
    for(let i=0;i<n;i++){const t=2*PI*i/n,d=[cos(t),0,sin(t)],r=hit(island,add(c,d,.8),d.map(v=>-v));if(!r)return;q.push(r);}
    cord(island,q,w,h,tone,true);
  }
  function tube(island,path,r,tone,n=5){
    let last;
    path.forEach((p,i)=>{
      const d=unit(sub(path[min(path.length-1,i+1)],path[max(0,i-1)])),u=unit(cross(d,abs(d[1])<.9?[0,1,0]:[1,0,0])),v=cross(d,u);
      const size=r*(i===path.length-1?.55:1),row=[];
      for(let j=0;j<n;j++){const t=2*PI*j/n,m=add(u.map(x=>x*cos(t)),v,sin(t));row.push(put(island,add(p,m,size),m,tone));}
      if(last)for(let j=0;j<n;j++){const q=(j+1)%n;tri(last[j],row[j],last[q]);tri(last[q],row[j],row[q]);}
      last=row;
    });
    for(const [row,p,n0] of [[last,path.at(-1),unit(sub(path.at(-1),path.at(-2)))]]){
      const c=put(island,add(p,n0,r*.5),n0,tone);
      for(let j=0;j<n;j++)tri(row[j],row[(j+1)%n],c);
    }
  }
  // Raised locks and creases, spread by area. Each one is laid back on the
  // surface point by point, so it bends round the head or the limb.
  function strokes(island,count,{centre,flow,length,width,lift,tones,where}){
    const area=[];
    let sum=0;
    for(const t of island.tris){
      const [a,b,c]=t.map(i=>points[i]),n=cross(sub(b,a),sub(c,a)),m=a.map((v,q)=>(v+b[q]+c[q])/3);
      if(where&&!where(m))continue;
      sum+=hypot(...n);area.push([sum,a,b,c,unit(n)]);
    }
    for(let i=0;i<count&&sum;i++){
      const at=(i+rnd())/count*sum,[,a,b,c,n0]=area.find(e=>e[0]>=at);
      let u=rnd(),v=rnd();
      if(u+v>1){u=1-u;v=1-v;}
      const p=a.map((x,q)=>x+(b[q]-x)*u+(c[q]-x)*v),n=dot(n0,sub(p,centre(p)))<0?n0.map(x=>-x):n0;
      const L=length*(.7+.6*rnd()),path=[];
      let q={p,n};
      for(let j=0;j<5;j++){
        q=hit(island,add(q.p,q.n,.03),q.n.map(x=>-x));
        if(!q)break;
        path.push(q);
        q={p:add(q.p,flat(flow(q.p,q.n),q.n),L/4),n:q.n};
      }
      if(path.length>2)cord(island,path,width*(.7+.6*rnd()),lift,tones[Math.floor(rnd()*tones.length)],false,true);
    }
  }

  const within=(e,p,r)=>hypot(...sub(e.mid,p))<r;
  const alike=(a,b)=>abs(a.rgb[0]-b.rgb[0])+abs(a.rgb[1]-b.rgb[1])+abs(a.rgb[2]-b.rgb[2])<.12;
  const heads=list.filter(e=>e.count===116&&e.size[1]>.15&&e.size[1]<.24&&e.light>.7);
  for(const head of heads){
    const eyes=list.filter(e=>e.count===32&&e.light<.25&&e.size[1]<.016&&e.mid[1]>head.lo[1]&&e.mid[1]<head.hi[1]&&within(e,head.mid,.15));
    if(eyes.length!==2)continue;
    const [e0,e1]=eyes,brow=e0.mid.map((v,q)=>(v+e1.mid[q])/2);
    const right=unit(sub(e1.mid,e0.mid)),front=flat(sub(brow,head.mid),right);
    front[1]=0;
    const ahead=unit(front),glasses=list.some(e=>e.count===68&&e.light<.1&&within(e,e0.mid,.03));
    if(!glasses)for(const e of eyes){
      const s=dot(sub(e.mid,brow),right)>0?1:-1,arc=(dy,r)=>[-1,-.5,0,.5,1].map(t=>add(add(add(e.mid,right,t*r),[0,1,0],dy*(1-.75*t*t)),ahead,.05));
      const back=ahead.map(v=>-v);
      line(head,arc(.0085,.0165),back,.0012,.0048,.22);
      line(head,arc(.0135,.0175),back,.0008,.0016,.72);
      line(head,arc(-.0075,.0125),back,.0007,.0015,.74);
      const glint=add(add(add(e.mid,right,s*-.0035),[0,1,0],.0018),ahead,.0046);
      const c=put(e,add(glint,ahead,.0006),ahead,-1),q=[0,1,2,3,4].map(i=>put(e,add(add(glint,right,.0022*cos(i*1.257)),[0,1,0],.0022*sin(i*1.257)),ahead,-1));
      for(let i=0;i<5;i++)tri(c,q[i],q[(i+1)%5]);
    }
    for(const s of [-1,1]){
      // Nostril, and the fold inside the ear.
      const nose=add(add(add(brow,right,s*.0065),[0,1,0],-.033),ahead,.06);
      line(head,[nose,add(nose,right,s*.0045)],ahead.map(v=>-v),.0018,.0012,.42);
      const ear=list.find(e=>e.count===32&&e.light>.5&&e.size[1]>.035&&e.size[1]<.08&&within(e,head.mid,.13)&&dot(sub(e.mid,head.mid),right)*s>.05);
      if(ear)line(ear,[-.6,-.2,.3,.7].map(t=>add(add(add(ear.mid,[0,1,0],t*ear.size[1]*.5),ahead,-.004+.006*(1-t*t)),right,s*.05)),right.map(v=>-v*s),.0016,.0022,.68);
    }
    const hair=list.filter(e=>e!==head&&e.count>=24&&e.light<.12&&e.rgb[0]>=e.rgb[2]*.6&&e.hi[1]<head.hi[1]+.09&&within(e,head.mid,.2)&&e.size[1]>.03&&e.count!==32&&
      (e.mid[1]>brow[1]+.03||dot(sub(e.mid,head.mid),ahead)<.05));
    const hat=list.some(e=>e.count>=40&&e.mid[1]>head.hi[1]-.045&&within(e,head.mid,.2)&&!hair.includes(e)&&!(e.light<.12&&e.count>100));
    const crown=add(head.mid,[0,1,0],.03),dome=add(crown,ahead,-.02);
    for(const e of hair)strokes(e,round(e.count*.3),{centre:()=>e.count>100?crown:e.mid,
      flow:p=>add(sub(p,dome),[0,-1,0],.05),length:.075,width:.0034,lift:.0026,tones:[1.7,2.3,.6,2.8],
      where:p=>!hat||p[1]<head.hi[1]-.045});
    // Fingers curl round the end of the palm, away from the thumb and back.
    const body=list.filter(e=>hypot(e.mid[0]-head.mid[0],e.mid[2]-head.mid[2])<.62);
    for(const palm of body.filter(e=>e.count===52&&alike(e,head)&&e.mid[1]<head.lo[1])){
      const wrist=body.filter(e=>e.count===24&&alike(e,palm)&&within(e,palm.mid,.11)).sort((a,b)=>hypot(...sub(a.mid,palm.mid))-hypot(...sub(b.mid,palm.mid)))[0];
      const thumb=body.filter(e=>e.count===32&&alike(e,palm)&&within(e,palm.mid,.08)).sort((a,b)=>hypot(...sub(a.mid,palm.mid))-hypot(...sub(b.mid,palm.mid)))[0];
      if(!wrist||hypot(...sub(palm.mid,wrist.mid))<.008)continue;
      const a=unit(sub(palm.mid,wrist.mid)),t=flat(thumb?sub(thumb.mid,palm.mid):ahead,a),b=cross(a,t);
      const reach=v=>max(...palm.tris.flat().map(i=>dot(sub(points[i],palm.mid),v)));
      const A=reach(a),B=reach(t),W=reach(b);
      for(let j=0;j<4;j++){
        const o=(j-1.5)/1.95,s=Math.sqrt(1-o*o*.8);
        tube(palm,[-.35,.35,.95,1.5,2.05].map(f=>add(add(add(palm.mid,b,o*W),a,A*s*cos(f)*1.02),t,B*s*sin(f)*.98)),W*.27,j%2?.93:1);
      }
    }
    for(const e of body){
      const [w,h,d]=e.size,foot=e.count===68&&h>.07&&h<.105&&max(w,d)>.15&&e.lo[1]<head.lo[1]-1;
      if(foot){
        let toe=[0,0,0];
        for(const p of e.tris.flat().map(i=>points[i])){const v=[p[0]-e.mid[0],0,p[2]-e.mid[2]];if(hypot(...v)>hypot(...toe))toe=v;}
        toe=unit(toe);
        if(dot(toe,ahead)<0)toe=toe.map(v=>-v);
        const side=cross([0,1,0],toe),top=[e.mid[0],e.hi[1]+.1,e.mid[2]];
        {
          for(let j=0;j<4;j++){
            const at=.036+j*.0165;
            line(e,[-1,-.4,.2,1].map(t=>add(add(top,toe,at+(j%2?.0045:-.0045)*t),side,t*.025)),[0,-1,0],.0026,.0034,2.6);
          }
          for(const s of [-1,1])line(e,[0,1,2,3,4].map(t=>add(add(top,toe,.03+.012*t),side,s*(.028+.0012*t))),[0,-1,0],.0018,.0022,.45);
          line(e,[-1,-.6,-.2,.2,.6,1].map(t=>add(add(top,toe,.112-.018*t*t),side,t*.043)),[0,-1,0],.0016,.0022,.5);
        }
      }else if(h>.8&&h<1&&w<.32&&d<.32&&e.lo[1]<head.lo[1]-1.05&&e.count>70&&e.count<130){
        // Pressed crease, outer seam, hem and the folds behind the knee.
        const go=[.1,.2,.32,.42,.52,.62,.72,.82].map(t=>[e.mid[0],e.lo[1]+h*t,e.mid[2]]);
        const inner=body.find(q=>q!==e&&q.count===e.count&&abs(q.size[1]-h)<.03);
        const out0=inner?flat([e.mid[0]-inner.mid[0],0,e.mid[2]-inner.mid[2]],ahead):right;
        line(e,go.map(p=>add(p,ahead,.4)),ahead.map(v=>-v),.0022,.0032,1.35);
        line(e,go.map(p=>add(p,out0,.4)),out0.map(v=>-v),.0014,.0018,.6);
        ring(e,e.lo[1]+.034,.0014,.0018,.62,18);
        strokes(e,9,{centre:p=>[e.mid[0],p[1],e.mid[2]],flow:(p,n)=>add(cross([0,1,0],n),[0,1,0],.35),length:.09,width:.01,lift:.0032,tones:[1.05,.9],
          where:p=>abs(p[1]-e.lo[1]-h*.46)<.13||p[1]<e.lo[1]+.13||p[1]>e.hi[1]-.12});
      }else if(h>.42&&h<.72&&w>.24&&d>.2&&e.count>150&&e.count<240&&e.hi[1]<head.lo[1]+.09&&e.hi[1]>head.lo[1]-.2){
        // Hem, side seams, the back seam and the pull of cloth at the waist.
        ring(e,e.lo[1]+.018,.0014,.002,.6);ring(e,e.lo[1]+.028,.0011,.0016,.68);
        const go=[.08,.2,.34,.48,.62,.74].map(t=>[e.mid[0],e.lo[1]+h*t,e.mid[2]]);
        for(const v of [right,right.map(x=>-x),ahead.map(x=>-x)])line(e,go.map(p=>add(p,v,.5)),v.map(x=>-x),.0016,.002,.6);
        strokes(e,13,{centre:p=>[e.mid[0],p[1],e.mid[2]],flow:(p,n)=>add(cross([0,1,0],n),[0,1,0],dot(sub(p,e.mid),right)>0?.55:-.55),length:.11,width:.011,lift:.0034,tones:[1.05,.9],
          where:p=>abs(p[1]-e.lo[1]-h*.36)<.11||p[1]>e.lo[1]+h*.7&&p[1]<e.lo[1]+h*.88&&dot(sub(p,e.mid),ahead)<0});
      }else if(e.count===136){
        // Creases inside and outside the bend of a sleeve.
        strokes(e,9,{centre:p=>[e.mid[0],p[1],e.mid[2]],flow:(p,n)=>cross(n,[0,1,0]),length:.06,width:.008,lift:.003,tones:[1.05,.9],
          where:p=>within({mid:p},e.mid,.11)});
      }
    }
  }
  return {points,out,faces};
}

// Tie every added point to the nearest triangle of the piece it lies on.
// A nod, a raised arm or a new coat colour then carries it along.
function detailed(T,base,k){
  const {points,out,faces}=trimmings(base,k);
  if(!out.length)return null;
  const n=base.attributes.position.count,total=n+out.length;
  if(total>65535)return null;
  const ties=out.map(({island,p,t:own})=>{
    let best,near=1e9;
    for(const {t,a,e,f,nn,D,length,span} of own?[own]:surface(island,points)){
      if(D<1e-16)continue;
      const w=sub(p,a);
      const v=dot(cross(w,f),nn)/D,u=dot(cross(e,w),nn)/D,h=dot(w,nn)/length;
      const over=max(0,-u,-v,u+v-1)*span,gap=hypot(h,over);
      if(gap<near){near=gap;best=[t,v,u,h];}
    }
    return best;
  });
  const grow=(a,write)=>{
    const array=new a.array.constructor(total*a.itemSize);
    array.set(a.array);
    write(array,a);
    return new T.BufferAttribute(array,a.itemSize,a.normalized);
  };
  // Work in the units of the file. Small raised details need more than
  // whole millimetres, so only the enlarged copy uses floats.
  const place=(read,write)=>{
    const planes=new Map();
    ties.forEach(([t,u,v,h],i)=>{
      let plane=planes.get(t);
      if(!plane){
        const a=read(t[0]),e=sub(read(t[1]),a),f=sub(read(t[2]),a);
        plane={a,e,f,nn:unit(cross(e,f))};
        planes.set(t,plane);
      }
      const {a,e,f,nn}=plane;
      write(i,[0,1,2].map(q=>a[q]+e[q]*u+f[q]*v+nn[q]*h/k));
    });
  };
  const P=base.attributes.position,xyz=(a,i)=>[a.getX(i),a.getY(i),a.getZ(i)];
  const rest=new Float32Array(total*3);
  rest.set(P.array);
  place(i=>xyz(P,i),(i,p)=>rest.set(p,3*(n+i)));
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(rest,3));
  for(const key in base.attributes){
    if(key==='position')continue;
    g.setAttribute(key,grow(base.attributes[key],(array,a)=>out.forEach((q,i)=>{
      for(let c=0;c<a.itemSize;c++)array[(n+i)*a.itemSize+c]=key==='normal'?q.n[c]*(a.normalized?127:1):a.array[ties[i][0][0]*a.itemSize+c];
    })));
  }
  for(const key in base.morphAttributes)g.morphAttributes[key]=base.morphAttributes[key].map(m=>{
    if(key!=='position')return grow(m,(array,a)=>ties.forEach(([t],i)=>{for(let c=0;c<3;c++)array[3*(n+i)+c]=a.array[3*t[0]+c];}));
    const array=new Float32Array(total*3);
    array.set(m.array);
    const rel=base.morphTargetsRelative;
    place(i=>rel?add(xyz(P,i),xyz(m,i)):xyz(m,i),(i,p)=>{for(let c=0;c<3;c++)array[3*(n+i)+c]=p[c]-(rel?rest[3*(n+i)+c]:0);});
    return new T.BufferAttribute(array,3);
  });
  g.morphTargetsRelative=base.morphTargetsRelative;
  g.boundingSphere=base.boundingSphere;
  const index=new Uint16Array(faces.length+base.index.count);
  for(let i=0;i<faces.length;i++)index[i]=faces[i]+n;
  index.set(base.index.array,faces.length);
  g.setIndex(new T.BufferAttribute(index,1));
  g.userData.extra=faces.length;
  g.userData.paint=repaint(base,g,n,out,ties);
  return g;
}

// Recolouring only needs the source vertex and tint of each extra point.
// Leave temporary coordinates, triangle lists and bind data out of this closure.
function repaint(base,g,n,out,ties){
  const source=Uint16Array.from(ties,([t])=>t[0]);
  const tones=Float64Array.from(out,q=>q.tone);
  return ()=>{
    const from=base.attributes.color,to=g.attributes.color,top=to.normalized?255:1;
    to.array.set(from.array);
    for(let i=0;i<source.length;i++){
      const t=source[i],tone=tones[i];
      for(let c=0;c<3;c++)to.array[3*(n+i)+c]=min(1,tone<0?.95:from.array[3*t+c]/top*tone)*top;
    }
    to.needsUpdate=true;
  };
}
/** Show the version that suits distance d. key names the row of the far list,
 * or null for a stand that already has its own outline for far away. k is metres per unit. */
export function figureTier(T,mesh,d,key,k=1,low=plainView()){
  const was=mesh.userData.tier??1,base=baseOf(mesh);
  // The PC renderer reads this mesh as its source, so keep the full figure there.
  const tier=globalThis.__koopActivities?1:!low&&d<NEAR+(was===2)?2:!key||d<FAR+(was>0)*2?1:0;
  mesh.userData.tier=tier;
  const g=show(mesh,tier,()=>tier?detailed(T,base,k):distant(T,base,key));
  if(g===base)return tier;
  // Winter coats sit at the end of the list and are switched by the range.
  const range=base.drawRange.count,color=base.attributes.color.version;
  if(tier===2){
    if(g.userData.color!==color){g.userData.color=color;g.userData.paint();}
    g.setDrawRange(0,range===Infinity?Infinity:range+g.userData.extra);
  }else{
    const row=far.rows[key];
    g.setDrawRange(0,range<base.index.count?row[2]:Infinity);
  }
  return tier;
}
