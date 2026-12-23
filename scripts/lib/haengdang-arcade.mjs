// The mall spans three separate lots. Its long street front tapers
// between the railway and the eastern footpath. Cross-sections use
// world metres so the two joins line up on both sides of the slope.
const trim=0x495859,pale=0xdfd9cc,metal=0x879293,stone=0xbab1a5;
const f=n=>+n.toFixed(3);
// Cross sections of the curved mall. Each row is west edge, east edge,
// Z along the street. Reuse the exact end at both joins.
const profile=[
  [[5466,5498,1004],[5459,5506,1015],[5455,5514,1036],[5456,5519,1053],[5457,5521.5,1070]],
  [[5457,5521.5,1070],[5459,5523.4,1086],[5462,5523.9,1102],[5466.4,5521.8,1123],[5470,5520.7,1143.7]],
  [[5470,5520.7,1143.7],[5471.5,5521.4,1159],[5473.5,5522.5,1180],[5477,5521.9,1195],[5484.3,5519.8,1209],[5490,5515.9,1218.22]],
];

// Group bays into shop windows and stone risers. The face turns at
// each section, keeping both horizontal reveals level across the joins.
function cladding(k,w,low,h,end,phase){
  const {length:l,surface,extrusion:rib}=w;
  const n=Math.ceil(l/3.87),step=l/n;
  const spine=low+3.78;
  for(let j=0;j<n;j++){
    const a=j*step,b=a+step,t=(phase+j)%20;
    if(end||(phase+j)%5!==1){
      surface(a,b,low,h,0,k.uv('shops',t/20,(t+1)/20));
    }else{
      surface(a,b,low,h,0,k.uv('panels',0,1,6/34,0));
      surface(a+.34,b-.34,spine+.62,h-1.37,.023,k.uv('vent',.02,.94));
    }
    k.detail(()=>{
      surface(a+.02,a+.116,low,h,.25,metal);
      w.end(a+.02,low,h,0,.25,trim);
      w.end(a+.116,low,h,.25,0,stone);
    });
  }
  rib(0,l,low-.19,low+.296,-.1,.48,trim,metal,trim);
  rib(0,l,h-.78,h,-.04,.288,pale);
  surface(0,l,h-.33,h-.231,.314,metal);
  surface(0,l,spine-.24,spine+.22,.27,stone);
  w.cap(0,l,spine+.22,0,.27,metal);
  w.cap(0,l,spine-.24,.27,0,trim);
  w.cap(.16,l-.16,low-.203,.27,.127,k.uv('light'));
  k.edge(w,0,l,h,.92);
}

function shop(k,conv,box,low,g){
  const [a,b,p,q]=box;
  const pts=[[a,p],[b,p],[b,q],[a,q]].map(conv);
  const y=Math.min(g(a,p),g(b,p),g(a,q),g(b,q))-.72;
  k.volume(pts,y,low);
  for(const w of k.sides(pts)){
    const {length:l,surface,extrusion:rib}=w;
    const count=Math.ceil(l/3.12);
    surface(0,l,y,low,0,k.uv('shops',0,count/20));
    for(let j=0;j<count;j++){
      const u=j*l/count;
      rib(u,u+.24,y,low,0,.31,trim);
    }
    rib(0,l,low-.94,low-.74,0,.74,metal,trim);
  }
}

function ceiling(k,at,a,b,low){
  const width=12;
  const cut=([l,r,z],j)=>at([l+(r-l)*j/width,z]);
  for(let j=0;j<width;j++){
    const strip=[cut(a,j),cut(a,j+1),cut(b,j+1),cut(b,j)];
    k.face(strip.map(([x,z])=>[x,low,z]),k.uv('panels',0,1,(b[2]-a[2])/64,0));
    if(j%3!==1)continue;
    const w=k.strip(cut(a,j+.5),cut(b,j+.5));
    w.extrusion(.24,w.length-.24,low-.17,low,-.16,.16,trim,stone);
    k.detail(()=>{
      for(let d=1.34;d<w.length-3.54;d+=6.76){
        w.cap(d,d+2.46,low-.19,.103,-.103,k.uv('light'));
      }
    });
  }
}

// A shared edge is rounded separately in two rotated GLBs. Close the
// millimetre gaps from inside the slab, within its existing 38 mm lap.
function joint(k,at,[a,b,z],low,deck){
  const half=.019;
  const edge=[[a,z-half],[a,z+half],[b,z+half],[b,z-half]].map(at);
  const plane=y=>edge.map(([x,v])=>[x,y,v]);
  k.face(plane(deck-.018),stone);
  k.face(plane(low+.018).reverse(),metal);
  for(const [x,sign] of [[a,-1],[b,1]]){
    const w=k.strip(at([x,z-sign*half]),at([x,z+sign*half]));
    w.surface(0,w.length,low+.06,deck+.91,-.054,trim);
  }
}

