// Uiju's south gate, the Pakchon temple and Yongbyon's island pavilion.
// The opening and bay dimensions are in metres. Unmeasured elevations,
// carpentry, colours and missing sides are reconstructions from photographs.
import { TEX, PI, TAU, sin, cos, tint, mix } from './model-kit.mjs';

const both=[-1,1], ink=TEX.dorm, ivory=0xf0eadc, soot=0x363437, white=0xffffff;
const red=0x933d31, mahogany=0x5f3026, plum=0x6a2a27, celadon=0x658774;
const jade=0x305c52, teal=0x32706b, straw=0xdca859, oak=0x8c6143;
const stone=0xc7bba5, darkStone=0x8e826e, sand=0xc8ad88, grey=0x6c6863;
const rnd=k=>{const s=sin(k*7.415+4.91)*13824.49;return s-Math.floor(s);};
const raise=([x,y,z],dy)=>[x,y+dy,z];
const span=(n,r)=>Array.from({length:n+1},(_,i)=>r*(i/n-.5));
function patch(x,y,w,h) {
  const at=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [at(x,y+h),at(x+w,y+h),at(x+w,y),at(x,y)];
}
const topSign=patch(4,4,145,36), seal=patch(154,4,97,36), hallSign=patch(4,45,86,31);
const marker=patch(96,45,16,66), strokes=patch(117,45,18,66), clouds=patch(4,81,85,62);
const frieze=patch(140,45,111,30), fascia=patch(140,80,111,24), tiles=patch(140,109,111,23);
const bloom=patch(95,116,40,27), scroll=patch(140,137,111,21);
const flowers=patch(4,149,42,102), fire=patch(50,149,42,102);
const granite=patch(97,164,154,40), rubble=patch(97,209,154,42);

function panel(m,x,z,w,y,h,art,color=white) {
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],color,ink,art);
}
function tablet(m,x,z,y,w,h,face,tilt=.17) {
  const a=x-w/2,b=x+w/2,t=y+h,s=z+tilt*h;
  const p=[[a,y,z],[b,y,z],[b,t,s],[a,t,s]],q=p.map(([u,v,r])=>[u,v,r-.127]);
  m.face(...p,white,ink,face);
  m.face(...q,mahogany);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(p[i],p[j],q[j],q[i],mahogany);
    if(m.near)m.beam(p[i],p[j],.072,plum);
  }
}

// Rectangular treads have a visible surface all the way to the collision edge.
// The ground beneath a loft belongs to its own flight or the lower passage.
function slab(m,x,z,w,d,b,t,c=stone,texture=TEX.paving,loft=false) {
  m.box(x,z,w,d,b,t,c,m.near?texture:0,2.15,.76);
  if(loft)m.loft(x,z,w,d,t,b);
  else m.tread(x,z,w,d,t);
}
function steps(m,x,z,width,run,n,b,t,c=stone) {
  for(let i=0;i<n;i++){
    const h=t-(t-b)*i/n,k=z+run*i;
    slab(m,x,k+run/2,width,run,b-.106,h,tint(c,1-(i%2)*.037),TEX.stone);
    if(m.near)panel(m,x,k+run+.024,width-.05,h-.112,.071,granite,0xc6baaa);
  }
}
function edge(m,x,z,len,d,b,t,color=stone,side=false) {
  const w=side?d:len,l=side?len:d;
  m.box(x,z,w,l,b,t,color);
  m.rect(x,z,w,l,t,b-.08);
}
function baseStones(m,x,z,w,d,b,t,top=stone) {
  m.box(x,z,w,d,b,t,stone,0,1,1,top);
  m.tread(x,z,w,d,t);
  if(!m.near)return;
  for(let side=0;side<4;side++)m.frame(x,z,side*PI/2,()=>{
    const s=side%2?d:w,l=side%2?w:d,n=Math.ceil(s/4.36);
    for(let i=0;i<n;i++)panel(m,(i+.5-n/2)*s/n,l/2+.024,s/n,b,t-b-.107,rubble,0xf5ede3);
    m.box(0,l/2,s+Math.min(.115,1.61/s),.147,t-.106,t-.014,tint(stone,1.06));
  });
}
function pineTuft(m,x,z,b,rx,h,rz,c,k) {
  const n=m.near?8:5;
  const p=(i,r,y)=>[x+rx*r*cos(TAU*i/n+k),y,z+rz*r*sin(TAU*i/n+k)];
  for(let i=0;i<n;i++){
    const a=p(i,1,b+h*.317),q=p(i+1,1,b+h*.317),u=p(i,.61,b+h*.77),v=p(i+1,.61,b+h*.77);
    const g=tint(c,.89+.22*rnd(i+k));
    m.tri([x,b,z],a,q,tint(g,.67));
    m.face(q,a,u,v,g);
    m.tri(v,u,[x+rx*.136,b+h,z-rz*.14],tint(g,1.1));
  }
}
function shrub(m,x,z,b,r,k,rose=false) {
  pineTuft(m,x,z,b,r,.95*r,.84*r,k%2?0x557135:0x557646,k);
  if(m.near)for(let i=0;i<4;i++)pineTuft(m,x+r*.53*cos(i*1.56),z+r*.47*sin(i*1.56),b+.44*r,
    r*.33,r*.46,r*.29,rose?i%2?0xd68e90:0xb9506f:0x789549,k+i);
  if(r>.61)m.rect(x,z,r*2.035,r*1.856,b+.98*r,b-.15);
}
function pine(m,x,z,b,h,k) {
  const a=[x,b-.49,z],c=[x-.41,b+h*.52,z+.32],d=[x+.39,b+h*.89,z-.24];
  m.beam(a,c,.41,0x614c3d,6);m.beam(c,d,.284,0x4e392c,6);
  m.rect(x-.157,z+.17,.73,.63,b+h*.93,b-.72);
  for(let i=0;i<(m.near?6:3);i++){
    const q=k+i*2.347,r=h*(.21-.016*i),p=[x+r*cos(q),b+h*(.63+i*.052),z+r*sin(q)];
    m.beam(mix(c,d,.12*i),p,.159,0x4a3c31);
    pineTuft(m,p[0],p[2],p[1]-.27,r*1.06,.89+r*.33,r*.86,i%2?0x385137:0x3e603c,i);
  }
  pineTuft(m,d[0],d[2],d[1]-.17,h*.183,h*.145,h*.17,0x537044,k);
}

