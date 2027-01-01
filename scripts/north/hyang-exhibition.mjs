// Mt Myohyang. The 43.3 m main building has blind panels imitating windows.
// OSM fixes the axes and footprints. The roofs, reliefs, rear sections and
// short landscaped stretch of the ravine are reconstructed from public views.
import { DEG, PI, TAU, TEX, cos, sin, min, max, abs, round, tint, mix } from './model-kit.mjs';

const stone=0xc7c0af,light=0xe1dbca,ash=0xb5b0a5,plinth=0xaba495,cream=0xede0c8;
const jade=0x397569,deep=0x21534e,coral=0x9e5145,teal=0x43776a,ochre=0xb19769;
const bronze=0x7b5540,gilt=0xd8b34e,iron=0x4d3830;
const both=[-1,1],at=(m,x,z,deg,fn)=>m.frame(x,z,deg*DEG,fn);
const up=(p,h)=>[p[0],p[1]+h,p[2]];
const level=1.26;

// The regional temple palette supplies the carved fascia, lotus band and rafters.
function patch(x,y,w,h) {
  const point=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [point(x,y+h),point(x+w,y+h),point(x+w,y),point(x,y)];
}
const lotus=patch(121,4,128,32),ends=patch(121,41,128,20);
const corbel=patch(120,67,46,63),mesh=patch(66,10,44,75);
function sheet(m,x,z,w,y,t,c,uv) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,uv?TEX.arch:0,uv);
}
function stairs(m,w,z,y,t,n,run=.48) {
  if(!m.near)return m.box(0,z+n*run/2,w,n*run,y-.2,(t+y)/2,stone);
  for(let i=0;i<n;i++){
    const top=t-(t-y)*i/n;
    m.box(0,z+run*(i+.5),w,run,y-.29,top,i%2?stone:ash);
    sheet(m,0,z+(i+1)*run+.024,w+.03,top-.054,top,light);
    m.tread(0,z+run*(i+.5),w,run,top);
  }
}

// White ridge caps end in paired, curved glazed ornaments.
function crest(m,x,y,h) {
  const points=[[0,0],[.67,0],[.88,.34],[.86,.89],[.51,1],[.07,.87],[.36,.54],[.27,.28]];
  const v=(i,s)=>[x+(points[i][0]-.4)*h,y+points[i][1]*h,s*.135];
  for(let i=0;i<points.length;i++){
    const j=(i+1)%points.length;
    m.face(v(i,-1),v(j,-1),v(j,1),v(i,1),deep);
    for(const s of both)m.tri([x+.21*h,y+.46*h,s*.148],v(i,s),v(j,s),jade);
  }
  for(const s of both)m.box(x+.12*h,s*.15,.105,.05,y+.68*h,y+.79*h,0xb7ceaf);
}

function blueRoof(m,w,d,y,h,detailed) {
  const W=w/2,D=d/2,fold=.52,run=min(W*.53,D*.54),fine=detailed&&m.near;
  const cuts=fine?[0,.24,fold,.76,1]:[0,fold,1];
  const n=fine?12:m.near?6:4;
  const fall=t=>y+h*t*(.53+.47*t);
  const lift=t=>h*(.3-.18*t);
  const width=t=>W-run*min(1,t/fold);
  const front=(u,t)=>[u*width(t),fall(t)+lift(t)*u**4,D*(1-t)];
  const end=(u,t)=>[u*D*(1-t),fall(t)+lift(t)*(u**4+(1-u**4)*t/fold),width(t)];
  const apex=(x)=>[x,fall(1)+lift(1)*(x/width(1))**4,0];
  function slope(p,count,last){
    for(let i=0;i<count;i++){
      const a=i*2/count-1,b=(i+1)*2/count-1;
      for(let j=1;j<=last;j++){
        const s=cuts[j-1],t=cuts[j];
        m.face(p(a,s),p(b,s),p(b,t),p(a,t),jade,TEX.tile);
      }
      if(!m.near)continue;
      const u=p(a,0),v=p(b,0),r=up(u,-.2),s=up(v,-.2);
      m.face(r,s,v,u,deep);
      const e=up(r,-.23),f=up(s,-.23);
      m.face(e,f,s,r,0xfff5dd,TEX.arch,ends);
      const inner=([x,,z])=>[x*.66,y-.82,z*.66],c=inner(u),j=inner(v);
      m.face(c,j,f,e,0x938675);
      if(fine)for(let k=0;k<6;k++){
        const l=k/6,g=l+.123;
        const edge=([x,b,z])=>[x,b-.03,z];
        m.face(edge(mix(c,j,l)),edge(mix(c,j,g)),edge(mix(e,f,g)),edge(mix(e,f,l)),cream);
      }
    }
  }
  for(const angle of [0,180])at(m,0,0,angle,()=>{
    slope(front,n,cuts.length-1);
    at(m,0,0,90,()=>slope(end,fine?8:4,cuts.indexOf(fold)));
    if(!m.near)return;
    for(const s of both){
      for(let i=1;i<cuts.length;i++){
        const a=front(s,cuts[i-1]),b=front(s,cuts[i]);
        m.beam(up(a,.09),up(b,.09),.22,deep);
        if(fine)m.beam(up(a,.22),up(b,.22),.099,0xbac7b6);
      }
      const [x,b,z]=front(s,0);
      m.disc(x,z,.155,b-.04,b+.39,deep,6);
      if(fine){
        m.box(x,z,.047,.047,b-1.13,b-.04,0x544734);
        m.ring(x,z,.14,.14,b-1.3,.076,.076,b-1.05,0x856841,6);
        m.disc(x,z,.041,b-1.46,b-1.21,0x594731,5);
      }
    }
    crest(m,width(1),fall(1)+lift(1),min(1.02,h*.234));
  });
  // A broad white ridge and a separate turquoise beading line.
  if(m.near)for(let i=0;i<n;i++){
    const a=apex((i*2/n-1)*width(1)),b=apex(((i+1)*2/n-1)*width(1));
    m.beam(up(a,.21),up(b,.21),.41,light);
    m.beam(up(a,.43),up(b,.43),.105,jade);
  }
  for(const angle of [-90,90])at(m,0,0,angle,()=>{
    const x=width(1),Y=fall(fold)+lift(fold)-.08;
    for(const s of both)for(let j=cuts.indexOf(fold)+1;j<cuts.length;j++){
      const v=t=>[s*D*(1-t),fall(t)+lift(t),x];
      const a=v(cuts[j-1]),b=v(cuts[j]);
      m.face([a[0],Y,x],[b[0],Y,x],b,a,0xc6ab82);
      if(m.near)m.beam(up(a,-.17),up(b,-.17),.23,teal);
    }
    if(m.near)m.box(0,x,2*D*(1-fold),.28,Y-.17,Y+.13,teal);
  });
}

