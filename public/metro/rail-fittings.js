import { restCanvas } from '../lib/canvas-rest.js';
import { NECK, SEAT } from './rail-layout.js';

// The furniture of a mainline waiting hall, drawn from the places in rail-layout.js. Everything solid joins the two batches of the hall
// (metro-hall.js), all printed boards share one sheet. No operator, chain or product marks. Shapes and colours are generic estimates.
const steel=0xa6b1b9,dark=0x253647,ink=0x1d262d,white=0xeceeea,cream=0xe6e0d2,oak=0x9b6f48,panel=0xd5d8d6;
const paper='#f4f5f1',navy='#1d3048',yellow='#ffcb38';

// One canvas for every board in the hall: one draw and one upload instead of one per sign.
export function signSheet(T,parent) {
  const faces=[], prints=new Map();
  // key: boards that look the same are painted once.
  function add(key,w,h,x,y,z,angle,paint,flat=false) {
    if(!prints.has(key)) prints.set(key,{w,h,paint});
    faces.push({key,w,h,x,y,z,angle,flat});
  }
  function build() {
    if(!faces.length) return;
    const list=[...prints.values()].sort((a,b)=>b.h*(b.h>.9?.6:1)-a.h*(a.h>.9?.6:1)), W=prints.size<20?1024:2048;
    let density=176,H=0;
    for(;density>40;density*=.94) {
      let x=0,y=0,row=0;
      for(const p of list) {
        // Pictures are looked at from further away than lettering.
        const k=density*(p.h>.9?.6:1), w=Math.ceil(p.w*k)+4,h=Math.ceil(p.h*k)+4;
        if(x+w>W) { x=0; y+=row; row=0; }
        Object.assign(p,{px:x+2,py:y+2,pw:w-4,ph:h-4});
        x+=w; row=Math.max(row,h);
      }
      H=y+row;
      if(H<=512 && list.every(p=>p.pw<W)) break;
    }
    const canvas=document.createElement('canvas');
    canvas.width=W; canvas.height=512;
    const c=canvas.getContext('2d');
    for(const p of list) {
      c.save();
      c.translate(p.px,p.py);
      c.beginPath(); c.rect(-1,-1,p.pw+2,p.ph+2); c.clip();
      p.paint(brush(c,p.pw,p.ph));
      c.restore();
    }
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;
    const P=[],N=[],U=[],I=[],m=new T.Matrix4(),e=new T.Euler(),v=new T.Vector3();
    for(const f of faces) {
      const p=prints.get(f.key), at=P.length/3;
      m.makeRotationFromEuler(e.set(f.flat?-Math.PI/2:0,f.angle,0,'YXZ'));
      m.setPosition(f.x,f.y,f.z);
      const n=v.set(0,0,1).applyEuler(e), nx=n.x,ny=n.y,nz=n.z;
      for(const [a,b] of [[-.5,.5],[.5,.5],[-.5,-.5],[.5,-.5]]) {
        v.set(a*f.w,b*f.h,0).applyMatrix4(m);
        P.push(v.x,v.y,v.z); N.push(nx,ny,nz);
        U.push((p.px+(a+.5)*p.pw)/W,1-(p.py+(.5-b)*p.ph)/canvas.height);
      }
      I.push(at,at+2,at+1,at+2,at+3,at+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(U,2));
    g.setIndex(I);
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map:texture,toneMapped:false}));
    mesh.name='rail-signs';
    parent.add(mesh);
    restCanvas(texture);
    return mesh;
  }
  return {add,build,faces};
}