// Bowed hip and gable, or the four outer pitches of a lower storey.
// Slopes and soffits use the same sample points. The eave tips rise
// independently from the slight camber in the exposed ridge.
function roof(m,w,d,y,h,tip,{collar,small=false,half=false}={}) {
  const a=w/2,b=d/2,wing=collar?.[0]??(a-b*.516),neck=collar?.[1]??(b*.43);
  const t=collar?h:h*.432,curl=collar?.[2]??tip*.365,thick=small?.17:.27;
  const nr=m.near?(small?2:3):1;
  const even=r=>m.near?Math.max(2,Math.round(r/(small?1.37:1.09))*2):2;
  function field(u,v,U,V,Y,H,f,g,front,eave) {
    const cols=even(u),end=half&&front?cols/2:cols;
    const vert=(i,j)=>{
      const r=i*2/cols-1,k=j/nr;
      return [r*(u+(U-u)*k),Y+H*k*(.55+.45*k)+Math.abs(r)**2.81*(f+(g-f)*k),v+(V-v)*k];
    };
    for(let i=half&&front<0?end:0;i<(front<0?cols:end);i++){
      for(let j=0;j<nr;j++){
        const p=vert(i,j),q=vert(i+1,j),r=vert(i+1,j+1),s=vert(i,j+1);
        m.face(p,q,r,s,m.near?0xdedcdb:0x696461,m.near?ink:0,tiles);
        m.face(raise(p,-thick),raise(s,-thick),raise(r,-thick),raise(q,-thick),m.near?0x604437:mahogany);
      }
      if(!eave)continue;
      const p=vert(i,0),q=vert(i+1,0);
      m.face(raise(p,-thick),raise(q,-thick),q,p,m.near?white:red,m.near?ink:0,fascia);
      if(!m.near||small)continue;
      for(let j=0;j<8;j++){
        const k=(j+.446)/8,[x,h,z]=mix(p,q,k),r=Math.min(.087,u*.1/cols);
        const bead=a=>[x+r*cos(a*TAU/6),h-.014+r*sin(a*TAU/6),z+.031];
        for(let n=1;n<5;n++)m.tri(bead(0),bead(n),bead(n+1),n>2?0x98938a:0x827d77);
        if(j%2)continue;
        const end=raise(mix(vert(i,1),vert(i+1,1),k),-thick);
        m.beam([x,h-thick+.013,z-.023],end,.127,j%4===0?0x754135:0x476555,6);
      }
    }
    if(!front)return;
    for(const s of both){
      if(half&&s!==-front)continue;
      const i=s===1?cols:0;
      if(eave)for(let j=0;j<nr;j++){
        m.beam(raise(vert(i,j),.061),raise(vert(i,j+1),.061),small?.126:.21,0xa59a8a);
      }
      if(eave&&m.near){
        const [x,b,z]=vert(i,0),r=small?.076:.114;
        m.ring(x,z,r,r,b+.027,r*.446,r*.446,b+.25,0x706862,6);
      }
    }
  }
  for(const s of both)m.frame(0,0,s===1?0:PI,()=>{
    field(a,b,wing,neck,y,t,tip,curl,s,true);
    if(!collar)field(wing,neck,wing,0,y+t,h-t,curl,tip*.3,s,false);
    if(!half||s===1)m.frame(0,0,PI/2,()=>field(b,a,neck,wing,y,t,tip,curl,0,true));
  });
  if(collar)return;
  const n=even(wing),ridge=i=>[(i*2/n-1)*wing,y+h+tip*.3*Math.abs(i*2/n-1)**2.81,0];
  for(let i=0;i<(half?n/2:n);i++)m.beam(raise(ridge(i),.086),raise(ridge(i+1),.086),small?.217:.31,grey,6);
  for(const side of half?[-1]:both){
    const x=side*wing,z=neck,start=y+t+curl-thick,peak=y+h+tip*.3;
    const foot=[x,start-.075,0];
    for(const s of both){
      const p=j=>[x,start+(peak-thick-start)*(j/nr)*(.55+.45*j/nr),s*z*(1-j/nr)];
      for(let j=0;j<nr;j++){
        const u=p(j),v=p(j+1);
        m.tri(foot,u,v,mahogany);
        m.face(u,v,raise(v,thick),raise(u,thick),red);
        if(m.near)m.beam(u,v,small?.112:.153,0xac5841);
      }
      m.tri(foot,p(0),[x,foot[1],s*z],mahogany);
    }
    if(m.near&&!small)for(let i=-3;i<=3;i++){
      const r=1-Math.abs(i)*.205;
      m.box(x+side*.056,z*i*.205,.082,.071,foot[1],start+(peak-thick-start)*r*(.55+.45*r),0x9e543c);
    }
    const k=small?.118:.19;
    m.box(x,0,k,k*1.44,peak-.038,peak+k*1.77,grey);
    if(m.near)m.beam([x,peak+k,0],[x+side*k,peak+2.6*k,0],k*.73,0x574f45,6);
  }
}

function column(m,x,z,b,y,r,base=.186,c=red) {
  const n=m.near?10:6,a=b+base;
  if(base>0){
    m.box(x,z,r*2.91,r*2.91,b,a-.058,stone);
    m.disc(x,z,r*1.246,a-.063,a,0xe0d8c5,8);
  }
  if(m.near){
    const mid=a+(y-a)*.317;
    m.ring(x,z,r*.957,r*.957,a,r,r,mid,c,n,null);
    m.ring(x,z,r,r,mid,.815*r,.815*r,y,c,n,null);
    m.disc(x,z,r*.955,y-.211,y+.056,jade,8);
  }else m.disc(x,z,r*.942,a,y,c,n);
  m.rect(x,z,r*2.47,r*2.47,y+.106,b-.04);
}
function lintel(m,w,y,h,d,c=red) {
  m.box(0,0,w,d,y,y+h,c);
  if(m.near)for(const r of [0,PI])m.frame(0,0,r,()=>{
    panel(m,0,d/2+.024,w-.027,y+.026,h-.052,frieze);
  });
}

// Each bracket set advances by one short arm with every course.
// The high temple hall has four sets, Uiju has three, and the small
// pavilion uses only the curved single wing over each post.
function bracket(m,x,y,n,k,scale=1) {
  if(!m.near){
    m.box(x,0,.38*scale,.69*scale,y,y+.28*n*scale,red);return;
  }
  for(let i=0;i<n;i++){
    const w=(.41+.263*i)*scale,z=(.106+i*.211)*scale,t=y+i*.237*scale;
    m.box(x,z*.53,w*.381,z+.245*scale,t,t+.134*scale,i%2?jade:plum);
    m.box(x,z,w,.282*scale,t+.129*scale,t+.243*scale,i%2?0x98523c:0x3e594a);
    panel(m,x,z+.176*scale,w*.93,t+.139*scale,.094*scale,scroll,0xefdcbf);
    for(const s of both)m.box(x+s*w*.348,z,.137*scale,.159*scale,t+.241*scale,t+.331*scale,
      k%2?0xa33f30:0x477062);
  }
  const z=(.08+n*.22)*scale,t=y+(.215*n-.18)*scale;
  m.box(x,z,.299*scale,.32*scale,t,t+.281*scale,plum);
  panel(m,x,z+.198*scale,.281*scale,t+.021*scale,.249*scale,bloom);
}
function eave(m,xs,zs,y,n=3,k=1) {
  for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
    const row=j%2?zs:xs,z=(j%2?xs:zs).at(-1);
    m.frame(0,z,0,()=>{
      const span=row.at(-1)*2;
      lintel(m,span+.407*k,y,.487*k,.394*k);
      m.box(0,.074*k,span+.51*k,.12*k,y+.486*k,y+.591*k,jade);
      const v=(.14+n*.19)*k,top=y+(.56+n*.237)*k;
      const fasciaY=top+.212*k;
      m.box(0,.122*k,span+.515*k,.61*k,fasciaY,fasciaY+.509*k,0x542f29);
      m.box(0,v,span+1.96*v,.255*k,top,top+.163*k,teal);
      if(m.near){
        m.box(0,v,span+2.01*v,.269*k,top+.163*k,top+.21*k,straw);
        const w=span/(row.length-1);
        for(let i=1;i<row.length;i++){
          const x=(row[i]+row[i-1])*.5;
          panel(m,x,.261*k,row[i]-row[i-1]-.05*k,y+.038*k,.414*k,frieze);
          if(n>1&&w>2.65)bracket(m,x,y+.55*k,n,i,k*.92);
        }
      }
      for(const x of row)bracket(m,x,y+.55*k,n,j,k);
    });
  });
}
function floorboards(m,x,z,w,d,y,color=oak) {
  if(!m.near)return;
  const n=Math.ceil(d/.33);
  for(let i=0;i<n;i++){
    const a=z-d/2+d*i/n;
    const p=(r,j)=>[x+r*w/2,y+.022,a+d*j/n];
    m.face(p(-1,.93),p(1,.93),p(1,0),p(-1,0),tint(color,.93+.17*rnd(i+12)));
  }
}
function rail(m,x,z,len,y,dir=0,h=.76,c=mahogany) {
  m.frame(x,z,dir,()=>{
    m.box(0,0,len,.112,y+.06,y+.174,c);
    m.box(0,0,len+.06,.136,y+h-.092,y+h,c);
    m.rect(0,0,len,.128,y+h,y-.13);
    const n=Math.ceil(len/.91);
    for(let i=dir?1:0;i<=(dir?n-1:n);i++){
      const u=len*(i/n-.5);
      m.box(u,0,.081,.081,y+.14,y+h-.057,c===jade?celadon:c);
      if(m.near)m.box(u,0,.154,.126,y+h-.17,y+h-.082,teal);
    }
  });
}