function court(k,at,[a,b,z],[c,d,v],deck){
  const columns=6,rows=Math.ceil((v-z)/12);
  const point=(u,t)=>{
    const left=a+(c-a)*t,right=b+(d-b)*t;
    const [x,Z]=at([left+(right-left)*u/columns,z+(v-z)*t]);
    return [x,deck,Z];
  };
  for(let i=0;i<rows;i++){
    const n=i/rows,s=(i+1)/rows;
    for(let j=0;j<columns;j++){
      k.face([point(j,n),point(j,s),point(j+1,s),point(j+1,n)],k.uv('coping'));
    }
  }
}

// The terrace landing is rectangular in the tower's collision frame.
// Fit a level path from the east-facing door to the shared garden walk.
// The stone joints and the distance across this branch are estimates.
function promenade(k,section,at,deck,[tx,tz]){
  const level=deck+.022;
  function finish(points,y,color){
    k.face(points.map(at).map(([x,z])=>[x,y,z]),color);
  }
  const courses=len=>Math.max(1,Math.round(len/1.36));
  const pavers=len=>k.uv('path',0,1,courses(len)/16);
  for(let i=1;i<section.length;i++){
    const [,u,z]=section[i-1],[,x,v]=section[i],span=v-z;
    const line=(d,t)=>[u+(x-u)*(t-z)/span-d,t];
    const strip=(a,b,y,c,m=z,n=v)=>finish([line(a,m),line(a,n),line(b,n),line(b,m)],y,c);
    strip(6.64,2.76,level,pavers(span));
    strip(2.76,2.54,deck+.021,trim);
    strip(1.92,.37,deck+.015,0x687565);
    k.detail(()=>{
      for(let j=2;j<courses(span);j+=3){
        const h=z+span*j/courses(span);
        strip(6.64,2.76,deck+.032,0x978f7f,h-.016,h+.016);
      }
    });
    if(tz<z||tz>v){
      strip(6.86,6.64,deck+.021,trim);
      continue;
    }
    const a=tz-1.64,b=tz+1.64,left=tx-1.95;
    strip(6.86,6.64,deck+.021,trim,z,a);
    strip(6.86,6.64,deck+.021,trim,b,v);
    const A=line(6.64,a),B=line(6.64,b);
    const len=(A[0]+B[0])*.5-left;
    finish([[left,b],B,A,[left,a]],level,pavers(len));
    k.detail(()=>{
      for(let j=2;j<courses(len);j+=3){
        const t=j/courses(len);
        const u=left+(A[0]-left)*t,v=left+(B[0]-left)*t;
        finish([[u-.016,a],[v-.016,b],[v+.016,b],[u+.016,a]],deck+.032,0x978f7f);
      }
    });
    for(const [edge,offset] of [[a,-.17],[b,.17]]){
      const m=Math.min(edge,edge+offset),n=Math.max(edge,edge+offset);
      finish([[left,m],[left,n],line(6.86,n),line(6.86,m)],deck+.021,trim);
    }
  }
}


// The garden is above the mall, not on the road below. The long green
// strips and rounded beds follow the aerial view. Plant species and the
// small structures are estimates. Leave a clear strip to the station.
const gardens=[
  [[5478.6,1012.4,9.8,4.14],[5474.32,1060.5,12.31,5.06],[5501.84,1046.4,3.67,7.91]],
  [[5481.5,1082.6,11.55,5.88],[5484.1,1135.1,10.96,5.23],[5510.23,1122.8,3.33,5.24]],
  [[5487.6,1156.55,9.28,6.73],[5496.2,1209.1,5.3,4.57],[5507.08,1199.92,3.42,3.89]],
];

function tree(k,x,z,y,n){
  const a=k.circle(x,z,.72,7),r=1.46+n%3*.26;
  const b=k.circle(x-.12,z+.08,r,7),c=k.circle(x+.18,z,r*.53,7);
  const h=y+4.23+(n%4)*.42;
  k.box([x-.136,x+.136,z-.136,z+.136],y,h-1.66,0x6d5340);
  const olive=n%3===0,dark=olive?0x536637:0x3d593e,light=olive?0x8d9950:0x64905e;
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    const p=(ring,t,e)=>[ring[t][0],e,ring[t][1]];
    const u=p(b,i,h-1.48),v=p(b,j,h-1.48);
    k.face([p(a,i,h-2.56),u,v,p(a,j,h-2.56)],dark);
    k.face([u,p(c,i,h),p(c,j,h),v],i%3?light:dark);
  }
  k.roof(c,h,light);
  for(let i=1;i<a.length-1;i++)k.face([a[0],a[i],a[i+1]].map(([u,v])=>[u,h-2.56,v]),dark);
}