// Drawing in fractions of a board: x and y from 0 to 1, sizes in board heights.
function brush(c,W,H) {
  c.textBaseline='middle';
  const b={W,H,c,ratio:W/H,
    fill(x,y,w,h,colour) { c.fillStyle=colour; c.fillRect(W*x,H*y,W*w,H*h); },
    text(value,x,y,size,colour,width=1,weight=700,align='center') {
      const font=' "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
      let px=H*size;
      c.font=weight+' '+Math.floor(px)+'px'+font;
      const wide=c.measureText(value).width;
      if(wide>W*width) c.font=weight+' '+Math.floor(px*W*width/wide)+'px'+font;
      c.textAlign=align; c.fillStyle=colour;
      c.fillText(value,W*x,H*y);
    },
    // A pictogram in a square of the given height around x, y.
    icon(kind,x,y,size,colour,back) {
      c.save();
      c.translate(W*x,H*y); c.scale(H*size,H*size);
      c.fillStyle=c.strokeStyle=colour; c.lineWidth=.09; c.lineCap=c.lineJoin='round';
      (icons[kind] || icons.info)(c,back);
      c.restore();
    }};
  return b;
}
const rect=(c,...a)=>c.fillRect(...a), dot=(c,x,y,r)=>{ c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill(); };
const path=(c,...p)=>{ c.beginPath(); for(let i=0;i<p.length;i+=2) c[i?'lineTo':'moveTo'](p[i],p[i+1]); };
const icons={
  man(c) { dot(c,0,-.36,.1); rect(c,-.15,-.23,.3,.36); rect(c,-.15,.1,.12,.36); rect(c,.03,.1,.12,.36); rect(c,-.24,-.23,.07,.32); rect(c,.17,-.23,.07,.32); },
  woman(c) { dot(c,0,-.36,.1); path(c,-.09,-.23,.09,-.23,.25,.18,-.25,.18); c.fill(); rect(c,-.12,.18,.09,.28); rect(c,.03,.18,.09,.28); },
  toilets(c) { c.save(); c.translate(-.24,0); icons.man(c); c.translate(.5,0); icons.woman(c); c.restore(); rect(c,-.015,-.46,.03,.92); },
  tickets(c,back) { rect(c,-.45,-.26,.9,.52); c.fillStyle=back; dot(c,-.45,0,.09); dot(c,.45,0,.09); for(let i=-2;i<3;i++) rect(c,.12,i*.1-.025,.04,.05); rect(c,-.3,-.09,.3,.05); rect(c,-.3,.05,.22,.05); },
  machines(c,back) { rect(c,-.28,-.46,.56,.92); c.fillStyle=back; rect(c,-.19,-.36,.38,.28); rect(c,-.19,.04,.18,.08); rect(c,-.12,.24,.24,.07); },
  support(c,back) { icons.info(c,back); },
  desk(c,back) { icons.info(c,back); },
  info(c,back) { dot(c,0,0,.45); c.fillStyle=back; dot(c,0,-.22,.07); rect(c,-.06,-.09,.12,.36); },
  store(c) { rect(c,-.34,-.14,.68,.56); c.beginPath(); c.arc(0,-.15,.18,Math.PI,0); c.stroke(); },
  cafe(c) { path(c,-.32,-.12,.2,-.12,.14,.36,-.26,.36); c.fill(); c.beginPath(); c.arc(.2,.06,.13,-1.4,1.4); c.stroke(); for(const x of [-.16,.04]) { path(c,x,-.24,x+.05,-.32,x,-.42); c.stroke(); } },
  bakery(c,back) { c.beginPath(); c.ellipse(0,.06,.44,.25,0,0,7); c.fill(); c.strokeStyle=back; for(const x of [-.2,0,.2]) { path(c,x-.05,.14,x+.05,-.08); c.stroke(); } },
  gifts(c,back) { rect(c,-.36,-.1,.72,.5); rect(c,-.42,-.24,.84,.14); c.fillStyle=back; rect(c,-.04,-.24,.08,.64); c.beginPath(); c.arc(-.12,-.32,.09,0,7); c.stroke(); c.beginPath(); c.arc(.12,-.32,.09,0,7); c.stroke(); },
  food(c) { c.beginPath(); c.arc(0,.02,.4,0,Math.PI); c.fill(); rect(c,-.16,.38,.32,.06); path(c,.05,-.06,.34,-.42); c.stroke(); path(c,-.08,-.06,.2,-.44); c.stroke(); },
  pharmacy(c) { rect(c,-.13,-.42,.26,.84); rect(c,-.42,-.13,.84,.26); },
  lockers(c,back) { rect(c,-.36,-.42,.72,.84); c.fillStyle=back; rect(c,-.02,-.42,.04,.84); rect(c,-.36,-.02,.72,.04); for(const x of [-.12,.24]) for(const y of [-.24,.16]) dot(c,x,y,.05); },
  vending(c,back) { icons.machines(c,back); },
  exit(c) { dot(c,-.02,-.36,.09); path(c,-.02,-.22,.0,.06,.2,.2,.18,.42); c.stroke(); path(c,0,.06,-.2,.28,-.36,.26); c.stroke(); path(c,-.26,-.02,-.02,-.2,.22,-.02); c.stroke(); },
  train(c,back) { rect(c,-.32,-.42,.64,.72); c.fillStyle=back; rect(c,-.22,-.3,.44,.27); dot(c,-.17,.15,.06); dot(c,.17,.15,.06); c.strokeStyle=c.fillStyle; },
  up(c) { path(c,0,.36,0,-.34); c.stroke(); path(c,-.26,-.08,0,-.36,.26,-.08); c.stroke(); },
  left(c) { c.rotate(-Math.PI/2); icons.up(c); },
  right(c) { c.rotate(Math.PI/2); icons.up(c); },
  heart(c,back) { c.beginPath(); c.moveTo(0,.36); c.bezierCurveTo(-.6,-.05,-.3,-.5,0,-.2); c.bezierCurveTo(.3,-.5,.6,-.05,0,.36); c.fill(); c.fillStyle=back; path(c,.06,-.18,-.12,.08,.0,.08,-.05,.26,.13,.0,.01,.0); c.fill(); }
};
const titles={tickets:['승차권 사는 곳','Tickets'],machines:['승차권 자동발매기','Ticket Machines'],support:['고객지원실','Customer Service'],store:['편의점','Convenience Store'],
  cafe:['커피','Coffee'],toilets:['화장실','Toilets'],lockers:['물품보관함','Lockers'],vending:['자동판매기','Vending Machines'],bakery:['빵집','Bakery'],
  gifts:['지역 특산품','Local Specialties'],food:['식당','Food'],pharmacy:['약국','Pharmacy']};
const looks={tickets:'#1f4f86',machines:'#1f4f86',support:'#33475a',store:'#2f6b57',cafe:'#4b3527',toilets:'#3a4a58',lockers:'#4a5563',vending:'#33475a',
  bakery:'#7a4a26',gifts:'#7a3a3a',food:'#8a3d22',pharmacy:'#1f7a4a'};
const hex=s=>Number.parseInt(s.slice(1),16);

const header=(kind,[ko,en])=>b=>{
  const back=looks[kind], at=.5*1/b.ratio+.02;
  b.fill(0,0,1,1,back); b.fill(0,.93,1,.07,'#ffffff44');
  const wide=b.ratio>5.2;
  b.icon(kind,wide?at+.02:at,.47,.62,'#ffffff',back);
  b.text(ko,at*2+.02,.37,.4,'#ffffff',.96-at*2,800,'left');
  b.text(en,at*2+.02,.74,.22,'#dfe6ea',.94-at*2,600,'left');
};
// Posters are made-up scenes and public notices, not advertisements.
const posters=[
  b=>{ // A coast with a train
    const {c,W,H}=b; const g=c.createLinearGradient?.(0,0,0,H); if(g) { g.addColorStop(0,'#7fb9dc'); g.addColorStop(1,'#f3dfbf'); }
    c.fillStyle=g || '#9cc7dd'; c.fillRect(0,0,W,H); b.fill(0,.52,1,.3,'#2f7fa3'); b.fill(0,.78,1,.22,'#dcc89c');
    c.fillStyle='#41684a'; path(c,W*.45,H*.56,W*.7,H*.34,W,H*.4,W,H*.62); c.fill();
    b.fill(.08,.665,.7,.075,'#f6f7f5'); b.fill(.08,.71,.7,.014,'#1f4f86'); for(let i=0;i<9;i++) b.fill(.12+i*.07,.68,.045,.022,'#26333d');
    b.text('바다로 가는 기차','.5',.13,.075,'#17344a',.86,800); b.text('Rail to the sea',.5,.21,.04,'#17344a',.8,600); },
  b=>{ // Mountains in autumn
    const {c,W,H}=b; b.fill(0,0,1,1,'#f1ead9'); for(const [y,k,q] of [[.42,.05,'#c9b48a'],[.54,.07,'#c0703a'],[.68,.06,'#8d3b2b']]) { c.fillStyle=q; c.beginPath(); c.moveTo(0,H);
      for(let i=0;i<=20;i++) c.lineTo(W*i/20,H*(y+k*Math.sin(i*.9+y*20)+k*.5*Math.sin(i*2.1))); c.lineTo(W,H); c.fill(); }
    b.text('가을 산으로',.5,.13,.085,'#5a2c1f',.86,800); b.text('Mountains by train',.5,.22,.042,'#5a2c1f',.84,600); },
  b=>{ // Safety notice
    b.fill(0,0,1,1,'#f7f7f2'); b.fill(0,0,1,.17,'#1f4f86'); b.text('안전한 기차 여행',.5,.085,.062,'#ffffff',.9,800);
    [['노란 선 안쪽에서 기다려 주세요','Wait behind the yellow line'],['승강장에서는 걸어 주세요','Walk on the platform'],['승차권을 미리 확인해 주세요','Have your ticket ready'],['짐은 선반이나 보관대에 두세요','Store luggage on the racks']]
      .forEach(([ko,en],i)=>{ const y=.27+i*.19; b.fill(.06,y-.07,.88,.155,i%2?'#e4ebf0':'#edf0ea'); b.c.fillStyle='#1f4f86'; dot(b.c,b.W*.16,b.H*(y+.005),b.H*.042); b.text(String(i+1),.16,y+.008,.05,'#ffffff',.1,800);
        b.text(ko,.26,y-.018,.036,'#22303a',.66,700,'left'); b.text(en,.26,y+.035,.026,'#5c6a72',.66,500,'left'); }); },
  b=>{ // Old town
    b.fill(0,0,1,1,'#253a54'); b.c.fillStyle='#f0d9a0'; dot(b.c,b.W*.72,b.H*.34,b.H*.07);
    for(const [x,y,w] of [[.05,.72,.42],[.4,.64,.55],[.12,.84,.8]]) { b.fill(x+.04,y,w-.08,.16,'#6b4632'); b.c.fillStyle='#14202c'; path(b.c,b.W*x,b.H*y,b.W*(x+.06),b.H*(y-.07),b.W*(x+w-.06),b.H*(y-.07),b.W*(x+w),b.H*y); b.c.fill(); for(let i=0;i<4;i++) b.fill(x+.08+i*(w-.16)/4,y+.03,(w-.2)/6,.07,'#f2cf86'); }
    b.text('옛 도시의 밤',.5,.13,.08,'#ffffff',.86,800); b.text('Old towns at night',.5,.215,.042,'#dfe7ee',.84,600); }
];