// The street at Uiju and both banks at Yongbyon have low, trailing willows.
// Each pendent shoot has two curved faces, even when viewed from above.
function willow(m,x,z,b,h,r,seed,light=false) {
  const wood=0x63513c;
  const p=[x,b-.14,z],fork=[x+.309,b+h*.34,z-.172];
  m.beam(p,fork,.393,wood,7);
  m.rect(x+.148,z-.09,.653,.582,b+h*.84,b-.14);
  const n=m.near&&!light?7:4;
  for(let i=0;i<n;i++){
    const a=seed+TAU*i/n,dx=cos(a),dz=sin(a);
    const c=[x+dx*r*.55,b+h*(.66+.25*rnd(seed+i)),z+dz*r*.55];
    m.beam(fork,c,.182,wood,5);
    pineTuft(m,c[0],c[2],c[1]-.75,r*.59,h*.211,r*.507,i%2?0x73864a:0x587536,i);
    if(!m.near){
      // Keep the drape of the crown at the distance switch. Each fan
      // replaces the individual shoots and branches of this quadrant.
      for(const j of [-1,0,1]){
        const u=cos(a+.42*j),v=sin(a+.42*j);
        const fx=x+r*.769*u,fz=z+r*.769*v;
        const tip=b+2.29+(h-5.7)*.24+1.09*rnd(i*11+j);
        m.face([fx+.16*r*v,c[1],fz-.16*r*u],[fx-.16*r*v,c[1],fz+.16*r*u],
          [fx-.071*r*v+.172*u,tip,fz+.071*r*u+.172*v],[fx+.054*r*v+.172*u,tip+.196,fz-.054*r*u+.172*v],
          j?0x73864a:0x758c4b);
      }
      continue;
    }
    for(let j=0;j<(light?4:7);j++){
      const d=r*(.77+.34*rnd(11*i+j)),q=a+.13*(j-3);
      const u=cos(q),v=sin(q);
      const l=[x+d*u,c[1]-.29-rnd(i*j),z+d*v];
      const s=(.56+.418*rnd(seed*5+i*23+j*7))*Math.max(0,l[1]-b-(b<0?2.628:2.034));
      const end=[l[0]+u*.218,l[1]-s,l[2]+v*.218];
      const k=[l[0]+u*.327,l[1]-.43*s,l[2]+v*.327];
      m.beam(c,l,.062,0x637437);
      const blade=(a,b,t,c)=>{
        const rot=(p,h)=>[p[0]-h*v,p[1],p[2]+h*u];
        m.face(rot(a,-t),rot(a,t),rot(b,t*.62),rot(b,-t*.62),c);
        m.face(rot(a,t),rot(b,t*.62),[b[0]+u*t,b[1],b[2]+v*t],[a[0]+u*t,a[1],a[2]+v*t],tint(c,.85));
      };
      blade(l,k,.147,0x7d954b);blade(k,end,.083,j%2?0x697a3f:0x96a55b);
    }
  }
}

