// Kaesong and Ryokpho. Local +Z follows the processional axis downhill.
// Heights start at the upper lawn. Reconstructed exteriors, not surveyed
// elevations. Each recipe includes the walk from the outer court to the altar.
import { PI, TAU, sin, cos, DEG, TEX, tint } from './model-kit.mjs';

const sides=[-1,1];
const granite=0xc1b49e, marble=0xe4ddca, ashlar=0xcebeaa, grass=0x778342;
const wood=0x834138, umber=0x593633, cream=0xe4cd9c, oxide=0x975942;
const half=PI/2;
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i));

// Horizontal sections [height, half width, half depth, depth shift, colour].
// The small changes of centre give the stone figures a profile from both sides.
function carve(m,x,z,y,c,n,sections,angle=PI/n) {
  const at=([v,w,d=w,offset=0],i)=>[x+w*cos(angle+i*TAU/n),y+v,z+offset+d*sin(angle+i*TAU/n)];
  for(let j=1;j<sections.length;j++){
    const a=sections[j-1],b=sections[j],stone=b[4]??c;
    for(let i=0;i<n;i++){
      const p=at(a,i),q=at(a,i+1);
      if(!b[1])m.tri(q,p,at(b,i),stone);
      else if(!a[1])m.tri(p,at(b,i),at(b,i+1),stone);
      else m.face(q,p,at(b,i),at(b,i+1),stone);
    }
  }
}

function inset(m,x,z,y,w,h,c) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c);
}

function diamond(m,x,z,y,w,h,c) {
  m.face([x-w/2,y,z],[x,y-h/2,z],[x+w/2,y,z],[x,y+h/2,z],c);
}

// Cells 11 and 12 in traditions. Rectangles follow the ink coordinates
// from the top left of a cell. Negative dimensions reverse a carved band.
const screens=TEX.arch, courses=TEX.dorm;
const oldCap=[4,34,248,23], oldWall=[4,60,248,49], dressed=[4,196,248,56];
const petalBand=[4,4,248,26], floralBoss=[202,115,46,46];
const inKaesong=m=>m.site.key==='hyonjong'||m.site.key==='taejo';
function relief(m,points,c,[x,y,w,h],texture=courses) {
  if(!m.near)return m.face(...points,c);
  const uv=(u,v)=>[((x+u*w)/256-.009)/.982,1-((y+v*h)/256-.009)/.982];
  m.face(...points,c,texture,[uv(0,1),uv(1,1),uv(1,0),uv(0,0)]);
}

function carvedFace(m,l,r,z,y,t,c,rect,texture) {
  relief(m,[[l,y,z],[r,y,z],[r,t,z],[l,t,z]],c,rect,texture);
}

// Individual paving slabs alternate the transverse joints. Every stone
// retains the height of the tread below it, including the side flights.
function cutStep(m,l,r,z,d,y,c,i) {
  const old=m.site.key==='hyonjong',w=r-l,n=Math.ceil(w/2.25);
  const limits=row(n+1,j=>l+w/n*(j+(j&&j<n?.219*((i%2)*2-1):0)));
  for(let j=0;j<n;j++){
    const a=limits[j],b=limits[j+1],shade=tint(c,1+.043*cos(17*i+46*j));
    relief(m,[[a,y,z+d],[b,y,z+d],[b,y,z],[a,y,z]],shade,dressed);
    carvedFace(m,a,b,z+d,y-.18,y,tint(shade,old?.912:.96),old?oldCap:oldWall);
  }
}

function stairCheek(m,x,a,b,top,foot,c) {
  const long=b-a>6;
  const profile=long?[[a-.14,top+.1],[a+.1,top+.23],[b-.12,foot+.24],[b+.13,foot+.13]]:
    [[a-.14,top+.07],[a-.102,top+.182],[a+.052,top+.284],[a+.25,top+.314],
      [a+(b-a)*.358,top+.214],[a+(b-a)*.705,foot+(top-foot)*.35+.289],
      [b-.231,foot+.49],[b+.09,foot+.245],[b+.132,foot+.125]];
  const side=(i,s,low=false)=>[x+s*.149,low?foot-.12:profile[i][1],profile[i][0]];
  for(let i=1;i<profile.length;i++){
    relief(m,[side(i,-1),side(i,1),side(i-1,1),side(i-1,-1)],tint(c,1.066),dressed);
    for(const s of sides)m.face(side(i-1,s,true),side(i,s,true),side(i,s),side(i-1,s),tint(c,.876));
  }
  for(const i of [0,profile.length-1])
    m.face(side(i,-1,true),side(i,1,true),side(i,1),side(i,-1),c);
  if(!long)for(const s of sides){
    const p=(i,d)=>[x+s*.174,profile[i][1]-d,profile[i][0]];
    for(let i=2;i<7;i++)m.face(p(i-1,.133),p(i,.133),p(i,.178),p(i-1,.178),tint(c,.656));
  }
}

// Staggered ashlar, a projecting cap and weathered joints. The coping
// turns into each staircase, leaving a continuous clear landing above.
function terraceFace(m,l,r,z,y,foot,c) {
  const old=m.site.key==='hyonjong',h=y-(old?.236:.175);
  for(const cap of [false,true]){
    const base=cap?h:foot,top=cap?y+.025:h,u=z+(cap?.36:.273);
    const tone=tint(c,cap?(old?.929:1.033):(old?1.05:.931));
    const n=m.near?Math.ceil((r-l)/(cap?2.828:2.2)):1;
    const point=i=>l+(r-l)*(i+(i&&i<n?.108*sin(i*4.63+z*l+.56):0))/n;
    for(let j=0;j<n;j++){
      const a=point(j),b=point(j+1),v=tint(tone,1+(old?.063:.036)*cos(j*1.471+l));
      if(!old&&!cap&&m.near){
        const rows=Math.ceil((top-base)/.94);
        for(let k=0;k<rows;k++){
          const low=base+k*(top-base)/rows,high=base+(k+1)*(top-base)/rows;
          carvedFace(m,a,b,u,low,high,tint(v,1+.035*cos(k+j*7.22)),dressed);
        }
      }else carvedFace(m,a,b,u,base,top,v,cap?(old?oldCap:dressed):oldWall);
      if(cap)relief(m,[[a,top,u],[b,top,u],[b,top,z],[a,top,z]],v,dressed);
      if(!cap&&old&&m.near&&j&&j%3===1){
        const p=(x,v,t)=>[a+x,top-v,u+t];
        for(const s of sides){
          m.tri(p(0,.037,.076),p(s*.042,.103,.117),p(s*.14,.214,.113),0x678043);
          m.tri(p(0,.081,.087),p(s*.071,.192,.117),p(s*.041,.376,.14),0x536633);
        }
      }
    }
    if(m.near)for(const a of [l,r])m.face([a,base,z],[a,base,u],[a,top,u],[a,top,z],tint(tone,.84));
    if(cap&&m.near)m.face([l,h,z+.273],[r,h,z+.273],[r,h,u],[l,h,u],tint(c,.695));
  }
}

// Keep the stone forecourt connected to both halls and the foot of the
// stairs. Lawn returns into the ends as in the view looking down the slope.
function taejoCrossing(m,a,b,h) {
  const slab=(l,r,z,t,lawn=false)=>{
    const p=[[l,h,t],[r,h,t],[l,h,z],[r,h,z]];
    if(lawn)m.turf(()=>m.face(p[0],p[1],p[3],p[2],0x7d8c48));
    else m.wall(...p,m.near?0xd8d1c1:0xc5bfb3,m.near?TEX.paving:0,(r-l)/1.07,(t-z)/.77);
  };
  slab(-3.25,3.25,a,b);
  slab(-31,-3.25,a,73.49,true);
  slab(-31,-3.25,73.49,80.58);
  slab(-31,-3.25,80.58,b,true);
  slab(3.25,31,a,72.119,true);
  slab(3.25,22.971,72.119,82.78);
  slab(22.971,31,72.119,82.78,true);
  slab(3.25,31,82.78,b,true);
}

// Adjoining courts meet on one edge. Reuse the face of the
// uphill terrace instead of painting the same wall twice at a landing.
const royalEnds=new WeakMap();
function exposedEdges(m,u,s,e,n,open) {
  const levels=royalEnds.get(m)??new Map();
  royalEnds.set(m,levels);
  const edges=[[u,s]];
  if(!open)edges.push([s,e],[n,u]);
  const prior=levels.get(n[2]);
  if(!prior)edges.push([e,n]);
  else{
    if(e[0]>.035+prior[1])edges.push([e,[Math.max(prior[1],n[0]),e[1],e[2]]]);
    if(n[0]<prior[0]-.035)edges.push([[Math.min(prior[0],e[0]),n[1],n[2]],n]);
  }
  const front=levels.get(u[2])??[u[0],s[0]];
  levels.set(u[2],[Math.min(front[0],u[0]),Math.max(front[1],s[0])]);
  return edges;
}

// The sloped paths have a continuous visible surface and short walkable
// segments. A step and its two adjacent landings meet on exactly the same line.
function court(m,x,w,a,b,y,t=y,colour=grass,paved=false,depth=8,open=false) {
  // Match shared strip vertices before the atlas rounds to centimetres.
  const grid=u=>inKaesong(m)?Math.round(u*1000)/1000:u;
  const l=grid(x-w/2),r=grid(x+w/2),low=Math.min(y,t)-depth;
  const n=[l,y,a],e=[r,y,a],s=[r,t,b],u=[l,t,b];
  if(typeof paved==='function')paved(m,a,b,y);
  else if(inKaesong(m)&&!paved)m.turf(()=>m.face(u,s,e,n,colour));
  else if(Array.isArray(paved)){
    const [x0,x1]=paved;
    m.face(u,[x0,t,b],[x0,y,a],n,0x788847);
    m.face([x1,t,b],s,e,[x1,y,a],0x7c8549);
    m.wall([x0,t,b],[x1,t,b],[x0,y,a],[x1,y,a],colour,m.near?TEX.paving:0,(x1-x0)/1.25,(b-a)/.91);
  }else if(paved && m.near)m.wall(u,s,n,e,colour,TEX.paving,w/1.25,(b-a)/.91);
  else m.face(u,s,e,n,colour);
  const edges=inKaesong(m)?exposedEdges(m,u,s,e,n,open):[[u,s],[s,e],[e,n],[n,u]];
  for(const [p,q] of edges){
    const down=([x,h,z],v)=>[x,h-v,z];
    if(m.near){
      const length=Math.abs(p[0]-q[0])||b-a;
      m.wall(down(p,3.86),down(q,3.86),p,q,tint(granite,.78),TEX.stone,length/1.94,7);
      m.face([p[0],low,p[2]],[q[0],low,q[2]],down(q,3.86),down(p,3.86),0x79715a);
    }else m.face([p[0],low,p[2]],[q[0],low,q[2]],q,p,tint(colour,.72));
  }
  if(m.near){
    const count=Math.ceil(Math.abs(y-t)/.17);
    if(!count)m.tread(x,(a+b)/2,w,b-a,y);
    else for(let i=0;i<=count;i++){
      const l=Math.max(0,i-.5),r=Math.min(count,i+.5),d=(b-a)/count;
      m.tread(x,a+(l+r)*d/2,w,(r-l)*d,y+(t-y)*i/count);
    }
  }
}

function flight(m,x,w,a,b,top,num,c=ashlar,jointed=false) {
  const run=(b-a)/num,rise=.18;
  if(!m.near){
    const l=x-w/2,r=x+w/2,t=top-num*rise;
    m.face([l,t,b],[r,t,b],[r,top,a],[l,top,a],c);
  }
  if(m.near)for(let i=0;i<num;i++){
    const z=a+i*run,h=top-i*rise;
    const l=x-w/2,r=x+w/2;
    if(jointed)stoneStep(m,l,r,z,run,h,c,i);
    else if(inKaesong(m))cutStep(m,l,r,z,run,h,c,i);
    else{
      m.wall([l,h,z+run],[r,h,z+run],[l,h,z],[r,h,z],tint(c,1.05),TEX.paving,w/1.16);
      m.wall([l,h-rise,z+run],[r,h-rise,z+run],[l,h,z+run],[r,h,z+run],
        tint(c,i%3===0?.78:.86),TEX.stone,w/1.65);
    }
    if(inKaesong(m)&&run<.35){
      // Extra half-step samples keep 10 fps uphill sprints from striking
      // the third riser. Allow for the 35 cm walking radius at each lip.
      const offset=Math.max(0,.37-run);
      const rear=z+(i?offset:0),mid=z+run*.5+offset,front=z+run+offset;
      m.tread(x,(rear+mid)/2,w,mid-rear,i?h+.045:h);
      m.tread(x,(mid+front)/2,w,front-mid,h-.045);
    }else if(jointed){
      // At a sprint a frame may cover 50 cm. A single 18 cm tread plus
      // the collision radius can push a diagonal approach sideways. Take
      // two height samples across each stone, within 45 mm of its face.
      m.tread(x,z+run*.25,w,run*.5,i?h+.045:h);
      m.tread(x,z+run*.75,w,run*.5,h-.045);
    }else m.tread(x,z+run/2,w,run,h);
  }
  for(const s of sides){
    const u=x+s*(w/2+(inKaesong(m)?.095:.13)),t=top-num*.18;
    if(m.near&&inKaesong(m)){stairCheek(m,u,a,b,top,t,c);continue;}
    const rail=m.near?[[a-.13,top+.09],[a+.09,top+.2],[b-.14,t+.23],[b+.14,t+.11]]
      :[[a,top+.15],[b,t+.15]];
    const edge=(i,e,base=false)=>[u+e*.149,base?t-.12:rail[i][1],rail[i][0]];
    for(let i=1;i<rail.length;i++){
      m.face(edge(i,-1),edge(i,1),edge(i-1,1),edge(i-1,-1),tint(c,1.08));
      for(const e of sides)m.face(edge(i-1,e,true),edge(i,e,true),edge(i,e),edge(i-1,e),tint(c,.84));
    }
    if(m.near)for(const i of [0,rail.length-1])m.face(edge(i,-1,true),edge(i,1,true),edge(i,1),edge(i,-1),c);
  }
}

function terrace(m,x,w,a,b,y,steps,c,openings,extra=[]) {
  court(m,x,w,a,b,y,y,grass);
  const gaps=[...openings,...extra].sort((a,b)=>a[0]-b[0]);
  const edges=[x-w/2,...gaps.flatMap(([u,d])=>[u-d/2,u+d/2]),x+w/2],h=y-.18*steps;
  for(let i=1;i<edges.length;i+=2)terraceFace(m,edges[i-1],edges[i],b,y,h,c);
  for(const [u,d,run] of openings)flight(m,u,d,b,b+run,y,steps,c);
}

function bank(m,x,w,gap,a,b,y,h) {
  const span=(w-gap)/2;
  for(const s of sides)court(m,x+s*(gap+span)/2,span,a,b,y,h,0x78864b);
}

function pavedApproach(m,x,a,b,y,h) {
  const n=Math.ceil((b-a)/1.059);
  for(let i=0;i<n;i++){
    const joints=i%2?[-3.2,-1.6,0,1.6,3.2]:[-3.2,-2.4,-.8,.8,2.4,3.2];
    const p=(j,k)=>[Math.round((x+joints[j])*1000)/1000,y+(h-y)*k/n,a+(b-a)*k/n];
    for(let j=1;j<joints.length;j++){
      const c=tint(0xc8c1b1,.989+.056*cos(i*13.77-j*3.56));
      relief(m,[p(j-1,i+1),p(j,i+1),p(j,i),p(j-1,i)],c,dressed);
    }
  }
}

function path(m,x,width,a,b,y,h) {
  court(m,x,6.4,a,b,y,h,m.near?marble:0xbcb3a0,m.near?()=>pavedApproach(m,x,a,b,y,h):true,8,true);
  bank(m,x,width,6.4,a,b,y,h);
  if(m.near)for(const s of sides){
    const u=x+s*3.241;
    m.beam([u,y+.02,a],[u,h+.02,b],.14,granite);
  }
}
// A horizontal profile for square blocks and flared collars. The two
// capitals on each pillar of the older railing measure 520 mm across,
// surrounding a 372 mm shaft (nomination, fig. 67).
function squareCourses(m,y,c,sections) {
  for(let k=0;k<4;k++)m.frame(0,0,k*half,()=>{
    for(let i=1;i<sections.length;i++){
      const [a,u]=sections[i-1],[b,v,shade=1,patch]=sections[i];
      const pts=[[-u,y+a,u],[u,y+a,u],[v,y+b,v],[-v,y+b,v]];
      if(patch)relief(m,pts,tint(c,shade),patch);
      else m.face(...pts,tint(c,shade));
    }
  });
}

// Each face has a folded central relief, flanking cloud banks, and a
// continuous vine below. Hyonjong also has the bell and vajra incised
// on the bevels of the corners. The zodiac order is an interpretation.
function cloudSlab(m,z,w,cap,c,sign,rebuilt) {
  const rim=w*.5,inset=rim-(rebuilt?.389:.316);
  const halfFigure=rebuilt?.273:.224,base=1.119,h=base+(rebuilt?.115:.193),top=cap-.428;
  const panel=(l,r,a,b,u,v,rect,colour=c,cell=screens)=>{
    relief(m,[[l,a,z+u],[r,a,z+v],[r,b,z+v],[l,b,z+u]],colour,rect,cell);
  };
  panel(-inset,inset,base,h,0,0,[4,89,248,29],tint(c,rebuilt?1.03:.94));
  for(const s of sides){
    const x=s*inset,t=s*rim;
    panel(x,t,base,h,.043,0,[4,89,47,29],c);
    if(rebuilt){
      const d=(top-h)/3;
      for(let i=0;i<3;i++)panel(x,t,h+i*d,h+(i+1)*d,.043,0,floralBoss,
        tint(c,i===1?.935:1.055),courses);
    }else panel(x,t,h,top,.043,0,[s<0?175:128,4,43,81]);
    panel(x,x,base,top,0,.043,[2,8,12,68],tint(c,.706));
    if(rebuilt){
      // The modern panels have a shallow bevel and chamfered corners.
      for(const d of sides){
        const v=d>0?h:top;
        const a=[x,v,z+.033],b=[x-s*.317,v,z+.039],k=[x,v+d*.172,z+.034];
        m.tri(a,b,k,tint(c,1.037));
        m.face(b,k,[x,v+d*.197,z+.051],[x-s*.351,v,z+.051],tint(c,.862));
      }
    }
    const v=s*halfFigure;
    panel(x,v,h,top,0,.013,[4,4,120,81],tint(c,rebuilt?1.12:1.034));
    // Lift the head and the overlapping sleeves further than the hem.
    const dx=25+41*(sign%6),dy=122+66*Math.floor(sign/6);
    const levels=[[0,.034],[.48,.089],[.774,.105],[1,.039]];
    for(let j=1;j<levels.length;j++){
      const [a,u]=levels[j-1],[b,t]=levels[j],y=h+(top-h)*a,q=h+(top-h)*b;
      relief(m,[[0,y,z+u],[v,y,z+.013],[v,q,z+.013],[0,q,z+t]],tint(c,s>0?1.072:1),
        [dx,dy+64*(1-b),s*20,64*(b-a)],screens);
    }
  }
}

function railPost(m,c,rebuilt,shared) {
  const top=rebuilt?2.76:2.715;
  squareCourses(m,0,c,[
    [.509,.193],[.829,.193,.843],[1.64,.186],[1.662,.26,.843],[1.744,.26],
    [1.903,.183,1.053,[4,4,62,26]],[1.95,.166,.833],
    [1.971,.218],[2.082,.26,1.034,[4,30,62,-26]],[2.113,.26],[2.125,.186],
    [top-.044,.186,1,dressed],[top,.152,1.054]
  ]);
  m.face([-.152,top,.152],[.152,top,.152],[.152,top,-.152],[-.152,top,-.152],c);
  if(rebuilt){
    carvedFace(m,-.141,.141,.218,1.328,1.599,c,floralBoss);
    for(const s of sides)inset(m,s*.073,.213,.888,.034,.396,tint(c,.78));
  }
  if(shared)for(const s of sides)m.frame(.158*s,.188,-s*.876,()=>{
    carve(m,0,0,0,c,6,[[.806,.184],[.942,.179],[1.045,.116],[1.236,.113],[1.333,.176],[1.48,.139]]);
  });
}

function railBay(m,p,q,c,rebuilt) {
  const angle=Math.atan2(p[2]-q[2],p[0]-q[0]);
  m.beam(p,q,rebuilt?.311:.264,c,8);
  m.frame((p[0]+q[0])*.5,(p[2]+q[2])*.5,angle,()=>{
    if(rebuilt){
      squareCourses(m,0,c,[[.811,.16],[.884,.16,.844],[1.349,.131],[1.475,.165]]);
      for(const s of sides)inset(m,s*.054,.17,.883,.024,.359,tint(c,.72));
    }else{
      carve(m,0,0,0,c,6,[[.812,.177],[.934,.15],[1.012,.115],[1.197,.118],[1.323,.182],[1.455,.139]]);
      carvedFace(m,-.094,.094,.158,1.028,1.181,c,floralBoss);
    }
    // The transverse tenon ends in a small incised cloud or a square boss.
    const a=rebuilt?.182:.16;
    m.box(0,.085,a*2,.246,1.46-a,1.46+a,tint(c,.844));
    carvedFace(m,-a,a,.233,1.46-a,1.46+a,c,rebuilt?floralBoss:[152,113,42,40]);
  });
}

// Reflect alternate patches of short grass at the seams. The skirt and
// crest remain locked to the original masonry and mound heights.
function moundGrass(m,sections,n) {
  const point=(i,j)=>{
    const [y,r]=sections[j],a=PI/12+i*TAU/n;
    const ripple=j&&r?.027*cos(7*a+j*2.79)+.015*sin(11*a-j*.264):0;
    return [(r+ripple)*cos(a),y+.67*ripple,(r+ripple)*sin(a)];
  };
  const uv=(i,j)=>[((223+29*(i%2))/256-.009)/.982,1-((52+32*(j%2))/256-.009)/.982];
  for(let j=1;j<sections.length;j++){
    const c=tint(sections[j][4],1.047);
    for(let i=0;i<n;i++){
      const p=point(i,j-1),q=point(i+1,j-1);
      if(!sections[j][1]){
        m.tri(q,p,point(i,j),c,screens,[uv(i+1,j-1),uv(i,j-1),uv(.5,j)]);
      }else m.face(q,p,point(i,j),point(i+1,j),c,screens,
        [uv(i+1,j-1),uv(i,j-1),uv(i,j),uv(i+1,j)]);
    }
  }
}