function planting(k,at,deck,i,section){
  for(let j=1;j<section.length;j++){
    const [u,,z]=section[j-1],[x,,v]=section[j];
    const strip=(a,b,y,color)=>k.roof([[u+a,z],[u+b,z],[x+b,v],[x+a,v]].map(at),y,color);
    strip(.31,2.16,deck+.015,0x586c4f);
    strip(2.16,2.4,deck+.017,0x8c8b77);
  }
  const y=deck+.47;
  for(const [j,[x,z,w,d]] of gardens[i].entries()){
    const rim=(u,v)=>k.circle(0,0,1,16).map(([a,b])=>at([x+u*a,z+v*b]));
    const ring=rim(w,d),inside=rim(w-.27,d-.27);
    const edges=k.tier(ring,deck,y,j===2?0x5c724b:0x738456);
    for(const [i,wall] of edges.entries()){
      wall.surface(0,wall.length,deck,y,0,0x8e7c6d);
      const next=(i+1)%ring.length;
      k.face([inside[i],inside[next],ring[next],ring[i]].map(([a,b])=>[a,y+.012,b]),pale);
    }
    const seed=3*i+j;
    for(let n=0;n<(w>7?3:1);n++){
      const [a,b]=at([x+(w>7?w*[-.53,.12,.63][n]:0),z+d*(n===1?-.29:.24)]);
      tree(k,a,b,y,seed+n);
      k.detail(()=>{
        for(let m=0;m<3;m++){
          const canopy=k.circle(a-.81+m*.87,b-1.05+.11*(m%2),.79,6);
          const high=y+.67+((seed+m)%3)*.24;
          for(const [t,[u,v]] of canopy.entries()){
            const [s,r]=canopy[(t+1)%6];
            k.face([[u,y,v],[a-.81+m*.87,high,b-1.04],[s,y,r]],m%2?0x78914b:0x486238);
          }
        }
      });
    }
    if(j===2)continue;
    const center=k.strip(at([x-1.83,z+d+.53]),at([x+1.83,z+d+.53]));
    const bench=(l,r,s,t,h,H,mat)=>{
      const rect=[[l,s],[r,s],[r,t],[l,t]].map(([v,d])=>{
        const [u,,z]=center.p(v,0,d);
        return [u,z];
      });
      for(const w of k.tier(rect,deck+h,deck+H,mat))w.surface(0,w.length,deck+h,deck+H,0,mat);
    };
    bench(0,3.66,-.3,.28,.35,.49,0xab8159);
    for(const m of [.42,3.02])bench(m,m+.22,-.26,.25,0,.35,trim);
  }
}

function exit(k,at,x,z,y){
  const pts=[[x-5.87,z-2.07],[x-1.95,z-2.07],[x-1.95,z+2.07],[x-5.87,z+2.07]].map(at);
  const walls=k.tier(pts,y,y+3.62,metal);
  for(const [j,w] of walls.entries()){
    const {length:l,extrusion:rib,surface}=w;
    surface(0,l,y,y+3.56,0,k.uv('panels',0,1,.084,0));
    rib(0,l,y+3.25,y+3.62,-.14,.17,pale);
    if(j!==1)continue;
    surface(.96,l-.96,y,y+2.64,.027,k.uv('lift'));
    for(const a of [.92,l/2,l-.98])rib(a,a+.072,y,y+2.7,0,.092,trim);
    rib(.92,l-.91,y+.024,y+.106,.022,.125,metal);
    rib(.92,l-.91,y+2.27,y+2.39,.022,.125,trim);
    k.detail(()=>{
      for(const d of [-.154,.194]){
        const x=l/2+d;
        rib(x-.024,x+.024,y+.83,y+1.77,.02,.171,metal);
      }
    });
    rib(.58,l-.58,y+2.67,y+2.81,0,.33,trim);
    w.cap(.79,l-.79,y+2.658,.28,.07,k.uv('light'));
    k.nameplate(w,l/2,y+2.85,.08,.33,'4');
  }
}

