// Walls, roofs, pictures and lettering round a mapped outline, for towers built with kit() of severance-towers.mjs.
import { hash } from './namsan-hotels.mjs';
import { width } from './severance-towers.mjs';

const {floor,min,max,hypot}=Math;
const area=q=>q.reduce((s,[a,b],i)=>{const [c,d]=q[(i+1)%q.length];return s+a*d-c*b;},0);
export const turn=q=>area(q)>0?q:[...q].reverse(); // clockwise on the map
// A ring, clockwise on the map, whose wall i is moved in by d(i) metres.
export const insetEach=(q,d)=>{const n=q.length,line=i=>{const a=q[i],b=q[(i+1)%n],l=hypot(b[0]-a[0],b[1]-a[1]),e=(b[0]-a[0])/l,f=(b[1]-a[1])/l,m=d(i);return [a[0]-f*m,a[1]+e*m,e,f];};
  return q.map((_,i)=>{const [a,b,e,f]=line((i+n-1)%n),[c,g,h,k]=line(i),D=e*k-f*h;if(Math.abs(D)<1e-6)return [c,g];const s=((c-a)*k-(g-b)*h)/D;return [a+e*s,b+f*s];});};

export function ringWalls({strip,roof,put,write,uv}) {
  const each=(q,fn)=>q.forEach((p,i)=>fn(strip(p,q[(i+1)%q.length]),i));
  const deck=(q,y,name='roof')=>roof(q,y,uv(name).slice(0,3));
  const plain=(q,y,Y,name,d=0)=>each(q,s=>s.surface(0,s.length,y,Y,d,uv(name)));
  // Walls round a ring. The picture, W metres wide, runs on over the corners. name(t) may end in ~ for a picture seen turned round.
  const wrap=(q,y,Y,name,W,V=1,skip=()=>false)=>{
    let run=0;
    each(q,(s,i)=>{const L=s.length;
      if(!skip(i))for(let a=0;a<L-.01;){const t=floor((run+a)/W+1e-6),b=min(L,(t+1)*W-run), l=1-((run+a)/W-t), r=1-((run+b)/W-t);
        const [pic,turned]=name(t).split('~'), from=max(0,r), to=min(1,l);
        if(b-a>.02)put(s,a,b,y,Y,0,pic,turned===undefined?from:1-from,turned===undefined?to:1-to,0,V); a=max(b,a+.02);}
      run+=L;});
  };
  // One of n drawings of a kind, chosen by place.
  const pick=(name,n,y,seed=0)=>t=>name+floor(hash(t+seed,floor(y*3)+seed)*n);
  // Number of the wall that looks most nearly towards a direction (east, south).
  const facing=(q,x,z)=>{let best=0,top=-1/0;each(q,(s,i)=>{const [a,,b]=s.p(0,0,0),[c,,d]=s.p(0,0,1),v=((c-a)*x+(d-b)*z)*s.length;if(v>top){top=v;best=i;}});return best;};
  const wall=(q,i)=>strip(q[i],q[(i+1)%q.length]);
  // A low wall round a roof, and the roof inside it.
  const rim=(q,y,d,h,name)=>{const r=inner(q,d);each(q,s=>s.cap(0,s.length,y,-d,0,uv(name)));plain([...r].reverse(),y-h,y,name);deck(r,y-h);};
  const inner=(q,d)=>q.map((p,i)=>{const a=q.at(i-1),b=q[(i+1)%q.length],n=([x,z],[u,v])=>{const l=hypot(u-x,v-z);return [(z-v)/l,(u-x)/l];},[e,f]=n(a,p),[g,h]=n(p,b),k=max(.4,1+e*g+f*h);return [p[0]+(e+g)*d/k,p[1]+(f+h)*d/k];});
  const sign=(s,text,K,y,ink,d=.25,shift=0,weight=.8)=>{const from=s.length/2+width(text,K)/2+shift;write((m,h)=>s.p(from-m,h,d),text,K,y,ink,weight);};
  // Letters below each other.
  const column=(s,text,K,y,ink,at,d=.25,step=16,weight=.8)=>[...text].forEach((c,i)=>{const from=at+width(c,K)/2;write((m,h)=>s.p(from-m,h,d),c,K,y-i*step*K,ink,weight);});
  // Letters along several short walls of a bow, first the walls and then the place of the last letter from the start of the bow.
  const bow=(walls,text,K,y,ink,end,d=.25,weight=.8)=>{const full=end+width(text,K);
    write((m,h)=>{let l=full-m,i=0;while(i<walls.length-1&&l>walls[i].length)l-=walls[i++].length;return walls[i].p(l,h,d);},text,K,y,ink,weight);};
  return {each,deck,plain,wrap,pick,facing,wall,rim,inner,sign,column,bow};
}