const gateFloor=5.16, upperFloor=10.07, arch=2.1, spring=1.98;
const podiumX=15.56,podiumZ=9.17;
function voussoirs(m) {
  const n=m.near?19:11,span=10.1;
  const arc=(k,r,z)=>[r*cos(k*PI/n),spring+r*sin(k*PI/n),z];
  const facing=(a,b,c,d,art,color)=>{
    const cols=m.near?2:1,rows=m.near?3:2;
    const pos=(i,j)=>mix(mix(a,d,j/rows),mix(b,c,j/rows),i/cols);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      m.face(pos(i,j),pos(i+1,j),pos(i+1,j+1),pos(i,j+1),
        tint(color,.94+.085*rnd(i+j*13)),ink,art);
    }
  };
  const head=(k,z)=>[arc(k,arch,z)[0],gateFloor-.145,z];
  for(let i=0;i<n;i++){
    const p=arc(i,arch,span),q=arc(i+1,arch,span);
    m.face(p,q,arc(i+1,arch,-span),arc(i,arch,-span),tint(0x8d8271,1-.035*(i%2)));
  }
  for(const flip of [0,PI])m.frame(0,0,flip,()=>{
    for(const s of both){
      const u=s*arch,v=9.1*s;
      if(!m.near&&s>0)m.face([u,.04,span],[u,.04,-span],[u,spring,-span],[u,spring,span],0xb9ad96,ink,granite);
      facing([u,.04,span],[v,.04,span],[v,gateFloor-.145,span],[u,gateFloor-.145,span],granite,0xfff8f0);
      if(m.near){
        for(let i=0;i<4;i++){
          const y=.08+i*(spring-.08)/4;
          m.box(s*(arch+.244),span+.048,.504,.134,y+.01,y+.471,i%2?0xb7afa0:stone);
        }
        if(s>0)for(let i=0;i<5;i++){
          const z=span*(1.6-i*.8)/2;
          m.frame(u-s*.026,z,s*PI/2,()=>panel(m,0,0,span*.4,.077,spring-.077,granite,0xc6bca6));
        }
      }
      const side0=[v,.047,span],side1=[v,gateFloor-.145,span];
      const lip=[s*16.93,.047,span],top=[s*podiumX,gateFloor-.145,podiumZ];
      facing(side0,lip,top,side1,rubble,0xffeddf);
      facing(lip,[s*16.93,.047,0],[s*podiumX,gateFloor-.145,0],top,rubble,0xf4e6d4);
      const inner=[v,gateFloor-.145,podiumZ];
      m.tri(side1,top,inner,stone);
      if(s===1){
        const fullW=16.9;
        m.rect((arch+podiumX)/2,0,podiumX-arch,2*podiumZ,gateFloor);
        for(const k of both){
          m.rect((podiumX+fullW)/2,k*(span+1.17)/2,fullW-podiumX,span-1.17,gateFloor-.23);
          m.rect((fullW+arch)/2,k*(span+podiumZ)/2,fullW-arch,span-podiumZ,gateFloor-.104);
        }
      }
    }
    for(let i=0;i<n;i++){
      const p=arc(i,arch,span),q=arc(i+1,arch,span);
      m.face(p,q,head(i+1,span),head(i,span),0xb7ab97);
      if(m.near)for(const k of [.922,1.08])m.beam(arc(i,k===.922?arch:arch+.413,span+.063),
        arc(i+1,k===.922?arch:arch+.413,span+.063),.076,0x9b9084);
      const a=i+.038,d=i+.962,t=span+.139;
      const r=arch+(i===(n-1)/2?.538:.475);
      m.face(arc(a,arch,t),arc(d,arch,t),arc(d,r,t),arc(a,r,t),tint(stone,.95+.129*rnd(i+14)));
      if(!m.near)continue;
      for(const h of [arch,r])m.face(arc(a,h,span),arc(d,h,span),arc(d,h,t),arc(a,h,t),
        h===r?stone:darkStone);
    }
    m.box(0,(span+podiumZ)/2,18.211,span-podiumZ+.006,gateFloor-.152,gateFloor-.031,stone);
  });
  // A single solid slab over the 4.2 m by 4 m opening. On approach the
  // loft keeps the road elevation. From either stair it is a continuous floor.
  const w=4.35;
  slab(m,0,0,w,podiumZ*2,4.14,gateFloor,0xb8ad99,TEX.paving,true);
  for(const s of both)slab(m,s*(podiumX+w/2)*.5,0,podiumX-w/2,2*podiumZ,gateFloor-.16,gateFloor,0xc5b79d);
}
function ironwork(m) {
  // The portable black grille is shown folded to each side of the arch.
  for(const s of both)m.frame(1.945*s,6.21,PI/2,()=>{
    const c=0x474440;
    for(const h of [.18,.827,1.087])m.box(0,0,2.08,.058,h,h+.038,c);
    m.rect(0,0,2.11,.094,1.27);
    if(!m.near)return;
    for(let i=0;i<9;i++){
      const x=-1.04+i*.26;
      m.box(x,0,.041,.048,.085,1.19,c);
      if(!(i%2))m.ring(x,0,.063,.063,1.18,.026,.026,1.274,c,4);
      if(i===8)continue;
      const p=j=>[x+.13+.114*cos(TAU*j/8),.973+.106*sin(TAU*j/8),.018];
      for(let j=0;j<8;j++)m.beam(p(j),p(j+1),.031,c);
    }
  });
}
function sideStair(m,s) {
  m.frame(0,0,-s*PI/2,()=>{
    const h=gateFloor,w=2.266,n=26,run=.296,f=podiumX;
    steps(m,0,f,w,run,n,.08,h);
    for(const side of both){
      const z=side*(w/2+.089);
      m.beam([z,h+.094,f],[z,.237,f+n*run],.198,stone);
      m.rect(z,f+run*n*.5,.262,run*n+.08,h+.64);
      for(let j=0;j<4;j++){
        const l=(podiumZ-1.33)/4;
        const y=h+1.03+.15*j;
        const x=side*(1.33+(3.5-j)*l);
        edge(m,x,f-.391,l,.31,h-.04,y,ivory);
        m.box(x,f-.391,l+.02,.389,y-.06,y+.044,0xe2dccc);
      }
      const x=side*1.249;
      m.box(x,f-.4,.229,.38,h-.013,h+2.14,plum);
      m.rect(x,f-.401,.23,.39,h+2.32,h-.084);
      // Door leaves stand open against the return of the parapet.
      m.box(x,f-1.16,.136,1.19,h+.014,h+2.023,mahogany);
      m.rect(x,f-1.16,.155,1.19,h+2.05,h);
      for(const y of [.29,1.713])m.box(x,f-1.17,.164,1.1,h+y,h+y+.094,soot);
    }
    m.box(0,f-.396,3.12,.336,h+2.062,h+2.29,mahogany);
    m.frame(0,f-.401,0,()=>{
      const y=h+2.35;
      for(const s of both){
        const a=[s*1.882,y,1.11],b=[s*1.882,y,-1.11],u=[0,y+.705,1.11],v=[0,y+.705,-1.11];
        m.face(a,u,v,b,0xe6e1d9,ink,tiles);
        m.face(raise(a,-.128),raise(u,-.128),raise(v,-.128),raise(b,-.128),mahogany);
        m.face(a,raise(a,-.128),raise(b,-.128),b,red);
        m.beam(a,u,.14,grey);m.beam(b,v,.14,grey);
        m.tri([s*1.847,y,.22],[0,y+.705,.22],[0,y,.22],mahogany);
        m.box(s*1.234,0,.201,1.916,y-.094,y+.153,plum);
      }
      m.beam([0,y+.711,-1.21],[0,y+.711,1.21],.173,grey);
    });
  });
}
function watchDeck(m) {
  const x1=-4.568,x2=4.568,z1=-6.365,z2=6.365,y=upperFloor;
  const a=2.248,b=4.215,n=25,d=.232,q=2.9,l=q-d*n;
  const mezz=(x,u,z,v)=>slab(m,(x+u)/2,(z+v)/2,u-x,v-z,y-.231,y,0x87583a,0,true);
  mezz(x1,a,z1,z2);mezz(b,x2,z1,z2);mezz(a,b,z1,l);mezz(a,b,q,z2);
  for(const p of [x1,x2])rail(m,p,0,z2-z1,y,PI/2,.902,jade);
  for(const p of [z1,z2])rail(m,0,p,x2-x1,y,0,.902,jade);
  for(const p of [a,b])rail(m,p,(q+l)*.5,q-l,y,PI/2,.798,jade);
  rail(m,(a+b)/2,q,b-a,y,0,.798,jade);
  floorboards(m,(a+x1)/2,0,a-x1,z2-z1,y);
  // The stair is a reconstruction. Keep the underside closed and the
  // original east-west route clear beneath the rest of the upper floor.
  const mid=(a+b)/2;
  for(let i=0;i<n;i++){
    const h=gateFloor+(y-gateFloor)*(i+1)/n,z=q-d*(i+.5);
    slab(m,mid,z,b-a,d,gateFloor-.021,h,0x814736,0,true);
    if(m.near)m.box(mid,z,b-a-.036,d-.052,h-.073,h+.028,0xb0794d);
  }
  for(const p of [a,b]){
    m.rect(p,(q+l)/2,.103,q-l,y+.69,gateFloor-.109);
    m.beam([p,gateFloor+.875,q],[p,y+.7,l],.084,plum);
    for(let i=0;i<n;i+=4){
      const h=gateFloor+(y-gateFloor)*(i+1)/n;
      m.box(p,q-d*(i+.5),.087,.082,h,h+.706,red);
    }
  }
  // Framing is open under the stairwell on the north side.
  if(!m.near)return;
  for(const x of [-3.953,-1.97,0,1.97])m.frame(x,0,PI/2,()=>{
    lintel(m,12.47,y-.693,.457,.37);
  });
  for(const z of both){
    m.box(-1.04,z*2.24,6.86,.283,y-.47,y-.21,jade);
  }
}
function gateHall(m) {
  const a=[-7.475,-3.344,3.344,7.475],b=[-5.475,-2.05,2.05,5.475];
  const c=[-5.908,-3.007,3.007,5.908],d=[-3.953,-1.97,1.97,3.953];
  for(const x of a)for(const z of b)column(m,x,z,gateFloor,8.203,.342,.14,plum);
  eave(m,a,b,8.16,3,1.09);
  roof(m,22.86,18.19,9.919,1.135,.746,{collar:[6.821,5.118,.063]});
  for(const x of c)for(const z of d)column(m,x,z,upperFloor,11.997,.267,0,plum);
  eave(m,c,d,11.96,3,.97);
  roof(m,19.39,15.13,13.606,2.556,.783);
  if(m.near){
    for(const x of [-5.91,-3,0,3,5.91]){
      m.frame(x,0,PI/2,()=>lintel(m,8.21,13.177,.396,.37));
      m.box(x,0,.32,.31,13.49,15.28,jade);
    }
    m.box(0,0,12.3,.376,15.073,15.36,red);
    for(const [w,d,y,h] of [[16.11,11.91,9.857,.62],[13.24,9.41,13.391,.665]]){
      for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
        const span=i%2?d:w,z=(i%2?w:d)/2;
        m.box(0,z,span,.271,y,y+h,mahogany);
        const n=Math.ceil(span/2.47);
        for(let k=0;k<n;k++)panel(m,(k+.5-n/2)*span/n,z+.164,span/n,y+.033,.234,scroll);
      });
    }
    for(const z of both)rail(m,0,z*2.02,6.54,gateFloor,0,.839,jade);
  }
  tablet(m,0,6.662,8.017,3.051,1.204,seal,.197);
  tablet(m,0,5.198,11.892,4.815,1.355,topSign,.183);
}
function gateGarden(m) {
  slab(m,0,.36,52.2,28.88,-.53,.08,0xc3b69d);
  slab(m,0,23.3,36.1,17,-.58,.08,0xc7bba7);
  // Begin the avenue beyond the mapped east-west road. Leave clearance
  // for the full carriageway and both sidewalks behind the gate.
  slab(m,0,-44.6,10.92,36.12,-.384,.08,0xa49f91);
  for(const s of both){
    slab(m,s*5.603,-44.6,.286,36.12,-.238,.18,ivory);
    m.box(s*6.9,-44.6,2.308,36.12,-.252,.044,0x889053);
    for(const e of both){
      const x=s*10.7,z=e*10.936;
      m.box(x,z,13.38,1.671,.08,.357,0x536834);
      edge(m,x,z+e*.83,13.44,.14,.08,.247,ivory);
      m.rect(x,z,13.893,1.751,.782);
      m.box(s*17.66,e*6.702,1.67,10.08,.066,.349,0x647a3c);
      m.rect(s*17.66,e*6.702,1.631,10.08,.79);
      if(m.near){
        m.box(s*18.462,e*6.665,.146,10.291,.08,.241,ivory);
        for(let i=0;i<21;i++){
          const f=i/21;
          pineTuft(m,x-6.318+f*13.36,z,.251,.592,.424,.73,i%2?0x637936:0x758d41,i);
          if(i%2)pineTuft(m,s*17.681,e*(1.65+9.7*f),.25,.704,.389,.67,0x687f36,i);
        }
      }
    }
    willow(m,s*23.9,-11.17,.08,8.21,2.7,s*23);
    for(let i=1;i<6;i++)willow(m,s*(6.761+i*.039),-21.2-7.886*i,.031,
      6.75+.94*rnd(38+i*s),2.26,i+9,i>2);
  }
  const x=3.537,z=11.378;
  m.box(x,z,.327,.294,.08,1.541,0xdccfb6);
  m.rect(x,z,.343,.3,1.562);
  panel(m,x,z+.175,.299,.163,1.339,marker);
  m.box(5.897,z,2.448,.646,.08,.34,stone);
  m.box(5.897,z,2.348,.264,.335,1.55,0xe5e0ce);
  m.rect(5.897,z,2.368,.29,1.565);
  m.box(5.897,z+.145,1.54,.036,1.297,1.36,0x983b2c);
  if(m.near)for(let i=0;i<6;i++)m.box(5.87,z+.143,1.934-i%3*.093,.038,.61+.097*i,.637+.097*i,0xa39274);
}