// The two Hyonjong mounds share the front and back rail pillars. The
// continuous footing closes the old shortcut between the sheep (fig. 65).
// The outer corners follow the existing mapped circles and collision rings.
function mound(m,x,r,high,rebuilt=false) {
  const c=rebuilt?marble:granite,rim=r-(rebuilt?1.44:1.13),cap=rebuilt?2.46:2.56;
  const theta=i=>PI/12+i*PI/6;
  const inner=i=>!rebuilt&&(x?-1:1)*cos(theta(i))>.96;
  function at(i,d,h) {
    const t=theta(i);
    if(inner(i))return [7.185-x,h,Math.sign(sin(t))*(3.31-d*1.208)];
    return [(r-d)*cos(t),h,(r-d)*sin(t)];
  }
  m.frame(x,0,0,()=>{
    m.block(row(12,i=>[r*cos(theta(i)),r*sin(theta(i))]),high);
    for(let i=0;i<12;i++){
      const hidden=inner(i)&&inner(i+1),u=at(i,.32,1.46),v=at(i+1,.32,1.46);
      const p=t=>[rim*cos(theta(t)),rim*sin(theta(t))];
      const a=theta(i)-half;
      if(!m.near){
        m.face(at(i+1,0,0),at(i,0,0),
          [p(i)[0],cap,p(i)[1]],[p(i+1)[0],cap,p(i+1)[1]],tint(c,.931));
        if(i%2===0&&!inner(i))carve(m,u[0],u[2],0,c,3,[[.357,.351],[2.715,.31]]);
        continue;
      }
      const deck=[
        [0,0],[.197,0,.809],[.197,.203],[.509,.203,.918],[.509,.335],[.815,.335,.976]
      ];
      if(!hidden)for(let j=1;j<deck.length;j++){
        const [y,d]=deck[j-1],[t,e,f=1]=deck[j];
        const face=[at(i+1,d,y),at(i,d,y),at(i,e,t),at(i+1,e,t)];
        relief(m,face,tint(c,f),d===e&&!rebuilt?oldWall:dressed);
      }
      const ring=(i,y,d)=>[(rim+d)*cos(theta(i)),y,(rim+d)*sin(theta(i))];
      relief(m,[at(i+1,.335,.815),at(i,.335,.815),ring(i,.815,.174),ring(i+1,.815,.174)],c,dressed);
      const bands=[
        [.815,.174],[.921,.174,.817],[1.072,.103,1.056,petalBand],[1.119,0,.819],
        [cap-.428,0],[cap-.392,.082,.816],[cap-.237,.164,1.035,[4,30,248,-26]],
        [cap-.21,.185,.911],[cap,.185,1.026,rebuilt?dressed:oldWall],[cap,-.26]
      ];
      for(let j=1;j<bands.length;j++){
        if(j===4)continue;
        const [y,d]=bands[j-1],[t,e,f=1,pattern]=bands[j];
        const pts=[ring(i+1,y,d),ring(i,y,d),ring(i,t,e),ring(i+1,t,e)];
        if(pattern)relief(m,pts,tint(c,f),pattern);
        else m.face(...pts,tint(c,f));
      }
      m.frame(0,0,a+PI/12,()=>cloudSlab(m,rim*cos(PI/12),2*rim*sin(PI/12),cap,c,(i+4)%12,rebuilt));
      m.frame(...p(i),a,()=>{
        m.box(0,.221,.348,.722,cap-.223,cap+.116,tint(c,1.042));
        if(rebuilt)carvedFace(m,-.128,.128,.604,cap-.182,cap+.075,c,floralBoss);
      });
      if(!hidden)railBay(m,u,v,c,rebuilt);
      if(!inner(i)||!x)m.frame(u[0],u[2],inner(i)?(u[2]>0?0:PI):a,()=>railPost(m,c,rebuilt,inner(i)));
    }
    const sod=rebuilt?0x819348:x?0x87974a:0x7c9044;
    const rings=m.near?9:4,n=m.near?24:12;
    const sections=row(rings+1,i=>{
      const t=i/rings,k=m.near?(rim+.15)*cos(PI/12):rim,b=m.near?cap-.08:cap;
      return [b+(high-b)*(1-(1-t)**1.91),k*(1-t),undefined,0,tint(sod,.882+.15*t)];
    });
    m.turf(()=>m.near?moundGrass(m,sections,n):carve(m,0,0,0,sod,n,sections,PI/12));
  });
}

// The old rams have a supporting web of stone between the legs and horns
// swept down the cheeks. Short plinths follow the splayed stance.
function ram(m,y,c) {
  const shade=tint(c,.858),cut=tint(c,.685),lit=tint(c,1.048);
  m.box(0,-.054,.253,.937,y+.089,y+.594,shade);
  carve(m,0,-.083,y,c,8,[
    [.344,.172,.447],[.467,.286,.588],[.748,.302,.647],[.924,.234,.597],
    [.969,.155,.461],[.969,0]
  ]);
  carve(m,0,.338,y,c,8,[[.536,.237,.219],[.818,.254,.257],[1.173,.195,.178,.131],[1.23,0,0,.18]]);
  carve(m,0,.532,y,c,10,[
    [.953,.085,.114,.127],[1.018,.168,.214,.038],[1.149,.196,.25,.033],
    [1.288,.183,.177,-.028],[1.349,.109,.128,-.058],[1.364,0,0,-.049]
  ]);
  for(const s of sides){
    const p=(x,h,z)=>[s*x,y+h,z];
    for(const f of sides)carve(m,s*.155,f<0?-.563:.407,y,c,6,[
      [.094,.111,.138],[.31,.101,.125,-f*.03],[.629,.141,.164,-f*.047],[.762,.098,.121,-f*.067]
    ]);
    const horn=[[.126,1.257,.638],[.184,1.331,.495],[.22,1.28,.364],[.236,1.147,.353],[.23,1.013,.419],[.196,1.027,.502]];
    // Sweep a continuous ridge from the crown down behind the cheek.
    const loop=horn.map(([x,h,z],i)=>{
      const a=horn[Math.max(0,i-1)],b=horn[Math.min(horn.length-1,i+1)];
      const angle=Math.atan2(b[2]-a[2],b[1]-a[1]),r=.077-i*.006;
      return row(5,j=>{
        const t=TAU*j/5,d=r*sin(t);
        return p(x+r*cos(t),h+d*sin(angle),z-d*cos(angle));
      });
    });
    for(let j=0;j<5;j++){
      const k=(j+1)%5;
      for(let i=1;i<loop.length;i++){
        const a=loop[i-1],b=loop[i];
        m.face(a[j],a[k],b[k],b[j],i===1?lit:c);
      }
      const end=loop[loop.length-1];
      m.tri(end[j],end[k],p(.175,1.045,.528),c);
    }
    m.tri(p(.196,1.257,.511),p(.227,1.111,.414),p(.187,1.176,.546),shade);
    m.tri(p(.093,1.179,.744),p(.17,1.211,.663),p(.155,1.156,.71),cut);
    m.tri(p(.044,1.09,.79),p(.086,1.118,.792),p(.072,1.076,.78),shade);
    m.tri(p(0,1.045,.79),p(.118,1.064,.746),p(.068,1.019,.786),cut);
  }
}

// A seated tiger's weight rests on two rounded haunches. The head projects
// beyond the straight forelegs. Keep the compact, weathered ears of the
// older carvings instead of extending them above the crown.
function seatedTiger(m,y,c,rebuilt) {
  const shade=tint(c,.826),cut=tint(c,.673),lit=tint(c,1.058);
  const trunk=rebuilt?[
    [.1,.268,.385,-.067],[.423,.31,.412,-.055,tint(c,.739)],[.689,.302,.456,.073],
    [.802,.326,.439,.208],[1.017,.28,.337,.314],[1.192,.231,.243,.4],[1.244,0,0,.411]
  ]:[
    [.096,.273,.47],[.403,.313,.497],[.691,.28,.43,.088],[.979,.288,.342,.301],
    [1.194,.242,.24,.391],[1.248,0,0,.403]
  ];
  carve(m,0,-.152,y,c,8,trunk);
  for(const s of sides){
    const p=(x,h,z)=>[s*x,y+h,z];
    carve(m,s*.205,-.286,y,c,6,[
      [.095,.124,.244],[.209,.161,.281],[.434,.154,.259],[.557,.112,.189],[.638,0]
    ]);
    carve(m,s*(rebuilt?.174:.148),.381,y,c,6,[
      [.094,.134,.191],[.186,.139,.215],[.264,.112,.122,-.046],
      [.628,.108,.133,-.109],[.83,.141,.204,-.157]
    ]);
    if(!rebuilt)for(const u of [.116,.181])m.tri(p(u-.021,.112,.57),p(u+.024,.119,.555),p(u,.196,.556),shade);
    m.tri(p(.334,.256,-.402),p(.324,.224,-.334),p(.298,.51,-.237),shade);
    m.tri(p(.252,.683,.31),p(.238,.417,.332),p(.221,.526,.369),shade);
  }
  const z=rebuilt?.293:.31;
  carve(m,0,z,y,c,10,[
    [.799,.146,.213,.073],[.932,.242,.277,.037],[1.111,.297,.298],
    [1.264,.256,.231,-.022],[1.342,.148,.183,-.038],[1.355,0,0,-.034]
  ]);
  carve(m,0,z+.212,y,c,10,[
    [.824,.126,.127,-.04],[.868,.226,.151],[.932,.244,.163],[1.102,.228,.164],[1.176,.138,.12,-.068],[1.213,0,0,-.098]
  ]);
  for(const s of sides){
    const p=(x,h,d)=>[s*x,y+h,z+d];
    carve(m,s*.176,z-.103,y,c,5,[
      [1.161,.088,.087],[1.273,.096,.101],[rebuilt?1.379:1.327,.063,.057],[rebuilt?1.399:1.341,0]
    ]);
    m.tri(p(.115,1.266,-.034),p(.239,1.247,-.062),p(.193,1.313,-.033),shade);
    m.face(p(.027,1.183,.263),p(.137,1.227,.242),p(.232,1.184,.17),p(.137,1.193,.292),lit);
    m.face(p(.097,1.148,.28),p(.157,1.181,.274),p(.223,1.15,.193),p(.173,1.134,.262),cut);
    m.tri(p(.104,1.141,.282),p(.195,1.101,.231),p(.219,1.151,.198),lit);
    if(rebuilt){
      const lip=tint(c,.592);
      carve(m,s*.086,z+.3,y,c,7,[[.992,.09,.056],[1.037,.123,.102],
        [1.127,.069,.065,-.021],[1.153,0,0,-.036]]);
      m.face(p(0,.883,.408),p(.098,.918,.384),p(.16,1.002,.356),p(0,1.015,.418),lip);
      m.tri(p(0,1.052,.444),p(.096,1.116,.416),p(0,1.108,.447),tint(c,.63));
      m.tri(p(.05,1.08,.441),p(.094,1.102,.422),p(.054,1.114,.432),lip);
      m.tri(p(0,.89,.422),p(.075,.918,.396),p(0,.932,.426),tint(c,.724));
      m.tri(p(.082,1.003,.411),p(.102,.922,.403),p(.133,1.006,.391),lit);
      m.tri(p(.124,1.017,.386),p(.139,1.207,.242),p(.251,1.115,.182),tint(c,.905));
      for(const t of [.151,.207]){
        m.tri(p(.014,1.279,.203),p(t,1.241,.195),p(t-.037,1.214,.242),shade);
      }
      m.face(p(.116,1.143,.299),p(.176,1.171,.276),p(.186,1.167,.282),p(.141,1.144,.309),shade);
    }else m.face(p(0,.934,.404),p(.146,.933,.367),p(.216,.992,.291),p(0,.989,.403),cut);
    for(const u of rebuilt?[.027,.069]:[.032,.092,.152])m.face(p(u-.021,.989,.423-.338*u),p(u-.023,.963,.415-.345*u),
      p(u+.02,.954,.413-.326*u),p(u+.02,.989,.42-.367*u),c);
    if(rebuilt)for(let j=0;j<3;j++){
      m.tri(p(.268,1.136-j*.093,.068),p(.245,1.179-j*.086,.09),p(.237,1.17-j*.063,-.107),shade);
    }
  }
  boss(m,0,y+1.077,z+.342,.112,.064,.075,shade);
}

// The rebuilt tigers have a dressed plinth, heavy paws and a small
// relief on the breast. Leave the older animals on their original bases.
function tigerPaws(m,y,c) {
  for(const s of sides){
    const p=(x,h,d)=>[s*x,y+h,d];
    for(const u of [.094,.171,.248]){
      m.tri(p(u-.045,.131,.565),p(u+.04,.131,.576),p(u,.205,.543),tint(c,.905));
      m.tri(p(u-.045,.131,.565),p(u-.027,.129,.601),p(u,.205,.543),c);
      m.tri(p(u-.027,.129,.601),p(u+.04,.131,.576),p(u,.205,.543),tint(c,1.077));
    }
    m.tri(p(.016,.652,.321),p(.207,.838,.405),p(.123,.931,.471),tint(c,.878));
    m.tri(p(.016,.652,.321),p(.124,.789,.484),p(.123,.931,.471),tint(c,1.06));
  }
}

function stoneGuardian(m,y,c,w,d,tiger,rebuilt) {
  const top=rebuilt?.13:.111;
  m.box(0,0,w,d,y,y+top-.034,tint(c,.81));
  m.box(0,0,w-.036,d-.044,y+.039,y+top,c);
  if(rebuilt)tigerPaws(m,y,c);
  if(tiger)seatedTiger(m,y,c,rebuilt);
  else ram(m,y,c);
}

// Stone sheep and seated tigers face along the local +Z axis.
function beast(m,x,z,y,a,kind,c,style) {
  const tiger=kind==='tiger',w=tiger?.63:.58,d=tiger?1.26:1.48;
  m.frame(x,z,a,()=>{
    m.rect(0,.04,w,d+.08,y+1.36);
    if(m.near)stoneGuardian(m,y,c,w,d,tiger,style==='taejo');
  });
}

// A shallow carved boss facing out of the stone. Keep its outer ring embedded
// in the parent plane so that oblique views reveal solid edges.
function boss(m,x,y,z,w,h,depth,c,n=6) {
  const edge=i=>[x+w*cos(i*TAU/n),y+h*sin(i*TAU/n),z];
  for(let i=0;i<n;i++)m.tri(edge(i),edge(i+1),[x,y,z+depth],c);
}

// Kaesong's faces have a single continuous profile from chin to brow. The
// higher tablet bearers wear a stepped cloth cap. The guards have iron neck
// plates and either a small knob or a crest bent towards the nape.
function head(m,y,c,armed,rebuilt,lower,shortCap) {
  const cut=tint(c,.695),shade=tint(c,.8),lit=tint(c,1.07);
  carve(m,0,0,y,c,8,[
    [2.5,.21,.22,.04],[2.62,.235,.268,.092],[2.76,.313,.322,.07],
    [2.95,.337,.34,.045],[3.11,.337,.353,.012],[3.21,.25,.23]
  ]);
  for(const s of sides){
    const p=(x,h,z)=>[s*x,y+h,z];
    // The brows rise from the bridge. Small triangular sockets sit below.
    m.face(p(.014,2.98,.372),p(.115,3.029,.38),p(.235,2.967,.288),p(.104,2.997,.405),lit);
    m.tri(p(.035,2.956,.384),p(.12,2.98,.397),p(.218,2.914,.308),shade);
    m.face(p(.037,2.883,.391),p(.113,2.932,.406),p(.206,2.881,.338),p(.119,2.893,.416),cut);
    m.tri(p(.048,2.869,.383),p(.128,2.859,.391),p(.202,2.883,.339),lit);
    m.face(p(0,3.01,.38),p(.048,2.993,.354),p(.088,2.788,.366),p(0,2.807,.479),s<0?lit:c);
    m.tri(p(0,2.807,.479),p(.088,2.788,.366),p(0,2.756,.352),shade);
    m.tri(p(0,2.717,.412),p(.09,2.691,.352),p(.061,2.726,.379),cut);
    if(!armed){
      carve(m,s*.298,.024,y,c,5,[[2.692,0],[2.752,.064,.102],[2.969,.073,.094],[3.019,0]]);
      m.tri(p(.307,2.943,.104),p(.365,2.914,.067),p(.324,2.796,.096),shade);
    }
  }
  boss(m,0,y+2.674,.344,.093,.033,.045,lit);
  if(!armed){
    // The two halves of the cap join along a vertical step.
    carve(m,0,.014,y,c,12,[[3.023,.372,.37],[3.081,.398,.401,0,shade],[3.348,.424,.413],[3.35,0]]);
    const cap=shortCap?3.51:rebuilt?3.714:3.755;
    carve(m,0,-.144,y,c,12,[[3.28,.382,.241],[cap-.03,.376,.247],[cap,0]]);
    if(rebuilt){
      inset(m,0,.397,y+3.101,.244,.037,shade);
      const tip=lower?2.361:shortCap?2.437:2.284;
      carve(m,0,.38,y,c,6,[[tip,0,0,.168],[2.555,lower?.11:.135,.083,.103],[2.688,.112,.072,.013]]);
      for(const s of sides){
        m.tri([s*.015,y+2.746,.424],[s*.174,y+2.663,.351],[s*.089,y+2.74,.417],cut);
        m.tri([s*.067,y+2.616,.514],[s*.025,y+tip+.048,.562],[s*.103,y+2.61,.497],shade);
        m.beam([s*.244,y+3.102,.309],[s*.235,y+3.305,.319],.035,lit);
      }
    }
    return;
  }
  for(const s of sides){
    const side=s*.34;
    m.box(side,-.056,.106,.344,y+2.663,y+3.087,shade);
    for(let i=0;i<3;i++)m.box(side,-.04,.141,.466,y+2.704+i*.119,y+2.779+i*.119,c);
    m.beam([s*.277,y+3.08,.2],[s*.315,y+2.684,.132],.071,lit);
  }
  m.box(0,-.29,.61,.17,y+2.525,y+3.064,c);
  carve(m,0,0,y,c,12,[[3.036,.401,.422],[3.115,.406,.435,0,shade],[3.242,.368,.388],[3.341,.286,.302],
    [3.394,.175,.185],[3.416,0]]);
  if(!rebuilt){
    carve(m,0,0,y,c,6,[[3.361,.068],[3.438,.079],[3.455,0]]);
    for(const s of sides)m.face([s*.298,y+3.128,.251],[0,y+3.17,.426],
      [0,y+3.209,.411],[s*.306,y+3.147,.233],shade);
    return;
  }
  const tipHeight=shortCap?3.527:3.59;
  carve(m,0,0,y,c,7,[[3.339,.086,.093],[tipHeight-.112,.129,.124,-.017],
    [tipHeight-.062,.128,.134,-.046],[tipHeight-.019,.097,.121,-.06],[tipHeight,0,0,-.074]]);
  for(const s of sides){
    m.beam([s*.16,y+3.114,.38],[s*.086,y+3.366,.192],.046,lit);
    m.tri([s*.156,y+2.64,.353],[0,y+2.75,.38],[s*.091,y+2.736,.418],shade);
  }
  const tip=lower?2.259:2.354;
  carve(m,0,.385,y,c,6,[[tip,0,0,.096],[2.514,lower?.184:.117,.118,.04],[2.672,.146,.092,-.024]]);
  for(const x of [-.071,.03,.091])m.tri([x-.022,y+2.61,.481],[x*.32,y+tip+.049,.501],[x+.022,y+2.61,.481],shade);
}

// Joined sleeves hanging either side of a court tablet. The cut lines on the
// front continue into the heavier fold under each hand.
function magistrate(m,y,c,rebuilt) {
  const cut=tint(c,.66),shade=tint(c,.84),lit=tint(c,1.05);
  carve(m,0,0,y,c,8,[[.246,.625,.505],[.42,.593,.488],[1.41,.467,.44],
    [1.594,.48,.438],[2.248,.55,.467],[2.479,.527,.425],[2.63,.313,.292],[2.68,.205,.204]]);
  carve(m,0,0,y,shade,8,[[1.358,.473,.417],[1.38,.511,.481],[1.479,.503,.49],[1.51,.467,.422]]);
  for(const s of sides){
    const p=(x,h,z)=>[s*x,y+h,z];
    carve(m,s*.294,.324,y,c,6,[[.215,.174,.192],[.319,.18,.222],[.405,.142,.155],[.43,0]]);
    m.tri(p(.348,.275,.52),p(.226,.271,.535),p(.284,.31,.569),shade);
    carve(m,s*.406,.103,y,c,6,[
      [.61,0,0,.201],[.731,.124,.2,.17],[1.233,.151,.298,.095],
      [1.845,.212,.317,.151],[2.123,.223,.294,.102],[2.416,.158,.224,-.031],[2.535,0]
    ]);
    m.beam(p(.393,1.874,.302),p(.133,2.069,.461),.32,c,7);
    m.beam(p(.224,1.994,.398),p(.153,2.057,.449),.351,lit,7);
    m.face(p(.216,2.063,.597),p(.344,1.963,.552),p(.417,.696,.446),p(.292,.839,.504),shade);
    m.face(p(.286,1.979,.615),p(.352,1.927,.568),p(.422,.688,.435),p(.321,.839,.52),lit);
    for(let i=0;i<3;i++){
      const x=.351+.068*i;
      m.tri(p(x,1.978-.054*i,.598-.041*i),p(x-.039,1.954-.053*i,.613-.041*i),
        p(x-.056,1.02-.103*i,.46-.023*i),shade);
    }
    m.tri(p(.266,2.546,.264),p(.163,2.427,.428),p(.488,2.387,.196),shade);
    m.beam(p(.305,2.483,.335),p(.018,2.299,.422),.068,shade);
    m.tri(p(.081,1.63,.422),p(.193,.289,.5),p(.264,.326,.48),shade);
    m.tri(p(.096,1.546,.425),p(.11,.287,.506),p(.18,.31,.498),lit);
  }
  const w=rebuilt?.181:.215;
  m.face([-w/2,y+1.671,.584],[w/2,y+1.671,.584],[w/2,y+2.552,.456],[-w/2,y+2.552,.456],lit);
  for(const s of sides)m.face([s*w/2,y+1.671,.584],[s*w/2,y+2.552,.456],
    [s*w/2,y+2.49,.31],[s*w/2,y+1.69,.362],shade);
  m.face([-w/2,y+2.552,.456],[w/2,y+2.552,.456],[w/2,y+2.49,.31],[-w/2,y+2.49,.31],c);
}

// Individual lamellae sit against the curved apron. The ridges cast short
// shadows at the edges of the scales, even in a grazing view.
function scales(m,y,z,w,h,cols,rows,c,square) {
  const step=w/cols,lift=h/rows;
  const pt=(x,v,b=0)=>[x,v,z+b-.74*Math.max(0,Math.abs(x)-.206)];
  for(let j=0;j<rows;j++){
    const base=y+j*lift;
    for(let i=0;i<cols;i++){
      const x=(i-(cols-1)*.5)*step,l=x-step*.47,r=x+step*.47;
      const lo=base+(square?.017:lift*.46),top=base+lift;
      const a=pt(l,top),b=pt(l,lo,.016),d=pt(r,lo,.016),e=pt(r,top);
      const f=pt(x,base,.038),g=pt(x,top,.032);
      m.face(a,b,f,g,c);
      m.face(g,f,d,e,tint(c,.937));
    }
  }
}