function balustrade(m,w,y,z,open=false) {
  m.box(0,z,w,.19,y+.79,y+.93,light);
  m.box(0,z,w,.25,y,y+.25,stone);
  const n=max(1,round(w/2.63));
  if(m.near)for(let i=0;i<=n;i++){
    const x=(i/n-.5)*w;
    if(open){
      m.box(x,z,.26,.31,y,y+1.09,stone);
      m.box(x,z,.31,.36,y+1.09,y+1.18,light);
      if(i<n)m.box(x+w/(2*n),z,.17,.18,y+.22,y+.82,ash);
    }else{
      // Exposed post sides and a square coping visible from above the gallery.
      const p=[x-.14,y,z+.16],q=[x+.14,y,z+.16],u=[x+.14,y,z-.16],v=[x-.14,y,z-.16];
      for(const [a,b] of [[p,q],[q,u],[u,v],[v,p]])m.face(a,b,up(b,1.14),up(a,1.14),stone);
      m.face(up(p,1.14),up(q,1.14),up(u,1.14),up(v,1.14),light);
      if(i<n)sheet(m,x+w/(2*n),z,.17,y+.22,y+.82,ash);
    }
  }
  if(open)m.rect(0,z,w,.3,y+1.16);
}

function ledge(m,w,d,y) {
  m.box(0,0,w,d,y-.55,y,stone);
  for(const a of [0,180])at(m,0,0,a,()=>balustrade(m,w-.42,y,d/2-.22));
  for(const a of [-90,90])at(m,0,0,a,()=>balustrade(m,d-.55,y,w/2-.22));
}

// Stone mullions and small rectangular borders frame the opaque infill.
function lowerFloor(m,w,d,y,t) {
  m.box(0,0,w,d,y,t,0xbba68b);
  m.rect(0,0,w,d,t,y);
  for(const a of [0,90,180,270])at(m,0,0,a,()=>{
    const width=a%180?d:w,z=(a%180?w:d)/2,n=max(2,round(width/4.15));
    for(let i=0;i<=n;i++){
      const x=(i/n-.5)*width;
      if(!m.near){
        sheet(m,x,z+.18,.51,y,t,stone);
        continue;
      }
      m.box(x,z,.41,.51,y,t,stone);
      if(i===n)continue;
      const u=x+width/n/2,s=width/n-.83;
      sheet(m,u,z+.05,s,y+.51,t-.48,light);
      sheet(m,u,z+.09,s-.14,y+.58,t-.55,0xae9c81);
      sheet(m,u,z+.12,s,y+(t-y)*.62,y+(t-y)*.62+.085,light);
      sheet(m,u,z+.12,s,y+(t-y)*.77,y+(t-y)*.77+.085,light);
    }
  });
}

function cornice(m,w,z,n,y,fine) {
  m.box(0,z,w+.83,.63,y,y+.43,teal);
  if(!m.near)return;
  for(let i=0;i<n;i++){
    const x=((i+.5)/n-.5)*w;
    sheet(m,x,z+.34,w/n,y+.019,y+.41,0xfff1df,lotus);
  }
  const count=fine?n*2:n;
  for(let i=0;i<=count;i++){
    const x=(i/count-.5)*w;
    for(let j=0;j<3;j++){
      const b=y+.38+j*.32,u=z+.36+.29*j,s=.22+.025*j;
      const a=[x-s,b,u],d=[x+s,b,u];
      m.face(a,d,up(d,.33),up(a,.33),0xffecce,TEX.arch,corbel);
      m.face([x-s,b,z],a,up(a,.33),[x-s,b+.33,z],0x858764);
      m.face(d,[x+s,b,z],[x+s,b+.33,z],up(d,.33),0x6b8070);
      m.face([x-s,b,z],[x+s,b,z],d,a,0x9b674b);
      if(fine)sheet(m,x,u-.09,.72+.11*j,b+.21,b+.31,ochre);
    }
  }
  m.box(0,z+.5,w+.9,.83,y+1.26,y+1.52,teal);
}

function column(m,x,z,y,t,r) {
  if(!m.near)return sheet(m,x,z+.06,2*r,y,t,coral);
  m.ring(x,z,r,r,y,r*.89,r*.89,t,coral,7,null);
  m.ring(x,z,r*1.19,r*1.19,y,r*.97,r*.97,y+.27,stone,7,null);
  m.ring(x,z,r*.98,r*.98,t-.21,r*.98,r*.98,t,ochre,7,null);
}