export function uijugate(m) {
  gateGarden(m);
  voussoirs(m);
  ironwork(m);
  for(const s of both){
    sideStair(m,s);
    edge(m,0,s*(podiumZ-.215),30.133,.367,gateFloor-.037,gateFloor+.842,ivory);
    m.box(0,s*(podiumZ-.215),30.16,.426,gateFloor+.817,gateFloor+.942,0xe1dacd);
    if(m.near)for(const x of [-8.06,-3.42,3.42,8.06]){
      for(const dx of [-.16,.16])m.box(x+dx,s*(podiumZ-.005),.146,.094,gateFloor-.059,gateFloor+.094,soot);
    }
  }
  m.frame(0,0,-PI/2,()=>watchDeck(m));
  gateHall(m);
}

// Simwon Temple at Pakchon. The north hall and south pavilion share a
// centreline. A small white building closes the east edge of the court.
const court=3.48, plinth=4.88, hallZ=-9.6, galleryZ=11.64;

function paperWindow(m,x,z,y,w,h,panes) {
  m.box(x,z,w,.078,y,y+h,0x74442d);
  if(!m.near)return;
  m.box(x,z+.049,w-.135,.037,y+.1,y+h-.1,0xd9c6a2);
  for(let i=1;i<panes;i++)m.box(x+w*(i/panes-.5),z+.084,.046,.046,y+.081,y+h-.091,mahogany);
  for(let i=1;i<5;i++)m.box(x,z+.081,w-.1,.051,y+h*i*.2-.031,y+h*i*.2+.018,oak);
}
function lotusDoors(m,x,w,n,middle) {
  const y=plinth+.121,z=3.377,h=2.162;
  m.box(x,z-.102,w,.192,y,y+h,0x493826);
  for(let i=0;i<n;i++){
    const u=x-w/2+w*(i+.5)/n;
    panel(m,u,z+.016,w/n-.041,y,h,middle&&i>0&&i<n-1?fire:flowers);
    if(!m.near)continue;
    m.box(u-w/(2*n)+.028,z+.047,.056,.079,y+.017,y+h-.031,0x844233);
    if(i===Math.floor(n/2)){
      m.box(u-w/(2*n)+.084,z+.124,.139,.087,y+.828,y+1.019,0xbfa163);
      const p=j=>[u-w/(2*n)+.077+.067*cos(TAU*j/8),y+.855+.084*sin(TAU*j/8),z+.179];
      for(let j=0;j<8;j++)m.beam(p(j),p(j+1),.036,0x665340);
    }
  }
  m.box(x,z,w,.139,y-.118,y+.029,red);
  m.box(x,z,w,.178,y+h-.021,y+h+.124,plum);
}

// The eave corners carry a small figure seated on the dragon's back.
// Both the rider and the open jaw are reliefs in the same wooden bracket.
function dragonKnee(m,x,z,dir,y) {
  if(!m.near)return;
  m.frame(x,z,dir,()=>{
    const p=(a,b,c)=>[a,y+b,c];
    for(const s of both){
      m.beam(p(s*.106,.205,0),p(0,.061,1.136),.266,jade,5);
      m.beam(p(s*.161,.127,.19),p(s*.146,.29,1.17),.087,straw,6);
    }
    m.ring(0,1.171,.208,.287,y-.012,.163,.208,y+.457,0x387360,8);
    m.box(0,1.425,.338,.304,y+.035,y+.221,plum);
    m.box(0,1.425,.343,.317,y-.051,y+.073,0xb07e3b);
    m.box(0,1.426,.395,.342,y+.206,y+.32,0xb59251);
    for(const s of both){
      m.disc(s*.168,1.29,.076,y+.263,y+.36,ivory,6);
      m.disc(s*.172,1.347,.047,y+.269,y+.343,soot,6);
      m.beam(p(s*.133,.4,1.144),p(s*.219,.61,.962),.066,straw,5);
      m.beam(p(s*.135,.199,1.543),p(s*.11,.077,1.61),.057,ivory,5);
      m.beam(p(s*.061,.418,.706),p(s*.216,.387,.833),.117,0xb76644,6);
      m.beam(p(s*.216,.387,.833),p(s*.179,.172,.778),.097,0xc6b87e,6);
      m.beam(p(s*.082,.619,.679),p(s*.265,.96,.708),.096,0x9a4333,6);
      m.disc(s*.264,.698,.068,y+.927,y+1.035,0xe9c59b,5);
    }
    m.ring(0,.661,.168,.172,y+.348,.112,.114,y+.743,0x994e38,7);
    m.disc(0,.655,.137,y+.729,y+.924,0xe1c396,7);
    m.ring(0,.638,.147,.167,y+.859,.065,.071,y+.979,0x3c3530,7);
    m.box(0,.71,.682,.181,y+1.017,y+1.187,teal);
  });
}
function pogwang(m) {
  const xs=[-5.298,-1.972,1.972,5.298],zs=[-3.255,0,3.255];
  m.frame(0,hallZ,0,()=>{
    baseStones(m,0,.37,15.26,10.822,court-.065,plinth);
    steps(m,0,5.781,3.052,.319,7,court,plinth);
    m.box(0,0,10.548,6.448,plinth,7.847,0xe0d1b8);
    m.rect(0,0,10.804,6.758,10.667);
    for(let i=1;i<xs.length;i++)lotusDoors(m,(xs[i]+xs[i-1])/2,xs[i]-xs[i-1]-.196,i===2?4:3,i===2);
    for(const x of xs)for(const z of zs){
      if(z===0&&Math.abs(x)<4)continue;
      column(m,x,z,plinth,7.592,.213,.13,plum);
      if(z>3)panel(m,x,3.507,.273,plinth+.238,2.127,strokes);
    }
    for(const s of both){
      m.frame(5.27*s,0,-s*PI/2,()=>{
        for(const x of [-1.643,1.643]){
          m.box(x,0,2.97,.18,plinth+.018,plinth+.887,0x904331);
          if(m.near){
            paperWindow(m,x,.055,plinth+1.096,2.25,1.169,9);
            m.box(x,.043,2.91,.183,plinth+.799,plinth+.91,0x674336);
          }
        }
      });
      slab(m,s*3.907,4.195,4.93,1.501,plinth-.07,plinth+.098,0x875743,0);
      floorboards(m,s*3.907,4.195,4.884,1.475,plinth+.108);
      rail(m,s*3.948,4.912,4.782,plinth+.082,0,.716,0x914636);
      slab(m,s*5.985,1.743,.829,3.43,plinth-.057,plinth+.095,0x875841,0);
      rail(m,s*6.356,2.522,4.714,plinth+.082,PI/2,.716,0x914636);
      rail(m,s*5.954,.121,.857,plinth+.082,0,.685,0x914636);
      dragonKnee(m,s*5.29,3.25,-s*PI/4,7.984);
    }
    if(m.near){
      for(const p of both)m.box(6.097*p,0,.315,9.931,plinth-.37,plinth-.229,0x9f9182);
      m.frame(0,-3.26,PI,()=>{
        for(const x of [-3.697,0,3.697])paperWindow(m,x,0,plinth+.846,2.62,1.274,10);
      });
    }
    eave(m,xs,zs,7.47,4,.96);
    m.box(0,0,11.28,7.18,7.98,9.68,mahogany);
    m.box(0,0,12.44,8.465,9.026,9.58,0x704132);
    tablet(m,0,4.557,7.334,2.095,.916,hallSign,.153);
    roof(m,15.21,11.16,9.577,2.697,.623);
  });
}