function guardsman(m,y,c,rebuilt,lower,join) {
  const shade=tint(c,.88),lit=tint(c,1.055),cut=tint(c,.759);
  const sword=rebuilt||lower;
  carve(m,0,0,y,c,8,[
    [.242,.467,.316],[.96,.448,.339],[.962,.583,.468,0,cut],[1.05,.594,.471],
    [1.632,.528,.467],[1.751,.494,.444],[2.33,.587,.479],[2.487,.503,.384],[2.639,.307,.291]
  ]);
  carve(m,0,0,y,shade,8,[[1.537,.521,.422],[1.565,.553,.501],[1.678,.568,.506],[1.709,.48,.41]]);
  for(const s of sides){
    const p=(x,h,z)=>[s*x,y+h,z];
    // The longer, armoured coat on the western figures at Hyonrung
    // reaches down to the tops of the shoes.
    carve(m,s*.267,.17,y,c,6,[[.245,.213,.347],[.376,.202,.374],[.453,.16,.226],
      [.904,.179,.214],[1.066,.202,.194]]);
    m.beam(p(.155,.407,.39),p(.371,.407,.392),.055,shade);
    if(rebuilt){
      m.beam(p(.423,.468,.236),p(.457,1.53,.21),.084,lit);
    }else{
      m.beam(p(.111,.492,.283),p(.134,.904,.33),.078,shade);
      m.beam(p(.411,.478,.278),p(.391,.933,.31),.076,shade);
      for(let j=0;j<3;j++)m.tri(p(.165,.591+j*.123,.371),p(.363,.612+j*.123,.369),p(.344,.654+j*.123,.369),cut);
    }
    m.beam(p(.469,1.583,.026),p(.481,1.019,.097),.161,c);
    m.beam(p(.468,1.498,.121),p(.469,1.03,.177),.096,lit);
    if(!rebuilt)m.face(p(.084,1.537,.461),p(.304,1.543,.472),p(.393,1.254,.373),p(.064,1.258,.451),lit);
    if(!rebuilt)m.face(p(.098,1.24,.479),p(.296,1.239,.46),p(.384,1.056,.396),p(.081,1.043,.461),shade);
    // Stacked shoulder pieces continue into the ribbed forearm.
    const elbow=p(.445,sword?1.914:1.954,.19),wrist=p(.147,join,.478);
    m.beam(p(.348,2.354,-.03),elbow,.364,c,8);
    carve(m,s*.427,.105,y,c,6,[[1.779,0,0,.098],[1.907,.18,.185,.073],[2.055,.178,.209],[2.127,0]]);
    m.beam(p(.371,2.276,.023),p(.433,2.091,.11),.38,lit,8);
    m.beam(elbow,wrist,.291,lit,8);
    for(let j=0;j<3;j++) {
      const k=.151+j*.125,x=.459-.283*k,h=elbow[1]+(wrist[1]-elbow[1])*k,z=.204+.266*k;
      m.tri([s*(x+.033),h-.104,z+.149],[s*(x+.129),h+.069,z+.053],
        [s*(x+.093),h-.081,z+.143],cut);
    }
    m.beam(p(.217,join+(sword?.042:-.04),.413),wrist,.321,shade,8);
    m.beam(p(.241,2.489,.303),p(.379,2.028,.341),.075,lit);
  }
  if(rebuilt){
    scales(m,y+1.79,.452,.732,.556,6,5,c,lower);
    carve(m,0,0,y,c,8,[[.456,.564,.442],[.516,.574,.46,0,shade],[.978,.573,.46]]);
    scales(m,y+.512,.451,.788,1.026,8,8,c,lower);
    m.box(0,.455,.087,.087,y+1.766,y+2.376,lit);
    diamond(m,0,.529,y+2.043,.128,.128,shade);
    m.box(0,.44,.496,.074,y+1.585,y+1.671,lit);
  }else{
    scales(m,y+2.154,.448,.573,.208,6,2,lit,true);
    scales(m,y+1.04,.452,.734,.234,6,2,c,false);
    boss(m,0,y+1.974,.397,.272,.185,.079,lit,8);
    for(const s of sides)m.tri([s*.308,y+2.07,.397],[s*.126,y+1.972,.471],[s*.264,y+1.962,.455],shade);
    diamond(m,0,.49,y+1.976,.155,.148,shade);
  }
  if(!sword)return;
  // In the older pair only the lower figure rests its hands on a long sword.
  m.box(0,.431,.155,.182,y+.238,y+join-.052,c);
  inset(m,0,.555,y+.298,.083,1.064,lit);
  m.box(0,.476,.341,.229,y+1.388,y+1.473,shade);
  for(const v of rebuilt?[.711,1.128]:[1.206])m.box(0,.457,.224,.293,y+v,y+v+.057,shade);
}

// The interlocking hands are cut from one block. Ridges go across its centre
// instead of leaving a gap between the sleeve ends.
function kaesongFigure(m,y,c,armed,rebuilt,lower,helmet) {
  const shade=tint(c,.786),lit=tint(c,1.07),shortCap=rebuilt&&helmet<3.6;
  const base=!rebuilt?.252:armed&&!shortCap?.428:.308;
  m.box(0,0,1.087,1.085,y,y+base-.074,shade);
  m.box(0,0,1.042,1.04,y+base-.074,y+base,c);
  y+=base-.252;
  const join=armed?(rebuilt||lower?1.703:2.138):2.058;
  if(armed)guardsman(m,y,c,rebuilt,lower,join);
  else magistrate(m,y,c,rebuilt);
  head(m,y,c,armed,rebuilt,lower,shortCap);
  const h=y+join;
  carve(m,0,.508,h,c,8,[[-.137,0],[-.085,.242,.164],[.073,.237,.176],[.136,0]]);
  for(let j=0;j<3;j++){
    const v=h-.123+j*.067;
    m.face([-.134,v,.624],[.056,v+.021,.702],[.136,v+.097,.663],[-.126,v+.061,.667],lit);
    m.tri([-.124,v,.625],[.094,v+.035,.699],[.129,v+.066,.661],shade);
  }
}

// Paired civil officials hold a tablet in joined sleeves. The warriors wear
// lamellar coats and helmet flaps. At Hyonjong only the lower pair hold stone swords.
function officer(m,x,z,y,side,armed,c,style='tongmyong',lower=false,helmet=armed?3.57:3.79) {
  m.frame(x,z,side*half,()=>{
    // The taller double pedestals at Ryokpho bring the row of eight
    // figures to about four metres, including helmet or cap.
    if(style==='tongmyong'){
      if(!m.near){
        carve(m,0,0,y,c,4,[[0,.807],[2.961,.678],[3.946,.396],[3.984,0]]);
        return;
      }
      const t=y+(armed?.42:.24);
      m.box(0,0,1.412,1.431,y,t,ashlar);
      m.rect(0,0,1.403,1.421,t+.118);
      y=t;
    }
    m.rect(0,0,1.04,1.08,y+helmet);
    if(!m.near){
      carve(m,0,0,y,c,4,[[0,.71],[2.6,.62],[3.6,.41],[3.6,0]]);
      return;
    }
    if(style!=='tongmyong'){
      kaesongFigure(m,y,c,armed,style==='taejo',lower,helmet);
      return;
    }
    // Alternate a single hand on the hilt with the two-handed stance.
    const loose=armed&&lower;
    const dark=tint(c,.75),light=tint(c,1.069),shadow=tint(c,.54);
    m.box(0,0,1.09,1.11,y,y+.177,dark);
    m.box(0,0,.98,1,y+.193,y+.271,c);
    tongCarving(m,y,armed,c,loose);
    carve(m,0,.04,y,c,8,[[2.58,.19,.24,.09],[2.72,.29,.31,.06],[3.06,.32,.34],
      [3.17,.29,.34],[3.27,0]]);
    for(const s of sides){
      const hand=armed?1.76:2.14,hang=loose&&s<0;
      const p=(x,v,z)=>[x*s,y+v,z];
      if(!armed)m.beam(p(.39,2.39,0),p(.47,1.82,.21),.38,c,6);
      if(hang){
        // Splayed thumb and a rounded fist below the turned wrist band.
        carve(m,s*.532,.131,y,c,7,[[1.191,0,0,.126],[1.259,.133,.136,.123],[1.448,.154,.175,.119],
          [1.507,.164,.171,.109,dark],[1.566,.159,.159,.096],[1.927,.19,.191],[2.084,.185,.188]]);
        m.beam(p(.589,1.433,.363),p(.547,1.273,.398),.106,light,5);
        for(let i=0;i<3;i++)m.face(p(.606,1.398,.332-.069*i),p(.647,1.366,.31-.069*i),
          p(.623,1.257,.278-.069*i),p(.597,1.268,.294-.069*i),dark);
        m.beam(p(.693,1.553,.204),p(.706,1.915,.124),.041,dark);
      }else{
        m.beam(p(.47,1.82,.21),p(.12,hand,.54),.34,light,6);
        m.beam(p(.259,hand-.037,.392),p(.184,hand,.481),.397,dark,6);
        m.beam(p(.247,hand-.032,.416),p(.181,hand,.518),.384,c,6);
        const x=loose?-.097:.015,t=loose?.289:.237;
        m.beam(p(.18,hand,.524),p(x,hand,.554),t,light,6);
        for(let i=-1;i<=1;i++)inset(m,loose?.034:s*.098,.707,y+hand-.016+i*.066,loose?.188:.141,.023,dark);
      }
      // Angular brows and eyelids, a prominent cheek and a split moustache.
      m.tri(p(.23,3.04,.279),p(.05,2.995,.39),p(.18,2.97,.337),dark);
      m.face(p(.055,2.944,.377),p(.114,2.979,.381),p(.221,2.945,.311),p(.122,2.944,.389),light);
      diamond(m,s*.109,.385,y+2.923,.114,.05,shadow);
      m.tri(p(0,3.01,.375),p(.096,2.814,.379),p(0,2.819,.473),s>0?light:c);
      m.tri(p(.096,2.814,.379),p(0,2.778,.372),p(0,2.819,.473),dark);
      m.face(p(.019,2.802,.427),p(.154,2.787,.377),p(.192,2.722,.34),p(.029,2.766,.442),dark);
      if(!armed){
        m.box(s*.289,.025,.085,.143,y+2.74,y+2.98,c);
        m.beam(p(.42,1.94,.35),p(.32,.74,.39),.15,c);
        m.beam(p(.248,.43,.388),p(.22,1.73,.345),.052,dark);
        m.beam(p(.3,2.5,.29),p(0,2.22,.48),.075,dark);
      }
    }
    inset(m,0,.414,y+2.742,.14,.032,shadow);
    if(armed){
      // Side flaps, turned helmet comb and a folded plume.
      for(const s of sides){
        const p=(x,v,z)=>[x*s,y+v,z];
        const flap=(v,z)=>p(.361-.062*(v-2.66),v,z);
        relief(m,[flap(2.653,-.267),flap(2.653,.187),flap(3.074,.181),flap(3.074,-.236)],
          c,[124,71,63,52],TEX.clock);
        m.face(flap(2.653,.187),flap(3.074,.181),p(.227,3.074,.22),p(.224,2.653,.197),dark);
        m.face(flap(2.653,-.267),flap(3.074,-.236),p(0,3.05,-.328),p(0,2.648,-.353),c);
        m.face(p(.317,3.119,.103),p(.32,3.403,.034),p(.326,3.491,-.076),p(.363,3.183,-.159),light);
        m.face(p(.34,2.58,-.243),p(.447,2.729,-.089),p(.353,2.782,.177),p(.18,2.498,.375),light);
      }
      carve(m,0,0,y,c,8,[[3.041,.375,.418],[3.109,.392,.423],[3.278,.291,.324],
        [3.349,.141,.159],[3.396,.119],[3.447,.176,.164,-.028],[3.563,.143,.19,-.038],[3.589,0,0,-.061]]);
      m.beam([0,y+3.537,-.094],[0,y+3.455,-.264],.143,c,6);
      m.beam([0,y+3.455,-.264],[0,y+3.256,-.326],.134,c,6);
      m.box(0,.546,.164,.154,y+.308,y+1.474,c);
      m.box(0,.555,.421,.209,y+1.456,y+1.591,light);
      m.box(0,.541,.134,.112,y+1.559,y+1.953,dark);
      for(let i=0;i<3;i++){
        const h=y+.549+.349*i;
        m.box(0,.549,.239,.199,h,h+.061,ashlar);
        for(const s of sides)diamond(m,s*.121,.675,h+.032,.087,.099,dark);
      }
      for(const s of sides)m.tri([s*.21,y+2.705,.344],[0,y+2.239,.52],[0,y+2.685,.449],dark);
      for(const u of [-.075,0,.075])m.tri([u-.025,y+2.65,.465],[0,y+2.326,.54],[u+.026,y+2.65,.465],c);
    }else{
      // Slightly splayed crown, with a turned-down rim against the forehead.
      carve(m,0,-.011,y,c,6,[[3.063,.353,.351],[3.13,.364,.367,0,dark],[3.295,.357,.36],
        [3.342,.377,.371],[3.393,.381,.37,-.018],[3.746,.397,.291,-.133],[3.817,0,0,-.135]],0);
      m.box(0,.536,.185,.083,y+1.91,y+2.56,light);
      m.face([-.113,y+1.705,.467],[.113,y+1.705,.467],[.113,y+1.914,.491],[-.113,y+1.914,.491],c);
      diamond(m,0,.489,y+1.699,.219,.238,light);
      diamond(m,0,.354,y+3.266,.27,.18,dark);
    }
  });
}

// Four drum stones carry each rectangular offering table. Wrap the
// carved lion and ring around the outer quarter of each rounded support.
function altarStone(m,y,c,w,d) {
  const older=m.site.key==='hyonjong';
  const u=w/2,v=d/2;
  for(const side of sides){
    for(const end of sides){
      const a=u-.506,b=v-.391;
      m.frame(side*a,end*b,end<0?PI:0,()=>{
        const profile=[[0,.206],[.099,.27],[.248,.295],[.418,.276],[.491,.193]];
        const p=(i,j)=>{
          const [height,r]=profile[i],angle=j*PI/6;
          return [r*sin(angle),y+height,r*cos(angle)];
        };
        for(let i=1;i<profile.length;i++)for(let j=-1;j<11;j++){
          const f=[p(i-1,j),p(i-1,j+1),p(i,j+1),p(i,j)];
          if(j<=0&&(i===2||i===3))relief(m,f,c,[121+j*27,112+(3-i)*27,27,27]);
          else m.face(...f,tint(c,i===2?.825:.936));
        }
      });
    }
    m.frame(0,0,side===1?0:PI,()=>{
      carvedFace(m,-u,u,v,y+.485,y+.846,tint(c,.954),older?oldCap:dressed);
      m.face([-u,y+.846,v],[u,y+.846,v],[u-.034,y+.87,v-.035],[-u+.034,y+.87,v-.035],c);
    });
    m.frame(0,0,side*half,()=>{
      carvedFace(m,-v,v,u,y+.485,y+.846,tint(c,.925),older?oldWall:dressed);
      m.face([-v,y+.846,u],[v,y+.846,u],[v-.035,y+.87,u-.034],[-v+.035,y+.87,u-.034],c);
    });
  }
  const deck=(u,v,h)=>[[-u,h,v],[u,h,v],[u,h,-v],[-u,h,-v]];
  relief(m,deck(u-.034,v-.035,y+.87),c,dressed);
  m.face(...deck(u,v,y+.485).reverse(),tint(c,.664));
}

// The stone posts are octagonal with opposing petals at the foot and a
// beaded collar immediately below a round finial.
function pillarCarving(m,y,c) {
  const p=(d,h,i)=>[d*cos(PI/8+i*PI/4),y+h,d*sin(PI/8+i*PI/4)];
  const lotus=[4,4,31,26],turned=[4,30,31,-26];
  const bands=[[0,.491],[.14,.49,.795],[.194,.44],[.31,.353,1.05,lotus],
    [.361,.353,.854],[.43,.403,1.05,turned],[.51,.303,.967],
    [3.078,.241,1.041],[3.135,.311],[3.252,.347,.981,turned],[3.313,.335],
    [3.37,.22,.793],[3.467,.301,1.05,lotus],[3.529,.316]];
  for(let i=0;i<8;i++){
    for(let j=1;j<bands.length;j++){
      const [h,d]=bands[j-1],[t,e,v=1,pattern]=bands[j],col=tint(c,v);
      const pts=[p(d,h,i+1),p(d,h,i),p(e,t,i),p(e,t,i+1)];
      if(pattern)relief(m,pts,col,pattern);
      else m.face(...pts,col);
    }
    m.frame(0,0,i*PI/4,()=>boss(m,0,y+3.369,.219,.055,.043,.049,tint(c,1.063),5));
  }
  carve(m,0,0,y,c,8,[[3.529,.316],[3.592,.218],[3.649,.268],[3.774,.239],[3.863,.146],[3.917,0]]);
}

// Four square faces with a wave-petal flower at Hyonjong and a taller
// smooth shaft at Hyonrung. Only the front and back have a through window.
function tombLight(m,y,c,tall) {
  const h=tall?2.66:1.47,roof=y+h+.71;
  const up=[19.5,30,124,-26],down=[19.5,4,124,26];
  squareCourses(m,y,c,[
    [0,.669],[.088,.669,.804],[.096,.591],[.216,.591,.967,down],
    [.279,.57],[.307,.543],[.463,.454,1.048,down],[.51,.401],
    [h-.34,.398,1.017,tall?null:[4,112,86,54]],[h-.32,.466,.809],
    [h-.162,.571,1.055,up],[h-.147,.604],[h-.023,.604,.973,dressed],[h,.562]
  ]);
  const t=y+h,w=tall?.167:.245,d=tall?.451:.415,f=t+(tall?.374:.476);
  m.face([-.562,t,.562],[.562,t,.562],[.562,t,-.562],[-.562,t,-.562],tint(c,.843));
  for(const s of sides){
    const x=s*(d+w)/2;
    m.box(x,0,d-w,d*2,t,f,c);
    m.frame(0,0,s>0?0:PI,()=>{
      const l=w+.047;
      carvedFace(m,-l,l,d+.023,f,f+.048,tint(c,.716),dressed);
      for(const q of sides)carvedFace(m,q*w,q*l,d+.023,t,f,tint(c,.716),dressed);
      if(tall)for(const q of sides)m.box(q*(d-.104),d+.025,.152,.138,t+.029,f+.085,tint(c,1.047));
    });
  }
  m.box(0,0,d*2,d*2,f,roof,c);
  // Overhanging stone hip roof without a finial on the twin tombs.
  const sections=[[d,0,0],[.533,.041,.027],[.824,.079,.124],[.819,.264,.135],
    [.476,.307,.064],[.196,.412,.019]];
  for(let k=0;k<4;k++)m.frame(0,0,k*half,()=>{
    const p=(j,u)=>{
      const [r,a,b]=sections[j];
      return [r*u,roof+a+b*u*u,r];
    };
    for(let j=1;j<sections.length;j++)for(let i=-2;i<2;i++){
      const a=i/2,b=a+.5;
      const pts=[p(j-1,a),p(j-1,b),p(j,b),p(j,a)];
      if(j===3)relief(m,pts,tint(c,.94),tall?dressed:oldWall);
      else m.face(...pts,tint(c,j<3?.78:1.025));
    }
    for(const j of [4,5])m.beam(p(j-1,1),p(j,1),.092,tint(c,1.027));
    if(tall){
      for(const s of sides){
        const q=[s*.232,roof+.343,.439],v=[0,roof+.48,.355];
        m.beam(q,v,.056,c);
        m.tri(q,v,[0,roof+.327,.438],tint(c,.886));
      }
    }
  });
  if(tall)carve(m,0,0,roof,c,10,[[.389,.16],[.467,.208],[.562,.198],[.612,.142],[.676,.126],[.727,0]]);
  else carve(m,0,0,roof,c,4,[[.431,.277],[.512,0]]);
}

function table(m,x,z,y,c,w=3.6,d=1.75) {
  m.rect(x,z,w,d,y+.87);
  if(m.near&&inKaesong(m)){m.frame(x,z,0,()=>altarStone(m,y,c,w,d));return;}
  m.box(x,z,w,d,y+.48,y+.87,c,TEX.stone,4,1);
  if(!m.near)return;
  for(const a of sides)for(const b of sides){
    carve(m,x+a*(w/2-.51),z+b*(d/2-.4),y,tint(c,.86),8,
      [[0,.19],[.14,.29],[.34,.29],[.5,.19]]);
  }
}

function post(m,x,z,y,c) {
  m.rect(x,z,.71,.71,y+3.84);
  if(!m.near){m.box(x,z,.54,.54,y,y+3.75,c);return;}
  if(inKaesong(m)){m.frame(x,z,0,()=>pillarCarving(m,y,c));return;}
  carve(m,x,z,y,c,8,[[0,.56],[.29,.56],[.4,.35],[.49,.33],[3.18,.28],
    [3.24,.41],[3.41,.38],[3.47,.23],[3.66,.33],[3.85,.24],[3.91,0]]);
}

function lantern(m,x,z,y,c,tall=false) {
  const h=tall?2.66:1.47,roof=y+h+.71,dark=tint(c,.67);
  m.rect(x,z,1.28,1.28,roof+.7);
  if(!m.near){
    m.box(x,z,.84,.84,y,inKaesong(m)?roof+.038:roof,c);
    m.box(x,z,1.57,1.57,roof,roof+.19,c);
    return;
  }
  if(inKaesong(m)){m.frame(x,z,0,()=>tombLight(m,y,c,tall));return;}
  m.box(x,z,1.34,1.34,y,y+.17,dark);
  carve(m,x,z,y,c,8,[[.17,.69],[.31,.64],[.42,.42],[h-.36,.41],[h-.19,.75],[h-.1,.74],[h,.53]]);
  m.box(x,z,1.28,1.28,y+h-.1,y+h,c);
  m.box(x,z,.67,.67,y+h,roof,0x635c50);
  for(const u of sides)for(const v of sides)m.box(x+u*.44,z+v*.44,.19,.19,y+h,roof,c);
  m.box(x,z,1.26,1.26,roof-.13,roof,c);
  for(let a=0;a<4;a++)m.frame(x,z,half*a,()=>{
    m.face([-.92,roof+.15,.92],[0,roof,.92],[0,roof+.38,.18],[-.18,roof+.38,.18],c);
    m.face([0,roof,.92],[.92,roof+.15,.92],[.18,roof+.38,.18],[0,roof+.38,.18],c);
    m.beam([-.9,roof+.15,.9],[0,roof,.9],.108,dark);
    m.beam([0,roof,.9],[.9,roof+.15,.9],.108,dark);
  });
  carve(m,x,z,roof,c,8,[[.32,.29],[.46,.33],[.56,.2],[.75,.22],[.87,0]]);
}
// Red vertical boards hang beneath the closed gable on the T-shaped
// shrines. The older one has a much deeper, rounded apron at the porch.
function gableApron(m,x,z,y,rise,d,s) {
  const count=19,older=m.site.key==='hyonjong';
  const at=(j,high,shift=0)=>{
    const u=2*j/count-1;
    const v=high?rise*(.39-.061*Math.abs(u)):-.232-(older?1.062:.486)*(1-u*u);
    return [x+s*(.068+shift),y+v,z+u*d*.469];
  };
  for(let i=0;i<count;i++){
    m.face(at(i,false),at(i+1,false),at(i+1,true),at(i,true),
      tint(older?0x913d36:0xa55037,.935+.093*cos(i*1.744)));
    if(i)m.face(at(i,false),at(i+.12,false,.045),at(i+.12,true,.045),at(i,true),umber);
  }
}