// Diamond lattice in relief. The backing deliberately stays opaque at night.
function blind(m,x,z,w,y,t,leaves,detail) {
  sheet(m,x,z,w,y,t,cream);
  const h=t-y,d=w/leaves;
  for(let k=0;k<leaves;k++){
    const u=x+(k+.5)*d-w/2;
    sheet(m,u,z+.04,d-.13,y+.11,t-.13,0x795f52);
    if(!detail){
      sheet(m,u,z+.08,d-.21,y+.2,t-.2,cream,mesh);
      continue;
    }
    const W=d-.19,H=h-.32;
    for(const sign of both)for(let i=-3;i<9;i++){
      const f=i*.46,L=max(0,-f),U=min(W,H-f);
      if(U-L<.09)continue;
      const p=a=>[u+sign*(a-W/2),y+.16+f+a,z+.08];
      m.face(p(L),p(U),up(p(U),.088),up(p(L),.088),cream);
    }
  }
}

function pavilion(m,w,d,floor,shaft,rise,n,k,{fine=false,veranda=false,rail=true}={}) {
  const W=w*.737,D=d*.706,Y=floor+shaft,eave=Y+2.06;
  const inset=veranda?min(3.8,D*.32):0;
  if(rail)ledge(m,W+2.26,D+2.2,floor);
  m.rect(0,0,W+.26,D+.26,eave+rise,floor-.55);
  m.box(0,-inset/2,W-.26,D-inset-.26,floor,Y+.5,veranda?0x86695e:0xc2a685);
  m.box(0,0,W+.28,D+.32,Y+.1,eave-.59,teal);
  m.box(0,0,W+1.44,D+1.56,eave-.92,eave-.13,0x968967);
  for(const a of [0,180,90,-90])at(m,0,0,a,()=>{
    const side=!!(a%180),width=side?D:W,z=(side?W:D)/2,count=side?k:n;
    const face=z-(a===0?inset:0),span=width/count;
    for(let i=0;i<=count;i++){
      const x=(i/count-.5)*width;
      if(!side||i&&i<count)column(m,x,z,floor,Y+.22,min(.47,span*.105));
      if(!m.near||i===count)continue;
      if(side&&veranda&&((a===90&&i===count-1)||(a===-90&&!i)))continue;
      const mid=x+span/2;
      const leaves=count===3&&i===1?3:2;
      blind(m,mid,face-.043,span*.78,floor+.48,Y-.6,leaves,fine&&a===0&&!veranda);
      sheet(m,mid,face-.014,span*.82,Y-.55,Y-.17,0xe9dbbe,mesh);
      sheet(m,mid,z+.19,span,Y+.46,Y+1.36,0xbfb799,lotus);
    }
    cornice(m,width,z,count,Y,fine&&a===0);
  });
  blueRoof(m,w,d,eave,rise,fine);
}

