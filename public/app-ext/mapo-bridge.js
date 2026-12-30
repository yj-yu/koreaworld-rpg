// Metres from the curved axis and above the deck. Physics and the near
// fittings use this same raised strip, including its south taper.
export const mapoPath = {
  start: -45, walk: .14, cycle: .152, centre: 2.23, half: 1.04,
  road: s => 19.78 + Math.min(4.5, Math.max(0, 10 - s) * .068),
};

// The north approach narrows. The parapet centre is .15 m from the edge
// and its base is .21 m wide. Keep the red finish inside the base. Between
// stations the contact surface follows the straight edges of the real mesh.
const cycleEdgeAt=(s,e,edge)=>Math.min(edge(s,e,true)-.27,mapoPath.road(s)+mapoPath.centre+mapoPath.half);
export function mapoCycleEdge(s,e,edge){
  const a=Math.floor(s/5)*5, v=cycleEdgeAt(a,e,edge);
  return s===a?v:v+(cycleEdgeAt(a+5,e,edge)-v)*(s-a)/5;
}

// The main deck shader uses channel 1 for automatic lane markings.
// Channel centres are farther apart than twice the widest bridge.
// Use metres along the deck and across each independently raised surface.
export const ROAD_UV = 256;
export const mapoLanes = { first: 3.52, step: 3.25, count: 5 };
const surface = (channel,a,b,l,r,x,z) => {
  const u=ROAD_UV*channel;
  return [u+l,a,u+r,a,u+z,b,u+x,b];
};