// The old shrine has tightly spaced green bars over a red panel. At the
// rebuilt shrine, white diamond lights sit above a green carved panel.
function shrineScreens(m,x,z,y,w,front) {
  if(!m.near)return;
  const newer=m.site.key==='taejo',n=x===0?4:2,d=w/n;
  inset(m,x,z,y,w,3.719,umber);
  const open=newer&&!x&&front;
  if(open){
    // The centre doors face the public porch. Only the shaded threshold
    // is visible in the survey photograph. Keep the chamber closed.
    inset(m,x,z+.038,y+.022,w*.49,3.434,0x322723);
    inset(m,x,z+.073,y+.026,w*.51,.08,0x624338);
    for(const s of sides)inset(m,x+s*w*.241,z+.066,y+.039,.079,3.406,0x4f4c3e);
  }
  for(let i=0;i<n;i++){
    if(open&&(i===1||i===2))continue;
    const a=x-w*.5+(i+.5)*d;
    const left=a-d*.437,right=a+d*.437;
    inset(m,a,z+.034,y+.146,d*.938,3.415,newer?0xf5eddf:0x996955);
    inset(m,a,z+.067,y+.212,d*.872,.809,newer?0x548769:0x71352f);
    if(newer)carvedFace(m,a-.172,a+.172,z+.094,y+.443,y+.78,0xd2bc88,floralBoss);
    else{
      diamond(m,a,z+.094,y+.617,.461,.512,cream);
      diamond(m,a,z+.123,y+.617,.318,.332,oxide);
    }
    if(newer){
      for(let j=0;j<5;j++)carvedFace(m,left,right,z+.074,y+1.074+j*.48,y+1.554+j*.48,
        0xf6f8f0,[202,165,48,26]);
    }else{
      for(let j=0;j<4;j++)carvedFace(m,left,right,z+.074,y+1.074+j*.6,y+1.674+j*.6,
        0x9ec981,[154,158,40,12]);
      inset(m,a,z+.102,y+1.074,.054,2.4,0x5c764c);
    }
    if(!x&&i===1)boss(m,right-.096,y+1.19,z+.078,.072,.068,.042,0x514233);
  }
}

function shrineSides(m,floor) {
  if(!m.near)return;
  for(const s of sides)m.frame(0,0,s*half,()=>{
    for(const y of [.174,2.124,4.147])inset(m,0,4.872,floor+y,5.17,.149,wood);
    inset(m,0,4.878,floor,.192,4.27,wood);
    if(m.site.key==='hyonjong'){
      inset(m,0,4.912,floor+.041,5.075,1.858,marble);
      for(let j=0;j<6;j++)for(let i=0;i<13;i++){
        const u=(i-6)*.382,h=floor+.119+.293*j;
        if(j<3)inset(m,u,4.946,h,.332,.235,0x988e83);
        else carvedFace(m,u-.139,u+.139,4.946,h,h+.241,0xbdb4ac,floralBoss);
      }
    }
  });
}

function steleShutters(m,u,y) {
  if(!m.near)return;
  for(const s of sides)inset(m,u+s*.382,1.724,y,.082,2.378,wood);
  for(let k=-2;k<=2;k++)inset(m,u+k*.144,1.712,y+.183,.046,2.006,oxide);
  for(const d of [0,.336,.937,1.812,2.243])inset(m,u,1.747,y+d,.832,d?.079:.193,wood);
  boss(m,u,y+.171,1.761,.09,.086,.041,umber);
}

function steleFrieze(m,y) {
  if(!m.near)return;
  inset(m,0,1.813,y+2.209,3.074,.425,wood);
  for(let j=0;j<2;j++)for(let k=-3;k<=3;k++){
    const u=k*.429,t=y+2.223+j*.201;
    inset(m,u,1.85,t,.389,.177,0x48352f);
    diamond(m,u,1.882,t+.089,.233,.127,0x639071);
    diamond(m,u,1.911,t+.089,.143,.072,0x25392c);
  }
  for(const x of [-1.537,1.537]){
    inset(m,x,1.729,y+2.935,.481,.583,0x45594a);
    carvedFace(m,x-.156,x+.156,1.776,y+3.037,y+3.348,0xc58846,floralBoss);
  }
  for(const d of sides){
    m.frame(0,0,d*half,()=>{
      for(let j=0;j<4;j++)for(let i=-3;i<=3;i++)
        inset(m,i*.417,1.802,y+.101+j*.309,.366,.252,0x71665c);
    });
  }
}

// Main ridge and hip tiles follow a rising curve. Three end profiles cover
// the straight gables, pavilion half-hips and Tongmyong's fully hipped gate.
function roof(m,x,z,y,w,d,rise,style='gable',red=false,register=true,frontOnly=false) {
  const peak=style==='peak',hip=style==='hip'||peak;
  const e=style==='gable'?0:peak?.453:hip?.41:.21;
  const stele=register&&style==='half'&&m.site.key==='taejo';
  const tile=stele?0x786c68:red?0x895447:0x675b58,trim=stele?0x88543a:tint(tile,.72);
  const nx=m.near?Math.max(6,Math.ceil(w/1.6)):4,levels=m.near?[0,.19,.42,.69,1]:[0,.42,1];
  const radius=t=>w/2-d*e*(hip?t:Math.min(1,t/.42));
  const pt=(u,t,s)=>[x+u*radius(t),y+rise*(.45*t+.55*t*t)+rise*.22*u**4*(1-.74*t),z+s*d*.5*(1-t)];
  const end=(s,v,t)=>[x+s*radius(t),pt(s,t,1)[1]-(1-v**4)*(1-t)*rise*.22,z+v*d*.5*(1-t)];
  const down=([a,b,c])=>[a,b-.2,c];
  const soffit=(p,q)=>{
    m.face(p,q,down(q),down(p),trim);
    m.tri(down(p),down(q),[x,y-.18,z],tint(wood,.63));
  };
  for(const s of sides){
    for(let i=0;i<nx;i++){
      const a=2*i/nx-1,b=2*(i+1)/nx-1;
      if(m.near)soffit(pt(a,0,s),pt(b,0,s));
      for(let j=1;j<levels.length;j++){
        const u=levels[j-1],v=levels[j];
        m.wall(pt(a,u,s),pt(b,u,s),pt(a,v,s),pt(b,v,s),tile,m.near?TEX.tile:0,w/nx/.257,3);
      }
    }
    if(m.near){
      const n=Math.round(w/.37);
      for(let i=0;i<n;i++){
        const k=2*(i+.5)/n-1,[u,h,v]=pt(k,0,s);
        diamond(m,u,v+.024*s,h-.117,.135,.115,red?cream:0xc3b19c);
        const px=x+(u-x)*.75,h2=h-.34-(h-y)*.23,pz=z+s*d*.19;
        m.face([u-.063,h-.23,v],[u+.063,h-.23,v],[px+.063,h2,pz],[px-.063,h2,pz],
          red?0x98624a:0x805047);
        if(red)diamond(m,u,v+s*.022,h-.25,.113,.089,cream);
      }
    }
    for(const a of sides)for(let j=1;j<levels.length;j++){
      const t=levels[j-1],u=levels[j];
      if(m.near)m.beam(pt(a,t,s),pt(a,u,s),.205,trim);
    }
    if(!e&&m.near&&inKaesong(m)&&register&&(!frontOnly||s>0))
      gableApron(m,x+s*w/2,z,y,rise,d,s);
    const last=hip?1:e?.42:0;
    if(!last && m.near)for(let i=-2;i<2;i++)soffit(end(s,i/2,0),end(s,(i+1)/2,0));
    if(last>0)for(let i=0;i<4;i++){
      const a=i/2-1,b=(i+1)/2-1;
      if(m.near)soffit(end(s,a,0),end(s,b,0));
      for(let j=1;j<levels.length && levels[j]<=last;j++){
        const t=levels[j-1],u=levels[j];
        if(u===1)m.tri(end(s,a,t),end(s,b,t),end(s,0,u),tile);
        else m.wall(end(s,a,t),end(s,b,t),end(s,a,u),end(s,b,u),tile,m.near?TEX.tile:0,d*.9,3);
      }
    }
    if(!hip){
      const r=pt(s,1,1),base=end(s,0,last);
      for(const face of sides){
        m.tri(end(s,face,last),end(s,face/2,last),base,red?oxide:wood);
        for(let j=1;j<levels.length;j++)if(levels[j-1]>=last)
          m.tri(pt(s,levels[j-1],face),base,pt(s,levels[j],face),red?oxide:wood);
      }
      if(m.near){
        const a=pt(s,last,1),b=pt(s,last,-1);
        m.beam(a,b,.22,wood);
        for(let i=-4;i<=4;i++){
          const h=(rise-.14)*(1-Math.abs(i)/5)*.73;
          if(h>.06)insetGable(m,r[0]+s*.034,a[1],z+i*d*(1-last)/10,h,umber);
        }
      }
    }
    if(m.near&&hip&&!peak){
      const [a,t,b]=pt(s,1,1);
      m.beam([a,t,b],[a+.18*s,t+.58,b],.38,oxide,6);
      m.beam([a+.18*s,t+.58,b],[a-.29*s,t+.99,b],.33,oxide,6);
      m.tri([a-.3*s,t+.92,b+.18],[a-.6*s,t+.97,b+.18],[a-.08*s,t+.5,b+.18],cream);
      for(const q of sides){
        const [u,v,w]=pt(s,0,q);
        m.beam([u,v,w],[u-.1*s,v+.47,w-.05*q],.24,oxide,5);
      }
    }
  }
  if(peak)carve(m,x,z,y+rise,0x623b32,m.near?8:4,[[0,.354],[.261,.367],[.84,.471],[.91,0]]);
  if(m.near){
    for(let i=0;i<4;i++)m.beam(pt(i/2-1,1,1),pt((i+1)/2-1,1,1),.28,trim,6);
    if(register)m.rect(x,z,w-.35,d-.35,y+rise,y-.24);
  }
}

function insetGable(m,x,y,z,h,c) {
  m.face([x,y,z-.04],[x,y,z+.04],[x,y+h,z+.04],[x,y+h,z-.04],c);
}

function column(m,x,z,y,ceiling,w=.42,foot=.33,visible=ceiling) {
  m.rect(x,z,w+.21,w+.21,ceiling);
  ceiling=visible;
  if(!m.near&&inKaesong(m)){carve(m,x,z,y,wood,3,[[0,w*.62],[ceiling-y,w*.57]]);return;}
  if(!m.near){m.box(x,z,w,w,y,ceiling,wood);return;}
  if(inKaesong(m)&&foot>1)carve(m,x,z,y,marble,8,[[0,.407],[.134,.396],[foot,.327],[foot,.235]]);
  else m.box(x,z,w+.22,w+.22,y,y+foot,tint(marble,.87));
  m.ring(x,z,w*.54,w*.54,y+foot,w*.49,w*.49,ceiling,wood,8,null);
  m.box(x,z,w+.16,w+.16,ceiling-.46,ceiling-.28,0x4c6553);
  m.box(x,z,w+.32,w+.32,ceiling-.26,ceiling-.04,oxide);
}

// Rhythmic painted brackets on the outer face of the tie beam.
function lintel(m,x,z,y,w,red=false) {
  const ground=red?0x693635:0x3b5c52;
  m.box(x,z,w,.39,y-.61,y,ground);
  if(!m.near)return;
  for(const s of sides){
    const p=z+s*.218;
    for(const dy of [.12,.42])inset(m,x,p,y-.61+dy,w,.05,cream);
    const n=Math.ceil(w/1.19);
    for(let i=0;i<n;i++){
      const u=x+w*((i+.5)/n-.5),t=y-.31;
      diamond(m,u,p,t,w/n*.96,.29,red?0xc69262:0xaec49f);
      diamond(m,u,p+s*.027,t,w/n*.66,.19,oxide);
      diamond(m,u,p+s*.052,t,.13,.145,cream);
    }
  }
  const n=Math.round(w/1.92);
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5);
    m.box(u,z,.22,.61,y-.18,y+.14,wood);
    m.box(u,z,.51,.82,y+.04,y+.24,ground);
    for(const face of sides)diamond(m,u,z+face*.447,y+.133,.33,.14,cream);
  }
}

function door(m,x,z,y,w,h,grille=false) {
  if(!m.near)return;
  inset(m,x,z,y,w,h,umber);
  const panel=grille?0x41433c:0x743931;
  for(const side of sides){
    const u=x+side*w*.247;
    inset(m,u,z+.032,y+.12,w*.44,h-.24,panel);
    if(grille){
      for(let i=-2;i<=2;i++)inset(m,u+i*w*.067,z+.061,y+.63,.048,h-.86,oxide);
      for(let i=0;i<5;i++)inset(m,u,z+.066,y+.69+i*(h-.98)/5,w*.43,.049,oxide);
      diamond(m,u,z+.062,y+.382,w*.239,.31,cream);
      diamond(m,u,z+.091,y+.382,w*.17,.214,oxide);
    }else{
      for(const k of [.17,h-.19])inset(m,u,z+.069,y+k,w*.4,.056,0x4d3730);
      diamond(m,x+side*.135,z+.061,y+h*.45,.174,.206,cream);
      diamond(m,x+side*.135,z+.091,y+h*.45,.105,.137,umber);
    }
  }
}
// The 2011 Kaesong nomination, figures 33 and 35, supplies the shrine plan,
// open porch, separate side stairs and the column spacing of the gate.
function shrine(m,x,z,angle,y) {
  m.frame(x,z,angle,()=>{
    const floor=y+1.08,top=floor+4.65;
    m.box(0,0,11.34,7.06,y,floor,ashlar,TEX.stone,1.8,.46);
    const modern=m.site.key==='taejo';
    m.box(0,0,9.65,5.48,floor,top,modern?0xede8dc:cream);
    shrineSides(m,floor);
    m.rect(0,0,9.65,5.48,top);
    m.tread(0,0,11.34,7.06,floor);
    m.box(0,6.41,6.03,6.15,y,floor,ashlar,TEX.stone,1.8,.46);
    m.tread(0,6.41,6.03,6.15,floor);
    for(const s of sides){
      m.frame(s*3.015,7.26,-s*half,()=>flight(m,0,1.77,0,2.16,floor,6));
      for(const a of [-4.82,-2.05,2.05,4.82])column(m,a,s*2.74,floor,top);
      for(const d of [5.68,8.66])column(m,s*2.108,d,floor,top-.54,.4,.76);
      lintel(m,0,s*2.74,top-.11,10.57);
      m.frame(0,0,(1-s)*half,()=>{
        for(const u of [-3.42,0,3.42])shrineScreens(m,u,2.78,floor,u?2.33:3.67,s>0);
      });
      m.frame(s*2.108,5.73,half,()=>lintel(m,0,0,top-.68,6.86));
    }
    roof(m,0,0,top+.11,14.62,8.41,2.84,'gable',modern);
    m.frame(0,6.98,half,()=>roof(m,0,0,top-.42,7.68,7.46,2.37,'gable',modern,true,true));
  });
}

// The two visible stelae have broad plinths, narrow uprights and a
// shallow stone roof with upturned ends. Short incisions give the rhythm
// of the writing in the two survey photographs, without inventing text.
function pavilionStele(m,y,light) {
  const c=light?0xc7bfae:0x918a81,top=y+2.084;
  if(!m.near){
    m.box(0,-.28,.734,.38,y,top,c);
    m.box(0,-.28,1.3,.655,top,top+.287,ashlar);
    return;
  }
  m.box(0,-.28,1.46,.77,y,y+.569,0xc5b59e);
  m.box(0,-.28,1.388,.713,y+.569,y+.62,0xd3c7b6);
  m.box(0,-.28,.724,.394,y+.62,top,c);
  for(const s of sides)m.frame(0,-.28,s===1?0:PI,()=>{
    carvedFace(m,-.361,.361,.22,y+.627,top-.018,c,dressed);
    for(let j=0;j<(light?4:3);j++){
      const x=(j-(light?1.5:1))*(light?.144:.192),n=light?10:[6,5,3][j];
      for(let i=0;i<n;i++){
        const h=top-(light?.089:.124)-i*(light?.086:.196);
        const col=light&&i?tint(c,.885):light?0xa86546:0xc4a98b;
        inset(m,x,.246,h-.059,light&&i?.025:.046,light&&i?.045:.083,col);
        if(!light||!i)inset(m,x,.273,h-.017,.091,.024,tint(col,.93));
      }
    }
    for(let i=-2;i<2;i++){
      const corner=(j,u,r,h)=>[j*u,top+h+.102*(j*.5)**4,r];
      const p=k=>corner(k,.362,.398,.111),q=k=>corner(k,.324,.143,.258);
      const a=k=>corner(k,.356,.399,.023),b=k=>corner(k,.314,.274,0);
      m.face(b(i),b(i+1),a(i+1),a(i),0x998a79);
      m.face(a(i),a(i+1),p(i+1),p(i),0xc4b29c);
      relief(m,[p(i),p(i+1),q(i+1),q(i)],0xcbbaa7,dressed);
    }
    m.frame(0,0,half,()=>{
      m.face([-.398,top+.213,.724],[0,top+.227,.724],
        [0,top+.36,.648],[-.143,top+.36,.648],0xb1a48e);
      m.face([0,top+.227,.724],[.398,top+.213,.724],
        [.143,top+.36,.648],[0,top+.36,.648],0xc3b9a6);
      m.face([-.398,top+.125,.712],[.398,top+.125,.712],
        [.398,top+.213,.724],[-.398,top+.213,.724],0xb6a791);
    });
  });
  for(let i=-2;i<2;i++){
    const curve=(j,t)=>[j*.324,top+.258+.102*(j*.5)**4,-.28+t*.143];
    m.face(curve(i,-1),curve(i,1),curve(i+1,1),curve(i+1,-1),cream);
  }
}

function pavilion(m,x,z,y) {
  m.frame(x,z,half+.024,()=>{
    const floor=y+.18,top=floor+3.36;
    m.box(0,0,4.32,4.04,y,floor,marble);
    m.tread(0,0,4.32,4.04,floor);
    m.box(0,-1.61,3.4,.24,floor,floor+1.488,0xe6ddc9);
    if(m.near){
      for(let i=-7;i<=7;i++)m.box(i*.202,-1.61,.076,.088,floor+1.488,top,wood);
      for(const h of [1.424,2.323])m.box(0,-1.61,3.25,.174,floor+h,floor+h+.127,umber);
    }
    m.rect(0,-1.61,3.4,.24,top);
    for(const s of sides){
      for(const q of sides)column(m,s*1.67,q*1.61,floor,top,.33,.2);
      m.box(s*1.66,0,.24,3.22,floor,floor+1.45,marble,TEX.stone,.54,.28);
      m.rect(s*1.66,0,.24,3.22,top);
      if(m.near)for(let i=-6;i<=6;i++)m.box(s*1.66,i*.212,.13,.092,floor+1.45,top,wood);
      lintel(m,0,s*1.62,top-.1,3.9);
      steleShutters(m,s*1.22,floor);
      m.rect(s*1.22,1.66,.84,.13,top);
    }
    steleFrieze(m,floor);
    pavilionStele(m,floor,z>77);
    m.rect(0,-.28,1.46,.77,floor+2.47);
    roof(m,0,0,top+.09,5.72,5.15,1.67,'half',true);
  });
}

// The rebuilt three-bay gate has a raised central roof between two
// lower wings. Their timber frames share the eight existing bases.
function taejoGate(m,y) {
  m.frame(-.08,146.16,.011,()=>{
    const tie=(x,z,h,w)=>{
      lintel(m,x,z,h,w);
      if(!m.near)return;
      for(const s of sides){
        const u=z+s*.309;
        inset(m,x,u,h-.518,w-.28,.354,0xe9d6a4);
        for(const d of sides){
          const v=x+d*(w/2-.626);
          diamond(m,v,u+s*.027,h-.341,.767,.346,0x749165);
          diamond(m,v,u+s*.056,h-.341,.384,.279,0xac5740);
          diamond(m,v,u+s*.081,h-.341,.182,.128,cream);
        }
      }
    };
    for(const s of sides){
      for(const x of [-5.97,-2.365,2.365,5.97])
        column(m,x,s*1.89,y,y+5.24,.46,1.13,y+(Math.abs(x)<3?5.371:4.328));
      tie(0,s*1.89,y+5.296,5.39);
      for(const d of sides)tie(d*4.198,s*1.89,y+4.317,3.975);
      m.frame(s*5.97,0,half,()=>tie(0,0,y+4.317,4.131));
    }
    const bay=(x,w,d,b,h,shape)=>{
      if(m.near){roof(m,x,0,b,w,d,h,shape,true,false);return;}
      const u=x-w/2,v=x+w/2;
      for(const s of sides){
        m.face([u,b,s*d/2],[v,b,s*d/2],[v,b+h,0],[u,b+h,0],0x945b49);
        const a=x+s*w/2;
        m.tri([a,b,-d/2],[a,b,d/2],[a,b+h,0],oxide);
      }
    };
    for(const s of sides)bay(s*4.872,5.572,6.432,y+4.433,1.891,'half');
    bay(0,6.276,7.35,y+5.51,2.427,'gable');
    m.rect(0,0,15.32-.35,7.35-.35,y+5.42+2.6,y+5.42-.24);
  });
}

// The public marker is at the foot of the stairs, west of the approach.
// The title is drawn at readable scale. Tiny lines stand for the text block.
function lowerMarker(m) {
  if(!m.near)return;
  const y=-9,c=0xd4cdbb;
  m.frame(2.97,33.908,-.037,()=>{
    m.rect(0,0,1.972,.434,y+1.938);
    m.box(0,0,1.972,.434,y,y+.147,granite);
    for(const s of sides){
      m.box(s*.417,0,.163,.229,y+.147,y+.939,c);
      const arc=[[-.42,.892],[-.182,.854],[0,.789],[.211,.842],[.389,.873]];
      for(let i=1;i<arc.length;i++){
        const p=(k,v)=>[s*(.42+arc[k][0]),y+arc[k][1],v*.139];
        const q=(k,v)=>[p(k,v)[0],y+1.015,v*.139];
        for(const d of sides)m.face(p(i-1,d),p(i,d),q(i,d),q(i-1,d),c);
        m.face(p(i-1,-1),p(i,-1),p(i,1),p(i-1,1),tint(c,.775));
      }
      m.face([s*.809,y+.873,-.139],[s*.809,y+.873,.139],
        [s*.809,y+1.015,.139],[s*.809,y+1.015,-.139],c);
    }
    m.box(0,0,1.678,.314,y+1.015,y+1.089,c);
    m.box(0,0,1.56,.248,y+1.089,y+1.938,0xe1dcca);
    carvedFace(m,-.705,.705,.152,y+1.704,y+1.918,0xe1dcca,[3,170,147,24]);
    for(let j=0;j<6;j++)for(let i=0;i<(j===5?4:8);i++){
      const x=-.59+i*.166,t=y+1.617-j*.076;
      inset(m,x,.151,t,.134+.024*cos(i*6.78+j),.029,tint(granite,.664+.096*sin(j+2*i)));
    }
  });
  m.frame(.69,34.061,-.039,()=>{
    m.rect(0,0,.201,.212,y+.985);
    m.box(0,0,.201,.212,y,y+.904,c);
    carve(m,0,0,y,c,4,[[.904,.142],[.987,0]]);
    for(let i=0;i<6;i++)inset(m,0,.138,y+.176+.11*i,.057,.055,tint(granite,.674));
  });
}