// A hollow wooden fish with a looped tail and the lower sounding slit.
// Narrow suspension ropes keep the outline legible from the planks below.
function woodenFish(m,x,z,y) {
  if(!m.near)return;
  m.frame(x,z,-PI/2,()=>{
    const rings=[[-1.032,.057,.056],[-.644,.028,.167],[-.179,0,.229],[.329,.024,.236],[.723,.078,.196],[.927,.096,.139]];
    const p=([u,b,r],i)=>[u,y+b+r*cos(i*PI/5),r*.78*sin(i*PI/5)];
    for(let j=1;j<rings.length;j++)for(let i=0;i<10;i++){
      if((i===4||i===5)&&j<5)continue;
      const a=rings[j-1],b=rings[j];
      m.face(p(a,i),p(a,i+1),p(b,i+1),p(b,i),i<2||i>7?0x8f632f:0x4c644d);
    }
    for(const s of both){
      m.beam([-.763,y+.039,0],[-1.15,y+s*.272,0],.146,0xa4492e,5);
      m.beam([-1.15,y+s*.27,0],[-1.31,y+s*.127,.044],.101,straw,5);
      m.box(.947,s*.035,.195,.098,y+.107,y+.182,0xbb7035);
      m.disc(.621,s*.151,.066,y+.081,y+.151,0xe7cb7b,7);
      m.disc(.635,s*.168,.036,y+.099,y+.159,soot,6);
      m.beam([.566*s,y+.148,0],[.566*s,y+1.002,0],.038,0x4d3624);
      for(let i=0;i<5;i++)m.beam([-.534+.169*i,y-.038,.134*s],[-.429+i*.169,y+.094,.135*s],.043,straw);
    }
    m.box(0,0,1.89,.058,y+.955,y+1.12,mahogany);
  });
}
function southGallery(m) {
  const x=[-6.62,-4.291,-1.782,1.782,4.291,6.62],z=[-3.576,-1.218,1.218,3.576];
  m.frame(0,galleryZ,0,()=>{
    slab(m,0,0,14.128,8,3.164,court,0x814434,0,true);
    floorboards(m,0,0,14.068,7.906,court,0x986546);
    for(const a of x){
      if(m.near)m.box(a,0,.321,7.94,2.97,3.22,mahogany);
      for(const b of z){
        column(m,a,b,.08,3.19,.211,.268,0x754438);
        if(Math.abs(b)>2||Math.abs(a)>6)column(m,a,b,court,6.073,.175,.103,0x8c4332);
      }
    }
    for(const q of z)m.box(0,q,14.32,.355,2.921,3.219,mahogany);
    rail(m,0,3.813,13.836,court,0,.734,0x7c3c33);
    rail(m,0,-3.828,4.214,court,0,.739,0x7c3c33);
    for(const s of both){
      rail(m,s*6.902,0,7.699,court,PI/2,.742,0x7c3c33);
      rail(m,s*5.58,-3.83,2.671,court,0,.742,0x7c3c33);
      if(m.near)m.box(s*.19,s*3.841,13.798,.095,court-.196,court+.021,red);
    }
    for(const a of x){
      m.frame(a,0,PI/2,()=>lintel(m,7.491,5.967,.341,.269));
      if(m.near)m.beam([a,6.219,0],[a,8.274,0],.186,plum);
    }
    m.box(0,0,13.51,.344,8.184,8.421,jade);
    eave(m,x,z,5.942,1,.895);
    roof(m,16.895,10.631,7.043,1.986,.443);
    woodenFish(m,5.204,-.66,5.954);
  });
}
function annex(m) {
  const x=12.63,z=-7.87,b=3.67;
  m.frame(x,z,PI/2,()=>{
    baseStones(m,0,0,15.84,7.691,court-.041,b);
    m.box(0,0,14.313,6.308,b,b+2.31,0xf3ead6);
    m.rect(0,0,14.499,6.419,b+3.66);
    for(const side of [0,PI])m.frame(0,0,side,()=>{
      for(let i=0;i<6;i++){
        const u=(i-2.5)*2.386;
        m.box(u-1.171,3.18,.132,.176,b,b+2.266,mahogany);
        if(i%3!==0||side===PI)paperWindow(m,u,3.18,b+.846,1.873,1.116,8);
        else{
          m.box(u,3.164,1.857,.118,b+.026,b+2.053,oak);
          for(const a of both)paperWindow(m,u+a*.446,3.211,b+.557,.782,1.362,4);
        }
      }
      m.box(0,3.22,14.452,.219,b+2.206,b+2.389,mahogany);
      m.frame(7.139,0,-PI/2,()=>{
        m.box(0,0,1.391,.187,b,b+2.124,oak);
        for(const u of [-2.072,2.072])paperWindow(m,u,.03,b+.853,1.359,.993,6);
      });
    });
    roof(m,16.166,8.071,b+2.51,1.53,.31,{small:true});
  });
  steps(m,x,.05,2.11,.482,1,court,b);
  if(!m.near)return;
  for(let i=0;i<4;i++){
    const a=15.908+.422*(i%2),q=1.568+.64*Math.floor(i/2),k=court+.479;
    m.ring(a,q,.161,.161,court,.231,.231,k,0x693f2c,8);
    m.ring(a,q,.231,.231,k,.143,.143,k+.143,0x693f2c,8,null);
    m.disc(a,q,.19,k+.124,k+.184,0x443326,8);
  }
  m.rect(16.102,1.898,.852,1.14,court+.715);
}
function stupa(m,x,z,b,r) {
  m.frame(x,z,0,()=>{
    m.box(0,0,r*1.206,r*1.206,b,b+.149,stone);
    m.rect(0,0,r*1.24,r*1.24,b+2.41*r);
    for(const [y,h,a,u,c] of [
      [.14,.29,.534,.464,darkStone],[.29,.44,.407,.274,stone],
      [.44,.54,.432,.4,stone],[.54,1.19,.314,.299,0xb8ae99],
      [1.19,1.26,.409,.515,darkStone],[1.26,1.354,.618,.643,stone],
      [1.354,1.618,.605,.172,0xafa690],[1.618,1.731,.241,.188,stone],
      [1.731,1.918,.108,.149,stone],[1.909,2.075,.132,.058,0xcbbfa7]
    ])m.ring(0,0,a*r,a*r,b+r*y,u*r,u*r,b+r*h,c,8);
    if(m.near)for(let i=0;i<8;i++){
      const x=.579*r*cos(TAU*i/8),z=.579*r*sin(TAU*i/8);
      m.beam([x,b+1.362*r,z],[x*.282,b+1.632*r,z*.282],.058,stone);
    }
  });
}
function garden(m) {
  const x=11.88,z=4.531;
  m.box(x,z,6.761,4.594,court-.044,court+.094,0x93704c);
  for(let j=0;j<6;j++){
    const u=x-2.71+j*1.091;
    m.box(u,z,.835,4.278,court+.052,court+.177,j%2?0x6e8c4a:0x678747);
    if(m.near)for(let i=0;i<9;i++){
      const v=z-1.91+i*.477;
      pineTuft(m,u,v,court+.14,.41,.263,.263,i%2?0x9ca957:0x788e43,i+j);
    }
  }
  m.rect(x,z,6.58,4.387,court+.567);
}

