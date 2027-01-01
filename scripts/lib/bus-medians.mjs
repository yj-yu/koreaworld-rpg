// Ground bus lanes in both directions with measured yellow boundaries.
// Coordinates, lengths and elevation differences are in centimetres.
const {min,max,hypot,abs,floor,ceil}=Math;
const cell=(x,z)=>floor(x/1600)*1e6+floor(z/1600);
export function grid() {
  const g=new Map();
  function add([x,z,X,Z],r,item) {
    for(let i=floor((x-r)/1600);i<=floor((X+r)/1600);i++)
      for(let j=floor((z-r)/1600);j<=floor((Z+r)/1600);j++) {
        const k=i*1e6+j;
        if(!g.has(k))g.set(k,[]);
        g.get(k).push(item);
      }
  }
  function nearby([x,z,X,Z],pad) {
    for(let i=floor((x-pad)/1600);i<=floor((X+pad)/1600);i++)
      for(let j=floor((z-pad)/1600);j<=floor((Z+pad)/1600);j++)
        if(g.has(i*1e6+j))return true;
    return false;
  }
  return {add,nearby,at:(x,z)=>g.get(cell(x,z))||[]};
}
export function path(line) {
  let x=0,z=0,h=0,d=0;
  const p=[];
  for(let i=0;i<line.length;i+=3) {
    x+=line[i];z+=line[i+1];h+=line[i+2];
    if(i)d+=hypot(line[i],line[i+1]);
    p.push([x,z,h,d]);
  }
  return p;
}
function segment(p,i) {
  const [x,z,h,d]=p[i-1],[X,Z,H,D]=p[i],len=D-d;
  return {x,z,h,len,u:(X-x)/len,v:(Z-z)/len,w:(H-h)/len};
}
export function spread(index,p,r,props) {
  for(let i=1;i<p.length;i++){
    const [x,z]=p[i-1],[X,Z]=p[i],s=segment(p,i);
    if(s.len>1)index.add([min(x,X),min(z,Z),max(x,X),max(z,Z)],r,{...s,...props});
  }
}
// Keep enough room for the inner edge of either carriageway. Measure
// the nearest point of each kerb, including the ends of small islands.
function clearance(x,z,p) {
  let inside=false,d=640**2;
  for(let j=1;j<p.length;j++) {
    const [a,b]=p[j-1],[A,B]=p[j];
    if((b>z)!==(B>z) && a+(A-a)*(z-b)/(B-b)>x)inside=!inside;
    const u=A-a,v=B-b,t=min(1,max(0,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
    d=min(d,(x-a-t*u)**2+(z-b-t*v)**2);
  }
  return inside?0:Math.sqrt(d);
}

// A platform at the end of an otherwise clear section must not narrow
// the entire approach. Store adjacent paths with a shared endpoint.
// Choose the split that recovers the most usable area, keeping at
// least seven intervals on each side.
function splitAtKerb(run,result) {
  if(run.length<8)return;
  const last=run.length-1,after=[];
  let d=585;
  for(let i=last;i>=0;i--)after[i]=d=min(d,run[i][5]);
  let best=0,cut=0,before=585;
  for(let i=0;i<=last-7;i++) {
    before=min(before,run[i][5]);
    if(i<7 || abs(before-after[i])<50)continue;
    const gain=(before-d)*i+(after[i]-d)*(last-i);
    if(gain>best){best=gain;cut=i;}
  }
  if(!cut){result.push(run);return;}
  splitAtKerb(run.slice(0,cut+1),result);
  splitAtKerb(run.slice(cut),result);
}

// Two consecutive ground links can be labelled as ordinary at a survey
// boundary. A blue line alone can also be a kerbside bus lane. Check that
// it actually separates two first lanes along the whole inner link.
function divided({p,line},borders,links) {
  const index=grid();
  let count=0;
  for(const [right,date,blue] of borders.get(p[0])||[]) {
    const outside=links.get(right),q=outside?.p;
    if(!q || q[10]!=='6' || q[3] || !q[4] || q[6]!==p[6] || q[7]!==p[7] ||
        date!==p[13] || date!==q[13])continue;
    const outer=grid();
    spread(outer,outside.line,480,{});
    spread(index,blue,600,{outer,date});
    count++;
  }
  if(!count)return false;
  for(let k=1;k<line.length;k++) {
    const {x,z,h,u,v,w,len}=segment(line,k),n=ceil(len/95);
    if(!(len>0))return false;
    for(let j=0;j<=n;j++) {
      const t=len*j/n,X=x+t*u,Z=z+t*v,H=h+t*w;
      function offset(b) {
        const dot=u*b.u+v*b.v;
        if(dot<.985)return;
        const d=((X-b.x)*u+(Z-b.z)*v)/dot;
        if(d< -20 || d>b.len+20 || abs(H-b.h-d*b.w)>30)return;
        return (b.z+d*b.v-Z)*u-(b.x+d*b.u-X)*v;
      }
      if(!index.at(X,Z).some(blue=>{
        const a=offset(blue);
        if(!(a>=110 && a<=225))return false;
        return blue.outer.at(X,Z).some(lane=>{
          const w=offset(lane)-a;
          return w>=110 && w<=225;
        });
      }))return false;
    }
  }
  return index;
}

// Require a unique dedicated continuation in both directions at the
// exact A2 nodes. Allow one more verified link across a section split.
function bridgeLanes(links,borders,accept) {
  const starts=new Map(),ends=new Map(),candidates=[];
  const unique=(map,k,value)=>map.set(k,map.has(k)?null:value);
  for(const link of links.values())if(link) {
    const {p}=link;
    unique(starts,p[1],link);
    unique(ends,p[2],link);
    if(p[10]!=='6' || !p[6] || p[3] || p[4])continue;
    link.divided=divided(link,borders,links);
    if(link.divided)candidates.push(link);
  }
  function through(a,forward,first=true) {
    const b=(forward?starts:ends).get(a.p[forward?2:1]);
    if(!b || a===b)return false;
    const x=forward?a.line:b.line,y=forward?b.line:a.line;
    const [X,Z,H]=x.at(-1),[U,V,Y]=y[0];
    const s=segment(x,x.length-1),r=segment(y,1);
    if(hypot(X-U,Z-V)>4 || abs(H-Y)>20 || !(s.u*r.u+s.v*r.v>=.985))return false;
    return b.p[10]==='4' || first && b.divided && a.p[13]===b.p[13] && through(b,forward,false);
  }
  for(const link of candidates)if(through(link,false) && through(link,true))accept(link);
}

export function busSurvey() {
  const ids=new Set(),lanes=grid(),borders=new Map(),links=new Map(),inferred=new Map();
  function boundary([id,kind,type,left,right,date],parts) {
    if(kind!=='504' || type!=='311' || !id || !left || !right || !date || left===right)return;
    if(!borders.has(left))borders.set(left,[]);
    for(const line of parts)borders.get(left).push([right,date,path(line)]);
    links.set(left,undefined);
    links.set(right,undefined);
  }
  function include(p,line) {
    ids.add(p[0]);
    spread(lanes,line,460,{id:p[0],date:p.at(-1),from:p[1],to:p[2]});
  }
  function add(p,parts) {
    if(!p[0] || p[8]!=='1')return;
    const bus=p[10]==='4',id=p[0];
    if(!bus && !links.has(id))return;
    const first=parts.length===1?path(parts[0]):null;
    if(bus)for(const line of parts)include(p,first||path(line));
    const ok=links.get(id)===undefined && p[1] && p[2] && p[11]===1 && p[13] &&
      first?.length>1;
    links.set(id,ok?{p,line:first}:null);
  }
  function collect(scan) {
    bridgeLanes(links,borders,({p,line,divided})=>{inferred.set(p[0],divided);include(p,line);});
    return medians(scan,ids,lanes,inferred);
  }
  return {boundary,add,medians:collect,inferred};
}

function medians(scan,ids,lanes,inferred) {
  const marks=grid(),areas=grid(),paths=[];
  // Both single (111) and double (121) yellow markings can occur as
  // two records, one per direction. The bus link is on the right.
  scan('B2',(_,[id,kind,type,,link,date],parts)=>{
    if(!id || kind!=='501' || !ids.has(link) || !date || type!=='111' && type!=='121')return;
    for(const line of parts) {
      const p=path(line);
      if(p.length<2)continue;
      paths.push({id,type,link,date,p});
      spread(marks,p,210,{id,link,date,type});
    }
  });
  scan('A4',(bounds,[,sub],parts)=>{
    if((sub==='3' || sub==='4') && lanes.nearby(bounds,640))
      for(const polygon of parts)areas.add(bounds,640,path(polygon[0]));
  });
  const result=[];
  for(const {id,type,link,date,p} of paths) {
    const len=p.at(-1)[3],n=ceil(len/95);
    if(n<7)continue;
    let k=1,run=[],parts=[];
    function close(continuing=false) {
      if(run.length>1)parts.push(run);
      run=[];
      if(continuing)return;
      // The evidence threshold applies to a continuous measurement,
      // before splitting it to encode the changing line separation.
      // Keep short pieces only when attached to a sustained section.
      // A gradual taper may have fewer than seven intervals in every
      // piece, even though the underlying measurement is continuous.
      if(parts.reduce((n,p)=>n+p.length-1,0)>=7)for(const p of parts) {
        if(p.length>=8)splitAtKerb(p,result);
        else result.push(p);
      }
      parts=[];
    }
    for(let i=0;i<=n;i++) {
      const d=len*i/n;
      while(k<p.length-1 && p[k][3]<d)k++;
      const {x:a,z:b,h:y,u,v,w}=segment(p,k),delta=d-p[k-1][3];
      const x=a+u*delta,z=b+v*delta,h=y+w*delta;
      // Intersect at a common perpendicular station in plan and
      // interpolate both source elevations there. Reject stale links.
      const sample=(s,dir,lane=false)=>{
        const dot=u*s.u+v*s.v;
        if(dir*dot<.985 || date!==s.date)return;
        const t=((x-s.x)*u+(z-s.z)*v)/dot;
        if(abs(h-s.h-s.w*t)>35)return;
        if(t<-.5 || t>s.len+.5) {
          // An A2 node can be a few centimetres before the corresponding
          // B2 split. Only continue along an aligned link at this exact node.
          if(!lane || t< -60 || t>s.len+60)return;
          const node=t>0?s.to:s.from;
          const end=t>0?s.len:0,dx=s.x+end*s.u,dz=s.z+end*s.v,dy=s.h+end*s.w;
          if(!node || !lanes.at(x,z).some(p=>{
            if(node!==(t>0?p.from:p.to))return false;
            if(s.id===p.id || p.date!==date || s.u*p.u+s.v*p.v<.985)return false;
            const along=t>0?0:p.len;
            return hypot(p.x+p.u*along-dx,p.z+p.v*along-dz)<=4 && abs(p.h+along*p.w-dy)<20;
          }))return;
        }
        return (z-s.z-t*s.v)*u-(x-s.x-t*s.u)*v;
      };
      // Positive offsets are to the left. Visit the pair once by ID,
      // even when the opposite direction splits at different nodes.
      let pair,width=0;
      for(const s of marks.at(x,z)) {
        if(s.link===link)continue;
        const q=sample(s,-1);
        if(q>=-12 && q<=195 && (!pair || abs(q)<abs(width))) {
          pair=s;width=q;
        }
      }
      // A lone 121 can represent both sides. A lone 111 cannot.
      // An inferred lane never supplies both sides, even for a double marking.
      if(!pair && (type!=='121' || inferred.has(link)) || pair && (id>pair.id ||
          inferred.has(link) && inferred.has(pair.link) ||
          width<13 && type==='111' && pair.type==='111')) {
        close();continue;
      }
      let right,left;
      for(const s of lanes.at(x,z)) {
        const self=s.id===link;
        if(!self && pair && s.id!==pair.link)continue;
        const q=sample(s,self?1:-1,true);
        if(self && q<=-110 && q>=-236)right=min(right??Infinity,-q);
        if(!self && q-width>=110 && q-width<=236)left=min(left??Infinity,q-width);
      }
      const X=x+width*v/2,Z=z-width*u/2;
      if(!left || !right){close();continue;}
      let space=640;
      for(const polygon of areas.at(X,Z))space=min(space,clearance(X,Z,polygon));
      if(space<=270){close();continue;}
      // Limit drift in the separation within one stored section.
      // A shared endpoint avoids a seam in the simplified paths.
      const gap=width>=13?width:0;
      if(run.length>=96 || run.length && abs(gap-run[0][2])>12) {
        const last=run.at(-1);
        const continuous=!!gap===!!last[2] && abs(gap-last[2])<=15;
        close(continuous);
        if(continuous)run.push(last);
      }
      const row=[X,Z,gap,left,right,space,h,date];
      // The mean of two A2 offsets underestimates the lane beside a
      // platform when its centreline runs close to the median. Take the
      // 501 to 504 distance on the confirmed side where it is available.
      const own=inferred.get(link),blue=own||inferred.get(pair?.link);
      if(blue)for(const s of blue.at(x,z)) {
        const q=sample(s,own?1:-1),w=own?-q:q-width;
        const d=w-(own?right:left);
        if(w>=280 && w<=380 && d>=110 && d<=225)row[8]=min(row[8]??Infinity,w);
      }
      run.push(row);
    }
    close();
  }
  return result;
}