// Keep all trunks on the established root positions. A rough, irregular
// crown and the low boughs on the wooded side frame the stone silhouettes.
function royalCrown(m,x,z,y,c,n,bands,phase,clipped=false) {
  const at=([h,w,d=w],i)=>{
    const a=phase+TAU*i/n,k=1+.082*cos(3*a+.24*x);
    return [x+k*w*cos(a),y+h+w*.052*sin(a*2+z),z+k*d*sin(a)];
  };
  for(let j=1;j<bands.length;j++){
    const a=bands[j-1],b=bands[j],top=!b[1];
    const draw=()=>{
      for(let i=0;i<n;i++){
        const p=at(a,i),q=at(a,i+1),u=at(b,i),v=at(b,i+1);
        const tone=tint(c,.923+.106*j+.077*cos(i*1.345+phase));
        if(top)m.tri(q,p,u,tone,screens,[[.878,.824],[.987,.827],[.935,.98]]);
        else if(!a[1])m.tri(p,u,v,tint(c,.857));
        else relief(m,[q,p,u,v],tone,[223,5,29,42],screens);
      }
    };
    if(top&&clipped)m.turf(draw);
    else draw();
  }
}

// Keep the established shrub centres and clear stair width.
function clippedCrown(m,x,z,y,r,i,c) {
  const angle=i*1.69+x*.17,leaf=tint(c,1.052+.087*sin(x));
  royalCrown(m,x,z,y,leaf,7,[[0,r,.884*r],[.466*r,.897*r,.779*r],
    [.69*r,.598*r,.527*r],[.858*r,0]],angle,true);
  const a=.53*r;
  for(const s of sides){
    if(s<0&&i%3)continue;
    const px=x+s*.551*r*cos(angle),pz=z+s*.552*r*sin(angle);
    royalCrown(m,px,pz,y+r*.281,tint(leaf,1.12+.14*s*cos(z)),5,
      [[0,a,.91*a],[a*.551,a*.86,.783*a],[a*.99,0]],angle+s,true);
  }
}

// A strip gathers two rows of clipped crowns for the distant hillside.
// The shoulders keep their winter colour where snow covers only the tops.
function distantShrubs(m) {
  const palette=[0x395739,0x526333,0x526f43,0x364e35];
  for(const s of sides)for(let i=0;i<3;i++){
    const z=22.53+i*4.236,y=-1.8-(z-20.1)*7.2/13.2;
    const corner=(j,k)=>{
      const v=cos(i*2.41+j*7.92),gain=[.15,1.034,0][k];
      const d=[-2.16,.16,2.086][k]+[.15,.56,.031][k]*v;
      const crown=j%2?.38:-.043;
      return [7.185+s*(1.647+4.085*j+.19*v),y-.546*d+gain+(k===1?crown:-.27),z+d];
    };
    for(let j=0;j<4;j++){
      const band=(k,c)=>m.face(corner(j,k),corner(j+1,k),corner(j+1,k+1),corner(j,k+1),c);
      m.turf(()=>band(0,tint(palette[(i+j)%4],1.124)));
      band(1,palette[(i+3*j)%4]);
    }
    for(const j of [0,4])m.tri(corner(j,0),corner(j,1),corner(j,2),0x465c3b);
  }
}

function terraceBanks(m) {
  if(!m.near){distantShrubs(m);return;}
  for(const s of sides)for(let i=0;i<3;i++){
    const x=7.185+s*10.37,z=33.264-i*2.13,h=-9+(33.3-z)*7.2/13.2;
    const w=17.156,left=x-w/2;
    for(let k=0;k<8;k++){
      const a=left+k*w/8,b=a+w/8,y=h+.172;
      carvedFace(m,a,b,z,h-.119,y-.073,tint(granite,.907+.064*sin(k*1.82+i)),oldWall);
      carvedFace(m,a,b,z,y-.073,y,tint(granite,.812),oldCap);
      relief(m,[[a,y,z],[b,y,z],[b,y,z-.351],[a,y,z-.351]],granite,dressed);
    }
  }
}

function clippedPines(m,x,z,y,r,i) {
  if(!m.near)return;
  const leaf=[0x3d5e37,0x526931,0x75833d,0x567040,0x355c3f][i%5];
  if(m.site.key==='hyonjong')clippedCrown(m,x,z,y,r,i,leaf);
  else carve(m,x,z,y,leaf,7,[[0,r,.88*r],[.49*r,.9*r,.8*r],[.83*r,.55*r,.5*r],[.97*r,0]]);
  if(r>1.03)m.rect(x,z,r,r,y+.84*r);
}

// Freestanding pines frame the approach in the exterior photographs. Keep
// trunks on the lawns so their crowns do not block the paths or stairways.
function pine(m,x,z,y,h,phase) {
  const u=x+.56*sin(phase),v=z+.35*cos(phase);
  m.rect(x,z,.56,.56,y+h*.54);
  m.beam([x,y-.17,z],[u,y+h*.74,v],.38,0x644936,inKaesong(m)&&!m.near?3:4);
  if(!m.near){
    if(!inKaesong(m)){
      carve(m,u,v,y,0x476043,5,[[h*.48,0],[h*.59,2.91],[h*.88,1.94],[h,0]]);
      return;
    }
    const broad=z<0;
    carve(m,u,v,y,0x39553c,5,[[h*(broad?.34:.473),0],
      [h*(broad?.524:.613),h*(broad?.432:.39),h*.39],[h*.85,h*.23],[h*.993,0]]);
    return;
  }
  if(inKaesong(m)&&z<0)for(const s of sides){
    const a=phase+s*.73,px=u+s*h*.235,pz=v-h*(.146+.049*sin(a)),py=y+h*(.353+.041*cos(a));
    m.beam([x,y+h*.327,z],[px,py+.361,pz],.19,0x654933);
    royalCrown(m,px,pz,py,tint(0x395739,1.03+.142*cos(a)),6,
      [[0,0],[h*.084,h*.228,h*.19],[h*.181,h*.16,h*.154],[h*.234,0]],a);
  }
  for(let i=0;i<4;i++){
    const a=phase+i*2.36,r=i===3?0:h*(.241-.042*i);
    const px=u+r*cos(a),pz=v+r*sin(a),h0=y+h*(.46+.116*i),w=h*(.24-.017*i);
    const k=(h0-h*.17-y)/(.74*h);
    m.beam([x+k*(u-x),h0-h*.17,z+k*(v-z)],[px,h0+.34,pz],.161,0x6a5140);
    const needles=inKaesong(m)?royalCrown:carve,base=inKaesong(m)?.96:.88;
    needles(m,px,pz,h0,tint(0x415e3c,base+i*.063+.1*cos(phase)),6,
      [[0,0],[h*.06,w,w*.91],[h*.136,w*.68,w*.64],[h*.183,0]],a);
  }
}
// Hyonjong. The west and east circles are ways 697511951 and 697511952.
// The upper wall has two stairways. The central one only reaches the lanterns.
export function hyonjong(m) {
  const x=7.185;
  terrace(m,x,38,-11.8,10,0,5,granite,[[2.93,1.91,1.72],[11.44,1.91,1.72]]);
  terrace(m,x,38,10,15,-.9,5,granite,[[x-11.93,1.68,1.66],[x,2.27,1.66],[x+11.93,1.68,1.66]]);
  court(m,x,38,15,20.1,-1.8);
  flight(m,x,2.66,20.1,33.3,-1.8,40,granite);
  bank(m,x,38,2.66,20.1,33.3,-1.8,-9);
  court(m,x,38,33.3,48.9,-9);
  for(const s of sides){
    const u=x+s*x,r=s<0?6.83:6.61;
    mound(m,u,r,s<0?6.5:6.36);
    table(m,u,8.12,0,granite);
    lantern(m,u,12.97,-.9,granite);
    post(m,x+s*15.96,8.08,0,granite);
    for(const d of [-.93,.93]){
      officer(m,x+s*14.92,13.18+d,-.9,s,false,granite,'hyonjong',d>0);
      officer(m,x+s*14.92,18.23+d,-1.8,s,true,granite,'hyonjong',d>0);
    }
    for(const [i,deg] of [-52,44,72,101,129,157,185,214].entries()){
      const a=deg*DEG*s;
      beast(m,u+(r+.96)*sin(a),(r+.96)*cos(a),0,-a,i%2?'tiger':'sheep',granite,'hyonjong');
    }
    m.box(x+s*18.37,-1.3,.69,20.75,0,1.28,granite,TEX.stone,1.9,.54);
    m.rect(x+s*18.37,-1.3,.69,20.75,1.28);
    if(m.near){
      for(let i=0;i<6;i++)for(let j=0;j<5;j++){
        const z=21.55+i*2.16+.29*sin(i+j*11),r=1.27+.51*cos(i*3+j);
        const u=x+s*(3.52+3.11*j+.31*sin(i*8+j));
        clippedPines(m,u,z,-2.33-(z-20.1)*7.2/13.2,r*1.52,2*i+j);
      }
    }
  }
  m.box(x,-11.12,37,.76,0,1.31,granite,TEX.stone,1.9,.56);
  m.rect(x,-11.12,37,.76,1.31);
  for(const s of sides){
    pine(m,x+s*17.21,-5.83,0,9.81,s);
    pine(m,x+s*13.27,-9.28,0,10.91,s*3);
    pine(m,x+s*4.88,-9.41,0,8.85,s*2);
  }
  pine(m,-6.3,37.18,-9,9.52,1.41);
  pine(m,24.25,46.56,-9,8.97,-.41);
  shrine(m,17.25,37.33,-.031,-9);
  lowerMarker(m);
  terraceBanks(m);
  // Two additional blocks protect the newly joined stone plinth. Keep
  // the two trapezoids convex and the centre of each mound untouched.
  for(const s of sides){
    const span=(s<0?6.83:6.61)*Math.SQRT1_2,u=x+s*(x-span);
    m.block([[x,-3.31],[u,-span],[u,span],[x,3.31]],2.715);
  }
}

// Hyonrung. The steps and hall centres follow the mapped route. The close
// pair of small stele pavilions face west across the approach.
export function taejo(m) {
  const upper=sides.map(s=>[s*8.64,1.77,2.72]);
  const lower=sides.map(s=>[s*8.64,1.77,2.46]);
  terrace(m,0,36,-15.46,16.24,0,9,marble,[[-.4,4.02,2.72]],upper);
  terrace(m,0,36,16.24,22.58,-1.62,8,marble,[[-.4,4.02,2.46]],lower);
  terrace(m,0,39.6,22.58,29,-3.06,15,marble,[[-.4,6.11,4.62]]);
  court(m,-.4,40,29,33.62,-5.76);
  mound(m,0,10.34,8.5,true);
  table(m,0,13.17,0,marble,4.06,1.88);
  lantern(m,-.4,20.56,-1.62,marble,true);
  for(const s of sides){
    post(m,s*14.96,14.5,0,marble);
    for(const f of sides){
      beast(m,s*10.84,f*10.84,0,-s*(f>0?PI/4:PI*.75),'tiger',marble,'taejo');
      // In the rebuilt arrangement the four warriors are on the west,
      // the four court officials on the east. Keep the old clearances.
      officer(m,s*11.84,20.74+1.176*f,-1.62,s,s<0,marble,'taejo',f>0,3.79);
      officer(m,s*11.84,26.91+1.31*f,-3.06,s,s<0,marble,'taejo',f>0,3.57);
      m.box(s*17.17,f*8.64,1.68,11.86,0,1.75,ashlar,TEX.stone,1.78,.48);
      m.rect(s*17.17,f*8.64,1.68,11.86,1.75);
    }
  }
  m.box(0,-14.96,36,1.52,0,1.84,ashlar,TEX.stone,1.78,.48);
  m.rect(0,-14.96,36,1.52,1.84);
  path(m,-.21,60,33.62,66.27,-5.76,-7.18);
  flight(m,-.05,6.4,66.27,69.58,-7.18,10);
  bank(m,-.05,60,6.4,66.27,69.58,-7.18,-8.98);
  court(m,0,62,69.58,83.5,-8.98,-8.98,marble,taejoCrossing);
  shrine(m,-21.7,71.56,.049,-8.98);
  pavilion(m,20.65,80.5,-8.98);
  pavilion(m,20.96,74.56,-8.98);
  path(m,.07,57.6,83.5,134.17,-8.98,-13.66);
  flight(m,.11,6.41,134.17,135.8,-13.66,5);
  bank(m,.11,57.6,6.41,134.17,135.8,-13.66,-14.56);
  court(m,0,57.6,135.8,151.25,-14.56,-14.56,m.near?marble:0xc9c2ae,true);
  taejoGate(m,-14.56);
  flight(m,-.14,10,151.25,154.74,-14.56,10);
  bank(m,-.14,49,10,151.25,154.74,-14.56,-16.36);
  court(m,-.14,21,154.74,170.6,-16.36,-16.36,ashlar,true);
  for(const s of sides){
    pine(m,s*5.9,-12.68,0,10.42,s*2.1);
    pine(m,s*14.7,-9.14,0,11.66,s*.88);
    pine(m,s*25.3,42,-6.1,9.91,s*1.69);
    pine(m,s*27.9,61,-6.94,8.24,s*3.28);
    pine(m,s*26.2,102.1,-10.72,10.84,s*2.63);
    pine(m,s*25.1,127.3,-13.05,9.16,s*1.03);
  }
  // The side flights are visible in the 2007 front and side photographs.
  // Add their walkable surfaces after the original approach and landings.
  for(const [u,w,run] of upper)flight(m,u,w,16.24,16.24+run,0,9,marble);
  for(const [u,w,run] of lower)flight(m,u,w,22.58,22.58+run,-1.62,8,marble);
}
// Ryokpho. The paired rows in the photographs are eight statues and eight
// horses. The first and third horses on the west wear long coats of mail.
// A recessed web of rough stone supports each riderless horse.
function stoneHorse(m,x,z,side,index) {
  m.frame(x,z,side*half,()=>{
    const heavy=side<0,mail=heavy&&index%2===0;
    const scale=heavy?1:.904;
    const c=marble,cut=0x988d7b,shade=tint(c,.828),lit=tint(c,1.072);
    const h=v=>v*scale;
    m.rect(0,.247,1.269,3.642,h(3.024));
    if(m.near)m.box(0,.079,1.263,2.963,0,.149,ashlar);
    if(!m.near){
      m.box(0,-.087,1.131,2.518,0,h(1.858),c);
      m.beam([0,h(1.448),.798],[0,h(2.577),1.105],.764,c,3);
      m.beam([0,h(2.523),1.068],[0,h(2.161),1.974],.511,c,3);
      return;
    }
    m.box(0,-.045,.573,1.699,.112,h(1.23),0xb5a996);
    for(const s of sides)m.frame(.307*s,-.045,-s*half,()=>{
      carvedFace(m,-.843,.843,0,.16,h(1.183),0xd1c4b2,[4,68,119,92],TEX.tower);
    });
    const carved=(x,z,p,n=8,col=c)=>carve(m,x,z,0,col,n,p.map(([u,...s])=>[h(u),...s]));
    for(const s of sides){
      const front=(heavy?s<0:s>0)===(index%2===0);
      if(mail){
        for(const z of [-.869,.866])
          carved(s*.32,z,[[.146,.179,.203],[.262,.182,.187],[.365,.128,.141],[.493,.103,.122]],6);
        continue;
      }
      carved(s*.36,-.882,[[.149,.185,.227],[.348,.149,.192],[.712,.123,.166,-.113],
        [1.015,.221,.288],[1.386,.269,.348,-.029]],6);
      if(front){
        const knee=[s*.358,h(.932),1.253],toe=[s*.37,h(.451),.936];
        m.beam([s*.301,h(1.312),.875],knee,.335,c,6);
        m.beam(knee,toe,.216,c,6);
        carved(s*.361,.92,[[.344,.143,.171],[.466,.154,.164],[.595,.124,.139]],6,shade);
        m.beam([s*.359,h(.49),.937],[s*.254,h(.484),.603],.19,shade);
      }else{
        carved(s*.352,.914,[[.145,.171,.224],[.306,.14,.192],[.491,.1,.127,-.014],
          [.783,.157,.187,.022],[.953,.142,.192],[1.312,.24,.292]],6);
      }
    }
    if(mail){
      stoneScales(m,0,-.033,0,c,[
        [.457,.629,1.414],[.52,.641,1.422,0,0,shade],[.882,.639,1.424,0,6],
        [1.242,.628,1.423,0,6],[1.597,.591,1.38,0,6],[1.839,.413,1.117,0,5],[1.966,0]],true);
      stoneScales(m,0,.847,0,c,[
        [1.341,.419,.493,.032],[1.714,.399,.554,.091,4],[2.066,.374,.487,.119,4],
        [2.382,.339,.438,.164,3],[2.672,.263,.376,.296,3],[2.768,.102,.202,.363]]);
    }else{
      carved(0,-.031,[[.855,.214,.854],[.998,.442,1.123],[1.348,.563,1.346],
        [1.695,.541,1.272],[1.886,.397,1.047],[1.955,0]]);
      carved(0,.847,[[1.116,.423,.467],[1.752,.406,.542,.089],[2.33,.335,.422,.148],
        [2.672,.263,.376,.296],[2.768,.102,.202,.363]]);
    }

    carved(0,1.606,[[1.993,0,0,.271],[2.051,.176,.202,.261],[2.224,.253,.386,.133],
      [2.472,.302,.523],[2.704,.218,.402,-.174],[2.79,.122,.167,-.238],[2.796,0,0,-.248]]);
    m.box(0,-.137,.98,1.217,h(1.718),h(1.993),shade);
    for(const s of sides){
      const p=(a,b,d)=>[s*a,h(b),d];
      const strap=(a,b,w=.057,color=cut)=>m.beam(p(...a),p(...b),w,color);
      // Ear, eye cup, bit, rein and the carved folds at the breast.
      m.face(p(.13,2.633,1.163),p(.218,3.034,1.038),p(.221,2.922,1.227),p(.243,2.617,1.349),c);
      m.tri(p(.122,2.665,1.192),p(.215,2.959,1.122),p(.151,2.753,1.306),cut);
      m.frame(s*.276,1.624,-s*half,()=>{
        for(let i=0;i<10;i++){
          const p=(i,r,z)=>[r*cos(i*TAU/10),h(2.486)+r*.903*sin(i*TAU/10),z];
          m.face(p(i,.167,-.02),p(i+1,.167,-.02),p(i+1,.144,.041),p(i,.144,.041),c);
          m.face(p(i,.144,.041),p(i+1,.144,.041),p(i+1,.109,.018),p(i,.109,.018),lit);
        }
        boss(m,0,h(2.49),-.017,.147,.138,.071,shade,8);
        boss(m,-.015,h(2.481),.027,.088,.072,.051,lit);
        boss(m,-.023,h(2.472),.063,.047,.034,.024,cut,6);
      });
      strap([.227,2.615,1.382],[.269,2.288,1.765]);
      strap([.263,2.278,1.738],[.195,2.148,2.009],.066,shade);
      strap([.183,2.16,1.992],[.387,1.999,1.038],.054);
      strap([.381,2.01,1.064],[.536,1.738,.25],.068);
      // Set the nostril within the rounded end of the muzzle.
      m.frame(.189*s,1.981,-.9*s,()=>{
        boss(m,0,h(2.195),.004,.074,.063,.024,shade,6);
        boss(m,.009,h(2.185),.029,.042,.024,.018,cut,5);
      });
      m.face(p(.207,2.151,1.974),p(.174,2.119,2.047),p(.141,2.109,2.063),p(.224,2.118,1.929),shade);
      // Short parallel cuts in the crest of the mane.
      for(let i=0;i<7;i++){
        const v=1.934+.114*i,t=.491+.487*(v-1.9);
        const r=.128-.007*i;
        m.face(p(r,v,t),p(r,v+.073,t+.008),p(r*.911,v+.047,t+.187),p(r*.926,v-.023,t+.136),shade);
      }
      if(mail){
        // The front panel falls straight to the hem. A narrow stone ridge
        // picks out the edge where it meets the flank.
        const rim=(v,d)=>p(.448-.062*(v-.52)+d,v,1.039+.046*(v-.52));
        m.face(rim(.487,0),rim(.487,.043),rim(1.836,.043),rim(1.836,0),shade);
        m.face(p(.157,2.756,1.122),p(.286,2.577,1.321),p(.326,2.279,1.271),p(.366,2.331,1.113),lit);
        m.face(p(.233,2.287,1.773),p(.309,2.468,1.584),p(.302,2.472,1.448),p(.268,2.242,1.634),c);
      }else{

        for(let i=0;i<4;i++){
          const a=.103+i*.091,y=1.481+a*.471,z=1.449-.364*a;
          m.tri(p(a-.053,y,z),p(a,y-.185,z+.031),p(a+.053,y+.024,z-.036),shade);
        }
        strap([.39,1.738,1.261],[.098,1.536,1.456],.055,shade);
      }
      // Curved saddlecloth with a projecting stirrup, seen in profile.
      m.face(p(.51,1.837,-.83),p(.518,1.872,.531),p(.61,1.188,.506),p(.593,1.21,-.816),c);
      m.face(p(.621,1.266,-.801),p(.636,1.217,.481),p(.634,1.263,.474),p(.616,1.317,-.795),shade);
      for(const z of [-.793,.468]){
        m.face(p(.62,1.286,z),p(.617,1.293,z+.035),p(.534,1.803,z+.029),p(.53,1.799,z-.011),shade);
        if(!mail)relief(m,[p(.628,1.303,z-.056),p(.624,1.302,z+.057),
          p(.607,1.417,z+.057),p(.607,1.418,z-.056)],lit,[171,129,40,40],TEX.clock);
      }
      strap([.508,1.929,-.757],[.526,1.811,-.53],.073,c);
      strap([.526,1.811,-.53],[.522,1.865,.244],.069,lit);
      strap([.522,1.865,.244],[.493,1.973,.432],.073,lit);
      strap([.513,1.963,-.08],[.64,1.168,-.088],.084,shade);
      m.frame(s*.641,-.088,-s*half,()=>{
        const hoop=(i,out,z)=>{
          const [a,b]=[[0,1.201],[.158,1.072],[.158,.901],[-.158,.901],[-.158,1.072]][i%5];
          return [a*(out?1:.703),h(1.039+(b-1.039)*(out?1:.575)),z];
        };
        for(let i=0;i<5;i++){
          m.face(hoop(i,true,.052),hoop(i+1,true,.052),hoop(i+1,false,.052),hoop(i,false,.052),lit);
          for(const v of [true,false])
            m.face(hoop(i,v,.052),hoop(i+1,v,.052),hoop(i+1,v,-.063),hoop(i,v,-.063),v?shade:cut);
        }

      });
    }
    if(mail)for(let j=0;j<5;j++){
      const v=2.169+.121*j,f=.71+j*.067;
      m.tri([0,h(v),f],[0,h(v+.207),f-.179],[0,h(v+.171),f+.129],shade);
    }
    carved(0,-1.188,[[.39,0,0,-.26],[.538,.116,.124,-.264],[.957,.131,.144,-.191],
      [1.544,.173,.119,-.108],[1.785,.071,.087,.081]],6,shade);
    for(const s of sides)m.face([s*.124,h(.55),-1.481],[s*.083,h(1.553),-1.424],
      [s*.033,h(1.582),-1.421],[s*.062,h(.578),-1.551],c);
    boss(m,0,h(2.127),2.046,.132,.038,.043,cut);
    if(!mail)boss(m,0,h(1.469),1.389,.116,.109,.114,lit,8);
  });
}