// Reliefs on the two bronze doors are different. The main hall has pairs
// of flower medallions and hinged brass rings. The annex has a broad arch.
function petals(m,x,y,z,r,n,c) {
  const p=(a,l,d=0)=>[x+cos(a)*l,y+sin(a)*l,z+d];
  for(let i=0;i<n;i++){
    const a=i*TAU/n+PI/2,b=PI/n;
    if(r>.19){
      // Rounded outer lips taper into a raised central vein.
      const tip=p(a,r,.037),mid=p(a,r*.68,.1),root=p(a,r*.2,.046);
      for(const s of both){
        const outer=p(a+s*b*.55,r*.91,.049),edge=p(a+s*b*.89,r*.64,.036);
        m.tri(tip,outer,mid,tint(c,1.16));
        m.tri(outer,edge,mid,tint(c,1+s*.068));
        m.tri(edge,root,mid,tint(c,.88+s*.095));
      }
      continue;
    }
    const u=p(a,r,.04),v=p(a+b*.82,r*.48),s=p(a-b*.82,r*.48);
    const t=p(a,.23*r,.02),mid=p(a,.62*r,.091);
    m.tri(u,v,mid,tint(c,1.14));m.tri(v,t,mid,c);
    m.tri(t,s,mid,tint(c,.81));m.tri(s,u,mid,c);
  }
  for(let i=0;i<n;i++)m.tri([x,y,z+.088],p(i*TAU/n,r*.31,.044),p((i+1)*TAU/n,r*.31,.044),tint(c,.95));
}
function floralSpray(m,x,y,z,r) {
  const stem=0xb9935b;
  for(const s of both){
    const p=(u,v,w=0)=>[x+s*r*u,y+r*v,z+w];
    const root=p(.04,-.69),knot=p(.18,-.42,.06),end=p(.39,.07);
    m.face(root,knot,end,p(.23,-.43),stem);
    m.tri(root,p(.49,-.49,.068),p(.66,-.13),0xc6a16a);
    m.tri(root,p(.3,-.28,.11),p(.66,-.13),0x99734b);
    petals(m,x+s*r*.37,y+.01,z+.02,r*.235,5,0xc7a36e);
  }
  m.box(x,z+.04,.054,.055,y-r*.66,y+r*.41,stem);
  petals(m,x,y+r*.36,z+.04,r*.41,5,0xd4ac72);
}
function circle(m,x,y,z,r,w,c,semi=false) {
  const n=semi?16:22;
  const p=(k,u)=>[x+u*cos(k*(semi?PI:TAU)/n),y+u*sin(k*(semi?PI:TAU)/n),z];
  for(let i=0;i<n;i++){
    const a=p(i,r),b=p(i+1,r),d=p(i,r-w),e=p(i+1,r-w);
    m.face(a,b,e,d,c);
    if(!semi)m.face([a[0],a[1],z-.035],[b[0],b[1],z-.035],b,a,tint(c,.7));
  }
}
function door(m,w,y,h,annex=false) {
  const matte=annex?0x664135:0x725243,t=y+h;
  m.box(0,0,w+.96,.38,y,t+.44,0x9e9688);
  m.box(0,.13,w+.42,.29,y,t+.2,light);
  m.box(0,.24,w,.2,y,t,matte);
  if(!m.near)return;
  m.box(0,.352,.049,.05,y,t,iron);
  if(annex) {
    for(const p of [.34,.366,.41])circle(m,0,y+.195*h,.394,w*p,.065,0xbe8b57,true);
    for(let i=0;i<15;i++){
      const a=(i+.5)*PI/15;
      petals(m,w*.305*cos(a),y+.195*h+w*.305*sin(a),.415,.148,6,0xb88a56);
    }
    petals(m,0,y+.38*h,.41,.59,8,0x916642);
    for(const s of both){
      m.box(s*w*.45,.37,.072,.079,y+.19,t-.17,0x9d7553);
      floralSpray(m,s*w*.205,y+h*.365,.414,.82);
    }
  } else {
    for(const s of both){
      const x=s*w*.14,size=w*.225;
      sheet(m,x,.38,size,y+.19,t-.19,0xbe885c);
      for(let i=0;i<3;i++){
        const u=y+.24+i*(h-.42)/3,b=(h-.5)/3;
        sheet(m,x,.42,size-.085,u,u+b,0x674332);
        const r=min(b,size)*.43;
        if(i===1){
          circle(m,x,u+b*.51,.45,r,.057,0xd4aa74);
          floralSpray(m,x,u+b*.51,.468,r);
        }else petals(m,x,u+b*.51,.468,r*.93,8,0xc69966);
        for(const q of both)for(const d of both){
          m.box(x+q*size*.38,.445,.081,.053,u+b*(.5+d*.39)-.045,u+b*(.5+d*.39)+.045,ochre);
        }
      }
      for(const q of [.305,.455]){
        const x=s*q*w;
        sheet(m,x,.4,.104,y+.18,t-.18,0xaa7d54);
        for(let i=0;i<10;i++){
          const f=y+.326+i*(h-.61)/9;
          m.box(x,.445,.08,.07,f-.04,f+.04,0xd9b78a);
        }
      }
      for(const p of [.22,.5,.78])petals(m,s*w*.38,y+p*h,.418,.26,6,0xb59065);
    }
  }
  for(const s of both){
    const x=.205*s,b=y+1.18;
    m.box(x,.463,.139,.17,b-.04,b+.35,gilt);
    m.box(x,.586,.135,.18,b+.044,b+.175,0xab7e3e);
    circle(m,x,b-.066,.698,.157,.049,gilt);
    const u=s*(w/2+1.07);
    m.box(u,.08,.34,.29,y+h*.57,y+h*.92,0x9a713e);
    for(const j of both)m.box(u+.116*j,.24,.127,.17,y+h*.613,y+h*.88,0xe9ce84);
    m.box(u,.14,.42,.42,y+h*.577,y+h*.61,gilt);
  }
}

function planter(m,x,z,y,r) {
  m.ring(x,z,r*.52,r*.52,y,r*.74,r*.74,y+r*.72,0x866749,8);
  m.disc(x,z,r*.081,y+r*.56,y+r*1.5,0x70503b,6);
  m.ring(x,z,r*.63,r*.63,y+r*.98,r*.94,r*.94,y+r*2.09,0x557041,8,null);
  m.ring(x,z,r*.94,r*.94,y+r*2.09,r*.36,r*.36,y+r*2.9,0x71863f,8);
  m.rect(x,z,r*1.43,r*1.43,y+r*2.72);
}

// The portico projects beyond the two flanking staircases at the valley entrance.
function portico(m) {
  const y=level+.48;
  m.box(0,3.27,21.16,6.53,level,y,ash);
  m.tread(0,3.27,21.16,6.53,y);
  stairs(m,12.9,6.535,level,y,3);
  door(m,6.13,y,4.06);
  m.rect(0,0,9.1,.84,y+4.44);
  m.box(0,2.4,7.69,3.52,y,y+.037,0x275772);
  for(const s of both){
    const x=s*7.18;
    m.box(x,7.53,3.65,5.26,level,y,ash);
    m.tread(x,7.53,3.65,5.26,y);
    m.box(x,7.61,2.25,2.14,y,y+3.94,plinth);
    m.rect(x,7.61,2.47,2.41,y+5.81);
    for(let i=0;i<4;i++){
      const b=y+.19+i*.64;
      m.box(x,8.65,2.39,.35,b,b+.52,stone);
    }
    for(const q of both)m.box(x+q*.91,8.59,.36,.32,y+2.61,y+3.93,light);
    m.box(x,7.61,2.98,2.77,y+3.71,y+4.09,light);
    m.box(x,7.61,1.65,1.65,y+4.09,y+5.91,ash);
    for(let j=0;j<3;j++)m.box(x,7.61,1.93+.51*j,1.89+j*.43,y+4.48+j*.49,y+4.82+j*.49,stone);
    planter(m,s<0?-13.53:11.67,s<0?8.17:4.2,level,.97);
  }
  m.box(0,5.04,21.33,11.32,y+5.92,y+6.4,light);
  m.rect(0,5.04,21.33,11.32,y+6.87,y+5.92);
  // Curved emerald tile band along the concrete porte-cochere.
  for(let i=0;i<8;i++){
    const edge=j=>[(j/8-.5)*21.34,y+6.32+.24*((j-4)/4)**4,10.77];
    const a=edge(i),b=edge(i+1);
    m.face(up(a,-.46),up(b,-.46),b,a,stone);
    const c=up(a,.56),d=up(b,.56);
    m.face(a,b,d,c,deep,TEX.tile);
    m.beam(c,d,.09,jade);
    m.face(c,d,[d[0],d[1],9.62],[c[0],c[1],9.62],jade,TEX.tile);
  }
  for(const s of both)m.box(s*10.56,5.4,.21,10.37,y+6.3,y+6.73,deep);
}