export function paksimwon(m) {
  slab(m,0,20.14,31.6,25,-.853,.08,0xc4a77e);
  // Climb between the east and west paths. Both meet the gallery's
  // upper floor behind the railing, leaving the ground-level path clear.
  baseStones(m,0,-7.31,34.2,19.36,-1.14,court);
  steps(m,0,2.37,4.32,.31,17,.08,court);
  for(const s of both){
    baseStones(m,s*9.63,5.005,14.94,5.27,-.262,court);
    edge(m,s*2.293,5.022,5.33,.208,court-.059,court+.612,stone,true);
    rail(m,s*12.08,7.509,9.932,court,0,.716,0x7b4832);
    pine(m,14.362*s,18.21,.061,9.517,13+s);
    pine(m,12.687*s,26.22,.051,7.57,28+s);
    if(s<0)pine(m,-14.319,-11.49,court,9.861,19+s);
    for(let i=0;i<4;i++)shrub(m,s*(9.44+1.372*i),13.96,.078,.878+(.155*(i%3)),21+i);
  }
  // The wooded slope behind the ridge is also visible from the lower
  // gate. The narrow paths at the two sides of the hall stay open.
  for(let j=0;j<7;j++)pine(m,(j-3)*4.91,-20.24-1.69*rnd(41+j),2.184,8.7+2.808*rnd(j+8),j+7);
  for(const s of both){
    pine(m,s*20.319,-9.441,.601,10.81,s*36);
    pine(m,s*19.626,.959,-.156,9.42,s*22);
    pine(m,s*17.912,10.672,-.166,11.175,s*12);
  }
  pogwang(m);
  southGallery(m);
  annex(m);
  garden(m);
  stupa(m,-11.988,-.317,court,1.088);
  stupa(m,-9.728,-1.193,court,.861);
  m.box(-10.521,3.041,1.76,1.091,court,court+.244,stone);
  m.box(-10.521,3.041,1.032,.416,court+.236,court+2.095,0x888376);
  m.box(-10.521,3.041,1.299,.694,court+2.077,court+2.304,stone);
  m.rect(-10.521,3.041,1.643,1.09,court+2.353);
  if(m.near)for(let i=-3;i<=3;i++){
    m.box(-10.521+i*.116,3.266,.035,.046,court+.571+.178*rnd(i),court+1.837,0x6d695d);
  }
}

// The island in Yongbyon retains the mapped bend along the western bank.
// Its crossing is the straight, red-railed concrete bridge in modern views.
// The older arched bridge mentioned in historical descriptions is absent.
const bank=.68, stage=.866, deck=2.08, pool=.078;
const shore=[[-30.18,20.73],[-17.76,29.24],[4.79,31.78],[9.62,31.22],[48.18,32.84],
  [43.97,-20.62],[3.72,-20.08],[-33.42,-16.67],[-34.93,5.32]];