export function furnish({T,layout,face,sheet,shell,lights,panes,H,hall,back,half,height,accent,wood,station}) {
  const V=v=>hall+v;
  const print=(key,w,h,x,y,z,angle,paint,flat)=>sheet.add(key,w,h,x,y,z,angle,paint,flat);
  // A run of goods on a shelf: a few long blocks with a colour each, uneven tops.
  function goods(x,y,z,w,d,seed,tones,high=.2) {
    const n=Math.max(2,Math.round(w/.3));
    for(let i=0;i<n;i++) {
      const h=high*(.72+.28*((i*7+seed*3)%4)/3);
      shell.push([w/n-.02,h,d,x-w/2+(i+.5)*w/n,y+h/2,z,tones[(i*5+seed)%tones.length]]);
    }
  }
  const snacks=[0xd8a23a,0xb5483a,0x3f7f6a,0xe5dcc4,0x3d6793,0xc9682f,0x8a4a6b],drinks=[0x5b8f4e,0xb5483a,0xe5dcc4,0x3d6793,0xd8a23a],breads=[0xb97a3c,0xd19a55,0x8c5528,0xe0b878],boxes=[0xb63d35,0xe8dcc0,0x3f5f52,0xc99b3e,0x6a4a3a];
  const pills=[0xe9ece8,0x7fb08e,0xe9ece8,0xd98a4a,0x7a9dbd];

  function unit(s) {
    const {x,w,d,kind}=s, zf=back-d, zb=back-.12, tone=hex(looks[kind] || '#4a5563'), mid=(zf+zb)/2;
    const open=kind==='toilets'?0xc9d2d3:kind==='cafe'||kind==='bakery'?0xd9c7ac:kind==='food'?0xd8c9b2:0xe4e6e2;
    // Side walls, ceiling with its lights and the header over the front.
    for(const k of [-1,1]) shell.push([.12,3.4,d,x+k*(w/2-.06),H+1.7,back-d/2,wood?0xb58b60:panel]);
    shell.push([w-.2,3.2,.06,x,H+1.6,zb+.04,open],[w-.2,.014,d-.1,x,H+.007,mid,kind==='toilets'?0x8d989c:0xb9ada0],
      [w,.1,d,x,H+3.42,back-d/2,wood?0x8d6442:0x8b959b],[w,.74,.2,x,H+3.03,zf+.1,tone],[w+.02,.06,.3,x,H+3.43,zf+.1,steel],[w,.05,.24,x,H+2.65,zf+.1,steel]);
    lights.push([w-.5,.03,.16,x,H+2.62,zf+.36,0xfff0d6],[w-.6,.03,.3,x,H+3.35,zf+d*.6,0xfff4e2]);
    const title=titles[kind];
    const hw=Math.min(w-.16,4.1);
    print('head-'+kind,hw,.62,x,H+3.03,zf-.012,Math.PI,header(kind,title));
    if(kind==='tickets') {
      const n=Math.max(1,Math.floor((w-.2)/1.42)), top=H+1.02;
      shell.push([w-.24,.98,.55,x,H+.49,zf+.36,0x37506b],[w-.24,.05,.8,x,top,zf+.3,0xdadcd8],[w-.24,.1,.6,x,H+.05,zf+.3,ink],
        [w-.6,1.9,.05,x,H+1.7,zb-.02,0xc6d2dc]);
      for(let i=0;i<n;i++) {
        const u=x+(i-(n-1)/2)*1.42;
        shell.push([.05,1.5,.62,u-.71,H+1.78,zf+.3,0x8f9ca5],[.44,.3,.04,u+.3,top+.3,zf+.5,ink],[.06,.14,.06,u+.3,top+.08,zf+.5,steel],
          [.3,.03,.2,u-.1,top+.04,zf+.12,ink],[.46,1.02,.42,u,H+.78,zf+1.5,0x33475a]);
        panes.push([1.32,.95,.02,u,top+.75,zf+.2,0xffffff]);
        const staffed=i%3===0 && layout.n>=300;
        lights.push([.38,.24,.01,u+.3,top+.3,zf+.525,0x5d8fb5]);
        print('win-'+(i+1)+staffed,1.1,.3,u,H+2.47,zf+.14,Math.PI,b=>{
          b.fill(0,0,1,1,'#101a24'); b.fill(.02,.08,.26,.84,staffed?'#1f6fb0':'#4a545c'); b.text(String(i+1),.15,.53,.72,'#fff',.2,800);
          b.text(staffed?'발매 중':'옆 창구 이용',.64,.36,.42,staffed?'#7dffb0':'#ffb45a',.66,800); b.text(staffed?'Open':'Next window',.64,.77,.26,'#cfd8dd',.6,600); });
      }
      shell.push([.05,1.5,.62,x+n*.71,H+1.78,zf+.3,0x8f9ca5]);
      if(w>5.5) for(const k of [-1,1]) for(let i=0;i<2;i++) shell.push([.05,.95,.05,x+k*(w/2-.4),H+.48,zf-.7-i*1.05,steel],[.26,.03,.26,x+k*(w/2-.4),H+.02,zf-.7-i*1.05,steel]);
      if(w>5.5) for(const k of [-1,1]) shell.push([.02,.05,1.05,x+k*(w/2-.4),H+.9,zf-1.22,accent]);
    } else if(kind==='machines') {
      const n=Math.max(1,Math.floor((w-.3)/.84));
      for(let i=0;i<n;i++) kiosk(x+(i-(n-1)/2)*.84,zf+.42,accent);
    } else if(kind==='store') {
      glazed(x,zf+.12,w-.24,1.5,1);
      // Cold drinks along the back, two gondolas and the till.
      const c=w-.5;
      shell.push([c,2.1,.45,x,H+1.05,zb-.24,0x4c575f]);
      lights.push([c-.16,1.8,.01,x,H+1.12,zb-.475,0x8fa0a6]);
      for(let j=0;j<4;j++) goods(x,H+.36+j*.44,zb-.5,c-.2,.06,j,drinks,.27);
      for(let i=0;i<=c/.75;i++) shell.push([.035,1.86,.03,x-c/2+.05+i*(c-.1)/Math.floor(c/.75),H+1.12,zb-.55,0xc7cfd3]);
      const g=w-2.7;
      shell.push([g,1.3,.1,x-.9,H+.65,zf+.98,white],[g,.1,.62,x-.9,H+.05,zf+.98,steel]);
      for(let j=0;j<3;j++) for(const k of [-1,1]) { shell.push([g,.025,.26,x-.9,H+.24+j*.4,zf+.98+k*.17,white]); goods(x-.9,H+.26+j*.4,zf+.98+k*.17,g-.06,.2,j*2+k+3,snacks,.24); }
      shell.push([1.3,.95,.5,x+w/2-1.05,H+.48,zf+.58,0x7b8b86],[1.36,.05,.56,x+w/2-1.05,H+.97,zf+.58,white],[.34,.26,.05,x+w/2-1.2,H+1.2,zf+.55,ink],[.5,.3,.3,x+w/2-.62,H+1.14,zf+.55,0xc9682f]);
      for(let j=0;j<3;j++) { shell.push([1.3,.03,.24,x+w/2-1.05,H+1.2+j*.4,zf+1.32,white]); goods(x+w/2-1.05,H+1.22+j*.4,zf+1.32,1.2,.16,j,snacks,.22); }
    } else if(kind==='cafe'||kind==='bakery'||kind==='food') {
      const base=kind==='cafe'?0x5b4030:kind==='bakery'?0xc79a63:0x9a4e2e;
      shell.push([w-.3,1,.6,x,H+.5,zf+.4,base],[w-.26,.05,.7,x,H+1.03,zf+.4,kind==='cafe'?0xd8cbb6:0xefe7d8],[w-.3,.1,.64,x,H+.05,zf+.4,ink]);
      for(let i=0;i<w-.6;i+=.42) shell.push([.02,.86,.02,x-w/2+.35+i,H+.52,zf+.09,0x2f2620]);
      shell.push([w-.5,.95,.5,x,H+.48,zb-.28,0x6d5a48],[w-.5,.04,.54,x,H+.97,zb-.28,white]);
      for(let j=0;j<2;j++) shell.push([w-.9,.035,.24,x,H+1.36+j*.36,zb-.16,oak]);
      const rowTone=kind==='food'?[0xe9e4d8,0x8f9ca5,0x55392a]:kind==='bakery'?breads:[0xf0ede4,0x55392a,0xe9e4d8,0x8f9ca5];
      goods(x,H+1.38,zb-.16,w-1,.14,1,rowTone,.2); goods(x,H+1.74,zb-.16,w-1,.14,2,rowTone,.16);
      // Glass case with cakes, bread or side dishes, on the counter.
      const cw=Math.min(2.2,w*.42),cx=x-w/2+cw/2+.3;
      panes.push([cw,.42,.5,cx,H+1.28,zf+.36,0xffffff]); shell.push([cw,.03,.5,cx,H+1.5,zf+.36,steel]);
      goods(cx,H+1.07,zf+.36,cw-.16,.34,4,kind==='food'?boxes:breads,.13);
      if(kind==='cafe') shell.push([.9,.46,.44,x+w*.2,H+1.22,zb-.28,0xb9c0c3],[.8,.1,.4,x+w*.2,H+1.5,zb-.28,ink],[.24,.42,.26,x+w*.2+.75,H+1.2,zb-.28,ink]);
      if(kind==='food') for(let i=0;i<3;i++) shell.push([.34,.26,.34,x+w*.08+i*.55,H+1.12,zb-.28,0xaeb6ba]);
      shell.push([.36,.26,.05,x+w*.3,H+1.22,zf+.36,ink]);
      const menus={cafe:[['아메리카노','4,500'],['카페라떼','5,000'],['바닐라라떼','5,500'],['녹차','4,500'],['레몬차','5,000'],['샌드위치','6,500']],
        bakery:[['단팥빵','2,000'],['소보로빵','2,000'],['크림빵','2,500'],['식빵','4,000'],['바게트','4,000'],['우유','2,000']],
        food:[['우동','7,000'],['김밥','4,500'],['비빔밥','9,500'],['돈가스','10,500'],['라면','5,000'],['국밥','9,500']]}[kind];
      const n=w>5?3:2;
      for(let i=0;i<n;i++) print('menu-'+kind+i%2,1.45,.62,x+(i-(n-1)/2)*1.55,H+2.27,zf+.5,Math.PI,b=>{
        b.fill(0,0,1,1,kind==='food'?'#3b1d12':'#1f1712'); b.fill(0,0,1,.02,'#caa876');
        menus.slice(i%2*3,i%2*3+3).forEach(([a,p],j)=>{ const y=.2+j*.3; b.c.fillStyle=['#8a5a34','#d9b27a','#5f7f4a'][(j+i)%3]; dot(b.c,b.W*.1,b.H*y,b.H*.1); b.text(a,.2,y,.17,'#f4ead9',.5,700,'left'); b.text(p,.95,y,.16,'#ffd58a',.26,700,'right'); }); });
      for(let i=0;i<n+1;i++) { const u=x+(i-n/2)*(w-1.2)/n; shell.push([.015,.5,.015,u,H+2.4,zf+.25,ink]); lights.push([.17,.13,.17,u,H+2.1,zf+.25,0xffdca0]); }
    } else if(kind==='gifts'||kind==='pharmacy') {
      if(kind==='pharmacy') glazed(x,zf+.12,w-.24,1.4,-1);
      const list=kind==='gifts'?boxes:pills;
      for(let j=0;j<4;j++) { shell.push([w-.4,.03,.34,x,H+.5+j*.5,zb-.2,kind==='gifts'?oak:white]); goods(x,H+.52+j*.5,zb-.2,w-.5,.26,j*3+1,list,.3); }
      shell.push([w-.4,.4,.36,x,H+.2,zb-.2,kind==='gifts'?oak:0xdfe4e1]);
      const cz=kind==='gifts'?zf+.35:zf+1, cw=kind==='gifts'?w-1.7:w-1;
      shell.push([cw,.86,.6,x+(kind==='gifts'?.6:0),H+.43,cz,kind==='gifts'?0x8a5b3a:white],[cw+.06,.05,.66,x+(kind==='gifts'?.6:0),H+.88,cz,kind==='gifts'?0xb98a5c:0xd3dad6]);
      goods(x+(kind==='gifts'?.6:0),H+.9,cz,cw-.7,.4,5,list,kind==='gifts'?.26:.12);
      if(kind==='pharmacy') lights.push([.12,.42,.03,x-w/2+.42,H+2.2,zf+.02,0x35c46f],[.42,.12,.03,x-w/2+.42,H+2.2,zf+.02,0x35c46f]);
    } else if(kind==='support') {
      glazed(x,zf+.12,w-.24,1.3,1);
      shell.push([w-1.6,.95,.55,x-.3,H+.48,zf+1.05,0x9aa7ad],[w-1.5,.05,.65,x-.3,H+.97,zf+1.05,white],[.42,.3,.04,x-.5,H+1.24,zf+1.1,ink],[.9,1.9,.35,x+w/2-.7,H+.95,zb-.2,0x8b98a0]);
      for(const k of [-.7,.5]) shell.push([.48,.08,.46,x-.3+k,H+.45,zf+.55,accent],[.48,.4,.06,x-.3+k,H+.75,zf+.35,accent],[.06,.42,.06,x-.3+k,H+.21,zf+.55,steel]);
    } else if(kind==='toilets') {
      const tile=0xdfe6e6;
      // A tiled screen in the middle, with a way in on either side of it.
      shell.push([w*.3,2.6,.14,x,H+1.3,zf+.3,tile],[.1,3.2,d-.5,x,H+1.6,mid+.2,tile]);
      for(let j=1;j<6;j++) shell.push([w*.3,.012,.15,x,H+j*.44,zf+.297,0xb4c0c2]);
      for(const k of [-1,1]) {
        const u=x+k*w*.31, col=k>0?'#2464a4':'#b8474d';
        lights.push([.07,2.5,.02,x+k*w*.152,H+1.35,zf+.22,hex(col)]);
        // Wash basins and a mirror seen through the entrance.
        shell.push([w*.3,.16,.42,u,H+.84,zb-.24,white],[w*.3,.6,.36,u,H+.4,zb-.21,0xa3b1b4],[.05,.16,.12,u,H+.99,zb-.12,steel]);
        lights.push([w*.28,.9,.02,u,H+1.62,zb-.02,0x93a7ad]);
        print('wc-'+k,w*.13,.62,x+k*w*.074,H+1.75,zf+.222,Math.PI,b=>{ b.fill(0,0,1,1,'#f3f6f6'); b.icon(k>0?'man':'woman',.5,.42,Math.min(.72,b.ratio*1.1),col,'#f3f6f6'); b.text(k>0?'남자 Men':'여자 Women',.5,.89,.14,col,.94,800); });
      }
    } else if(kind==='lockers'||kind==='vending') {
      const z=zf+.55;
      if(kind==='lockers') {
        const n=Math.floor((w-.3)/.46), pay=n>>1;
        shell.push([w-.24,2.3,.7,x,H+1.15,z+.36,0x5c6972]);
        for(let i=0;i<n;i++) {
          const u=x+(i-(n-1)/2)*(w-.3)/n;
          if(i===pay) { shell.push([.42,2.2,.04,u,H+1.14,z,0x2c3942]); lights.push([.3,.24,.012,u,H+1.4,z-.03,0x5d9fc0]); shell.push([.22,.1,.04,u,H+1.1,z-.03,steel]); continue; }
          let y=.08;
          for(const h of i%3?[.86,.6,.38,.38]:[.55,.55,.55,.55]) {
            shell.push([(w-.3)/n-.03,h-.03,.04,u,H+y+h/2,z,(i+(y*10|0))%4?0xd9dcda:0x6f97ad],[.025,.08,.03,u+.14,H+y+h/2,z-.03,ink]);
            if((i*3+(y*7|0))%5<2) lights.push([.03,.03,.01,u+.14,H+y+h/2+.09,z-.025,0xe0483c]);
            y+=h+.005;
          }
        }
      } else for(let i=0;i<Math.floor((w-.3)/1.1);i++) vend(x+(i-(Math.floor((w-.3)/1.1)-1)/2)*1.12,z+.35,i,-1);
    }
  }
  // A glass front with a doorway: k is the side of the doorway.
  function glazed(x,z,w,door,k) {
    const a=x-w/2,b=x+w/2,at=x+k*w*.12,parts=[[a,at-door/2],[at+door/2,b]];
    for(const [l,r] of parts) {
      if(r-l<.2) continue;
      const mid=(l+r)/2;
      panes.push([r-l,2.45,.03,mid,H+1.32,z,0xffffff]);
      shell.push([r-l,.1,.08,mid,H+.05,z,steel],[.05,2.6,.08,l+.02,H+1.3,z,steel],[.05,2.6,.08,r-.02,H+1.3,z,steel]);
      for(let i=1;i<(r-l)/1.5;i++) shell.push([.035,2.5,.05,l+i*(r-l)/Math.ceil((r-l)/1.5),H+1.3,z,steel]);
    }
  }
  function kiosk(x,z,tone,s=-1) {
    const at=(w,h,d,dx,y,dz,c)=>[w,h,d,x+dx,H+y,z-s*dz,c];
    shell.push(at(.66,.08,.5,0,.04,0,ink),at(.62,1,.44,0,.58,0,white),at(.62,.66,.12,0,1.4,.03,white),at(.54,.54,.03,0,1.4,-.045,ink),at(.62,.2,.22,0,1.83,-.02,tone),
      at(.64,.03,.24,0,1.09,-.13,steel),at(.17,.24,.03,.18,.86,-.23,dark),at(.26,.09,.03,-.14,.7,-.23,dark),at(.1,.2,.06,-.2,1.16,-.16,ink));
    lights.push(at(.48,.44,.012,0,1.41,-.062,0x3f7f9a),at(.44,.07,.014,0,1.57,-.066,0xbfe0ea),at(.2,.14,.014,-.11,1.42,-.066,0xd89a3a),at(.2,.14,.014,.11,1.42,-.066,0x6fae7c),at(.42,.08,.014,0,1.27,-.066,0x9fb4b8));
  }
  function vend(x,z,i,s) {
    const tone=[0xb5483a,0x3d6793,0xe4e6e2][i%3];
    shell.push([1,1.85,.72,x,H+.95,z,tone],[1.02,.1,.68,x,H+.05,z,ink],[.6,.2,.03,x-.1,H+.36,z+s*.37,ink],[.14,.5,.04,x+.38,H+1.15,z+s*.37,ink]);
    lights.push([.68,1.02,.012,x-.1,H+1.24,z+s*.368,0xb9c4c4]);
    for(let j=0;j<3;j++) { const y=H+.8+j*.33; for(let k=0;k<5;k++) shell.push([.09,.2,.03,x-.36+k*.13,y+.1,z+s*.385,drinks[(k+j+i)%5]]); shell.push([.68,.02,.04,x-.1,y-.02,z+s*.385,ink]); }
  }

  for(const s of layout.shops) {
    if(s.kind==='wall') {
      for(let i=0,n=Math.floor((s.w+.4)/2.2);i<n;i++) poster(s.x+(i-(n-1)/2)*2.2,back-.2,Math.PI,i+(s.side>0?2:0));
    } else unit(s);
  }
  function poster(x,z,angle,i,w=1.45,h=2.05,y=1.62) {
    const nx=Math.sin(angle),nz=Math.cos(angle),wide=Math.abs(nx)>.5;
    shell.push([wide?.1:w+.14,h+.14,wide?w+.14:.1,x,H+y,z,0x59656d]);
    print('poster-'+i%4,w,h,x+nx*.056,H+y,z+nz*.056,angle,posters[i%4]);
  }
  for(const [i,p] of layout.posters.entries()) poster(p.side*(half-.15),V(p.v),-p.side*Math.PI/2,i+(p.side>0?1:0));

  // Columns: stone foot, steel or timber shaft, screens facing the doors.
  for(const [i,c] of layout.columns.entries()) {
    const z=V(c.v),top=H+height;
    shell.push([.63,height,.63,c.x,H+height/2,z,wood?0x986440:0xdfdcd3],[.72,.3,.72,c.x,H+.15,z,wood?ink:steel],[1.17,.23,1.17,c.x,top-.24,z,wood?ink:steel]);
    if(height>5.5) for(const k of [-1,1]) {
      shell.push([.7,1.62,.06,c.x,H+2,z+k*.345,ink]);
      print('screen-'+i%2,.62,1.5,c.x,H+2,z+k*.38,k>0?0:Math.PI,i%2?posters[0]:posters[3]);
    } else print('pillar',.5,.72,c.x,H+1.75,z-.322,Math.PI,b=>{ b.fill(0,0,1,1,'#fff'); b.fill(0,0,1,.24,'#1f4f86'); b.text('안내',.5,.125,.13,'#fff',.8,800); b.icon('info',.5,.52,.34,'#1f4f86','#ffffff'); b.text('도움이 필요하면 직원에게',.5,.8,.07,'#25323b',.92,700); b.text('Please ask our staff',.5,.9,.06,'#5c6a72',.9,500); });
  }

  // Waiting benches: a steel beam, shells for seat and back, arm rests.
  const fabric=wood?0x8a5a3c:accent;
  for(const [i,t] of layout.things.entries()) {
    const x=t.x,z=V(t.v);
    if(t.kind==='bench') {
      const w=t.n*SEAT;
      for(const s of [-1,1]) {
        shell.push([w,.06,.08,x,H+.36,z+s*.33,steel]);
        for(let j=0;j<t.n;j++) {
          const u=x+(j-(t.n-1)/2)*SEAT;
          shell.push([.54,.055,.46,u,H+.435,z+s*.35,fabric,s*.05],[.54,.5,.05,u,H+.72,z+s*.1,fabric,-s*.16]);
        }
        for(let j=0;j<=t.n;j+=2) shell.push([.045,.04,.4,x+(Math.min(j,t.n)-t.n/2)*SEAT,H+.64,z+s*.34,ink],[.035,.26,.035,x+(Math.min(j,t.n)-t.n/2)*SEAT,H+.5,z+s*.48,steel]);
      }
      for(const k of t.n>5?[-.4,0,.4]:[-.36,.36]) shell.push([.07,.36,.07,x+k*w,H+.18,z,steel],[.08,.035,1.02,x+k*w,H+.03,z,steel],[.06,.05,.7,x+k*w,H+.35,z,steel]);
      // Every third bench has sockets and a screen above it.
      if(i%3===0 && height>4.6) {
        const y=H+2.55;
        shell.push([.07,2.2,.07,x,H+1.1,z,steel],[1.36,.82,.09,x,y,z,ink]);
        for(const s of [-1,1]) print('tv',1.26,.71,x,y,z+s*.05,s>0?0:Math.PI,b=>{ b.fill(0,0,1,1,'#16324a'); b.c.fillStyle='#7fb0cc'; dot(b.c,b.W*.27,b.H*.38,b.H*.22); b.c.fillStyle='#4f8a5b'; dot(b.c,b.W*.24,b.H*.36,b.H*.1); dot(b.c,b.W*.31,b.H*.45,b.H*.07);
          b.text('오늘의 날씨',.69,.27,.15,'#fff',.5,800); b.text('전국 대체로 맑음',.69,.47,.1,'#cfe2ee',.5,600); b.fill(0,.76,1,.24,'#b3392f'); b.text('뉴스  열차 안에서는 이어폰을 써 주세요',.5,.885,.11,'#fff',.94,700); });
      }
    } else if(t.kind==='desk') {
      const w=3.2,ww=wood?0x9b6f48:0xe8ebe8;
      shell.push([w,1.02,.46,x,H+.51,z-.55,ww],[w+.1,.05,.6,x,H+1.05,z-.55,0x4b5963],[.46,1.02,1.4,x-w/2+.23,H+.51,z+.1,ww],[.46,1.02,1.4,x+w/2-.23,H+.51,z+.1,ww],[.52,.05,1.4,x-w/2+.23,H+1.05,z+.1,0x4b5963],[.52,.05,1.4,x+w/2-.23,H+1.05,z+.1,0x4b5963],
        [.44,.3,.04,x-.7,H+1.28,z-.42,ink],[.44,.3,.04,x+.9,H+1.28,z-.42,ink],[.34,.24,.2,x+.2,H+1.2,z-.6,0xb9c7ce]);
      lights.push([w-.3,.05,.02,x,H+.14,z-.79,0xffe3b0]);
      for(const k of [-1,1]) shell.push([.09,1.8,.09,x+k*(w/2-.1),H+1.96,z-.1,steel]);
      shell.push([w+.1,.62,.2,x,H+2.72,z-.1,hex('#c98a12')]);
      for(const a of [0,Math.PI]) print('desk',w,.56,x,H+2.72,z-.1+(a?-.106:.106),a,b=>{ b.fill(0,0,1,1,yellow); b.icon('info',.12,.5,.72,'#1d3048',yellow); b.text('안내',.22,.38,.46,'#1d3048',.5,800,'left'); b.text('Information',.22,.77,.24,'#1d3048',.6,700,'left'); });
    } else if(t.kind==='bins') {
      for(const [j,c] of [0x3f7d5b,0x4d7fae,0x7d868c].entries()) shell.push([.38,.84,.4,x+(j-1)*.41,H+.42,z,0xb9c1c4],[.38,.14,.41,x+(j-1)*.41,H+.8,z,c],[.2,.08,.42,x+(j-1)*.41,H+.8,z,ink]);
    } else if(t.kind==='plant') {
      shell.push([.56,.5,1.24,x,H+.25,z,wood?0x7a5539:0xe3e4df],[.5,.02,1.16,x,H+.5,z,0x4a3a2c]);
      for(let j=0;j<9;j++) { const a=j*2.4,h=.55+.4*((j*5)%4)/3; shell.push([.05,h,.24,x+.12*Math.sin(a),H+.5+h/2,z+(j-4)*.125,[0x3f6f45,0x4f8450,0x2f5a3a][j%3],.35*Math.cos(a),a,.3*Math.sin(a)]); }
    } else if(t.kind==='guide') {
      shell.push([2.1,1.6,.12,x,H+1.6,z-.2,0x36454f],[.08,.9,.08,x-.8,H+.45,z-.2,steel],[.08,.9,.08,x+.8,H+.45,z-.2,steel]);
      print('guide',1.98,1.48,x,H+1.6,z-.13,0,plan(layout));
    } else if(t.kind==='atm') {
      shell.push([.86,1.9,.6,x,H+.95,z,0x2f5f86],[.7,.5,.05,x,H+1.3,z+.3,ink],[.76,.05,.26,x,H+.98,z+.36,steel]);
      lights.push([.5,.34,.012,x,H+1.32,z+.33,0x7fb7cf]);
      print('atm',.84,.3,x,H+1.74,z+.306,0,b=>{ b.fill(0,0,1,1,'#17405f'); b.text('현금 ATM',.5,.38,.44,'#fff',.9,800); b.text('Cash',.5,.78,.26,'#cfe0ec',.8,600); });
    } else if(t.kind==='aed') {
      shell.push([.46,.62,.22,x,H+1.3,z-.2,0xd8dcda],[.3,.94,.14,x,H+.5,z-.22,0xc33a30]);
      print('aed',.44,.6,x,H+1.3,z-.085,0,b=>{ b.fill(0,0,1,1,'#c8352c'); b.icon('heart',.5,.38,.5,'#fff','#c8352c'); b.text('AED',.5,.75,.2,'#fff',.9,800); b.text('자동심장충격기',.5,.91,.1,'#fff',.94,700); });
    } else if(t.kind==='vend') { for(const k of [0,1]) if(k*1.02<t.w-.7) vend(x-.46+k*1.02-(t.w<1.5?-.46:0),z,k+1,1); }
    else if(t.kind==='kiosk') { for(const k of [-.4,.4]) kiosk(x+k,z,accent,1); }
    else if(t.kind==='phone') for(const k of [-.32,.32]) shell.push([.5,.6,.3,x+k,H+1.35,z-.15,0xc7d0d3],[.26,.4,.12,x+k,H+1.33,z+.03,0x3d6793],[.07,.26,.07,x+k-.09,H+1.36,z+.11,ink],[.5,.04,.36,x+k,H+1.02,z-.12,steel],[.08,1,.08,x+k,H+.5,z-.18,steel]);
  }

  // Overhead direction signs: from the doors, and back from the trains.
  const lead=layout.lead>0?'left':'right', other=layout.lead>0?'right':'left';
  const has=kind=>layout.shops.find(s=>s.kind===kind), wc=has('toilets'), shop=has('store') || has('vending') || has('cafe');
  // A departure board that hangs to one side (rail-terminal.js) needs a shorter sign beside it.
  const roof=station.hub.plan?.ceiling, beside=roof && !['truss','gallery','pillars'].includes(roof), long=half>15 && !beside;
  const wide=long?5.6:3.9, tall=long?.62:.42, y=H+(height>5.5?3.62:3.02), z=V(Math.min(layout.span*.3,5.2));
  shell.push([wide+.08,tall+.08,.16,0,y,z,ink]);
  for(const k of [-1,1]) shell.push([.05,height-(y-H)-tall/2,.05,k*wide*.42,(H+height+y+tall/2)/2,z,steel]);
  print('ways',wide,tall,0,y,z-.082,Math.PI,b=>{
    b.fill(0,0,1,1,navy);
    // Left third, centre, right third as the reader sees them.
    const cell=(x,arrow,kind,ko,en)=>{ b.icon(arrow,x-.14,.5,.46,yellow,navy); b.icon(kind,x-.075,.5,.56,paper,navy); b.text(ko,x-.032,.36,.34,paper,.19,800,'left'); b.text(en,x-.032,.72,.21,'#c8d3dc',.19,600,'left'); };
    cell(.5,'up','train','타는 곳','Trains');
    const side={[lead]:['tickets','승차권','Tickets'],[other]:shop?[shop.kind,titles[shop.kind][0],titles[shop.kind][1]]:['info','안내','Information']};
    if(wc && wc.side!==layout.lead) side[other]=['toilets','화장실','Toilets'];
    cell(.17,'left',...side.left); cell(.83,'right',...side.right);
  });
  print('out',wide,tall,0,y,z+.082,0,b=>{ b.fill(0,0,1,1,navy); b.fill(0,0,.16,1,yellow); b.icon('exit',.08,.5,.74,ink2,yellow); b.text('나가는 곳',.42,.5,.5,yellow,.36,800); b.text('Exit   '+station.signEn,.8,.52,.32,paper,.36,600); });

  // Since 2009 no gates: a yellow line on the floor marks the paid area.
  const gate=back+1.3;
  shell.push([NECK*2-.7,.012,.16,0,H+.012,gate-.55,0xf2c230],[NECK*2-.7,.012,.16,0,H+.012,gate+.55,0xf2c230]);
  print('fare',7.6,.86,0,H+.021,gate,Math.PI,b=>{ b.fill(0,0,1,1,'#f2c230'); b.text('운임경계선',.27,.5,.6,'#1b2229',.4,800); b.text('고객신뢰선',.64,.34,.3,'#1b2229',.19,800); b.text('PAID AREA',.64,.74,.26,'#1b2229',.19,800); b.text('승차권을 확인하세요',.87,.36,.22,'#1b2229',.22,700); b.text('Have your ticket ready',.87,.72,.18,'#1b2229',.22,600); },true);
  for(const k of [-1,1]) {
    const x=k*3.95;
    shell.push([.34,1.2,.16,x,H+.6,gate,0x2b3a46],[.46,.05,.4,x,H+.025,gate,steel]);
    lights.push([.26,.06,.012,x,H+1.12,gate-.085,0xffd45a]);
    print('post',.3,.86,x,H+.62,gate-.083,Math.PI,b=>{ b.fill(0,0,1,1,'#1f4f86'); b.icon('tickets',.5,.24,.22,'#fff','#1f4f86'); b.text('여기부터',.5,.48,.09,'#fff',.9,700); b.text('유료 구역',.5,.6,.1,yellow,.9,800); b.text('Paid area',.5,.72,.075,'#fff',.9,600); b.text('starts here',.5,.81,.075,'#fff',.9,600); });
  }
}
const ink2='#1d262d';