function blindArches(m) {
  const y=level,r=1.94,b=y+2.56;
  m.box(0,.01,38,.92,y,y+6.63,stone,TEX.stone,1.67,.64);
  for(let i=-2;i<=2;i++){
    const x=i*7.21;
    sheet(m,x,.49,r*2,y+.16,b,0x8f887b);
    const point=(j,R,z)=>[x+cos(j*PI/12)*R,b+sin(j*PI/12)*R,z];
    for(let j=1;j<=12;j++){
      m.tri([x,b,.49],point(j-1,r,.49),point(j,r,.49),0x8f887b);
      if(!m.near)continue;
      m.face(point(j-1,r,.49),point(j,r,.49),point(j,r,.86),point(j-1,r,.86),0x978e80);
      m.face(point(j-1,r,.86),point(j,r,.86),point(j,r+.27,.86),point(j-1,r+.27,.86),j%2?ash:light);
      m.face(point(j-1,r+.27,.49),point(j,r+.27,.49),point(j,r+.27,.86),point(j-1,r+.27,.86),ash);
    }
    if(!m.near)continue;
    for(const s of both)m.box(x+s*(r+.14),.65,.28,.42,y+.1,b,light);
    circle(m,x,b,.55,.72,.073,ash);
    petals(m,x,b,.56,.63,8,stone);
  }
  m.box(0,.21,38.29,1.02,y+5.3,y+5.52,ash);
  m.rect(0,.21,38.29,1.38,y+6.7);
}

function baseBlock(m,x,z,w,d,h) {
  m.box(x,z,w,d,level-.12,level+h,ash,TEX.stone,1.55,.79);
  m.box(x,z,w+.21,d+.21,level+h-.29,level+h,light);
  m.rect(x,z,w+.14,d+.14,level+h);
}

function sixStoreys(m) {
  const y=level;
  baseBlock(m,-1.62,-8.9,46.29,64.46,6.62);
  baseBlock(m,.28,32.84,49.12,20.57,6.68);
  baseBlock(m,-5.93,50.9,36.21,15.7,7.23);
  baseBlock(m,9.6,-53.91,41.62,26.61,6.65);
  baseBlock(m,25.78,-32.99,9.19,16.58,6.63);
  baseBlock(m,34.15,-48.1,8.37,25.2,6.63);
  baseBlock(m,12.39,-83.4,34.55,34.24,6.68);
  baseBlock(m,-17.15,61.36,6.39,5.46,6.71);
  at(m,-3.25,58.79,0,()=>portico(m));
  at(m,-24.81,-2.66,90,()=>blindArches(m));
  at(m,-21.44,58.82,0,()=>{
    m.box(0,.78,3.42,1.68,y,y+2.16,stone);
    m.tread(0,.78,3.42,1.68,y+2.16);
    m.box(0,.09,2.31,.24,y+2.16,y+5.04,light);
    sheet(m,0,.25,2.08,y+2.16,y+4.82,0x776b5b);
    if(m.near)for(const s of both){
      sheet(m,s*.51,.29,.83,y+2.39,y+4.64,ochre);
      sheet(m,s*.51,.32,.71,y+2.48,y+4.56,0x625348);
      m.box(s*.17,.38,.076,.11,y+3.11,y+3.45,gilt);
    }
    stairs(m,3.26,1.62,y,y+2.16,12,.45);
    for(const s of both){
      const x=s*1.74;
      m.beam([x,y+2.92,1.62],[x,y+.72,7.23],.33,light);
      m.rect(x,3.62,.33,7.24,y+2.91);
      m.box(x,.81,.4,1.62,y,y+3.03,stone);
      for(let j=0;j<6;j++)m.box(x,1.62+(j+.5)*.9,.4,.91,y,y+2.61-j*.36,ash);
    }
  });
  // The five arches support a long row of blind panels and an upper loggia.
  at(m,-.61,-7.35,90,()=>{
    lowerFloor(m,64.6,42.7,y+6.62,y+12.74);
    balustrade(m,61.3,y+6.62,23.64);
    pavilion(m,73.2,51.4,y+12.74,4.86,4.58,12,7,{veranda:true});
  });
  at(m,-3.22,52.13,0,()=>pavilion(m,27.71,17.27,y+7.38,3.61,3.52,3,2,{fine:true}));
  at(m,-4.61,37.7,0,()=>{
    lowerFloor(m,32.21,19.12,y+6.68,y+10.49);
    pavilion(m,45.4,21.74,y+10.49,3.92,3.92,7,3);
  });
  for(const [x,z,w,d] of [[18,32.7,14.71,18.52],[-17.97,28.2,16.5,22.56],[24.71,-42.4,20,23.75]]){
    at(m,x,z,0,()=>{
      lowerFloor(m,w*.68,d*.7,y+6.66,y+12.58);
      pavilion(m,w,d,y+12.58,4.1,3.3,2,3);
    });
  }
  at(m,8.3,-49.8,0,()=>{
    lowerFloor(m,28.32,21.7,y+6.62,y+12.71);
    pavilion(m,41.2,28.71,y+12.71,3.88,4.1,5,4);
  });
  at(m,12.4,-83.21,0,()=>{
    lowerFloor(m,29.4,30.34,y+6.68,y+11.39);
    pavilion(m,35.1,34.4,y+11.39,3.52,3.97,5,5);
  });
  // The crown recedes up the hillside. Its finials reach 43.3 m above the apron.
  at(m,-.83,-4.53,0,()=>{
    lowerFloor(m,32.6,29,y+19.81,y+24.71);
    ledge(m,34.74,31.4,y+24.71);
    lowerFloor(m,31.34,27.7,y+24.71,y+28.5);
    pavilion(m,45.1,37.26,y+28.5,5.04,5.96,7,5,{fine:true,veranda:true});
    m.rect(0,0,32.6,29,y+43.3,y+19.81);
  });
}