function pond(m) {
  // The terrain pad suppresses the coarse water mask around the narrow
  // crossing. Close the gap with the outline of the western pond alone.
  const pt=([x,z],y)=>[x,y,z];
  for(let i=0;i<shore.length;i++){
    const sill=.196;
    const a=shore[i],b=shore[(i+1)%shore.length],v=pt(a,pool),u=pt(b,pool);
    const inset=([x,y,z],k)=>[x*(1-k),y,z*(1-k)];
    const edgeA=inset(v,.087),edgeB=inset(u,.087),inA=inset(v,.237),inB=inset(u,.237);
    m.face(v,u,edgeB,edgeA,0x354c42);
    m.face(edgeA,edgeB,inB,inA,0x3c564a);
    m.tri(inA,inB,[0,pool,0],0x446153);
    // A narrow sill follows the bends in the masonry on the far shore.
    const n=Math.ceil(Math.hypot(u[0]-v[0],u[2]-v[2])/3.87);
    for(let j=0;j<n;j++){
      const r=mix(a,b,j/n),s=mix(a,b,(j+1)/n);
      m.face(pt(r,-.087),pt(s,-.087),pt(s,sill),pt(r,sill),0xddd3c0,ink,rubble);
      const q=inset(pt(r,sill),-.039),p=inset(pt(s,sill),-.039);
      m.face(pt(r,sill),pt(s,sill),p,q,stone);
      m.face(p,q,raise(q,-.881),raise(p,-.881),0x94846e);
    }
  }
  if(!m.near)return;
  for(let j=0;j<221;j++){
    const x=-27+64*rnd(j+329),z=-15+40*rnd(j*32);
    if((x>-12&&x<15.48&&z<12)||(x<10&&x>3.58&&z>10))continue;
    const l=.39+1.32*rnd(j+13),d=.031+.038*rnd(j);
    m.face([x-l,pool+.027,z],[x-.21,pool+.027,z+d],[x+l,pool+.027,z-.031],
      [x+l*.29,pool+.027,z-.076],j%5?0x577164:0x99aca0);
  }
  for(const [a,b] of [[-14,12],[-7,14],[16,-2],[17.5,10],[20,11.7],[-23,20],[-28,-9],[14,28.5]]){
    for(let j=0;j<16;j++){
      const x=a+4*(rnd(j+a)-.5),z=b+2.637*(rnd(j+b)-.5);
      const r=.111+.18*rnd(11*j);
      const p=k=>[x+r*cos(TAU*k/7),pool+.024,z+r*.79*sin(TAU*k/7)];
      for(let k=1;k<7;k++)m.tri([x,pool+.018,z],p(k),p(k+1),j%2?0x769455:0x678145);
      if(j%4)continue;
      for(let k=0;k<5;k++){
        const t=TAU*k/5;
        m.tri([x,pool+.048,z],[x+.197*cos(t),pool+.174,z+.197*sin(t)],
          [x+.138*cos(t+.86),pool+.087,z+.138*sin(t+.86)],k%2?0xe4a5a9:0xedcdbe);
      }
    }
  }
}
function bridge(m) {
  const width=3.344,length=21.366;
  m.frame(6.398,21.309,-.046,()=>{
    slab(m,0,0,width,length,.361,bank+.047,0xdbd7ce);
    for(const s of both){
      const x=s*1.517,scarlet=0xab3427;
      m.box(s*1.636,0,.091,length,.299,bank-.047,0xc9cbce);
      m.box(x,0,.091,length,bank+.786,bank+.878,scarlet);
      m.rect(x,0,.1,length,bank+.906);
      for(let j=0;j<13;j++){
        const z=(length-.124)*(j/12-.5);
        m.disc(x,z,.054,bank,bank+.803,scarlet,m.near?7:4);
        if(m.near)m.disc(x,z,.086,bank-.019,bank+.111,0x873227,7);
      }
      for(const i of [-1,1]){
        m.box(x*.691,i*6.168,.379,.573,-.19,.454,0x89857a);
        m.box(x*.691,i*6.168,.693,.892,.163,.372,0x99958b);
      }
    }
  });
}
function island(m) {
  baseStones(m,2.112,-.29,23.892,22.216,-.307,bank,0x898954);
  // Keep the dirt walk under the stair, flower beds and willow canopy.
  if(m.near){
    const p=(x,z)=>[x,bank+.022,z];
    m.face(p(-5.41,6.14),p(4.231,6.31),p(4.28,4.071),p(-4.921,4.146),0xbaaa8b);
    m.face(p(4.231,6.31),p(7.577,6.001),p(7.757,-1.72),p(4.28,-1.93),0xbba986);
    m.face(p(3.981,10.807),p(7.61,10.807),p(7.577,6.001),p(4.231,6.31),0xc3b697);
    m.face(p(-5.41,6.14),p(-4.216,4.135),p(-4.239,-5.741),p(-5.726,-6.108),0xb2a082);
  }
  // The bank and the bridge deck sit above the water. The shallow stone
  // steps beside the bridge permit a return from the waterline on both sides.
  steps(m,3.182,10.818,1.345,.339,4,.029,bank);
  steps(m,9.041,10.818,1.305,.339,4,.029,bank);
  for(let i=0;i<4;i++){
    const x=-5.479+i*2.31;
    if(i%2===0)shrub(m,x,7.455,bank,1.15,6+i);
    shrub(m,x,-7.687,bank,1.262,21+i);
  }
  for(const [x,z,h,r,k] of [[-7.59,6.91,10.836,3.71,3],[10.812,4.393,11.43,3.89,9],
    [-7.23,-6.88,11.83,3.657,19],[10.367,-8.111,9.964,3.63,29]])willow(m,x,z,bank,h,r,k);
  for(const [x,z] of [[-8.452,-1.312],[8.791,8.371],[11.613,-.425],[6.843,-5.924]])
    shrub(m,x,z,bank,1.092,Math.round(x));
  if(!m.near)return;
  for(let i=0;i<138;i++){
    const x=-9+22*rnd(i+4),z=-10.3+20.3*rnd(171+i*13);
    if((x>-5.94&&x<7.607&&z>-5.749)||(x>4.13&&x<8.192&&z>2.162))continue;
    const q=[x,bank+.023,z],h=.08+.12*rnd(i+24);
    m.tri([x-.204,q[1],z],[x-.077,q[1]+h,z+.071],[x+.046,q[1],z],0x70804a);
    m.tri(q,[x+.111,q[1]+h*.83,z+.119],[x+.27,q[1],z-.291],0x7a8649);
  }
}
function bridgeLanding(m) {
  slab(m,6.006,35.268,22.08,7.488,-.23,bank,0xcbbda1);
  for(const s of both){
    const x=6.604+8.341*s;
    m.box(x,35.741,2.217,5.47,bank-.038,bank+.077,0x838755);
    for(let i=0;i<4;i++)shrub(m,x,33.84+i*1.198,bank+.018,.796,i+13);
    willow(m,6.32+s*12.437,34.047,-.023,10.103,3.814,s*34);
  }
  // Small footpath beyond the bridge, with a pair of sitting stones.
  m.frame(6.711,39.012,0,()=>steps(m,0,0,4.56,.531,4,.013,bank));
  for(const s of both){
    const x=7+5.286*s;
    m.box(x,36.809,.543,2.739,bank,bank+.216,darkStone);
    m.box(x,36.809,.684,2.892,bank+.199,bank+.413,stone);
    m.rect(x,36.809,.681,2.89,bank+.54);
  }
}
// Shallow arched lintels open onto the raised rear bay, painted on
// both faces. The two transverse bands meet the flower at the crown.
function bowedBeam(m,x,z,len,y,lift,angle) {
  m.frame(x,z,angle,()=>{
    const n=m.near?14:6,th=.244;
    const point=(i,h,a)=>[(i/n-.5)*len,y+h+lift*sin(PI*i/n),a];
    for(let i=0;i<n;i++){
      const a=point(i,0,.126),b=point(i+1,0,.126),d=point(i,0,-.126),c=point(i+1,0,-.126);
      m.face(a,b,c,d,red);
      m.face(raise(a,th),raise(d,th),raise(c,th),raise(b,th),mahogany);
      for(const side of both){
        const u=side>0?a:d,v=side>0?b:c;
        m.face(u,v,raise(v,th),raise(u,th),red);
        if(!m.near)continue;
        const t=side*.155;
        const at=(k,h)=>point(k,h,t);
        m.face(at(i,.033),at(i+1,.033),at(i+1,.226),at(i,.226),0x252f29);
        const l=(i<3||i>=n-3);
        const accent=(k,h)=>point(k,h,side*.18);
        m.face(accent(i,.056),accent(i+1,.056),accent(i+1,.191),accent(i,.191),
          l?i%2?straw:jade:0x7f9a86);
        if(i%3===0&&i!==0){
          const r=point(i,.037,side*.21);
          panel(m,r[0],r[2],.172,r[1],.173,bloom);
        }
      }
    }
  });
}
function tPavilion(m) {
  // Perimeter of the 3 by 2 bay body and the extra single bay. Exactly
  // twelve round posts, with no post through the middle of the open floor.
  const xs=[-3.513,-1.196,1.196,3.513],front=3.096,back=-1.716,tail=-4.024;
  const posts=[...xs.map(x=>[x,front]),...xs.map(x=>[x,back]),[-3.513,.69],[3.513,.69],
    [-1.196,tail],[1.196,tail]];
  const u=3.767,v=1.416;
  baseStones(m,0,-.42,8.671,8.979,bank-.014,stage);
  slab(m,0,.69,2*u,5.302,deck-.23,deck,0x643625,0);
  slab(m,0,-3.118,2*v,2.314,deck-.224,deck+.154,0x7a462e,0);
  floorboards(m,0,.69,2*u,5.302,deck,0xa38162);
  floorboards(m,0,-3.118,2*v,2.314,deck+.154,0xad8664);
  m.frame(0,-.515,-PI/2,()=>{
    steps(m,0,u,1.782,.284,7,bank,deck,0x9a7351);
    for(const s of both){
      const x=s*.931;
      m.beam([x,deck+.075,u],[x,bank+.116,u+.284*7],.121,mahogany);
      m.rect(x,u+.939,.153,2.223,deck+.56);
    }
  });
  for(const [x,z] of posts){
    const y=z===tail?deck+.154:deck;
    column(m,x,z,stage,y-.19,.192,.145,0x84402e);
    column(m,x,z,y,4.369,.159,0,0x84402e);
  }
  rail(m,0,3.204,u*2-.169,deck,0,.613);
  rail(m,-3.609,.697,5.112,deck,PI/2,.613);
  rail(m,3.619,1.811,2.778,deck,PI/2,.613);
  rail(m,3.619,-1.651,.432,deck,PI/2,.613);
  for(const s of both){
    rail(m,s*2.49,-1.84,2.28,deck,0,.613);
    rail(m,s*1.26,-3.011,2.272,deck+.154,PI/2,.613);
  }
  rail(m,0,-4.115,2.616,deck+.154,0,.613);
  const archBeam=(x,z,w,a,y)=>{
    m.frame(x,z,a,()=>{
      lintel(m,w,y,.287,.246);
      m.box(0,0,w,.199,y+.289,y+.381,teal);
      if(!m.near)return;
      for(const s of both){
        const p=[s*(w/2-.12),y-.173,0],q=[s*(w/2-.651),y+.094,0];
        m.beam(p,q,.178,red,6);
        m.beam(raise(p,.15),raise(q,.113),.157,jade,6);
      }
    });
  };
  for(const x of xs)archBeam(x,.69,5.158,PI/2,4.163);
  for(const s of both)archBeam(2.433*s,back,2.473,0,4.147);
  archBeam(0,front,7.372,0,4.147);
  bowedBeam(m,0,back,2.396,4.094,.38,0);
  archBeam(0,tail,2.714,0,4.163);
  for(const s of both)bowedBeam(m,s*1.196,-2.875,2.348,4.116,.34,PI/2);
  for(const [x,z] of posts)m.frame(x,z,z===front?0:z<0?PI:x<0?PI/2:-PI/2,()=>{
    bracket(m,0,4.493,1,1,.879);
  });
  m.frame(0,.69,0,()=>roof(m,9.895,7.213,4.995,1.981,.518));
  m.frame(0,.69,PI/2,()=>roof(m,11.992,4.62,4.981,1.837,.397,{half:true}));
  if(!m.near)return;
  // Stepped king-post trusses and the painted square over the middle bay.
  for(const s of both){
    m.frame(s*1.192,.69,PI/2,()=>{
      lintel(m,4.316,4.729,.323,.268);
      m.box(0,0,.253,.266,4.998,6.499,mahogany);
      for(const d of both)m.beam([d*1.684,4.877,0],[0,6.061,0],.167,plum,6);
    });
    m.frame(0,.69+s*.914,0,()=>lintel(m,2.594,4.683,.312,.237));
  }
  m.box(0,.69,7.653,.249,6.519,6.734,plum);
  m.box(0,.69,2.336,1.901,4.946,5.062,0x402724);
  const p=(x,z)=>[x,4.923,.69+z];
  m.face(p(-1.108,.805),p(1.108,.805),p(1.108,-.805),p(-1.108,-.805),white,ink,clouds);
  for(const s of both){
    for(let i=0;i<8;i++){
      const u=s*(.152+.387*i);
      m.beam([u,4.741,3.176],[u,6.413,.691],.115,i%2?celadon:0x345250,6);
      if(i>=4)m.beam([u,4.741,-1.811],[u,6.409,.691],.118,teal,6);
    }
  }
}

export function ryuksung(m) {
  pond(m);
  island(m);
  // The rear and west edges of the park fade out into the street.
  for(const [x,z,h,r,k] of [[-27.77,-19.436,8.1,2.89,46],[1.63,-23.19,9.78,4.19,72],
    [17.19,-22.606,8.12,3.23,22],[42.61,-23.881,8.66,3.73,64],[-37.11,.12,8.86,3.22,28]])
    willow(m,x,z,-.092,h,r,k);
  for(let i=0;i<8;i++)pine(m,-24.341+i*8.184,-25.443-.822*rnd(i+817),-.046,7.64+2.82*rnd(i+481),28+i);
  bridge(m);
  bridgeLanding(m);
  tPavilion(m);
}
