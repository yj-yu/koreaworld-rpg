import { nextTurn } from '../lib/build-turn.js';
import {PONDS,STEP,world,round,soil,deck,cover} from './pond-plan.js';
// The stone banks, islands and bridges of the ponds in the palaces and in Jongmyo: for each palace one mesh of stone and wood, one of earth, one of water. Plan and sources: pond-plan.js.
// The shapes of the rails, the courses of the walls and the pines are estimates.
const GRANITE=0xb3aea4,PALE=0xc9c4b9,SAND=0xc4b495,MOSS=0x8a8358,WHITE=0xe9e6de,WATERLINE=0x6f6e62,EARTH=[.285,.243,.186],GRASS=[.4,.55,.3]; // covers 34 and 2 in src/chunk-format.js
// Same numbers as rnd in src/chunk-decode.js
function wave(a, b, s = 0) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663) ^ (s * 83492791), 2654435761);
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// The strip between a line and a smaller one within it, as triangles that look up: of the two next steps the one with the shorter seam, if it does not
// fold the strip. Numbers of `b` follow those of `a`.
export function strip(a,b){
  const area=l=>l.reduce((t,[x,z],i)=>{const [p,q]=l.at(i-1);return t+p*z-x*q;},0),turn=l=>area(l)<0?l.map((_,i)=>l.length-1-i):l.map((_,i)=>i);
  const A=turn(a),B=turn(b),n=A.length,m=B.length,gap=(i,j)=>Math.hypot(a[A[i%n]][0]-b[B[j%m]][0],a[A[i%n]][1]-b[B[j%m]][1]),up=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  let best=null;
  // From another start if a corner has led it astray
  for(let from=0;from<n;from++){
    let s=0,folds=0;for(let j=1;j<m;j++)if(gap(from,j)<gap(from,s))s=j;
    const out=[];
    for(let i=0,j=0;i<n||j<m;){
      const p=a[A[(from+i)%n]],q=b[B[(s+j)%m]],p1=a[A[(from+i+1)%n]],q1=b[B[(s+j+1)%m]],x=i<n?up(p,p1,q):-1e9,y=j<m?up(p,q1,q):-1e9;
      const outer=j>=m||i<n&&(x>1e-6&&y>1e-6?gap(from+i+1,s+j)<gap(from+i,s+j+1):x>=y);
      if((outer?x:y)<-1e-6)folds++;
      out.push(A[(from+i)%n],n+B[(s+j)%m],outer?A[(from+ ++i)%n]:n+B[(s+ ++j)%m]);
    }
    if(!best||folds<best.folds)best={folds,out};
    if(!folds)break;
  }
  return best.out;
}

// One palace at a time: `list` are the ponds of one `land`
// Dressed granite: four courses of 45 cm with four blocks in 5.6 m, each a little different, rough at the edges
let granite=null;
function dressed(T){
  let seed=23;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const c=document.createElement('canvas'),pen=c.getContext('2d');c.width=1024;c.height=512;
  pen.fillStyle='#77736a';pen.fillRect(0,0,1024,512);
  for(let r=0;r<4;r++)for(let k=0,x=r%2*110;k<4;k++){
    const w=[256,220,292,256][(k+r)%4],y=r*128,g=208+rnd()*30|0;
    for(const o of [0,-1024]){pen.fillStyle=`rgb(${g},${g-3},${g-10})`;pen.fillRect(x+o+3,y+3,w-6,122);pen.fillStyle='#ffffff28';pen.fillRect(x+o+3,y+3,w-6,4);pen.fillStyle='#4b483f30';pen.fillRect(x+o+3,y+119,w-6,6);}
    x+=w;
  }
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  // The grain of the stone, 26,000 dots, follows over a few frames: at once it held one for 14 ms.
  let left=26000;
  const grain=()=>{
    for(const end=left-2600;left>end;left--){const s=rnd()>.8?3:2;pen.fillStyle=['#8f8b8450','#b9b4aa50','#ffffff48','#cfc9bd50','#6f6a6240'][rnd()*5|0];pen.fillRect(rnd()*1024|0,rnd()*512|0,s,s);}
    if(left)nextTurn(grain);else map.needsUpdate=true;
  };
  nextTurn(grain);
  return map;
}