// Uneven profiles keep the cliff, maples, shrubs and boulders distinct
// without storing any photographic textures.
function mound(m,x,z,y,rx,rz,h,color,seed) {
  const n=m.near&&h>1.38?7:5;
  const point=(i,r,u)=>{
    const a=i*TAU/n+seed,q=r*(1+.095*sin(3*a+seed));
    return [x+rx*q*cos(a),y+h*(u+.075*sin(2*a)),z+rz*q*sin(a)];
  };
  for(let i=0;i<n;i++){
    if(h<.55){
      m.tri(point(i,1,-.02),point(i+1,1,-.02),[x+.24*rx,y+h,z+.1*rz],color);
      continue;
    }
    const a=point(i,1,.36),b=point(i+1,1,.36),c=point(i+1,.68,.79),d=point(i,.68,.79);
    m.face(point(i,.74,-.13),point(i+1,.74,-.13),b,a,tint(color,.72));
    m.face(a,b,c,d,tint(color,1+.12*sin(i+seed)));
    m.tri(d,c,[x+.13*rx,y+h,z],tint(color,1.13));
  }
}
function tree(m,x,z,y,h,seed,maple=false) {
  const c=maple?0x9e6435:seed%2?0x3b5533:0x305442;
  m.beam([x,y-.42,z],[x+.34,y+h*.84,z-.23],h*.051,0x624631,5);
  m.rect(x,z,h*.052,h*.052,y+h*.74);
  if(!m.near)return mound(m,x,z,y+h*.36,h*.29,h*.29,h*.69,c,seed);
  for(let i=0;i<4;i++){
    const a=i*2.13+seed,v=(4-i)*h*.059,u=x+v*cos(a),w=z+v*sin(a);
    const r=h*(.26-i*.024),b=y+h*(.34+.13*i);
    m.beam([x+.16,b-.44,z],[u,b+.91,w],h*.026,0x694937);
    mound(m,u,w,b,r,r*.83,h*.33,tint(c,1+.09*i),a);
  }
}

function cliff(m,profile,y) {
  // Local X points up the bank. Keep the top beyond the retaining wall
  // folded back into the actual height field, even between its samples.
  const p=(i,k)=>{
    const [x,z,h]=profile[i];
    const u=[0,1.14,3.78,8,15,23][k],v=[-.46,1.95,h*.61,h,h*.78,-.7][k];
    return [x+u+sin(i*2.42+k)*.61,y+v,z];
  };
  const colors=[0x888275,0x696958,0x636852,0x5b703e,0x465838];
  for(let i=1;i<profile.length;i++){
    for(let k=0;k<5;k++){
      const a=p(i-1,k),b=p(i,k),c=p(i,k+1),d=p(i-1,k+1);
      m.tri(a,b,d,tint(colors[k],1+.14*sin(i+k*3)));
      m.tri(d,b,c,tint(colors[k],1-.16*sin(i*5+k)));
    }
    const [x,z]=p(i,0),[u,v]=p(i-1,0);
    m.block([[u,v],[x,z],[x+9,z],[u+9,v]],y+profile[i][2]);
    const point=p(i,2);
    tree(m,point[0],z,point[1]-.26,6.9+2.21*sin(i*4),i);
    if(m.near){
      for(let j=0;j<3;j++){
        const [X,Y,Z]=mix(p(i,1+j),p(i-1,1+j),.38);
        mound(m,X-.7,Z,Y-.79,2.9,3.67,2.13,j?0x536839:0x898375,i+j);
      }
    }
  }
}

function ravine(m) {
  const y=level;
  // Masonry channel edge and short crossing opposite the blind arches.
  m.box(-34.75,-3,.48,120,-.66,y,0x8b8779,TEX.stone,1.33,.35);
  at(m,-34.71,-16.3,90,()=>balustrade(m,92.82,y,0,true));
  at(m,-34.71,47.56,90,()=>balustrade(m,18.88,y,0,true));
  m.box(-43.41,34.6,17.45,7.6,y-.36,y,0x85827a);
  m.tread(-43.41,34.6,17.45,7.6,y);
  for(const s of both){
    const z=34.6+s*3.72;
    m.box(-43.41,z,17.44,.081,y+.93,y+1.02,0x569991);
    m.box(-43.41,z,17.44,.069,y+.49,y+.56,0x488a81);
    for(let i=0;i<=9;i++)m.box(-52.11+i*1.93,z,.09,.09,y,y+1.02,0x488a81);
    m.rect(-43.41,z,17.44,.12,y+1.02);
  }
  at(m,-52.13,34.6,90,()=>stairs(m,7.61,0,0,y,7,.65));
  const point=(i,side)=>[-43.69+sin(i*.63)*2.2+side*(2.26+.53*cos(i)),.063,-58+i*5.31];
  for(let i=0;i<21;i++){
    m.face(point(i,-1),point(i,1),point(i+1,1),point(i+1,-1),i%3?0x536c6c:0x586d6a);
    if(!m.near)continue;
    const z=-58+i*5.31;
    for(const s of both){
      const [x]=point(i,s);
      for(let j=0;j<3;j++){
        const r=.34+.18*sin(i*3+j);
        mound(m,x+1.08*s*sin(i+j),z+.68+j*1.64,.028,r*1.5,r,r,0x9b9178,i+j);
      }
      mound(m,s>0?-36.7:-50.34,z,.02,1.73,2.7,1.14,s>0?0x817668:0x5c653f,i*3);
    }
  }
  for(let i=0;i<12;i++) {
    const z=-56+i*10;
    if(abs(z-34)<5)continue;
    tree(m,-54+2*sin(i*6),z,0,8.21+cos(i*4)*2.56,i,i%4===2);
  }
}