// The two small tigers stand on deep blocks in the band of river gravel.
function stoneTiger(m,x,z) {
  const c=marble,shade=0xb9b09c,dark=0x75685b;
  m.frame(x,z,0,()=>{
    m.rect(0,.037,1.102,1.951,1.779);
    m.box(0,0,1.137,1.939,.026,.332,ashlar);
    if(!m.near){
      m.box(0,-.049,.749,1.555,.331,1.17,c);
      m.box(0,.651,.606,.611,1.139,1.725,c);
      return;
    }
    carve(m,0,-.18,0,c,8,[[.321,.207,.639],[.596,.331,.703],[.921,.412,.885],
      [1.176,.341,.779],[1.265,.148,.48,.087],[1.27,0]]);
    for(const s of sides){
      const foot=(z,v)=>carve(m,s*.252,z,0,c,7,[[.324,.184,.237],[.464,.173,.219],
        [.634,.119,.146,-.084],[.997,v,.226,-.121],[1.184,.141,.216,-.13]]);
      foot(.686,.208);foot(-.544,.183);
      for(let j=-1;j<=1;j++)carve(m,s*.249+.093*j,.842,0,c,6,[[.324,.06,.087],[.391,.061,.091],[.432,0]]);
      const p=(a,b,d)=>[s*a,b,d];
      for(let i=0;i<4;i++){
        const a=-.477+.191*i;
        m.face(p(.346,.759,a+.049),p(.393,.954,a),p(.379,1.072,a+.008),p(.388,1.046,a+.073),shade);
        m.tri(p(.379,1.072,a+.008),p(.241,1.232,a+.081),p(.388,1.046,a+.073),ashlar);
      }
      m.beam(p(.332,.648,.666),p(.342,1.022,.522),.05,ashlar,4);
    }
    carve(m,0,.456,0,c,8,[[.763,.21,.247],[1.046,.392,.335],[1.389,.305,.337],[1.469,0]]);
    carve(m,0,.701,0,c,9,[[1.158,.21,.173],[1.352,.347,.289],[1.512,.338,.302],
      [1.648,.226,.212],[1.693,0]]);
    for(const s of sides){
      carve(m,s*.247,.561,0,c,6,[[1.489,.091,.096],[1.661,.089,.082],[1.712,0]]);
      boss(m,s*.148,1.549,.951,.112,.051,.047,shade,6);
      diamond(m,s*.139,1.008,1.554,.066,.049,dark);
      boss(m,s*.243,1.623,.636,.057,.066,.041,shade,6);
      for(let i=0;i<2;i++)m.tri([s*.273,1.391+.062*i,.869],[s*.391,1.516+.045*i,.648],
        [s*.294,1.482+.041*i,.891],shade);
      m.beam([s*.233,1.633,.859],[s*.061,1.569,1.021],.061,c);
      boss(m,s*.083,1.455,.938,.161,.108,.203,c,7);
      m.tri([s*.161,1.418,1.056],[s*.119,1.299,1.062],[s*.091,1.424,1.053],c);
      for(let i=0;i<3;i++){
        const u=.147+.021*i,h=1.481-.041*i;
        m.face([s*u,h,1.081],[s*.289,h-.034,.901],[s*.288,h-.007,.923],[s*u,h+.021,1.089],shade);
      }
    }
    boss(m,0,1.344,.976,.191,.086,.046,dark,8);
    boss(m,0,1.513,1.092,.098,.051,.048,dark);
    carve(m,0,.922,0,c,6,[[1.214,0],[1.274,.183,.116],[1.297,.157,.117]]);
    m.beam([0,1.021,-.859],[.067,.668,-.972],.147,c,6);
    m.beam([.067,.668,-.972],[.351,.589,-.745],.126,shade,6);
    m.beam([.351,.589,-.745],[.381,.612,-.477],.122,c,6);
  });
}

// Bands are part of the curved armour and meet at the engraved seams.
// The same stone scales recur at a larger scale on the horses' trappings.
function stoneScales(m,x,z,y,c,rows,wide=false) {
  const n=8;
  const at=([h,r,d=r,offset=0],i)=>[x+r*cos((i+.5)*TAU/n),y+h,z+offset+d*sin((i+.5)*TAU/n)];
  for(let j=1;j<rows.length;j++){
    const a=rows[j-1],b=rows[j];
    const [,w,,,panels,colour=c]=b;
    for(let i=0;i<n;i++){
      const p=[at(a,i+1),at(a,i),at(b,i),at(b,i+1)];
      if(!w)m.tri(...p.slice(0,3),colour);
      else if(panels){
        const cols=wide?(i%2?i%4===3?7:4:6):panels;
        relief(m,p,tint(colour,1.104),[124,71,16*cols-1,52],TEX.clock);
      }else m.face(...p,colour);
    }
  }
}

function tongCarving(m,y,armed,c,loose) {
  const shade=tint(c,.79),light=tint(c,1.069);
  if(armed){
    stoneScales(m,0,0,y,c,[
      [.271,.497,.466],[.456,.54,.476],[.526,.551,.471,0,0,shade],
      [.898,.519,.447,0,4],[1.281,.489,.43,0,4],[1.68,.465,.413,0,4],
      [1.718,.506,.463],[1.942,.501,.467,0,0,ashlar],[1.974,.476,.429],
      [2.278,.564,.427,0,4],[2.533,.437,.366,0,4],[2.622,.271,.286],[2.72,.19,.223]]);
    for(const s of sides){
      const p=(x,v,z)=>[s*x,y+v,z];
      // Lamellar shoulder pieces and the ornamental bosses on the belt.
      stoneScales(m,s*.481,.062,y,c,[
        [1.891,.201,.239,.052],[1.979,.239,.26,.031,0,shade],
        [2.221,.219,.248,.009,2],[2.442,.165,.219,-.024,2],[2.535,0,0,-.048]]);
      for(let j=0;j<2;j++){
        const u=Math.min(1,j*.51+.25),d=.49-.273*u;
        const pt=(v,h)=>p(.184+.315*v,h,d-.299*(v-u));
        relief(m,[pt(u-.236,1.748),pt(u+.236,1.748),pt(u+.236,1.918),pt(u-.236,1.918)],
          c,[171,129,40,40],TEX.clock);
      }
      // Turned-up shoes below the linked plates.
      carve(m,.24*s,.334,y,c,7,[[.262,.147,.204],[.337,.178,.222],[.453,.141,.18],[.523,0]]);
      m.beam(p(.35,.342,.471),p(.144,.344,.546),.046,shade,3);
      if(!loose||s>0)for(let j=0;j<3;j++){
        const x=.236+j*.089,t=1.82-.01*j;
        m.face(p(x,t-.139,.634-.704*(x-.184)),p(x,t+.128,.634-.704*(x-.184)),
          p(x+.029,t+.116,.622-.704*(x-.184)),p(x+.029,t-.128,.622-.704*(x-.184)),shade);
      }
      m.beam(p(.164,3.098,.388),p(.227,3.26,.163),.059,shade);
    }
    carvedFace(m,-.15,.15,.465,y+1.737,y+1.915,c,[171,129,40,40],TEX.clock);
    diamond(m,0,.422,y+3.116,.172,.177,shade);
    diamond(m,0,.449,y+3.121,.096,.101,light);
  }else{
    carve(m,0,0,y,c,8,[[.26,.53,.47],[.48,.52,.45],[1.53,.42,.4],[1.75,.46,.43],
      [2.32,.57,.43],[2.55,.41,.34],[2.69,.23,.24],[2.77,.2,.23]]);
    for(const s of sides){
      const p=(x,h,z)=>[s*x,y+h,z];
      // Deep sleeves, with several nested folds below the joined hands.
      carve(m,.403*s,.215,y,c,7,[[1.244,0],[1.31,.117,.204],[1.742,.206,.291],
        [2.146,.177,.229],[2.328,.113,.192],[2.373,0]]);
      for(let j=0;j<3;j++){
        const h=2.066-.156*j;
        const q=(a,v,u)=>p(a,h+.245*(v-.52)**2-.237*sin(PI*v)+u,.597-.272*v);
        for(let i=0;i<4;i++){
          const a=i/4,b=(i+1)/4;
          m.face(q(.255+a*.346,a,0),q(.255+b*.346,b,0),q(.255+b*.346,b,.032),q(.255+a*.346,a,.032),shade);
        }
      }
      for(let j=0;j<3;j++){
        const h=.339+j*.112;
        m.face(p(.097,h,.429),p(.28,h+.1,.398),p(.27,h+.137,.397),p(.088,h+.032,.437),shade);
        m.tri(p(.277,h+.093,.399),p(.289,h+.138,.397),p(.411,h-.017,.282),shade);
      }
      m.face(p(.055,1.705,.423),p(.074,.294,.46),p(.163,.37,.479),p(.143,1.626,.433),light);
      // A prominent chin and moustache on the stone bust.
      m.face(p(.145,2.724,.329),p(.041,2.486,.366),p(0,2.509,.446),p(0,2.717,.421),c);
    }
    inset(m,0,.344,y+3.231,.444,.028,shade);
    m.tri([-.137,y+1.737,.448],[0,y+1.595,.485],[.147,y+1.739,.452],shade);
  }
}

// The four steles stand on the east, opposite the ritual halls. Two have
// turtle pedestals and different crown profiles. Each has a modern reading
// stone beside it. The monument to the rebuilding stands by the lower court.
function strokes(m,x,y,z,dx,dy,w,c) {
  const scale=w/(2*Math.hypot(dx,dy)),a=dy*scale,b=-dx*scale;
  m.face([x+a,y+b,z],[x-a,y-b,z],[x+dx-a,y+dy-b,z],[x+dx+a,y+dy+b,z],c);
}

function crest(m,x,y,z,w,h,c) {
  const p=(i,f)=>{
    const a=i*.571,b=1-.052*i+f;
    return [x+w*b*cos(a),y+h*b*sin(a),z];
  };
  for(let i=0;i<13;i++)m.face(p(i,-.092),p(i,.092),p(i+1,.092),p(i+1,-.092),c);
}

function capStone(m,y,w,d,h,round) {
  const shade=0xc6bda9,light=0xf1ebdb;
  m.box(0,0,w*.81,d*.84,y,y+.151,ashlar);
  if(!m.near){
    m.box(0,0,w,d,y+.109,y+(round?.74:h),marble);
    return;
  }
  if(round){
    // Coiled relief, with a central cleft between the two dragons.
    m.box(0,0,w*.845,d*.88,y+.087,y+h*.588,shade);
    for(const s of sides){
      carve(m,s*w*.225,0,y,marble,8,[[.097,w*.273,d*.48],[.396,w*.297,d*.53],
        [.782,w*.244,d*.496],[.925,w*.186,d*.39],[1.057,0]]);
      for(const q of sides)m.frame(0,0,q<0?PI:0,()=>{
        const z=d*.501;
        boss(m,w*.206*s,y+.712,z-.093,.334,.286,.114,light,9);
        crest(m,w*.206*s,y+.713,z+.038,.261,.218,0xb1a896);
        boss(m,.175*s,y+.463,z-.039,.221,.163,.142,marble,8);
        boss(m,.16*s,y+.487,z+.095,.061,.043,.036,shade);
        m.tri([.452*s,y+.219,z],[.079*s,y+.354,z+.035],[.225*s,y+.24,z+.038],shade);
      });
    }
  }else{
    const a=w*.5,b=d*.5;
    m.ring(0,0,a*1.18,b*1.18,y+.115,a*1.414,b*1.414,y+h*.82,marble,4,marble,PI/4);
    for(const s of sides)m.frame(0,0,s<0?PI:0,()=>{
      const p=(t,v)=>[t*w,y+h*(.619+.068*cos(t*14)+v),b+.023];
      for(let j=0;j<10;j++){
        const k=j*.1-.5;
        const a=p(k,.156),u=p(k+.1,.156),b=p(k,.248),v=p(k+.1,.248);
        m.face(a,u,v,b,light);
        const top=([x,t])=>[x,t,0];
        m.face(b,v,top(v),top(b),ashlar);
        const x=(j-4.5)*w*.088;
        diamond(m,x,d*.493,y+h*(.524+.062*sin(j*1.853)),.103,.116,shade);
      }
      for(const s of sides){
        const z=d*.5+.056;
        const q=(i,v)=>[w*s*(.02+i*.056),y+.318+.071*sin(i*.766)+v,z];
        for(let i=0;i<7;i++)m.face(q(i,0),q(i+1,0),q(i+1,.059),q(i,.059),shade);
        boss(m,.152*s,y+.336,z-.042,.143,.099,.082,light);
      }
    });
  }
}

function turtleStele(m,x,z,y,round) {
  m.frame(x,z,half,()=>{
    const shade=0xbbb39e,light=0xf2ecdf;
    m.rect(0,.198,2.147,3.074,y+4.38);
    m.turf(()=>m.box(0,0,4.43,4.19,y,y+.053,grass));
    m.box(0,.096,2.21,2.898,y+.043,y+.145,ashlar);
    m.box(0,-.064,1.107,.55,y+.763,y+3.481,0xdcd6ca);
    if(!m.near){
      m.box(0,.04,1.803,2.395,y+.144,y+.876,marble);
      m.box(0,1.227,.527,.632,y+.218,y+1.129,marble);
    }else{
      carve(m,0,0,y,marble,10,[[.129,.721,.93],[.244,.978,1.28],[.387,1.039,1.331],
        [.466,1.027,1.323,0,shade],[.588,.933,1.16],[.856,.58,.667],[.92,.563,.659],[.928,0]]);
      // Carved shell and separate toes below the rim.
      for(const s of sides){
        for(const f of sides){
          const v=f*(f>0?1.047:.926);
          carve(m,s*.827,v,y,marble,6,[[.128,.245,.311],[.233,.224,.304],
            [.362,.209,.251,-.139*f],[.404,.166,.17,-.241*f]]);
          for(let j=-1;j<=1;j++)boss(m,s*.843+j*.096,y+.196,v+f*.216,.058,.069,.149*f,light);
        }
        for(let i=-2;i<=2;i++){
          const a=1.27*i/3;
          m.beam([s*.639*cos(a),y+.771,.717*sin(a)],[s*.955*cos(a),y+.513,1.187*sin(a)],.041,shade,3);
        }
      }
      m.beam([0,y+.387,.887],[0,y+.876,1.393],.492,marble,7);
      carve(m,0,1.388,y,marble,8,[[.743,.231,.302],[.881,.321,.314],[.979,.326,.361],
        [1.117,.237,.243],[1.209,0]]);
      for(const s of sides){
        boss(m,s*.188,y+1.054,1.567,.092,.088,.063,light);
        boss(m,s*.188,y+1.06,1.618,.041,.037,.03,0x908672);
        m.tri([s*.234,y+1.057,1.481],[s*.314,y+1.217,1.238],[s*.106,y+1.092,1.423],marble);
      }
      boss(m,0,y+.867,1.676,.223,.076,.097,shade,8);
      boss(m,0,y+.945,1.668,.205,.077,.134,light);
      // Historic text panels are cut lightly into the stone.
      if(round)carvedFace(m,-.501,.501,.241,y+1.012,y+3.208,0xe6e0d3,[4,130,76,121],TEX.clock);
      else for(let i=0;i<9;i++){
        const h=y+3.17-i*.205;
        inset(m,-.073,.239,h,.114,.026,0xc4beae);
        inset(m,-.025+i%3*.019,.242,h-.092,.024,.087,0xc9c2b2);
        diamond(m,.064,.249,h-.059,.071,.106,0xc9c2b2);
      }
    }
    m.frame(0,-.064,0,()=>capStone(m,y+3.469,round?1.306:1.668,.891,.655,round));
  });
}

// The companion stone has paler columns on a darker ground.

function readingStone(m,x,z,y) {
  m.frame(x,z,half,()=>{
    const u=y+.316,h=u+2.51,d=.235;
    m.rect(0,0,1.984,.998,h+.186);
    m.box(0,0,2.089,1.067,y,y+.196,ashlar);
    m.box(0,0,1.805,.834,y+.192,u,marble);
    const edge=[[-.692,u],[-.692,h],[-.512,h+.196],[.509,h+.196],[.692,h],[.692,u]];
    for(let i=0;i<5;i++){
      const [x,b]=edge[i],[q,t]=edge[i+1];
      m.face([x,b,-d],[x,b,d],[q,t,d],[q,t,-d],i===2?marble:0xafa995);
    }
    for(const s of sides){
      inset(m,0,s*d,u,1.384,2.51,0xbcb6a8);
      m.face([-.692,h,s*d],[.692,h,s*d],[.509,h+.196,s*d],[-.512,h+.196,s*d],0xbcb6a8);
    }
    if(m.near){
      carvedFace(m,-.586,.527,.262,u+.142,u+2.457,0xf1f1ed,[88,130,76,121],TEX.clock);
      for(let j=0;j<10;j++){
        const t=u+.331+j*.207;
        inset(m,.584,.267,t,.061,.043,0xece6d6);
        diamond(m,.59,.267,t+.081,.088,.074,0xeee8db);
      }
    }
  });
}

// The inscription on the 1993 memorial is arranged in two vertical columns.
// Each pair gives x and downward y on the local character grid.
function rebuildingText(m,y,z) {
  const letters={
    '東':'0191 1383861613 1484 5059 561809 567899',
    '明':'0107 01313707 0434 515728 51919979 5494 5696',
    '王':'1181 1474 0999 4149',
    '陵':'0109 012113252606 4171 6064 3494 5446 647586 5547 56768839 57688999',
    '改':'01313404 040837 606243 5393 83855639 546799',
    '建':'011303 032318 175999 41818434 3292 3585 3797 6068',
    '紀':'200314 421504 031546 2529 1709 3749 51818454 54588897',
    '念':'4104 4194 3464 157556 4758 1719 383989 6756 8799',
    '碑':'0131 2106 14343818 6032 4282854542 4484 636537 3797 7689'
  };
  for(const [col,text] of ['東明王陵','改建紀念碑'].entries()){
    for(const [i,key] of [...text].entries()){
      const px=col?-.194:.182,py=y+3.104-col*.185-i*.317;
      for(const line of letters[key].split(' ')){
        const point=k=>[px+(Number(line[k])-4.5)*.028,py+(4.5-Number(line[k+1]))*.028];
        for(let j=2;j<line.length;j+=2){
          const [a,b]=point(j-2),[u,v]=point(j);
          strokes(m,a,b,z,u-a,v-b,.029,0x594b40);
        }
      }
    }
  }
}

function restorationCourt(m,y) {
  const h=y+.72;
  m.frame(23.49,76.08,half,()=>{
    m.box(0,0,12.738,16.073,y-.615,h,ashlar,m.near?TEX.stone:0,1.43,.36,0xd6d1c0);
    m.tread(0,0,12.738,16.073,h);
    flight(m,0,7.04,8.0365,9.991,h,4,ashlar);
    for(const s of sides){
      const x=s*4.912;
      m.box(x,8.031,2.872,.542,h-.02,h+.737,granite,m.near?TEX.stone:0,1.12,.259);
      m.box(x,8.031,2.924,.648,h+.711,h+.806,marble);
      m.rect(x,8.031,2.889,.596,h+.803);
      m.box(s*6.208,-.15,.329,16.122,h-.046,h+.577,ashlar,m.near?TEX.stone:0,1.276,.281);
      m.rect(s*6.208,-.15,.331,16.122,h+.571);
    }
    m.box(0,-7.925,12.113,.382,h-.029,h+.575,ashlar,m.near?TEX.stone:0,1.003,.261);
    m.rect(0,-7.925,12.104,.384,h+.571);
    m.turf(()=>m.box(0,0,5.793,5.83,h,h+.068,grass));
    m.box(0,0,3.412,3.392,h+.057,h+.411,granite);
    m.box(0,0,3.201,3.176,h+.402,h+.486,marble);
    m.box(0,0,1.226,.921,h+1.337,h+3.833,0xdedbcf);
    m.rect(0,0,3.4,3.4,h+4.51);
    if(m.near){
      for(const s of sides){
        m.box(s*2.844,0,.117,5.857,h+.051,h+.139,ashlar);
        m.box(0,s*2.865,5.692,.117,h+.059,h+.139,ashlar);
      }
      m.ring(0,0,1.86,1.874,h+.472,1.133,1.118,h+.924,ashlar,4,marble,PI/4);
      m.box(0,0,1.573,1.514,h+.846,h+1.407,ashlar);
      for(let j=0;j<4;j++)m.frame(0,0,j*half,()=>{
        // Paired rings of open and upright lotus petals.
        for(let i=-1;i<=1;i++){
          const q=i*.829;
          const pt=(u,v,w)=>[q*v*.722+u,h+w,v];
          m.face(pt(-.401,1.414,.492),pt(0,1.514,.512),pt(0,.779,.964),pt(-.209,.788,.912),marble);
          m.face(pt(0,1.514,.512),pt(.401,1.414,.492),pt(.209,.788,.912),pt(0,.779,.964),0xded5c5);
        }
        for(let i=-2;i<=2;i++){
          const x=i*.292;
          m.face([x-.133,h+.911,.777],[x,h+.857,.841],[x,h+1.313,.881],[x-.114,h+1.427,.749],marble);
          m.face([x,h+.857,.841],[x+.136,h+.92,.777],[x+.118,h+1.427,.749],[x,h+1.313,.881],0xd8d1bf);
          m.tri([x-.114,h+1.427,.749],[x,h+1.313,.881],[x+.118,h+1.427,.749],marble);
        }
      });
      for(const s of sides)m.frame(s*.622,0,-s*half,()=>{
        for(let i=0;i<5;i++)crest(m,.067*cos(i*PI),h+1.642+i*.428,.028,.273,.212,granite);
        for(const a of sides)inset(m,a*.401,.026,h+1.436,.039,2.316,ashlar);
      });
      rebuildingText(m,h,.506);
    }else m.box(0,0,1.898,1.879,h+.459,h+1.374,marble);
    capStone(m,h+3.808,1.958,1.469,.766,false);
  });
}

