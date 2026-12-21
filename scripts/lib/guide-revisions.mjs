// B2 525/212 surveys from neighbouring releases can use different IDs
// for the same dashed white guide. Compare original centimetre vertices
// only after each record has independently passed the A2 height checks.
const {abs,floor,hypot,max,min}=Math;
function station([x,z,h],path) {
  let best=Infinity,at;
  for(let i=1;i<path.length;i++) {
    const [a,b,H,s]=path[i-1],[X,Z,Y,t]=path[i];
    const u=X-a,v=Z-b,len=u*u+v*v;
    if(!len)continue;
    const f=max(0,min(1,((x-a)*u+(z-b)*v)/len));
    const d=(x-a-f*u)**2+(z-b-f*v)**2;
    // Overlap the 20 cm strokes and stay on the same survey level.
    if(d<best && d<=15**2 && abs(h-H-f*(Y-H))<=45) {
      best=d;
      at=s+f*(t-s);
    }
  }
  return at;
}

function sameGuide(a,b) {
  const gap=(p,q)=>hypot(p[0]-q[0],p[1]-q[1]);
  if(gap(a[0],b[0])>150 || gap(a.at(-1),b.at(-1))>150)return false;
  if(a.at(-1)[3]>b.at(-1)[3])[a,b]=[b,a];
  if(a.at(-1)[3]<.9*b.at(-1)[3])return false;
  // The shorter survey must follow the longer one in order. Check the
  // return projection too, so a bend between sparse vertices survives.
  let start,end=-1;
  for(const p of a) {
    const s=station(p,b);
    if(s==null || s<end)return false;
    start??=s;
    end=s;
  }
  if(end<=start)return false;
  for(const p of b)if(p[3]>start && p[3]<end && station(p,a)==null)return false;
  return true;
}

export function olderGuides(lines) {
  const grid=new Map(),old=new Set();
  const white=lines.filter(q=>q.style===0 && /^[1-9]\d{7}$/.test(q.date));
  const key=(i,j)=>i*1e6+j;
  next:for(const q of white.sort((a,b)=>b.date-a.date)) {
    const [x,z]=q.points[0],i=floor(x/150),j=floor(z/150);
    for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++) {
      for(const r of grid.get(key(u,v))||[])if(+r.date>+q.date && sameGuide(q.points,r.points)) {
        old.add(q);
        continue next;
      }
    }
    const k=key(i,j);
    if(!grid.has(k))grid.set(k,[]);
    grid.get(k).push(q);
  }
  return old;
}