export function hyanghall(m) {
  m.box(1.95,4.03,73.46,210,-.51,level,0x9d998b,TEX.stone,1.74,.51,0xbcb7a9);
  m.tread(1.95,4.03,73.46,210,level);
  // Low broad risers connect the OSM service approach to the forecourt.
  at(m,0,109.03,0,()=>stairs(m,64,0,0,level,7,1.46));
  at(m,0,-100.97,180,()=>stairs(m,56,0,0,level,7,.82));
  sixStoreys(m);
  ravine(m);
  cliff(m,[[39.4,-69,8],[40.2,-51,10],[42,-38,11],[32,-24,13],[27,-12,15],
    [28,0,12],[26,12,11],[28,23,13],[28,37,15],[28,45,14],[22,54,9],[16.8,63,8],
    [18.2,72,11],[20.7,83,10],[21.4,94,9],[25.18,104,7],[29,114,5.7]],0);
  for(let i=0;i<8;i++)tree(m,-31.13-i*2.12,67+i*6.7,0,7.47+sin(i*.52)*2.31,i+6);
}

// The annex has a battered, pale stone base. Its doorway is recessed
// in the retaining wall below the open upper colonnade.
function annexBase(m) {
  const y=9.92,left=-32,right=29,gate=7.82,A=gate-10.24,B=gate+10.24;
  const batter=(a,b,c,d)=>{
    m.wall(a,b,d,c,0xe3ded1,TEX.stone,m.near?Math.hypot(b[0]-a[0],b[2]-a[2])/1.94:5,m.near?10:4);
  };
  const foot=(x,z)=>[x,-.42,z],cap=(x,z)=>[x,y,z];
  m.box(-1.5,-3,56.92,22.1,-.47,y,light,TEX.stone,1.91,.98);
  m.rect(-1.5,-3,57,22.18,y);
  m.box(8.24,-16.23,27.63,17.3,-.36,y,stone,TEX.stone,1.91,.97);
  m.rect(8.24,-16.23,27.63,17.3,y);
  for(const [x,t,edge,side] of [[left,left+2.35,A,-1],[right,right-2.35,B,1]]){
    batter(foot(x,15.14),foot(edge,15.14),cap(edge,12.94),cap(t,12.94));
    batter(foot(x,-14.4),foot(x,15.14),cap(t,12.94),cap(t,-12.2));
    batter(foot(x,-14.4),foot(side<0?-4:21,-14.4),cap(side<0?-4:21,-12.2),cap(t,-12.2));
    m.block([[x,-14.4],[x,15.14],[edge,15.14],[edge,-14.4]],y);
    m.box((x+edge)/2,14.88,abs(x-edge)+.49,1.27,-.3,1.58,stone);
    m.box((x+edge)/2,14.88,abs(x-edge)+.64,1.4,1.56,1.79,light);
    m.box(edge,12,.6,8.32,.44,7.27,light);
    m.rect(edge,12,.63,8.39,7.27);
    m.box(edge+side,16.07,2.42,2.13,-.11,7.32,light);
    m.rect(edge+side,16.07,2.46,2.16,7.32);
    planter(m,edge+side*3.92,18.32,0,.92);
  }
  // Fill in the coping around the deep, rectangular opening.
  m.box(-1.5,.29,56.46,25.47,y-.19,y,light);
  m.box(gate,10.49,B-A,5.15,6.07,y,light);
  m.box(gate,14.97,B-A+.59,4.21,6.05,7.31,0xded8c9);
  m.wall([A,7.26,13.59],[B,7.26,13.59],[A,y,12.94],[B,y,12.94],light,TEX.stone,11,3);
  m.rect(gate,12.45,B-A,9.32,y,6.05);
  m.box(gate,13.27,B-A,10.31,-.27,.72,stone);
  m.tread(gate,13.27,B-A,10.31,.72);
  at(m,gate,0,0,()=>{
    stairs(m,11.46,18.425,0,.72,4,.67);
    for(const s of both){
      m.box(s*6.63,19.5,1.82,2.72,-.27,.43,stone);
      m.box(s*6.63,19.5,1.93,2.92,.42,.6,light);
      m.rect(s*6.63,19.5,1.93,2.92,.6);
    }
  });
  at(m,gate,8.12,0,()=>door(m,6.88,.72,3.94,true));
  m.rect(gate,8.12,8.1,.92,5.24);
  // Three shallow carved panels at the left and an ivy-covered service side.
  if(m.near)for(let i=0;i<3;i++){
    const x=-25+4.08*i;
    m.box(x,14.23,1.36,.61,3.75,5.84,stone);
    petals(m,x,4.92,14.57,.58,7,light);
  }
  at(m,right,1.59,-90,()=>{
    m.box(0,-.11,9.22,.32,.01,5.62,stone);
    m.box(0,.09,7.58,.14,.01,4.74,ash);
    m.box(0,.17,4.31,.085,.02,3.31,0x77766b);
    if(m.near)for(const s of both)for(let i=0;i<12;i++){
      const x=s*(7.78+sin(i*.84)*1.22);
      mound(m,x,.03-i*.095,.53+i*.53,.89,.56,1.12,0x536a35,i);
    }
  });
  at(m,8.43,5.1,0,()=>pavilion(m,31.12,20.67,y,3.94,4.3,5,3,{fine:true,veranda:true}));
  at(m,-15.07,1.43,90,()=>pavilion(m,23.82,21.67,y,3.49,3.04,4,3,{fine:true}));
  at(m,8.15,-12.78,0,()=>pavilion(m,28.01,19.56,y,3.72,3.47,5,3));
  at(m,-1.99,-2.62,0,()=>pavilion(m,57.74,19.77,y,3.12,2.35,10,3,{rail:false}));
}