// The reconstructed mound has a square dressed base that rounds towards
// the crown. A five metre band of pale river stones surrounds the platform.
function tongEarth(m) {
  m.frame(2.75,-58.85,.004,()=>{
    m.box(0,0,44,44,-.12,.035,granite,0,3,2,0xb19e82);
    m.tread(0,0,44,44,.035);
    m.rect(0,0,34,34,11.3);
    if(m.near){
      // Paving reaches the offering table, leaving gravel beside the tigers.
      m.wall([-7.034,.085,22],[6.921,.085,22],[-7.034,.085,16.905],[6.921,.085,16.905],
        0xe2d8c6,TEX.paving,13,5);
      for(let u=0;u<4;u++)m.frame(0,0,u*half,()=>{
        // Trapezoids meet along each diagonal. Leave an exact opening
        // for the paving below the table on the south side.
        for(let j=0;j<5;j++){
          const a=17+j,b=a+1,h=.057;
          for(const s of sides){
            const x0=u===0?(s<0?7.034:6.921):0;
            const n=u===0?4:6;
            for(let i=0;i<n;i++){
              const p=(z,t)=>[s*(x0+(z-x0)*t/n),h,z];
              const c=tint(0xe6ddd1,1+.031*cos(i*2.61+u*.193+j*2.134+s*1.187));
              const shift=(i*13+j*47+u*61)%57;
              relief(m,[p(b,i),p(b,i+1),p(a,i+1),p(a,i)],c,[5+shift,207,189,44],TEX.tower);
            }
          }
        }

        // Three staggered pale courses and a short projecting foot.
        for(let j=0;j<4;j++){
          const y=[.015,.216,.644,1.068][j],top=[.216,.644,1.068,1.51][j];
          const r=j?16.727:17,edge=r+.008;
          inset(m,0,r-.033,y,2*r,top-y,0x968977);
          let a=-r;
          for(let i=0;a<r-.002;i++){
            let b=a+2.42+.54*sin(5.9*i+u+j*4.62);
            if(!i&&j%2)b-=1;
            if(b>r-1.457)b=r;
            const t=tint(j?0xe4dbc7:0xb0a591,.941+.093*(.5+.5*cos(i*2.18+u+.51*j)));
            const left=a+(i?.02:0),right=b-(b===r?0:.019);
            const stain=(7*i+3*u+j)%9===1;
            carvedFace(m,left,right,edge,y+.014,top-.01,tint(t,1.046),[stain?131:3,4,122,56],TEX.tower);
            m.face([left,top-.01,edge],[right,top-.01,edge],
              [right,top+.003,edge-.176],[left,top+.003,edge-.176],tint(t,1.031));
            a=b;
          }
          if(!j||j===3){
            const v=j?16.192:16.493;
            m.face([-r,top,r-.111],[r,top,r-.111],[v,top,v],[-v,top,v],j?marble:ashlar);
          }
        }
      });
    }else m.box(0,0,33.769,33.769,.028,1.5,0xd7ccb6);
    const n=m.near?40:16,levels=m.near?10:4;
    const point=(i,j)=>{
      const a=i*TAU/n,t=j/levels,r=16.596*(1-t);
      const f=q=>r*Math.sign(q)*Math.abs(q)**(.282+.718*t);
      const h=1.493+9.807*(1-(1-t)**1.442);
      return [f(cos(a)),h,f(sin(a))];
    };
    m.turf(()=>{
      for(let j=0;j<levels;j++)for(let i=0;i<n;i++){
        const c=tint(0x819143,.877+.183*j/levels+.033*cos(i*4.356+j*.74)+.023*sin(i*1.2-j*.48));
        if(j===levels-1)m.tri(point(i+1,j),point(i,j),point(i,j+1),c);
        else m.face(point(i+1,j),point(i,j),point(i,j+1),point(i+1,j+1),c);
      }
    });
  });
}

// The stone light in front of the square mound has a single tall shaft,
// deep window reveals and swept corners. Preserve both original footprints.
function tongLamp(m) {
  if(!m.near){
    table(m,2.15,-40.82,.035,marble,4.06,1.9);
    lantern(m,2.16,-36.18,0,marble,true);
    return;
  }
  const c=marble,dark=0x8e8675,lit=0xf2ebda;
  m.frame(2.15,-40.82,0,()=>{
    m.rect(0,0,4.06,1.9,.905);
    m.box(0,0,4.06,1.9,.497,.906,c,0,3.5,3.4,lit);
    for(const s of sides){
      carvedFace(m,-2.019,2.019,s*.979,.536,.866,c,[3,4,122,56],TEX.tower);
      for(const t of sides)carve(m,1.543*s,t*.539,0,dark,8,
        [[.058,.277],[.142,.287],[.223,.211],[.29,.261],[.404,.307],[.488,.287],[.52,.311]]);
    }
  });
  m.frame(2.16,-36.18,0,()=>{
    m.rect(0,0,1.28,1.28,4.07);
    m.box(0,0,1.364,1.367,.028,.167,ashlar);
    carve(m,0,0,0,c,8,[[.146,.75],[.218,.742],[.473,.496],[.533,.436],
      [1.896,.413],[1.974,.492],[2.115,.616],[2.204,.637],[2.26,.647,.647,0,dark],
      [2.418,.662],[2.448,.519],[2.468,0]]);
    carve(m,0,0,0,0x514a41,8,[[2.451,.307],[3.026,.319]]);
    carve(m,0,0,0,c,8,[[2.925,0],[2.939,.52],[3.057,.634],[3.118,.734],[3.191,0]]);
    for(let j=0;j<8;j++)m.frame(0,0,j*PI/4,()=>{
      for(const s of sides){
        const low=2.496,top=2.893,a=.102*s,b=.193*s;
        carvedFace(m,a,b,.477,2.437,2.978,c,[3,4,122,56],TEX.tower);
        m.face([a,low,.477],[a,low,.291],[a,top,.291],[a,top,.477],dark);
        const p=(x,y,z)=>[x*s,y,z];
        m.face(p(0,.573,.428),p(.218,.268,.663),p(.186,.211,.736),p(0,.451,.703),ashlar);
        m.face(p(0,2.128,.635),p(.217,2.172,.594),p(.087,1.961,.513),p(0,1.963,.488),lit);
      }
      for(const [y,t] of [[2.437,2.496],[2.893,2.978]]){
        inset(m,0,.477,y,.204,t-y,c);
        const h=t===2.496?t:y;
        m.face([-.102,h,.477],[.102,h,.477],[.102,h,.287],[-.102,h,.287],dark);
      }
      // The two halves of each eave meet below a raised hip.
      const f=(v,t)=>[(.34-.213*t)*v,3.221+.297*t*t+.148*v*v*(1-t),.823-.516*t];
      const down=([x,y,z])=>[x,y-.083,z];
      for(const u of [-1,0]){
        const a=f(u,0),b=f(u+1,0);
        m.face(down(a),down(b),b,a,dark);
        m.tri(down(a),down(b),[0,3.015,0],ashlar);
        for(let i=0;i<3;i++){
          const t=i/3,s=(i+1)/3;
          m.face(f(u,t),f(u+1,t),f(u+1,s),f(u,s),c);
        }
      }
      for(let i=0;i<3;i++)m.beam(f(1,i/3),f(1,(i+1)/3),.091,lit);
      m.beam(f(1,0),[.35,3.463,.833],.092,c);
    });
    carve(m,0,0,0,c,8,[[3.467,.387],[3.593,.328],[3.642,.231],[3.673,.263],
      [3.764,.269],[3.798,.188],[3.887,.216],[4.012,.18],[4.07,0]]);
  });
}

function listingStone(m) {
  // A small modern marker off the right edge of the flagstone walk.
  // Retain its proportions and the year. Fine lettering is unresolved.
  m.frame(12.56,-35.43,-.041,()=>{
    m.rect(0,0,.848,.528,.998);
    m.box(0,0,.861,.536,0,.145,ashlar);
    m.box(0,0,.728,.234,.139,.998,0xd6d0bf);
    if(!m.near)return;
    const c=0x927658;
    m.box(0,0,.756,.266,.941,1.014,marble);
    inset(m,0,.149,.335,.529,.024,c);
    for(const h of [.239,.419,.505])for(let j=0;j<6;j++){
      inset(m,(j-2.5)*.096,.148,h,.067,.023,c);
    }
    for(const [i,u] of [-.132,-.052,.028,.108].entries()){
      const p=(x,t)=>[u+.023*x,.732-.026*t,.147];
      if(i===3){
        m.face(p(-1,0),p(0,0),p(0,2),p(-1,2),c);
        m.face(p(-1,2),p(1,2),p(1,3),p(-1,3),c);
        m.face(p(1,0),p(2,0),p(2,4),p(1,4),c);
      }else if(i===0){
        for(const t of [0,2,4])m.face(p(-1,t),p(2,t),p(2,t+1),p(-1,t+1),c);
        m.face(p(1,1),p(2,1),p(2,2),p(1,2),c);
        m.face(p(-1,3),p(0,3),p(0,4),p(-1,4),c);
      }else{
        for(const a of [-1,1])m.face(p(a,0),p(a+1,0),p(a+1,5),p(a,5),c);
        for(const t of [0,4])m.face(p(0,t),p(1,t),p(1,t+1),p(0,t+1),c);
      }
    }
    for(const s of sides){
      for(let i=-1;i<=1;i++)inset(m,s*.142+i*.067,.151,.808,.033,.076,c);
      inset(m,s*.142,.151,.779,.189,.027,c);
      inset(m,s*.142,.151,.889,.19,.026,c);
    }
  });
}

// Ring handles, the hollow undercut below each shoulder and the notches
// in the low feet can be seen from either side of the upper stair.
function censer(m,x,z) {
  m.rect(x,z,1.85,1.654,2.353);
  if(!m.near){
    carve(m,x,z,0,marble,5,[[0,.954],[1.391,.733],[2.172,0]]);
    return;
  }
  const c=marble,shade=0xb1a994,lip=0xeee8d7;
  m.box(x,z,1.776,1.662,0,.218,granite);
  m.box(x,z,1.373,1.309,.197,.417,ashlar);
  carve(m,x,z,0,c,12,[[.492,.259],[.578,.546],[.627,.526],[.791,.452],
    [.815,.396],[1.256,.635],[1.294,.703],[1.336,.712,.712,0,lip],
    [1.597,.664],[1.634,.69],[1.679,.685,.685,0,lip],[1.846,.481],
    [1.932,.314],[1.964,.114],[2.043,.177],[2.136,.156],[2.205,0]]);
  for(let i=0;i<4;i++)m.frame(x,z,i*half,()=>{
    for(const s of sides){
      const p=(a,h,d)=>[s*a,h,d];
      m.face(p(0,.527,.541),p(.168,.423,.537),p(.335,.423,.418),p(.315,.591,.454),ashlar);
      m.face(p(.315,.591,.454),p(.335,.423,.418),p(.418,.423,.335),p(.454,.591,.315),ashlar);
    }
    for(const s of sides)m.tri([0,1.818,.566],[s*.117,1.746,.619],[s*.024,1.758,.628],shade);
  });
  for(const s of sides){
    m.box(x+s*.712,z,.139,.144,1.152,2.213,c);
    for(const a of sides){
      m.beam([x+a*.237,1.606,z+s*.575],[x+a*.079,1.453,z+s*.726],.071,shade);
      m.tri([x+a*.236,1.564,z+s*.613],[x+a*.116,1.422,z+s*.68],[x,1.43,z+s*.719],shade);
    }
    for(let i=0;i<12;i++){
      const p=(t,d,h)=>[x+d*cos(t*PI/6),1.331+d*sin(t*PI/6),z+s*(.745+h)];
      m.face(p(i,.124,.047),p(i+1,.124,.047),p(i+1,.191,.047),p(i,.191,.047),lip);
      for(const r of [.124,.191])m.face(p(i,r,.047),p(i+1,r,.047),p(i+1,r,-.028),p(i,r,-.028),r===.124?shade:c);
    }
  }
}

function gateOrb(m,x,y) {
  m.rect(x,54.68,1.946,1.945,y+1.967);
  if(!m.near){
    m.box(x,54.68,1.683,1.681,y,y+.977,ashlar);
    carve(m,x,54.68,y,marble,4,[[.961,.418],[1.479,.519],[1.937,0]]);
    return;
  }
  m.box(x,54.68,2.024,2.011,y,y+.23,ashlar);
  m.box(x,54.68,1.639,1.633,y+.212,y+.494,marble);
  m.box(x,54.68,1.294,1.297,y+.482,y+.832,ashlar);
  m.box(x,54.68,1.541,1.537,y+.826,y+1.016,marble);
  carve(m,x,54.68,y,marble,10,
    [[1.01,.361],[1.231,.504],[1.525,.463],[1.762,.339],[1.916,.179],[1.966,0]]);
  for(let j=0;j<4;j++)m.frame(x,54.68,j*half,()=>{
    for(const s of sides){
      m.tri([s*.41,y+.801,.684],[s*.097,y+.641,.681],[s*.137,y+.778,.681],granite);
    }
    diamond(m,0,.687,y+.661,.171,.158,marble);
  });
}

// Long painted rails. The lower floral scroll turns under the projecting
// beam, with a black wave above and small ivory panels at the ends.
function paintedRail(m,x,z,h,w,upper=false) {
  if(!m.near){inset(m,x,z,h-.437,w,.917,0x6f392f);return;}
  const band=upper?[4,41,248,23]:[4,4,248,32],width=w-.81;
  const l=x-width/2,r=x+width/2,c=0xfff6ea;
  m.box(x,z,w-.074,.477,h-.43,h+.085,upper?0x643d32:0x6f392f);
  for(const f of sides){
    const t=z+f*.277;
    carvedFace(m,l,r,t,h-.391,h+.045,c,band,TEX.clock);
    for(const s of sides){
      const a=s>0?r:l;
      carvedFace(m,a+s*.034,a+s*.272,t,h-.379,h+.03,c,[3,70,45,54],TEX.clock);
      for(let i=0;i<4;i++){
        const y=h-.378+.103*i;
        m.tri([a-s*.042,y,t+f*.022],[a-s*.131,y+.046,t+f*.022],[a-s*.042,y+.084,t+f*.022],cream);
      }
    }
  }
  if(!upper)relief(m,[[l,h-.462,z+.214],[r,h-.462,z+.214],[r,h-.462,z-.214],[l,h-.462,z-.214]],0xdbc8ac,band,TEX.clock);
}

function tongGate(m,y) {
  // Four massive posts carry a high central roof and two lower hips.
  m.frame(3.3,52.66,.004,()=>{
    const xs=[-8.37,-3.22,3.22,8.37];
    for(const x of xs){
      const h=y+(Math.abs(x)<4?6.72:5.55);
      m.rect(x,0,1.356,1.414,h);
      m.ring(x,0,.991,1.011,y,.765,.79,y+2.16,marble,4,marble,PI/4);
      m.box(x,0,.707,.738,y+2.16,h,0x62352c);
      m.box(x,0,.913,4.809,h-1.206,h-.902,wood);
      if(!m.near)continue;
      m.box(x,0,1.43,1.432,y,y+.13,ashlar);
      if(Math.abs(x)<4)m.box(x,0,.697,4.487,h-2.47,h-2.151,umber);
      for(const s of sides){
        const v=h-.765;
        m.beam([x,v-.866,s*.24],[x,v-.506,s*1.581],.427,0x664035);
        m.box(x,s*2.096,.911,1.002,v-.411,v-.171,oxide);
        m.box(x,s*2.142,1.053,1.287,v-.17,v+.072,umber);
        m.box(x,s*2.189,1.413,1.321,v+.069,v+.296,wood);
        m.beam([x,v+.228,s*1.17],[x,v+.624,s*3.068],.32,0x77513e);
        carvedFace(m,x-.212,x+.212,s*2.881,v-.372,v+.057,0xfff1dd,[3,70,45,54],TEX.clock);
        for(let i=0;i<5;i++){
          const u=x+.243*(i-2);
          carvedFace(m,u-.101,u+.101,s*2.916,v+.094,v+.279,0xfff1df,[53,71,65,52],TEX.clock);
        }
        if(Math.abs(x)<4){
          for(const a of sides)inset(m,x+a*.165,s*2.271,h-2.392,.124,.153,cream);
          inset(m,x,s*.398,y+2.391,.401,.088,0xbb8e57);
          carvedFace(m,x-.204,x+.204,s*.396,h-2.121,h-1.704,0xfbe4c9,[53,71,65,52],TEX.clock);
        }
      }
    }
    for(let j=0;j<3;j++){
      const center=j===1,x=(xs[j]+xs[j+1])/2,w=xs[j+1]-xs[j];
      const h=y+(center?6.72:5.55);
      m.rect(x,0,w,5.32,h,h-1.721);
      for(const s of sides){
        paintedRail(m,x,s*2.161,h-1.191,w);
        if(!m.near)continue;
        paintedRail(m,x,s*2.197,h-.244,w+.3,true);
        for(let i=0;i<3;i++){
          const b=x+(i-1)*w*.293;
          const f=(t,v,d)=>[b+t,h+v,s*(2.33+d)];
          m.box(b,s*2.068,.241,.414,h-1.184,h-.183,wood);
          for(const a of sides){
            m.face(f(.095*a,-1.047,.01),f(.382*a,-.905,.012),f(.584*a,-.521,.012),f(.092*a,-.535,.01),0x533333);
            m.face(f(.139*a,-.919,.057),f(.277*a,-.843,.052),f(.412*a,-.636,.064),f(.286*a,-.702,.068),cream);
            m.tri(f(.113*a,-.868,.071),f(.253*a,-.726,.072),f(.128*a,-.686,.065),0xb99965);
          }
          m.box(b,s*2.243,.403,.619,h-.813,h-.657,0x774336);
          m.box(b,s*2.416,.643,.731,h-.648,h-.498,0x644939);
          m.box(b,s*2.406,.387,.866,h-.484,h-.237,umber);
          for(const a of sides)inset(m,b+a*.077,s*2.881,h-.462,.108,.199,cream);
          carvedFace(m,b-.176,b+.176,s*2.886,h-.257,h-.059,0xffffe2,[53,71,65,52],TEX.clock);
          carvedFace(m,b-.191,b+.191,s*2.813,h-.639,h-.496,0xffecca,[53,71,65,52],TEX.clock);
          for(const a of sides){
            const u=b+.32*a;
            carvedFace(m,u-.146,u+.146,s*2.432,h-.934,h-.709,0xd99e7b,[53,71,65,52],TEX.clock);
          }
        }
      }
      if(center)for(const u of sides){
        m.beam([u*1.22,h-1.683,-3.41],[u*1.22,h-1.683,3.41],.251,umber,6);
        if(m.near)for(const v of sides)boss(m,u*1.22,h-1.683,v*3.411,.126,.127,.078*v,0xc29850,8);
      }
    }
    for(const s of sides){
      roof(m,s*6.48,0,y+5.55,7.14,6.28,1.58,'hip',true);
      m.frame(s*8.37,0,half,()=>paintedRail(m,0,0,y+4.63,4.81,true));
    }
    roof(m,0,0,y+6.72,11.84,8.96,1.95,'hip',true);
  });
}

// Light blue triangular fields recur on the upper frieze of the rebuilt
// halls. Their carved ends sit between the dark pillars and the tiled eaves.
function hallFrieze(m,x,z,h,w,n) {
  if(!m.near)return;
  inset(m,x,z,h-.966,w,.656,0x9dadb1);
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5),r=w/n*.442;
    const p=(a,b,d)=>[u+a,h+b,z+d];
    for(const s of sides){
      m.face(p(0,-.878,.033),p(r*s,-.437,.033),p(r*s,-.327,.033),p(0,-.757,.033),0x654239);
      m.tri(p(0,-.586,.051),p(r*s,-.326,.051),p(0,-.308,.051),0xe3d4b3);
    }
    m.box(u,z,.19,.223,h-1.016,h-.293,wood);
    m.box(u,z+.067,.512,.449,h-.688,h-.548,0x6f4a37);
    inset(m,u,z+.31,h-.659,.247,.071,cream);
    diamond(m,u,z+.156,h-.882,.117,.168,cream);
  }
}

// The lateral limbs on the low old pine are propped up on narrow posts.
// Their length, the exact tree positions and the course of this walk beside
// the gravel apron are inferred from the photographs of the grove.
function ancientPine(m) {
  const wood=0x574639;
  m.rect(32,-56,.812,.817,4.78);
  m.rect(31.37,-55.987,1.23,.631,2.173);
  m.rect(21.731,-56.714,2.663,.456,2.138);
  if(!m.near){
    m.beam([32,-.173,-56],[29.878,2.708,-55.94],.602,wood,3);
    carve(m,25.235,-56.45,0,0x48603a,5,[[1.791,0],[3.016,5.993,2.173],[4.347,0]]);
    return;
  }
  m.beam([32,-.173,-56],[30.38,2.535,-55.91],.633,wood,6);
  m.beam([30.38,2.535,-55.91],[27.731,2.953,-56.409],.556,wood,6);
  m.beam([27.731,2.953,-56.409],[25.231,2.392,-56.48],.474,wood,5);
  m.beam([25.231,2.392,-56.48],[20.544,1.699,-56.83],.281,wood,5);
  for(const [x,h,z] of [[26.426,2.615,-56.43],[23.41,2.096,-56.6],[21.791,1.887,-56.76]]){
    m.rect(x,z,.119,.118,h);
    m.beam([x,0,z],[x,h,z],.093,0x635644);
    m.beam([x-.154,h-.178,z],[x+.18,h-.178,z],.104,0x69523e);
  }
  for(let i=0;i<8;i++){
    const x=20.612+i*1.159,y=1.724+i*.196,z=-56.748+i*.103;
    for(const s of sides){
      const p=[x+.737,y+.808,z+s*.984];
      m.beam([x,y,z],p,.138,0x6d5942,4);
      carve(m,p[0],p[2],p[1]-.14,tint(0x4a6739,.862+.12*s+.098*sin(i*2)),5,
        [[0,0],[.23,1.547,1.067],[.686,.844,.589],[.873,0]],s*.493+i);
    }
  }
}