export function mall(k){
  const {x,z,ry,wing,ground,base}=k.site;
  const c=Math.cos(ry),s=Math.sin(ry),dem=ground(x,z);
  const at=([a,b])=>[(a-x)*c-(b-z)*s,(b-z)*c+(a-x)*s];
  const grade=(u,v)=>ground(u,v)-dem;
  const i=Number(wing)-101,section=profile[i];
  const p=section[0][2],q=section.at(-1)[2];
  const corners=[...section.map(([,r,z])=>[r,z]),...section.map(([l,,z])=>[l,z]).reverse()];
  const slab=corners.map(at),faces=k.sides(slab);
  const low=f(30.34-dem),deck=f(37.82-dem);
  for(const w of k.tier(k.outline,base,low,trim)){
    // Above the uphill lobby at 101 there is only 51 cm left below
    // the slab. Continue the fascia without squeezing a window into it.
    if(low-base<1){
      w.surface(0,w.length,base,low,0,trim);
      w.surface(0,w.length,base+.09,base+.17,.022,metal);
      continue;
    }
    const n=Math.max(1,Math.round(w.length/2.4));
    w.surface(0,w.length,base,low,0,k.uv('shops',0,n/20,.5,0));
  }
  // Only the collision surface overlaps. No end wall through a landing.
  k.volume(corners.map(([u,v])=>at([u,v+(v===p&&i!==0?-.038:v===q&&i!==2?.038:0)])),low,deck);
  for(let j=1;j<section.length;j++){
    const row=section[j-1],next=section[j];
    const [l,r,v]=row,[L,R,Z]=next;
    court(k,at,row,next,deck);
    ceiling(k,at,row,next,low);
    const edge=k.strip(at([(l+L)*.5,v]),at([(r+R)*.5,v]));
    k.facadeProxy(edge,edge.length,Z-v,low,deck,pale);
  }
  for(const [j,w] of faces.entries()){
    const north=j===faces.length-1,south=j===section.length-1;
    if(north&&i!==0||south&&i!==2)continue;
    cladding(k,w,low,deck,north||south,3*i+2*j);
  }
  if(i!==0)joint(k,at,section[0],low,deck);
  planting(k,at,deck,i,section);
  // Keep a through route at ground level between the towers, including
  // the entrance from the footbridge west of the first joint.
  const shops=[
    [[5467.6,5499.44,1009.5,1014.32],[5469,5506,1060,1065]],
    [[5470,5512,1075,1085],[5478,5516.2,1134,1140]],
    [[5481,5517.2,1149,1158],[5490,5513.91,1210,1215.14]],
  ][i];
  for(const box of shops){
    shop(k,at,box,low,grade);
    const [u,v,j,t]=box,w=k.strip(at([u,j]),at([v,j]));
    k.facadeProxy(w,w.length,t-j,-7,low,metal);
  }
  for(const [j,w] of faces.entries())if(j!==faces.length-1&&j!==section.length-1){
    const count=Math.ceil(w.length/11.21);
    for(let m=0;m<count;m++){
      const [u,,v]=w.p((m+.5)*w.length/count,0,-1.31);
      const h=grade(x+u*c+v*s,z+v*c-u*s);
      const box=[u-.45,u+.45,v-.45,v+.45];
      // Both end caps would be buried under the pavement and the
      // arcade ceiling. Preserve the complete original pillar volume.
      const plan=k.rect(...box);
      k.volume(plan,h-.69,low);
      for(const face of k.sides(plan)){
        face.surface(0,face.length,h-.69,low,0,stone);
        face.surface(0,face.length,h-.58,h+.68,.012,trim);
        k.detail(()=>face.surface(0,face.length,h+.68,low-.53,.012,k.uv('panels',.078,.451,(low-h)/41)));
        face.surface(0,face.length,low-.53,low-.22,.015,metal);
      }
      if(m%2===0)k.proxy(box,-7,low,stone,0);
    }
  }
  // The three doors have separate local coordinates but all stop at
  // the same absolute level. Keep the eastern side free for walking.
  // Put the lift landing above a closed shop so nobody in the
  // passage below can call it from the underside.
  const dst=[[5497.8,1062],[5506.04,1137],[5510.12,1212.46]][i];
  promenade(k,section,at,deck,dst);
  exit(k,at,...dst,deck);
  const [u,v]=at(dst);
  const landing=k.rect(u-1.18,u+1.18,v-1.18,v+1.18);
  k.volume(landing,deck-.56,deck+.024,1);
  return {deck,stop:[f(u),f(v),4,f(deck+.024)]};
}