function gardenBlock(m) {
  // The two-storey museum across the garden has a square stone portico,
  // broad concrete cornices and no glazed roof.
  at(m,-10.3,165.1,-94.3,()=>{
    const y=1.44;
    m.box(0,0,83.6,36.25,-.21,y,stone,TEX.stone);
    m.tread(0,0,83.6,36.25,y);
    stairs(m,7.57,18.125,0,y,8,.51);
    m.box(0,-2.08,75.47,27.11,y,12.46,0x83827c);
    m.rect(0,-2.08,75.47,27.11,12.46);
    m.box(0,0,81.34,34.58,11.94,13.24,ash);
    m.box(0,0,82.29,35.64,12.66,13.13,light);
    for(const s of both){
      at(m,0,0,s<0?180:0,()=>{
        for(let i=-7;i<=7;i++){
          const x=i*5.12;
          if(i||s<0){
            m.box(x,14.28,.68,1.17,y,12.11,stone);
            m.rect(x,14.28,.68,1.17,12.11);
          }else{
            for(const q of both){
              m.box(q*2.12,14.28,.63,1.16,y,12.11,stone);
              m.rect(q*2.12,14.28,.63,1.16,12.11);
            }
            m.box(0,11.62,3.94,.28,y,y+3.41,light);
            sheet(m,0,11.8,3.68,y,y+3.24,0x646159);
          }
          if(m.near&&i<7)sheet(m,x+2.56,11.53,3.93,y+.52,11.39,0x777c77);
        }
        m.box(0,14.28,76.2,2.18,6.42,6.96,ash);
      });
      m.box(36.61,s*6.38,10.11,.98,y,15.51,0x908c83,TEX.stone,1.5,.57);
      m.rect(36.61,s*6.38,10.11,.98,15.51);
    }
    m.box(36.61,0,10.16,12.65,13.12,15.34,stone);
    if(m.near)for(let j=-8;j<=8;j++)m.box(41.69,j*.73,.24,.17,13.14,15.52,0xb5a18b);
  });
  at(m,-13.8,87.6,-2.3,()=>{
    m.box(0,0,24.62,8.54,-.5,4.2,ash,TEX.stone,1.38,.51);
    m.box(0,0,25.6,9.1,4.12,4.59,light);
    m.rect(0,0,24.64,8.55,4.58);
  });
  // Unlettered monument on its own steps, facing the drive.
  at(m,-12.56,113.91,-90,()=>{
    m.box(0,0,18.12,8.51,-.35,1.26,light);
    m.tread(0,0,18.12,8.51,1.26);
    stairs(m,17.98,4.26,0,1.26,7,.52);
    mound(m,0,0,1.12,7.76,2.25,6.57,0xd2cec5,3);
    m.box(0,1.2,10.76,.67,1.83,7.29,light);
    m.rect(0,0,13.31,4.2,7.33);
  });
}

function garden(m) {
  m.box(1.11,39.1,81.69,42.71,-.43,.045,0xbcbab0);
  m.tread(1.11,39.1,81.69,42.71,.045);
  for(const [x,z,w,d] of [[27,85.2,30.2,46.7],[31.11,154.3,28.7,71.46]]){
    m.box(x,z,w,d,-.42,.059,0x899347);
    for(const sign of both)m.box(x+sign*w/2,z,.35,d,.026,.18,light);
    if(!m.near)continue;
    const n=round(d/6);
    for(let j=0;j<n;j++)for(const sign of both){
      const r=1.27+.44*cos(j+sign);
      mound(m,x+sign*(w/2-2.41),z+d*((j+.48)/n-.5),.05,r*1.3,r*1.25,r,0x415827,j+sign);
    }
    for(let i=0;i<6;i++){
      const a=x+7*sin(i*4.19),b=z+d*.38*cos(i*3.65);
      mound(m,a,b,.04,2.66,2.16,1.67,0x4f652d,i);
    }
  }
  for(let i=0;i<13;i++){
    const z=57+i*11.62;
    if(abs(z-113)<10)continue;
    tree(m,i<5?-4.4:7.6,z,.04,8.19+1.87*cos(i*5),i+2);
  }
  for(const z of [105,121])for(const x of [8,35]){
    m.disc(x,z,.09,0,4.81,light,8);
    m.ring(x,z,.15,.15,4.73,.62,.62,5.43,cream,9);
  }
}

export function hyangannex(m) {
  garden(m);
  annexBase(m);
  gardenBlock(m);
  at(m,0,-30,-90,()=>{
    const bank=[];
    for(let i=0;i<=10;i++)bank.push([2.3+1.4*sin(i*2),-39+i*7.8,15.67+4.96*cos(i*.85)]);
    cliff(m,bank,0);
  });
  for(const s of both)for(let i=0;i<5;i++)tree(m,s*(36.44+1.73*sin(i)),i*10.03-15.13,0,8.27+2.1*sin(i),i+(s+1)*3);
}