function groveTree(m,x,z,y,h,j) {
  const dir=j*2.39,c=tint(0x3e6039,.896+.15*sin(2*j)+.072*cos(3*j));
  const dx=cos(dir)*h*.143,dz=sin(dir)*h*.102;
  const a=[x,y-.276,z],b=[x+dx*.587,y+h*.327,z+dz*.414],q=[x+dx,y+h*.768,z+dz];
  const w=h*.036;
  const u=(b[0]-x)*.324,v=(b[2]-z)*.324;
  m.rect(x+u,z+v,w*1.13+2*Math.abs(u),w*1.16+2*Math.abs(v),y+h*.466);
  if(!m.near){
    for(const [u,v] of [[w*.54,0],[0,w*.54]])m.face([x-u,y,z-v],[x+u,y,z+v],
      [q[0]+u*.41,q[1],q[2]+v*.41],[q[0]-u*.41,q[1],q[2]-v*.41],0x604839);
    const rim=row(5,i=>{
      const a=dir+i*TAU/5,r=h*(.397+.055*sin(j-i*2));
      return [q[0]+cos(a)*r,y+h*(.602+.092*cos(i*4+j)),q[2]+sin(a)*r];
    });
    for(let i=0;i<5;i++){
      const p=rim[i],v=rim[(i+1)%5];
      m.tri(p,v,[q[0]-.29,h+y,q[2]+.36],tint(c,1+.112*sin(i)));
      m.tri(v,p,[q[0],y+h*.324,q[2]],tint(c,.774));
    }
    return;
  }
  m.beam(a,b,w,0x624737,5);
  m.beam(b,q,w*.811,0x785238,5);
  for(let i=0;i<5;i++){
    const a=dir+i*2.39,r=i===4?0:h*(.244-i*.024),u=h*(.306-i*.029);
    const X=x+dx*cos(.278*i)+cos(a)*r,Z=z+dz+sin(a)*r,H=y+h*(.374+.114*i);
    const fork=[(x+X)*.5,H-.063*h,(z+Z)*.5];
    m.beam([x+dx*(.661+i*.116),H-.144*h,z+dz*(.64+i*.12)],fork,w*.454,3===i?0x704c38:0x5f4835,3);
    m.beam(fork,[X,H+.044*h,Z],w*.283,0x634b36,3);
    const rim=row(6,k=>{
      const b=a+k*TAU/6,v=u*(.896+.236*cos(k*3.86+i));
      return [X+cos(b)*v,H+h*(.086+.042*cos(j+3*k)),Z+sin(b)*v];
    });
    for(let k=0;k<6;k++){
      const p=rim[k],v=rim[(k+1)%6];
      m.tri(p,v,[X+.314,H+.169*h,Z+.135],tint(c,.964+.079*i+.071*sin(k*4+i)));
      m.tri(v,p,[X,H-.017*h,Z],tint(c,.688+.061*i));
    }
  }
}

// The south approach meets a road from the west. Two short transitions
// return the lane to the existing road grade. Break the curb at the junction
// and at the short flagged walk towards the separate rebuilding monument.
function royalLane(m,y) {
  const x=3.3,l=-2.38,r=8.98,a=71.91,b=89.13,c=91.06,road=0x9a948b;
  const delta=.172,t=y-delta;
  tongCourt(m,x,r-l,a,b,y,y,road,true,0);
  tongCourt(m,x,r-l,b,c,y,t,road,true,1);
  tongCourt(m,17.64,17.32,a,b,y,y,0x79864a,false,2);
  tongCourt(m,17.64,17.32,b,c,y,t,0x79864a,false,3);
  tongCourt(m,-9.94,15.12,a,b,y,y,0x778644,false,0);
  tongCourt(m,-9.94,15.12,b,c,y,t,0x778644,false,1);
  m.frame(-17.5,(a+b)/2,half,()=>tongCourt(m,0,b-a,0,2.2,y,t,0x778644,false,1));
  if(m.near)m.tread(-18.6,(b+c)/2,2.2,c-b,t);
  m.turf(()=>m.face([-19.7,t,c],[-17.5,t,c],[-17.5,y,b],[-19.7,t,b],0x778644));
  const stripe=(u,h)=>[u,h+.031,80.284-.021*u];
  const edge=(u,h)=>[u,h+.031,87.21-.021*u];
  for(const [u,v,h,k] of [[-19.7,-17.5,t,y],[-17.5,l,y,y]]){
    m.face(edge(u,h),edge(v,k),stripe(v,k),stripe(u,h),road);
  }
  const t0=13.499;
  m.wall([r,y+.032,78.467],[t0,y+.032,78.467],[r,y+.032,73.693],[t0,y+.032,73.693],
    0xd5cdbb,m.near?TEX.paving:0,5,5);
  if(!m.near)return;
  const point=(u,z,up)=>[u,y+up-delta*Math.max(0,(z-b)/(c-b)),z];
  for(const [u,f,g] of [[l,a,80.384],[l,87.241,b],[r,a,73.681],[r,78.473,b],[l,b,c],[r,b,c]]){
    for(let j=0;j<Math.ceil((g-f)/1.412);j++){
      const low=f+1.412*j,high=Math.min(low+1.386,g);
      if(low+.04>high)continue;
      const left=u-.103,right=u+.103;
      m.face(point(left,high,.135),point(right,high,.135),point(right,low,.135),point(left,low,.135),marble);
      for(const v of [left,right]){
        m.face(point(v,low,0),point(v,high,0),point(v,high,.135),point(v,low,.135),ashlar);
      }
      for(const z of [low,high])if(z!==b||z===high)m.face(point(left,z,0),point(right,z,0),point(right,z,.135),point(left,z,.135),granite);
    }
  }
  for(let i=0;i<5;i++){
    const z=73.09+i*3.7;
    const mark=(a,b)=>m.face(point(3.22,a,.035),point(3.38,a,.035),point(3.38,b,.035),point(3.22,b,.035),marble);
    if(z<b&&z+1.78>b){mark(z,b);mark(b,z+1.78);}
    else mark(z,z+1.78);
  }
  for(const s of sides)for(let i=0;i<5;i++){
    if(s<0&&i===3||s>0&&i===1)continue;
    const z=s<0&&i===2?79.29:72.94+i*4.116,h=y-delta*Math.max(0,(z-b)/(c-b));
    clippedPines(m,3.3+s*6.758,z,h,.826,i);
    m.rect(3.3+s*6.758,z,1.342,1.241,h+.824);
  }
}

// The two flights have different rises. The newer front views suggest
// thirteen and twenty risers. Their existing terrace heights stay fixed.
function stoneStep(m,l,r,z,run,h,c,index,rise=.18) {
  const front=z+run,lip=front-.034,low=h-rise;
  const joint=0x988b78,span=r-l;
  const n=span>16?14:span>14?12:3;
  for(let i=0;i<n;i++){
    const edge=j=>l+(span/n)*(j+(j===0||j===n?0:.156*cos(index*1.43+j*2.682)+(index%2?.18:-.16)));
    const a=edge(i),b=edge(i+1)-(i+1<n?.038:0);
    // Darker traces persist beside the west kerb of the entrance stair.
    const stain=z>57&&i<3?.853+.052*i+.049*sin(index*1.38):1;
    const block=tint(c,stain*(.968+.046*cos(2.314*i+index*1.816)));
    const p=(x,y,d)=>[x,y,d];
    m.face(p(a,low,front),p(b,low,front),p(b,h-.031,front),p(a,h-.031,front),tint(block,.885));
    m.face(p(a,h-.031,front),p(b,h-.031,front),p(b,h,lip),p(a,h,lip),tint(block,1.089));
    m.face(p(a,h,lip),p(b,h,lip),p(b,h,z),p(a,h,z),tint(block,1.045));
    if(i+1===n)continue;
    // Exposed joints fill the gaps. No duplicate face below a bevel.
    const q=edge(i+1);
    m.face(p(b,low,front),p(q,low,front),p(q,h,lip),p(b,h,lip),joint);
    m.face(p(b,h,lip),p(q,h,lip),p(q,h,z),p(b,h,z),tint(joint,1.093));
  }
}

function tongFlight(m,x,w,a,b,top,foot,count,c) {
  const l=x-.5*w,r=x+.5*w,d=(b-a)/count,rise=(top-foot)/count;
  if(!m.near)m.face([l,foot,b],[r,foot,b],[r,top,a],[l,top,a],c);
  if(m.near){
    m.tread(x,b+.039,w,.078,foot+.116);
    m.tread(x,b+.134,w,.112,foot+.058);
  }
  if(m.near)for(let i=0;i<count;i++){
    const z=a+i*d,h=top-i*rise;
    stoneStep(m,l,r,z,d,h,c,i,rise);
    // The 35 cm player radius can reach a second riser within one
    // 10 fps sprint frame. Ease across the lip without moving the stone.
    const n=rise>.2?3:2,drop=rise>.2?.079:.154;
    for(let j=0;j<n;j++){
      const t=h+rise*((n-j-1)/n-drop);
      m.tread(x,z+d*(j+.5)/n,w,d/n,Math.min(t,top));
    }
  }
  for(const s of sides){
    const x0=x+s*w/2,x1=x0+.328*s;
    const rail=m.near?[[a-.173,top+.079],[a+.081,top+.223],[b-.127,foot+.245],[b+.087,foot+.131],[b+.277,foot+.122]]
      :[[a-.068,top+.169],[b+.096,foot+.138]];
    const at=(i,x,dy)=>[x,rail[i][1]+dy,rail[i][0]];
    for(let j=1;j<rail.length;j++){
      const u=j-1;
      m.face(at(u,x0,0),at(u,x1,0),at(j,x1,0),at(j,x0,0),tint(c,1.082));
      for(const x of [x0,x1])m.face(at(u,x,-.497),at(j,x,-.497),at(j,x,0),at(u,x,0),tint(c,.823));
    }
    for(const i of [0,rail.length-1])
      m.face(at(i,x0,-.497),at(i,x1,-.497),at(i,x1,0),at(i,x0,0),tint(c,.962));
  }
}

// Expose retaining faces only at the ends that meet open ground.
// A shared edge between two paved strips needs no vertical duplicate.
function tongCourt(m,x,w,a,b,y,t=y,colour=grass,paving=false,edges=15) {
  const l=x-w/2,r=x+w/2,low=Math.min(y,t)-8;
  const n=[l,y,a],e=[r,y,a],s=[r,t,b],u=[l,t,b];
  if(Array.isArray(paving)){
    const [x0,x1]=paving;
    m.turf(()=>{
      m.face(u,[x0,t,b],[x0,y,a],n,0x788847);
      m.face([x1,t,b],s,e,[x1,y,a],0x7c8549);
    });
    m.wall([x0,t,b],[x1,t,b],[x0,y,a],[x1,y,a],colour,m.near?TEX.paving:0,(x1-x0)/1.25,(b-a)/.91);
  }else if(paving)m.face(u,s,e,n,colour);
  else m.turf(()=>m.face(u,s,e,n,colour));
  for(const [i,[p,q]] of [[u,s],[s,e],[e,n],[n,u]].entries()){
    if(!(edges&(1<<i)))continue;
    const down=([x,h,z])=>[x,h-3.86,z];
    if(m.near){
      const size=Math.abs(p[0]-q[0])||b-a;
      m.wall(down(p),down(q),p,q,tint(granite,.78),TEX.stone,size/1.94,7);
      m.face([p[0],low,p[2]],[q[0],low,q[2]],down(q),down(p),0x79715a);
    }else m.face([p[0],low,p[2]],[q[0],low,q[2]],q,p,tint(colour,.72));
  }
  if(m.near){
    const count=Math.ceil(Math.abs(y-t)/.17);
    if(!count)m.tread(x,(a+b)/2,w,b-a,y);
    else for(let i=0;i<=count;i++){
      const l=Math.max(0,i-.5),r=Math.min(count,i+.5),d=(b-a)/count;
      m.tread(x,a+(l+r)*d/2,w,(r-l)*d,y+(t-y)*i/count);
    }
  }
}

function tongBank(m,x,w,gap,a,b,y,t) {
  const span=(w-gap)/2;
  for(const s of sides)tongCourt(m,x+s*(gap+span)/2,span,a,b,y,t,0x78864b,false,s<0?8:2);
}

function processionalGrove(m,middle,lower) {
  ancientPine(m);
  // The tomb walk is just inside the screen of pine trunks on the east.
  if(m.near){
    m.wall([28.12,.036,-31.09],[30.493,.036,-31.09],[28.12,.036,-78.29],[30.493,.036,-78.29],
      0xab9f88,TEX.paving,1,23);
    for(const s of sides){
      m.box(2.57+s*7.791,-22.638,.113,28.293,0,.092,ashlar);
      for(const [z,h,t,w] of [[-3.1,middle,middle+.481,57.85],[65.83,lower,lower+.363,58.47]]){
        const gap=z>0?16.38:17.08,a=(w-gap)/2,x=(z>0?3.3:2.57)+s*(gap+a)/2;
        m.box(x,z+.108,a,.437,h-.079,t,granite);
        for(let j=0;j<2;j++){
          const l=x-a*.5,r=x+a*.5,d=(t-h)*.5,n=Math.round(a/1.31);
          const at=i=>i===0?l:i===n?r:l+(i+.397*j)*a/n;
          for(let i=0;i<n;i++){
            const u=at(i),v=at(i+1),k=(i*11+j*3)%4;
            const c=tint(0xd8cfbd,.944+.037*k);
            carvedFace(m,u+.018,v-.018,z+.359,h+j*d+.013,h+(j+1)*d-.018,c,
              k===1?[131,4,122,56]:[3,4,122,56],TEX.tower);
          }
        }
        m.box(x,z+.127,a+.065,.558,t-.052,t+.074,ashlar);
        m.rect(x,z+.105,a,.457,t+.074);
      }
    }
  }
  const upper=[
    [-30,-14,11.3],[-22,-17,12.1],[-27,-28,11.9],[-19.7,-31.71,10.81],[-24.1,-37.34,12.44],[-19.71,-24.33,11.96],[-20.55,-39.61,13.15],[-30.14,-22.864,12.714],
    [-27.4,-47.3,10.24],[-22.51,-51.88,13.12],[-25.12,-59.46,12.79],[-23.72,-70,12.86],
    [-28.4,-75.22,11.07],[-24.27,-81.1,12.18],[-15.91,-81.44,10.96],[-8.6,-81.7,13.67],
    [-2.08,-81.17,12.232],[5.21,-81.39,13.44],[11.41,-81.23,11.735],[18.72,-81.61,12.54],[25.97,-75.11,12.897],[-12.32,-81.28,11.61],
    [26.69,-80.75,10.89],[31.03,-75.09,11.72],[26.11,-64.14,12.97],[31.74,-58.01,13.45],[31.62,-68.21,13.381],
    [26.22,-51.97,12.94],[31.74,-40.58,11.31],[31.41,-33.22,13.5],[28.014,-28.661,12.87],[25.96,-35.31,10.12],[20.78,-26.914,11.21],
    [28.217,-20.133,13.1],[21.551,-14.011,11.39],[16.41,-10.803,7.191]];
  const trees=[...upper.map(([x,z,h])=>[x,z,0,h]),...[
    [27.83,6.41,11.6],[23.97,14.11,12.7],[30.03,21.36,11.6],[24.22,25.68,11.4],
    [29.13,31.88,13.3],[23.78,39.77,10.29],[27.93,47.45,10.811],[24.03,52.67,10.53],
    [-28.221,4.61,11.546],[-27.31,10.79,11.223],[-20.64,11.32,12.941],[-30.04,53.64,9.72],[-19.874,6.14,9.73],[-18.17,54.04,11.26],[-24.47,54.19,9.236],
  ].map(([x,z,h])=>[x,z,middle,h]),
    [-14.93,68.74,lower,10.58],[-7.74,72.73,lower,9.2],[-15.38,78.24,lower,10.32],
    [17.17,67.27,lower,9.761],[28.31,67.7,lower,10.42],[25.02,85.73,lower,9.98]];
  trees.forEach(([x,z,y,h],j)=>groveTree(m,x,z,y,h,j));
}

function distantTimber(m,w,d,y,h) {
  for(const s of sides){
    const z=s*(d/2+.087);
    inset(m,0,z,h-.881,w,.841,umber);
    for(const u of [-.486,-.18,.18,.486])inset(m,w*u,z,y,.423,h-y-.881,wood);
    m.frame(s*(w/2+.087),0,half,()=>inset(m,0,0,h-.881,d,.841,umber));
  }
}

function eastHall(m,x,y,w,d,tower=false) {
  m.frame(x,0,0,()=>{
    const h=y+(tower?4.53:5.57);
    m.box(0,0,w,d,y,h,0xf2e7cf);
    m.rect(0,0,w,d,h);
    if(!m.near)distantTimber(m,w,d,y,h);
    else for(const s of sides){
      for(const u of [-.5,-.18,.18,.5])column(m,w*u,s*d/2,y,h,.41,.23);
      lintel(m,0,s*d/2,h-.28,w+.76,true);
      m.frame(s*w/2,0,half,()=>lintel(m,0,0,h-.28,d,true));
      if(m.near){
        m.frame(0,0,(s+1)*half,()=>{
          hallFrieze(m,0,d/2+.078,h-.51,w*.957,5);
          m.frame(w*.5,0,-half,()=>hallFrieze(m,0,.075,h-.538,d*.968,5));
          inset(m,0,d/2+.041,h-1.68,w,.41,umber);
          inset(m,0,d/2+.082,h-1.61,w-.25,.21,oxide);
          door(m,0,d/2+.087,y,w*.345,h-y-1.33);
          for(let i=0;i<7;i++)diamond(m,(i-3)*.365,d/2+.12,h-1.52,.119,.112,cream);
        });
        for(const u of [-.27,0,.27])column(m,w*s/2,u*d,y,h,.29,.22);
      }
    }
    roof(m,0,0,h,w+3.3,d+2.43,tower?1.46:2.73,tower?'hip':'half',true);
    if(tower){
      m.box(0,0,w*.82,d*.8,h,h+3.89,0xe5d9be);
      if(!m.near)distantTimber(m,w*.82,d*.8,h+1.091,h+3.89);
      else for(const s of sides){
        lintel(m,0,s*d*.4,h+3.58,w*.94,true);
        m.frame(s*w*.41,0,half,()=>lintel(m,0,0,h+3.58,d*.94,true));
        for(const q of sides)column(m,s*w*.41,q*d*.4,h+1.09,h+3.93,.37,.27);
      }
      for(const s of sides)m.frame(0,0,(s+1)*half,()=>{
        hallFrieze(m,0,d*.4+.073,h+3.722,w*.787,4);
        m.frame(w*.41,0,-half,()=>hallFrieze(m,0,.058,h+3.722,d*.782,4));
      });
      roof(m,0,0,h+3.89,w+1.27,d+.91,2.08,'peak',true);
    }
  });
}

function tongHalls(m,y) {
  m.frame(-25.13,31.27,-half-.028,()=>{
    const h=y+1.26;
    m.box(0,0,32.85,15.93,y,h,ashlar,TEX.stone,1.75,.41);
    m.tread(0,0,32.85,15.93,h);
    eastHall(m,-10.03,h,8.91,10.78);
    eastHall(m,9.79,h,8,8.74,true);
    m.box(0,0,11.52,4.74,h,h+3.16,0xf2e7cf);
    m.rect(0,0,11.52,4.74,h+3.16);
    if(!m.near)distantTimber(m,11.52,4.74,h,h+3.16);
    else for(const s of sides){
      lintel(m,0,s*2.37,h+3.19,11.61,true);
      m.frame(0,2.37*s,s<0?PI:0,()=>hallFrieze(m,0,.054,h+3.067,11.512,7));
      for(const a of [-4.52,-1.51,1.51,4.52])column(m,a,s*2.38,h,h+3.26,.29,.18);
    }
    roof(m,0,0,h+3.17,11.98,6.34,1.48,'gable',true);
    for(const u of [-10.03,9.79]){
      flight(m,u,3.68,7.965,10.519,h,7,marble,true);
      if(m.near)for(const s of sides){
        const x=u+s*1.975;
        m.rect(x,9.185,.342,2.715,h+.911);
        for(const t of [7.965,10.383]){
          const base=t<8?h:y+.12;
          m.box(x,t,.366,.348,base-.106,base+.908,ashlar);
          m.box(x,t,.407,.392,base+.886,base+.965,marble);
        }
        m.beam([x,h+.751,7.99],[x,y+.892,10.385],.214,marble);
      }
    }
    for(const [a,b] of [[-16.37,-11.87],[-8.19,7.95],[11.63,16.37]]){
      const n=Math.round((b-a)/1.75);
      m.rect((a+b)/2,7.84,b-a,.27,h+1.09);
      m.box((a+b)/2,7.84,b-a,.19,h+.29,h+.69,marble);
      m.box((a+b)/2,7.84,b-a,.21,h+.88,h+1,marble);
      if(m.near)for(let i=0;i<=n;i++)m.box(a+i*(b-a)/n,7.84,.24,.29,h,h+1.19,marble);
    }
  });
}

export function tongmyong(m) {
  const middle=-2.52,lower=-6.66;
  tongCourt(m,0,66,-83,-8,0);
  processionalGrove(m,middle,lower);
  const stones=[[-5.17,.038,-8.4],[10.31,.038,-8.4],[-5.17,.038,-36.79],[10.31,.038,-36.79]];
  m.wall(...stones,0xe0d6c2,m.near?TEX.paving:0,15,26);
  m.tread(2.57,-22.595,15.48,28.39,.038);
  tongEarth(m);
  listingStone(m);
  tongLamp(m);
  for(const s of sides){
    for(let i=0;i<4;i++){
      const z=-12.96-i*5.64;
      officer(m,2.57+9.31*s,z,0,s,s<0,marble,'tongmyong',i%2===1);
      stoneHorse(m,2.57+12.19*s,z+1.63,s,i);
    }
    stoneTiger(m,2.57+s*13.286,-39.121);
    censer(m,2.57+s*9.96,-9.17);
    post(m,2.57+s*14.22,-34.13,0,marble);
    gateOrb(m,3.3+s*11.85,middle);
    pine(m,2.57+s*(s>0?23.43:22.33),-69.59,0,11.27,s*3.22);
    pine(m,2.57+s*24.52,-45.44,0,9.93,s*2.78);
    pine(m,2.57+s*22.47,-21.61,0,10.26,s*.56);
  }
  tongFlight(m,2.57,16.52,-8,-3.1,0,middle,13,marble);
  tongBank(m,2.57,60,16.52,-8,-3.1,0,middle);
  tongCourt(m,0,66,-3.1,57.78,middle,middle,0xd6ccbd,[-17.16,22.136]);
  tongHalls(m,middle);
  tongGate(m,middle);
  for(const [z,round] of [[7.62,false],[28.4,true]]){
    turtleStele(m,19.73,z,middle,round);
    readingStone(m,19.73,z+5.54,middle);
  }

  tongFlight(m,3.3,15.87,57.78,65.83,middle,lower,20,ashlar);
  tongBank(m,3.3,59.4,15.87,57.78,65.83,middle,lower);
  tongCourt(m,3.3,59.4,65.83,71.91,lower,lower,ashlar,[-9.77,16.37]);
  royalLane(m,lower);
  restorationCourt(m,lower);
}