// Triangles that look up over a bent outline, which has no middle that sees all of it: cuts off one corner after the other, the best shaped first
export function ears(line){
  const left=line.map((_,i)=>i),out=[],turn=(a,b,c)=>(line[b][0]-line[a][0])*(line[c][1]-line[a][1])-(line[b][1]-line[a][1])*(line[c][0]-line[a][0]);
  if(turns(line)>0)left.reverse();
  while(left.length>2){
    let best=-1,most=-1;
    left.forEach((b,i)=>{
      const a=left.at(i-1),c=left[(i+1)%left.length],size=-turn(a,b,c);
      if(size<=1e-9||left.some(q=>q!==a&&q!==b&&q!==c&&turn(a,b,q)<=0&&turn(b,c,q)<=0&&turn(c,a,q)<=0))return;
      const far=Math.max(...[[a,b],[b,c],[c,a]].map(([p,q])=>Math.hypot(line[p][0]-line[q][0],line[p][1]-line[q][1])))**2;
      if(size/far>most){most=size/far;best=i;}
    });
    if(best<0)break;
    out.push(left.at(best-1),left[best],left[(best+1)%left.length]);left.splice(best,1);
  }
  return out;
}

const turns=l=>l.reduce((t,[x,z],i)=>{const [p,q]=l.at(i-1);return t+p*z-x*q;},0);
// Optional half-open vertex ranges in the combined stone mesh. Report
// sections as we finish them, without splitting draws or changing the seed.
export function createPonds(T,scene,list,section){
  const P=[],N=[],U=[],C=[],I=[],col=new T.Color();let seed=23;
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647,plain=()=>[.03+rnd()*.02,.03+rnd()*.02];
  // Four corners, seen from the side where they run against the clock. uv in blocks of the picture, without it a spot free of joints
  function quad(q,hex,uv,k=1,foot){
    const [a,b,c]=q,x=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],y=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...n)||1,at=P.length/3,s=plain();
    q.forEach((p,i)=>{col.setHex(foot&&foot[i]?foot[i]:hex).multiplyScalar(k);P.push(...p);N.push(n[0]/l,n[1]/l,n[2]/l);C.push(col.r,col.g,col.b);U.push(...(uv?uv[i]:[s[0]+i%2*.02,s[1]+(i>1)*.02]));});
    I.push(at,at+1,at+2,at,at+2,at+3);
  }
  // A block along a line from a to b on the ground, w wide, from height y0 to y1 (each may differ at both ends)
  function block(a,b,w,y0,y1,hex,k=1,under=false,ends=true){
    const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*w/2,nz=(b[0]-a[0])/l*w/2,[p,q]=Array.isArray(y0)?y0:[y0,y0],[r,s]=Array.isArray(y1)?y1:[y1,y1];
    const A=(y,m)=>[a[0]+nx*m,y,a[1]+nz*m],B=(y,m)=>[b[0]+nx*m,y,b[1]+nz*m];
    quad([A(r,1),B(s,1),B(s,-1),A(r,-1)],hex,null,k);
    quad([A(p,1),B(q,1),B(s,1),A(r,1)],hex,null,k*.97);quad([B(q,-1),A(p,-1),A(r,-1),B(s,-1)],hex,null,k*.97);
    if(ends){quad([A(p,-1),A(p,1),A(r,1),A(r,-1)],hex,null,k*.95);quad([B(q,1),B(q,-1),B(s,-1),B(s,1)],hex,null,k*.95);}
    if(under)quad([A(p,-1),B(q,-1),B(q,1),A(p,1)],hex,null,k*.8);
  }
  const mid=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],shade=()=>.86+rnd()*.24;
  // Field stones of all sizes along a line, each a block that narrows upwards, set a little askew
  function stones(line,top,water,out){
    const s=turns(line)>0!==!!out?1:-1;
    line.forEach((a,i)=>{
      const b=line[(i+1)%line.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,nx=dz*s,nz=-dx*s;
      for(let t=0;t<l;){
        const w=.55+rnd()*.75,d=.5+rnd()*.4,y=top+.02+rnd()*.24,c=mid(a,b,(t+w/2)/l),o=(rnd()-.35)*.3,g=(rnd()-.5)*.5,ux=dx*Math.cos(g)-dz*Math.sin(g),uz=dz*Math.cos(g)+dx*Math.sin(g);
        const at=(p,q,h,k)=>[c[0]+nx*o+(ux*p*w/2-uz*q*d/2)*k,h,c[1]+nz*o+(uz*p*w/2+ux*q*d/2)*k],hex=[0x8f897c,0xa39c8d,0x7e796f,0x99917f][rnd()*4|0],k=.85+rnd()*.25,f=.62+rnd()*.2,Q=[[-1,1],[1,1],[1,-1],[-1,-1]];
        for(let j=0;j<4;j++){const [p,q]=Q[j],[r,u]=Q[(j+1)%4];quad([at(p,q,water-.55,1.12),at(r,u,water-.55,1.12),at(r,u,y-.1,.96),at(p,q,y-.1,.96)],hex,null,k*.9,[WATERLINE,WATERLINE,hex,hex]);quad([at(p,q,y-.1,.96),at(r,u,y-.1,.96),at(r,u,y,f),at(p,q,y,f)],hex,null,k);}
        quad(Q.map(([p,q])=>at(p,q,y,f)),hex,null,k*1.05);
        t+=w*.93;
      }
    });
  }
  // A wall of dressed courses along a closed line, facing the water, with a coping of single stones. The line runs with the clock seen from above for a bank
  function wall(line,top,water,out,rocks,wide=.52){
    if(rocks)return stones(line,top,water,out);
    let run=0;
    line.forEach((a,i)=>{
      const b=line[(i+1)%line.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.05)return;
      const deep=water-.9,lo=water+.1,u=[run/5.6,(run+l)/5.6],v=y=>(y-top)/1.8,[p,q,s,t]=out?[a,b,u[0],u[1]]:[b,a,u[1],u[0]];
      const face=(y0,y1,c0,c1)=>quad([[p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],y1,q[1]],[p[0],y1,p[1]]],GRANITE,[[s,v(y0)],[t,v(y0)],[t,v(y1)],[s,v(y1)]],1,[c0,c0,c1,c1]);
      // Dark and green where the water stands
      face(deep,lo,WATERLINE,WATERLINE);face(lo,lo+.22,WATERLINE,GRANITE);face(lo+.22,top-.2,GRANITE,GRANITE);
      const first=P.length/3;
      const n=Math.max(1,Math.round(l/1.55)),nx=-(b[1]-a[1])/l*(out?-1:1),nz=(b[0]-a[0])/l*(out?-1:1),o=wide/2-.06;
      for(let k=0;k<n;k++){
        const c=mid(a,b,(k+.006)/n),d=mid(a,b,(k+.994)/n);
        block([c[0]-nx*o*-1,c[1]-nz*o*-1],[d[0]-nx*o*-1,d[1]-nz*o*-1],wide,top-.22,top+.04,PALE,shade(),false,false);
      }
      section?.('coping',first,P.length/3);
      run+=l;
    });
  }
  // A stone rail: posts with a rounded head, a rail of eight sides seen as a slim block, and a small support in the middle of each span
  function rail(a,b,y0,y1,gap=2.5){
    const first=P.length/3;
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/gap)),y=t=>y0+(y1-y0)*t,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;
    for(let i=0;i<=n;i++){
      const t=i/n,[x,z]=mid(a,b,t),h=y(t),bar=(w,lo,hi,k)=>block([x-dx*w/2,z-dz*w/2],[x+dx*w/2,z+dz*w/2],w,h+lo,h+hi,PALE,k);
      const k=shade();bar(.24,-.02,.92,k);bar(.3,.92,1,k);bar(.2,1,1.24,k);
      if(i===n)continue;
      const c=mid(a,b,(i+.5)/n),m=y((i+.5)/n);
      block([c[0]-dx*.14,c[1]-dz*.14],[c[0]+dx*.14,c[1]+dz*.14],.14,m,m+.6,PALE,shade());
      const e=mid(a,b,t),f=mid(a,b,(i+1)/n);block(e,f,.15,[y(t)+.6,y((i+1)/n)+.6],[y(t)+.75,y((i+1)/n)+.75],PALE,shade(),true,false);
      block(e,f,.2,[h-.02,y((i+1)/n)-.02],[h+.13,y((i+1)/n)+.13],PALE,shade(),false,false);
    }
    section?.('rail',first,P.length/3);
    shut.push([a,b,.2,Math.max(y0,y1)+1.05]);
  }
  // The level top of an island
  function top(line,y,hex,scale){
    const at=P.length/3;col.setHex(hex);
    for(const [x,z] of line){P.push(x,y,z);N.push(0,1,0);C.push(col.r,col.g,col.b);U.push(...(scale?[x/scale,z/scale]:[.035,.035]));}
    const mx=line.reduce((t,q)=>t+q[0],0)/line.length,mz=line.reduce((t,q)=>t+q[1],0)/line.length,m=P.length/3;
    P.push(mx,y,mz);N.push(0,1,0);C.push(col.r,col.g,col.b);U.push(...(scale?[mx/scale,mz/scale]:[.035,.035]));
    line.forEach((q,i)=>{const n=(i+1)%line.length,r=line[n];(q[0]-mx)*(r[1]-mz)-(q[1]-mz)*(r[0]-mx)>0?I.push(m,at+n,at+i):I.push(m,at+i,at+n);});
  }
  const shut=[],pines=[],S=[],SU=[],SI=[],E=[],EN=[],EC=[],EI=[];
  for(const p of list){
    const at=q=>world(p,q),{pts,rim,wet}=soil(p);
    wall(pts,p.bank,p.water,false,p.rocks);
    if(p.own){
      // Water over all cells of the soil, out of sight under the earth beside the bank. uv: depth in metres, as in extractSeoulLakes
      const n=S.length/3,m=pts.length;
      for(const [x,z] of pts){S.push(x,p.water,z);SU.push(1.1,1);}
      if(p.bent)SI.push(...ears(pts).map(i=>n+i));
      else{S.push(p.x,p.water,p.z);SU.push(1.6,1);for(let i=0;i<m;i++)SI.push(n+m,...(turns(pts)<0?[n+i,n+(i+1)%m]:[n+(i+1)%m,n+i]));}
    }
    for(const i of p.islands){
      const line=round(i.line).map(at);
      wall(line,i.top,p.water,true,p.rocks);
      const first=P.length/3;
      top(line,i.top-.01,i.rail?PALE:i.moss?MOSS:SAND,i.rail&&3.4);
      if(!i.rail)section?.('soil',first,P.length/3);
      if(i.rail){
        // Open where a bridge comes in
        const [[u0,v0],[u1],,[,v1]]=i.line,e=.3;let v=v0+e;
        for(const q of [[[u0+e,v0+e],[u1-e,v0+e]],[[u0+e,v1-e],[u1-e,v1-e]],[[u0+e,v0+e],[u0+e,v1-e]]])rail(at(q[0]),at(q[1]),i.top,i.top);
        for(const b of p.bridges){rail(at([u1-e,v]),at([u1-e,b.a[1]-b.w/2]),i.top,i.top);v=b.a[1]+b.w/2;}
        if(v<v1-1)rail(at([u1-e,v]),at([u1-e,v1-e]),i.top,i.top);
      }
      for(let k=0;k<(i.pines||0);k++){
        const U=i.line.map(q=>q[0]),V=i.line.map(q=>q[1]),[u0,u1,v0,v1]=[Math.min(...U),Math.max(...U),Math.min(...V),Math.max(...V)],a=k*2.4,r=i.pines>1?.14+.05*(k%5):0;
        const [x,z]=at([(u0+u1)/2+Math.cos(a)*(u1-u0)*r,(v0+v1)/2+Math.sin(a)*(v1-v0)*r]);
        pines.push([x,i.top,z,6+k*1.7%4]);
      }
    }
    for(const b of p.bridges){
      const A=at(b.a),B=at(b.b),l=Math.hypot(B[0]-A[0],B[1]-A[1]),dx=(B[0]-A[0])/l,dz=(B[1]-A[1])/l,side=(q,k)=>[q[0]-dz*k,q[1]+dx*k];
      const first=P.length/3;
      if(b.stone){
        const n=6;
        for(let i=0;i<n;i++){const y=[deck(p,b,i/n),deck(p,b,(i+1)/n)];for(const k of [-1,0,1])block(side(mid(A,B,(i+.004)/n),k*b.w/3),side(mid(A,B,(i+.996)/n),k*b.w/3),b.w/3-.02,y.map(v=>v-.34),y,PALE,shade(),true,false);}
        section?.('deck',first,P.length/3);
        // Two rows of square stone piers under a cross beam
        for(const t of [.31,.69]){const c=mid(A,B,t),y=deck(p,b,t)-.34;block(side(c,-b.w/2+.05),side(c,b.w/2-.05),.5,y-.36,y,GRANITE,.9,true);for(const k of [-.36,0,.36]){const o=side(c,k*b.w);block([o[0]-dx*.2,o[1]-dz*.2],[o[0]+dx*.2,o[1]+dz*.2],.4,p.water-1,y-.36,GRANITE,.86);}}
        for(const k of [-1,1])rail(side(A,k*(b.w/2-.12)),side(B,k*(b.w/2-.12)),deck(p,b,.12),deck(p,b,.88),2.2);
        continue;
      }
      // The white wooden bridge: an arched deck on pairs of posts, a rail with crossed laths
      const n=24,h=t=>deck(p,b,t);
      for(let i=0;i<n;i++){
        const a=mid(A,B,i/n),c=mid(A,B,(i+1)/n),y=[h(i/n),h((i+1)/n)];
        block(a,c,b.w,y.map(v=>v-.07),y,0xd8d2c4,.94+rnd()*.1,true);
        for(const k of [-1,1]){
          const f=side(a,k*b.w/2),g=side(c,k*b.w/2),bar=(lo,hi,w)=>block(f,g,w,y.map(v=>v+lo),y.map(v=>v+hi),WHITE,1,true,false);
          bar(-.36,.02,.12);bar(.86,.95,.1);bar(.6,.65,.05);bar(.1,.15,.05);
          const lath=(s,t)=>{const q=mid(f,g,s),r=mid(f,g,t);block(q,r,.035,[y[0]+(y[1]-y[0])*s+.14,y[0]+(y[1]-y[0])*t+.56],[y[0]+(y[1]-y[0])*s+.19,y[0]+(y[1]-y[0])*t+.61],WHITE,1,false,false);};
          lath(.06,.94);lath(.94,.06);
          block([f[0]-dx*.05,f[1]-dz*.05],[f[0]+dx*.05,f[1]+dz*.05],.1,y[0]-.3,y[0]+1.08,WHITE);
        }
        if(i%4===2&&i/n<.88)for(const k of [-1,1]){const o=side(a,k*(b.w/2-.08));block([o[0]-dx*.11,o[1]-dz*.11],[o[0]+dx*.11,o[1]+dz*.11],.22,p.water-1,y[0]-.07,WHITE,.92);}
        if(i%4===2&&i/n<.88)block(side(a,-b.w/2-.15),side(a,b.w/2+.15),.2,y[0]-.55,y[0]-.36,WHITE,.92,true);
      }
      section?.('wood',first,P.length/3);
      for(const k of [-1,1])shut.push([side(A,k*b.w/2),side(B,k*b.w/2),.1,h(.5)+.95]);
    }
    // The strip of earth between the bank and the soil
    const turf=x=>cover(p,x)===2?GRASS:EARTH,from=E.length/3,low=new Map(wet.map(([x,z,h])=>[x+','+z,p.bank-h])),dip=(x,z)=>low.get(x+','+z)||0;
    // On the rim light and tone of the soil next to it, or a line shows: the normal from the points on either side, and the wavering tone of tCol in src/streamer.js
    for(const [x,z] of rim){
      const a=(dip(x+STEP,z)-dip(x-STEP,z))/(2*STEP),b=(dip(x,z+STEP)-dip(x,z-STEP))/(2*STEP),l=Math.hypot(a,1,b),k=.92+.16*wave(x/STEP,z/STEP);
      E.push(x,p.bank+.004,z);EN.push(a/l,1/l,b/l);EC.push(...turf(x).map(c=>c*k));
    }
    for(const [x,z] of pts){E.push(x,p.bank+.03,z);EN.push(0,1,0);EC.push(...turf(x));}
    EI.push(...strip(rim,pts).map(i=>from+i));
  }
  const build=(pos,nor,color,index,uv)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);return g;
  };
  const map=granite??=dressed(T);
  const group=new T.Group();group.name='palace-ponds';
  const stone=new T.Mesh(build(P,N,C,I,U),new T.MeshStandardMaterial({map,vertexColors:true,roughness:.92}));
  stone.name='palace-pond-stone';stone.receiveShadow=true;
  // Only the bridges stand high enough for a shadow that is worth a draw of its own
  const crossed=list.flatMap(p=>p.bridges.map(b=>{const A=world(p,b.a),B=world(p,b.b);return [(A[0]+B[0])/2,(A[1]+B[1])/2,Math.hypot(A[0]-B[0],A[1]-B[1])/2];}));
  stone.castShadow=crossed.length>0;group.add(stone);
  // The same material as the earth of the palace around it
  const ground=scene.getObjectByName?.('terrain-overview-skirt')?.material||new T.MeshStandardMaterial({vertexColors:true,roughness:.96});
  const earth=new T.Mesh(build(E,EN,EC,EI),ground);
  earth.name='palace-pond-earth';earth.receiveShadow=true;earth.renderOrder=1;group.add(earth);
  scene.add(group);
  // The same water as the lakes of the map, once the streamer has some. Its name lets a person swim (public/swim/swim.js)
  let water=null;
  function pour(){
    const own=globalThis.__game?.streamer?.lakeUniforms;let m=null;
    if(own)scene.traverse(o=>{if(!m&&o.isMesh&&o.material?.uniforms===own)m=o.material;});
    if(!m)return;
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(S,3));g.setAttribute('uv',new T.Float32BufferAttribute(SU,2));g.setIndex(SI);
    water=new T.Mesh(g,m);water.name='water';water.renderOrder=1;group.add(water);
  }

  const fence=shut.map(([a,b,w,top])=>{
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l*w/2,nz=(b[0]-a[0])/l*w/2,pts=new Float32Array([a[0]+nx,a[1]+nz,b[0]+nx,b[1]+nz,b[0]-nx,b[1]-nz,a[0]-nx,a[1]-nz]);
    const X=[0,2,4,6].map(k=>pts[k]),Z=[1,3,5,7].map(k=>pts[k]);
    return {pts,x0:Math.min(...X),z0:Math.min(...Z),x1:Math.max(...X),z1:Math.max(...Z),top,mgate:1};
  });
  let held=null,trees=null;
  return {group,fence,
    update(P){
      const d=Math.min(...list.map(p=>Math.hypot(P.x-p.x,P.z-p.z))),streamer=globalThis.__game?.streamer,collider=streamer?.collider;
      group.visible=d<900;
      // The shadows of bridges and rails are too thin to be seen from afar
      if(crossed.length)stone.castShadow=crossed.some(q=>Math.hypot(P.x-q[0],P.z-q[1])<q[2]+60);
      if(!water&&S.length&&group.visible)pour();
      if(d<160&&collider?.addExtra&&held!==collider){collider.addExtra(fence);held=collider;}
      else if(d>190&&held){held.removeExtra(fence);held=null;}
      if(!trees&&pines.length&&d<600&&streamer?.addTrees){
        const m=pines.flatMap(([x,y,z,h],i)=>{const a=i*2.1,u=h*Math.cos(a),v=h*Math.sin(a);return [u,0,-v,0,0,h,0,0,v,0,u,0,x,y-.12,z,1];});
        const mean=k=>pines.reduce((t,q)=>t+q[k],0)/pines.length,x=mean(0),z=mean(2);
        trees=streamer.addTrees('pine',new Float32Array(m),[x,mean(1)+5,z,14+Math.max(...pines.map(q=>Math.hypot(q[0]-x,q[2]-z)))]);
      }
      if(trees?.group)trees.group.visible=d<700;
    }};
}