// Both the game and the standalone viewer use the same station / crossfall
// coordinates. Beam sections, bearings and pier stations are visual estimates.
export function buildMapo(lamps,mapoEdge,mapoPiers,point,grade,offset,quad,light) {
  const concrete=0xb5b1a7, steel=0x466884, zinc=0xc0c7ca, post=0x69757d;
  const P=(s,l,h)=>point(s,l,grade(s)+h);
  function face(a,b,c,d,tone,uv){quad(a,b,c,d,tone,uv);}
  // Section corners run from left to right across the top, then back underneath.
  function loft(a,b,color,caps=false,top){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      face(a[i],a[j],b[j],b[i],Array.isArray(color)?color[i]:color,i===0?top:null);
    }
    if(caps){
      face(a[3],a[2],a[1],a[0],color);
      face(b[0],b[1],b[2],b[3],color);
    }
  }
  const rect=(s,l,y,w,h)=>[P(s,l-w/2,y+h/2),P(s,l+w/2,y+h/2),P(s,l+w/2,y-h/2),P(s,l-w/2,y-h/2)];
  function box(a,b,l,y,w,h,c,r=l,caps=true){
    loft(rect(a,l,y,w,h),rect(b,r,y,w,h),c,caps);
  }
  const bar=(s,l,lo,hi,w,c)=>box(s-w/2,s+w/2,l,(hi+lo)/2,w,hi-lo,c);
  const sides=[-1,1];
  const stops=new Set([-120,1448,1142,1390,1410]);
  for(let i=-120;i<=1445;i+=5)stops.add(i);
  const chain=[...stops].sort((x,y)=>x-y);
  for(const side of sides){
    const outside=s=>side*mapoEdge(s,side,true);
    const inside=s=>side*mapoEdge(s,side);
    const road=s=>side*mapoPath.road(s);
    const lane=(s,k)=>side*(mapoLanes.first+mapoLanes.step*k);
    const low=side<0?outside:inside, high=side<0?inside:outside;
    const width=s=>Math.abs(outside(s)-road(s));
    for(let i=1;i<chain.length;i++){
      const a=chain[i-1],b=chain[i];
      const section=s=>{
        const inner=inside(s),outer=outside(s);
        return rect(s,(inner+outer)/2,-.21,Math.abs(outer-inner),.42);
      };
      loft(section(a),section(b),[0x5b5a58,concrete,0x777974,concrete],false,
        surface(2,a,b,low(a),high(a),low(b),high(b)));
      const strip=(l,r,x,z,y,c,uv)=>face(P(a,l,y),P(a,r,y),P(b,z,y),P(b,x,y),c,uv);
      const curb=(s,l,w,h)=>rect(s,l,h/2,w,h);
      const walk=s=>curb(s,(outside(s)+road(s))/2,Math.abs(outside(s)-road(s)),mapoPath.walk);
      // Side roads diverge across the outer lanes before the riverside footway begins.
      const open=a<mapoPath.start;
      if(!open)loft(walk(a),walk(b),[0xb5aba0,concrete,0x777a79,concrete],false,
        surface(3,a,b,side<0?width(a):0,side<0?0:width(a),side<0?width(b):0,side<0?0:width(b)));
      const path=s=>road(s)+side*mapoPath.centre, half=mapoPath.half;
      if(!open){
        const x=path(a),z=path(b);
        const ea=mapoCycleEdge(a,side,mapoEdge)-Math.abs(x);
        const eb=mapoCycleEdge(b,side,mapoEdge)-Math.abs(z);
        const l=side<0?-ea:-half, r=side<0?half:ea, u=side<0?-eb:-half, v=side<0?half:eb;
        strip(x+l,x+r,z+u,z+v,mapoPath.cycle,0xad5d55,surface(4,a,b,l,r,u,v));
      }
      for(const k of [0,mapoLanes.count]){
        if(open&&k===mapoLanes.count)continue;
        const u=lane(a,k),v=lane(b,k);
        strip(u-.078,u+.078,v-.078,v+.078,.024,k?0xfaf5dc:0xe3aa40);
      }
      for(let k=1;k<mapoLanes.count;k++){
        const u=lane(a,k),v=lane(b,k),start=Math.floor(a/15)*15;
        if(a-start<5)strip(u-.078,u+.078,v-.078,v+.078,.025,0xeeeae1);
      }
      // Twin pale steel crash barriers on each carriageway.
      for(const track of open?[inside]:[inside,road]){
        const l=track(a),r=track(b);
        box(a,b,l,.165,.38,.33,0xaaa89e,r,false);
        for(const y of [.55,.89])box(a,b,l,y,.16,.145,zinc,r,false);
        for(const t of [a,(a+b)/2])bar(t,track(t),.28,.95,.107,post);
      }
      // Outside parapet, fine horizontal rails and inward-curving top.
      if(open){
        // Dashed separator through the south exit taper. No rail across a merge.
        const mark=s=>side*(19.77+Math.max(0,-s-48)*.067);
        if(a%10===0)strip(mark(a)-.09,mark(a)+.09,mark(b)-.09,mark(b)+.09,.034,0xf4f1e5);
        continue;
      }
      const rail=s=>outside(s)-side*.15;
      const l=rail(a),r=rail(b);
      box(a,b,l,.55,.21,.83,0x999e9d,r,false);
      for(const [h,w] of [[1.02,0],[1.42,0],[1.8,.06],[2.1,.26],[2.28,.56]])
        box(a,b,l-side*w,h,.055,.058,zinc,r-side*w,false);
      for(const s of [a,(a+b)/2]){
        const v=rail(s);
        bar(s,v,.96,1.74,.064,post);
        for(const [y,u,Y,U] of [[1.74,0,2.1,.26],[2.1,.26,2.28,.56]]){
          const t=h=>[P(s-.035,v-side*h,h===u?y:Y),P(s+.035,v-side*h,h===u?y:Y)];
          const [A,B]=t(u),[C,D]=t(U);
          face(A,B,D,C,post);face(C,D,B,A,post);
        }
      }
      const edge=s=>outside(s)-side*.04;
      box(a,b,edge(a),-.26,.14,.18,0x93a9ae,edge(b),false);
      light(P(a,edge(a),-.33),P(b,edge(b),-.33),.12,0xffd5a4);
    }
    // Park-side diaphragm lighting, steel stiffeners and bearing seats.
    for(let s=-6;s<65;s+=8){
      for(const v of [5.0,15.6]){
        const l=inside(s)+side*v;
        box(s-.12,s+.12,l,-1.88,2.15,.12,0x343e44);
        box(s-.093,s+.093,l,-1.965,1.96,.055,0xfff2ca);
        light(P(s,l-.89,-2),P(s,l+.89,-2),.17,0xffedcf);
      }
    }
    // Four longitudinal steel girders per deck. Keep the centre slot open.
    const girder=(s,k)=>mapoPiers.girderAt(mapoEdge,s,side,k);
    for(let a=-120;a<1448;a+=15){
      const b=Math.min(a+15,1448);
      for(let k=0;k<4;k++){
        const l=girder(a,k),r=girder(b,k);
        box(a,b,l,-1.28,.34,1.75,steel,r,false);
        box(a,b,l,-2.14,1.14,.14,0x354f64,r,false);
        box(a,b,l,-.52,.89,.19,0x3b5b75,r,false);
        if(a<150)for(let t=a;t<b;t+=3)box(t,t+.105,girder(t,k),-1.3,.82,1.56,0x547593);
      }
      box(a,a+.24,girder(a,1.5),-1.26,16.3,1.24,0x445c6e);
    }
    // Shallow flares above the three shafts and dark bearing pads.
    function shaft(s,l,bottom,top,r,R,lo=1.999,hi=1){
      const ring=(y,w)=>Array.from({length:12},(_,i)=>{
        const t=i*Math.PI/6;
        return point(s+w*Math.sin(t),l+w*Math.cos(t),y);
      });
      // Unroll the twelve faces. Negative UV pairs mark side walls
      // even where a flare is shallow enough to look like a cap to the shader.
      const A=ring(bottom,r),B=ring(top,R),step=2*r*Math.sin(Math.PI/12);
      for(let i=0;i<12;i++){
        const j=(i+1)%12;
        const u=-1-i*step,v=u-step;
        face(A[i],A[j],B[j],B[i],i%3?0xb1ada4:0xa9a69e,[u,-lo,v,-lo,v,-hi,u,-hi]);
      }
    }
    const m=mapoPiers;
    for(const s of m.stations){
      const mid=m.centre(mapoEdge,s,side),y=grade(s);
      const dry=!m.wet(s);
      box(s-m.capDepth,s+m.capDepth,mid,-m.capDrop,m.capWidth,m.capHeight,concrete);
      box(s-1.65,s+1.65,mid,-2.54,20.94,.21,0xd0cec6);
      for(let k=0;k<4;k++)box(s-.57,s+.57,girder(s,k),-2.324,1.32,.25,0x3c4446);
      for(const delta of m.columns){
        const l=mid+delta;
        shaft(s,l,dry?2:2.9,y-4.6,m.radius,m.radius,1.999,1.06);
        shaft(s,l,y-4.6,y-3.8,m.radius,m.flare,1.06,1);
        if(!dry)shaft(s,l,2.6,4.1,1.68,1.5);
      }
      if(dry && s>=0 && s<61){
        for(let k=-9;k<=9;k++){
          const l=mid+k;
          for(const off of [-1.54,1.54])
            box(s+off-.04,s+off+.04,l,-3.08,.115,.94,0x86877e);
        }
        for(const delta of m.columns){
          const l=mid+delta;
          for(const sign of [-1,1]){
            const t=s+sign*m.radius;
            for(let j=-2;j<=2;j++)
              box(t-.045,t+.045,l+j*.18,-6.25,.105,2.55,0x797b73);
          }
        }
      }
      if(!dry)box(s-m.footDepth,s+m.footDepth,mid,m.footY-y,m.footWidth,m.footHeight,0x716e63);
    }
    for(const s of m.joints){
      box(s,s+m.jointLength,(inside(s)+road(s))/2,.019,Math.abs(road(s)-inside(s)),.026,0x424449);
    }
  }
  // Measured stations on both sides of the median and at the kerbs.
  const roadLamp=s=>19.91+Math.min(4.5,Math.max(0,10-s)*.068);
  for(const [s,cross] of lamps){
    const raw=cross-offset(s);
    if(s< -45 && Math.abs(raw)>8)continue;
    const l=Math.sign(raw)*(Math.abs(raw)<8 ? Math.max(Math.abs(raw),mapoEdge(s,raw)-.18) : Math.max(Math.abs(raw),Math.abs(roadLamp(s)))),dir=Math.sign(l)*(Math.abs(l)<8?1:-1);
    bar(s,l,0,.76,.265,0x475054);
    bar(s,l,.76,9.34,.125,0x586166);
    box(s-.063,s+.063,l+dir*1.34,9.29,2.74,.098,post);
    box(s-.17,s+.17,l+dir*2.81,9.23,.93,.15,0x464e53);
    box(s-.145,s+.145,l+dir*2.87,9.15,.71,.035,0xfff0c8);
    light(P(s,l+dir*2.54,9.13),P(s,l+dir*3.2,9.13),.28,0xffebbf);
  }
}