// The floor plan of this very hall, seen by someone with the doors behind them... and the board on the wall by the doors.
function plan(layout) {
  return b=>{
    const {c}=b,{half,span}=layout;
    b.fill(0,0,1,1,'#f3f4ee'); b.fill(0,0,1,.13,navy); b.icon('info',.06,.065,.085,paper,navy);
    b.text('역 안내도',.12,.067,.075,paper,.4,800,'left'); b.text('Station Guide',.94,.067,.05,'#c8d3dc',.4,600,'right');
    const k=Math.min(b.W*.9/(2*half),b.H*.58/span),ox=b.W/2,oy=b.H*.19;
    // Readers stand with their back to the hall: their left is +x turned round, so the street side is at the top.
    const at=(x,v)=>[ox+x*k,oy+v*k];
    c.fillStyle='#ffffff'; c.strokeStyle='#5a6872'; c.lineWidth=b.H*.008;
    c.fillRect(...at(-half,0),2*half*k,span*k); c.strokeRect(...at(-half,0),2*half*k,span*k);
    c.fillStyle='#d9dedc';
    for(const t of layout.things) if(t.kind==='bench') { const [x,y]=at(t.x-t.w/2,t.v-t.d/2); c.fillRect(x,y,t.w*k,t.d*k); }
    for(const s of layout.shops) {
      if(s.kind==='wall') continue;
      const [x,y]=at(s.x-s.w/2,span-Math.max(s.d,2.2));
      c.fillStyle=looks[s.kind]; c.fillRect(x,y,s.w*k,Math.max(s.d,2.2)*k);
      b.icon(s.kind,(x+s.w*k/2)/b.W,(y+1.1*k)/b.H,Math.min(.07,2*k/b.H),'#fff',looks[s.kind]);
    }
    c.fillStyle='#f2c230'; { const [x,y]=at(-NECK,span-.35); c.fillRect(x,y,2*NECK*k,.7*k); }
    for(const d of layout.doors) { const [x,y]=at(d-1.3,-.5); c.fillStyle='#2f8f5a'; c.fillRect(x,y,2.6*k,k); }
    b.text('타는 곳  Trains',.5,(oy+span*k)/b.H+.045,.045,'#8a6200',.4,800);
    const names=layout.shops.filter(s=>s.kind!=='wall').slice(0,8), row=Math.ceil(names.length/2);
    names.forEach((s,i)=>{ const x=.05+(i%row)*.92/row,y=.88+Math.floor(i/row)*.07; b.icon(s.kind,x+.012,y,.045,looks[s.kind],'#f3f4ee'); b.text(titles[s.kind][0],x+.035,y,.036,'#26333c',.92/row-.045,700,'left'); });
  };
}

// Suitcases beside standing passengers and behind walking ones. One draw for all of them.
export function createLuggage(T,boxes,scene) {
  // A hard case with rounded edges suggested by a deeper middle, a pulled-out handle and four castors.
  const geometry=boxes([[.36,.56,.2,0,.35,0,0xffffff],[.3,.5,.26,0,.35,0,0xf0f0f0],[.02,.42,.02,-.09,.82,.07,0x9a9a9a],[.02,.42,.02,.09,.82,.07,0x9a9a9a],[.22,.03,.03,0,1.03,.07,0x222222],
    [.3,.06,.05,0,.035,.08,0x222222],[.3,.06,.05,0,.035,-.08,0x222222]]);
  const batch=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.5}),24);
  batch.name='rail-luggage';
  batch.frustumCulled=false;
  batch.count=0;
  const tones=[0x2d3a48,0x9aa6ac,0x8f3038,0x2f5f86,0xd9d2c0,0x3d5a4a,0xc98a2c].map(v=>new T.Color(v));
  const seven=new T.Color();
  for(let i=0;i<24;i++) batch.setColorAt(i,seven.set(0xffffff));
  scene.add(batch);
  const m=new T.Matrix4(),e=new T.Euler();
  return {batch,update(list) {
    let n=0;
    for(const q of list || []) {
      if(!q.bag || q.held || !q.lk?._av || n===24) continue; // no case without its owner
      const roll=q.mode==='walk', c=Math.cos(q.yaw),s=Math.sin(q.yaw), dx=roll?.27:.46,dz=roll?-.52:.05;
      m.makeRotationFromEuler(e.set(roll?.42:0,q.yaw,0,'YXZ'));
      m.setPosition(q.x+c*dx+s*dz,q.y+.01,q.z-s*dx+c*dz);
      batch.setMatrixAt(n,m);
      batch.setColorAt(n++,tones[q.bag%tones.length]);
    }
    batch.count=n;
    if(n) { batch.instanceMatrix.needsUpdate=true; batch.instanceColor.needsUpdate=true; }
  },dispose() { batch.removeFromParent(); batch.dispose(); geometry.dispose(); batch.material.dispose(); }};
}
