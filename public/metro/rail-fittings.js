import { restCanvas } from '../lib/canvas-rest.js';
import { NECK, SEAT } from './rail-layout.js';
import { softShapes } from './soft-shapes.js';
import { railObjects, shelfRow, FLOOR, SATIN, STEEL, TILE, TIMBER } from './rail-objects.js';

// The furniture of a mainline waiting hall, drawn from the places in rail-layout.js. Flat and hidden parts join the two
// batches of the hall (metro-hall.js), everything one can walk up to is a rounded shape of rail-objects.js, all printed boards share one sheet. No operator, chain or product marks. Shapes and colours are generic estimates.
const steel=0xa6b1b9,dark=0x253647,ink=0x1d262d,white=0xeceeea,cream=0xe6e0d2,oak=0x9b6f48,panel=0xd5d8d6;
const paper='#f4f5f1',navy='#1d3048',yellow='#ffcb38';

// One canvas for every board in the hall: one draw and one upload instead of one per sign.
export function signSheet(T,parent) {
  const faces=[], prints=new Map();
  // key: boards that look the same are painted once.
  // tilt: leaning back, -PI/2 lies on the floor.
  function add(key,w,h,x,y,z,angle,paint,tilt=0) {
    if(!prints.has(key)) prints.set(key,{w,h,paint});
    faces.push({key,w,h,x,y,z,angle,tilt});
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
      m.makeRotationFromEuler(e.set(f.tilt,f.angle,0,'YXZ'));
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

export function furnish({T,layout,face,sheet,shell,soft,floor,lights,panes,H,hall,back,half,height,accent,wood,station}) {
  const V=v=>hall+v;
  const print=(...a)=>sheet.add(...a);
  const make=railObjects({soft,lights,print,H,floor}), turned=Math.PI;
  const boxes=[0xb63d35,0xe8dcc0,0x3f5f52,0xc99b3e,0x6a4a3a];
  // Shelves full of goods, printed in runs of 1.5 m between real boards.
  function shelves(kind,x,y,z,w,rows,pitch,angle=turned,deep=.2) {
    const n=Math.max(1,Math.round(w/1.5)), k=Math.cos(angle);
    for(let j=0;j<rows;j++) {
      for(let i=0;i<n;i++) print('row-'+kind+(i+j)%3,w/n,pitch-.03,x+(i-(n-1)/2)*w/n,y+(j+.5)*pitch,z,angle,shelfRow(kind,(i+j)%3));
      soft.box(w+.02,.022,deep,x,y+j*pitch,z-k*(deep/2-.035),white,{r:.006,far:false});
    }
  }

  function unit(s) {
    const {x,w,d,kind}=s, zf=back-d, zb=back-.15, tone=hex(looks[kind] || '#4a5563'), mid=(zf+zb)/2;
    const open=kind==='toilets'?0xc9d2d3:kind==='cafe'||kind==='bakery'?0xd9c7ac:kind==='food'?0xd8c9b2:0xe4e6e2;
    // Side walls, ceiling with its lights and the header over the front. The light falls off towards the back and the floor.
    soft.object(x,zf,Infinity);
    for(const k of [-1,1]) soft.box(.12,3.4,d,x+k*(w/2-.06),H+1.7,back-d/2,wood?0xb58b60:panel,{r:.02,dim:[.72,1.02],k:wood?TIMBER:SATIN});
    soft.plane(w-.2,3.3,x,H+1.65,zb,open,{ry:turned,light:[.58,.58,1.05,1.05],k:kind==='toilets'?TILE:0});
    soft.plane(w-.2,d-.1,x,H+.012,mid,kind==='toilets'?0x8d989c:0xb9ada0,{rx:-Math.PI/2,light:[.45,.45,.66,.66],k:FLOOR});
    soft.plane(w-.3,1.1,x,H+.0032,zf-.55,floor,{rx:-Math.PI/2,light:[.6,.6,1,1],k:FLOOR});
    shell.push([w,.1,d,x,H+3.42,back-d/2,wood?0x8d6442:0x8b959b]);
    soft.box(w-.01,.74,.24,x,H+3.03,zf+.1,tone,{r:.045,k:SATIN});
    soft.box(w,.05,.34,x,H+3.43,zf+.1,steel,{r:.02,k:STEEL}); soft.box(w-.02,.05,.28,x,H+2.65,zf+.1,steel,{r:.02,k:STEEL});
    lights.push([w-.5,.03,.16,x,H+2.62,zf+.36,0xfff0d6],[w-.6,.03,.3,x,H+3.35,zf+d*.6,0xfff4e2]);
    const title=titles[kind];
    const hw=Math.min(w-.16,4.1);
    print('head-'+kind,hw,.62,x,H+3.03,zf-.024,turned,header(kind,title));
    if(kind==='tickets') {
      const n=Math.max(1,Math.floor((w-.2)/1.42)), top=H+1.02;
      soft.object(x,zf,12);
      soft.box(w-.24,.92,.5,x,H+.55,zf+.38,0x5b7690,{r:.03,k:SATIN,dim:[.7,1]}); soft.box(w-.24,.09,.44,x,H+.045,zf+.4,ink,{r:.01});
      soft.box(w-.22,.05,.82,x,top,zf+.3,0xdadcd8,{r:.022,k:SATIN}); soft.box(w-.24,.05,.03,x,H+.78,zf+.115,steel,{r:.012,k:STEEL});
      // Cabinets and a wall clock behind the clerks
      for(let i=0;i<Math.floor(w/1.1);i++) { const u=x-w/2+.7+i*1.1; soft.box(1.04,.86,.36,u,H+.43,zb-.2,0xc3ccd2,{r:.012,k:SATIN}); soft.box(.16,.018,.02,u,H+.7,zb-.39,steel,{r:.006,k:STEEL,far:false}); }
      soft.turn([[.19,0],[.19,.03],[.17,.04],[0,.036]],x,H+2.3,zb-.01,0xf4f4ef,{n:22,rx:-Math.PI/2}); soft.box(.012,.12,.01,x,H+2.35,zb-.055,ink); soft.box(.09,.012,.01,x-.04,H+2.3,zb-.055,ink);
      for(let i=0;i<n;i++) {
        const u=x+(i-(n-1)/2)*1.42, staffed=i%3===0 && layout.n>=300;
        soft.object(u,zf,10);
        soft.box(.05,1.5,.6,u-.71,H+1.78,zf+.3,0x8f9ca5,{r:.018,k:SATIN});
        // Tray for money and tickets, card reader
        soft.box(.32,.014,.2,u-.1,top+.032,zf+.14,steel,{r:.006,k:STEEL,far:false}); soft.box(.27,.012,.15,u-.1,top+.037,zf+.14,ink,{far:false});
        soft.box(.09,.03,.15,u-.42,top+.055,zf+.1,ink,{r:.012,rx:.25,far:false}); soft.box(.06,.005,.05,u-.42,top+.077,zf+.075,0x6fc3a0,{rx:.25,far:false});
        panes.push([1.32,.95,.02,u,top+.75,zf+.2,0xffffff]);
        make.monitor(u+.3,1.045,zf+.5,0);
        lights.push([.44,.25,.006,u+.3,top+.295,zf+.517,0x5d8fb5]);
        if(d>1.9) make.officeChair(u+.05,zf+1.42+(staffed?.25:0),turned+(i%2?.3:-.2),0x33475a);
        print('win-'+(i+1)+staffed,1.1,.3,u,H+2.47,zf+.14,turned,b=>{
          b.fill(0,0,1,1,'#101a24'); b.fill(.02,.08,.26,.84,staffed?'#1f6fb0':'#4a545c'); b.text(String(i+1),.15,.53,.72,'#fff',.2,800);
          b.text(staffed?'발매 중':'옆 창구 이용',.64,.36,.42,staffed?'#7dffb0':'#ffb45a',.66,800); b.text(staffed?'Open':'Next window',.64,.77,.26,'#cfd8dd',.6,600); });
      }
      soft.object(x,zf,10); soft.box(.05,1.5,.6,x+n*.71,H+1.78,zf+.3,0x8f9ca5,{r:.018,k:SATIN});
      if(w>5.5) for(const k of [-1,1]) make.stanchions(x+k*(w/2-.4),zf-1.75,0,2,1.05,accent);
    } else if(kind==='machines') {
      const n=Math.max(1,Math.floor((w-.3)/.84));
      for(let i=0;i<n;i++) make.kiosk(x+(i-(n-1)/2)*.84,zf+.42,accent,turned,false);
    } else if(kind==='store') {
      glazed(x,zf+.12,w-.24,1.5,1);
      // Cold drinks behind glass doors, two gondolas and the till.
      const c=w-.5, doors=Math.max(2,Math.floor(c/.75)), g=w-2.7, till=x+w/2-1.05;
      soft.object(x,zf,11);
      soft.box(c,.26,.5,x,H+.13,zb-.27,0x3b444a,{r:.02}); soft.box(c,.24,.5,x,H+2.2,zb-.27,0xe9eeee,{r:.03,k:SATIN});
      shelves('drinks',x,H+.28,zb-.4,c-.06,4,.45,turned,.1);
      lights.push([c-.2,.025,.05,x,H+2.06,zb-.47,0xf2fbff]);
      for(let i=0;i<=doors;i++) { const u=x-c/2+i*c/doors; soft.box(.045,1.84,.05,u,H+1.17,zb-.5,0xc7cfd3,{r:.012,k:STEEL}); if(i<doors) soft.tube([[u+.09,H+.85,zb-.53],[u+.09,H+.88,zb-.57],[u+.09,H+1.4,zb-.57],[u+.09,H+1.43,zb-.53]],.011,steel,{n:6,k:STEEL,far:false}); }
      panes.push([c,1.8,.012,x,H+1.17,zb-.49,0xffffff]);
      soft.box(g,.14,.62,x-.9,H+.07,zf+.98,0xc9ced0,{r:.012,k:SATIN}); soft.box(g+.04,.05,.18,x-.9,H+1.38,zf+.98,white,{r:.015,k:SATIN});
      shell.push([g,1.2,.06,x-.9,H+.74,zf+.98,0x6d7577]);
      shelves('snacks',x-.9,H+.16,zf+.98-.2,g-.04,3,.4,turned,.24); shelves('snacks',x-.9,H+.16,zf+.98+.2,g-.04,3,.4,0,.24);
      for(let i=0;i<g/.34-1;i++) soft.box(.2,.14+.03*(i%3),.13,x-.9-g/2+.25+i*.34,H+1.475+.015*(i%3),zf+.98,boxes[i%5],{r:.008});
      soft.box(1.3,.9,.5,till,H+.5,zf+.58,0x7b8b86,{r:.03,k:SATIN,dim:[.7,1]}); soft.box(1.38,.05,.58,till,H+.975,zf+.58,white,{r:.02,k:SATIN});
      make.monitor(till-.2,1,zf+.62,0);
      // Hot snacks in a small case, sweets by the till, tobacco shelf turned away
      soft.object(till,zf,8);
      soft.box(.46,.06,.34,till+.36,H+1.03,zf+.56,ink,{r:.015}); soft.box(.46,.05,.34,till+.36,H+1.36,zf+.56,0xc9682f,{r:.02}); panes.push([.44,.3,.32,till+.36,H+1.2,zf+.56,0xffffff]);
      for(let i=0;i<6;i++) soft.turn([[.02,0],[.034,.02],[.03,.05],[0,.065]],till+.22+(i%3)*.13,H+1.06,zf+.48+(i>2?.13:0),0xb9722e,{n:7,sx:1.3,far:false});
      for(let i=0;i<5;i++) soft.box(.09,.07,.1,till-.52+i*.1,H+1.03,zf+.36,boxes[i],{r:.006,far:false});
      shelves('snacks',till,H+1.2,zf+1.3,1.25,3,.4,turned,.2);
    } else if(kind==='cafe'||kind==='bakery'||kind==='food') {
      const base=kind==='cafe'?0x5b4030:kind==='bakery'?0xc79a63:0x9a4e2e, over=kind==='cafe'?0xd8cbb6:0xefe7d8;
      soft.object(x,zf,12);
      soft.box(w-.3,.92,.56,x,H+.55,zf+.42,base,{r:.03,k:TIMBER,dim:[.62,1]}); soft.box(w-.32,.1,.5,x,H+.05,zf+.44,ink,{r:.01}); soft.box(w-.26,.055,.74,x,H+1.03,zf+.4,over,{r:.025,k:SATIN});
      // Rounded slats or tiles on the front of the counter
      for(let i=0;i<(w-.5)/.14;i++) soft.turn([[.028,.13],[.028,.98]],x-w/2+.27+i*.14,H,zf+.135,base,{n:6,from:turned*.5,arc:turned,k:TIMBER,far:false});
      soft.box(w-.5,.9,.5,x,H+.45,zb-.28,0x6d5a48,{r:.015,k:TIMBER,dim:[.6,1]}); soft.box(w-.46,.045,.56,x,H+.945,zb-.28,white,{r:.018,k:SATIN});
      for(let j=0;j<2;j++) { soft.box(w-.9,.035,.24,x,H+1.36+j*.36,zb-.16,oak,{r:.01,k:TIMBER}); for(let i=0;i<=3;i++) soft.box(.025,.12,.2,x+(i-1.5)*(w-1)/3,H+1.29+j*.36,zb-.14,ink,{r:.006,far:false}); }
      // On the shelves: cups and jars, bread or bowls
      for(let i=0,n=Math.floor((w-1.1)/.2);i<n;i++) for(let j=0;j<2;j++) {
        const u=x+(i-(n-1)/2)*.2, y=1.378+j*.36, k=(i*5+j*3)%7;
        if(k===6) continue;
        if(kind==='food') make.bowls(u,y,zb-.16,2+k%4,[0xe9e4d8,0x55392a,0xdfe3e2][k%3]);
        else if(kind==='bakery'?k<4:k<2) make.treats(u,y,zb-.16,.18,.16,'bread',k);
        else { soft.object(u,zf,8); soft.turn(k%2?[[.052,0],[.055,.13],[.044,.15],[.046,.18],[0,.185]]:[[.03,0],[.04,.09],[0,.03]],u,H+y,zb-.16,k%2?[0x5a3826,0x8c6a45,0xcfc6b2][k>>1]:0xf1ede3,{n:8,k:SATIN,far:false}); }
      }
      // Glass case with cakes, bread or side dishes, on the counter.
      const cw=Math.min(2.2,w*.42),cx=x-w/2+cw/2+.3;
      soft.object(cx,zf,10);
      panes.push([cw,.42,.5,cx,H+1.28,zf+.36,0xffffff]);
      soft.box(cw+.03,.03,.53,cx,H+1.5,zf+.36,steel,{r:.012,k:STEEL}); soft.box(cw+.03,.04,.53,cx,H+1.075,zf+.36,steel,{r:.012,k:STEEL}); soft.box(cw-.04,.012,.24,cx,H+1.29,zf+.44,0xdfe8ea);
      for(const k of [-1,1]) soft.box(.02,.42,.02,cx+k*(cw/2-.005),H+1.28,zf+.115,steel,{r:.006,k:STEEL});
      lights.push([cw-.1,.012,.03,cx,H+1.478,zf+.16,0xffe6bd]);
      const sort=kind==='food'?'dish':kind==='bakery'?'bread':'cake';
      make.treats(cx,1.1,zf+.33,cw-.12,.4,sort,3); make.treats(cx,1.3,zf+.44,cw-.16,.2,kind==='cafe'?'bread':sort,1);
      if(kind==='cafe') make.coffeeBar(x+w*.16,.968,zb-.28,turned);
      if(kind==='food') for(let i=0;i<3;i++) { make.pot(x+w*.06+i*.52,.99,zb-.28,.17+.03*(i%2),.2+.05*(i%2)); soft.box(.44,.03,.44,x+w*.06+i*.52,H+.98,zb-.28,ink,{r:.012}); }
      if(kind==='bakery') { // Baskets with long loaves
        for(const u of [w*.12,w*.3]) { soft.object(x+u,zf,8); soft.turn([[.15,0],[.19,.2],[.2,.21],[.18,.205],[.15,.05],[0,.05]],x+u,H+.968,zb-.28,0xa8794a,{n:14,k:TIMBER});
          for(let i=0;i<6;i++) { const a=i*1.05; soft.tube([[x+u+Math.sin(a)*.07,H+1.02,zb-.28+Math.cos(a)*.07],[x+u+Math.sin(a)*.1,H+1.3,zb-.28+Math.cos(a)*.1],[x+u+Math.sin(a)*.13,H+1.53,zb-.28+Math.cos(a)*.13]],t=>.034*Math.sqrt(Math.max(.08,Math.sin(Math.PI*(.05+.9*t)))),[0xb97a3c,0xcf9850][i%2],{n:7,k:SATIN,cap:true,far:i<3}); } }
      }
      make.monitor(x+w*.3,1.058,zf+.42,0);
      const menus={cafe:[['아메리카노','4,500'],['카페라떼','5,000'],['바닐라라떼','5,500'],['녹차','4,500'],['레몬차','5,000'],['샌드위치','6,500']],
        bakery:[['단팥빵','2,000'],['소보로빵','2,000'],['크림빵','2,500'],['식빵','4,000'],['바게트','4,000'],['우유','2,000']],
        food:[['우동','7,000'],['김밥','4,500'],['비빔밥','9,500'],['돈가스','10,500'],['라면','5,000'],['국밥','9,500']]}[kind];
      const n=w>5?3:2;
      soft.object(x,zf,12);
      for(let i=0;i<n;i++) {
        const u=x+(i-(n-1)/2)*1.55;
        soft.box(1.5,.67,.05,u,H+2.27,zf+.53,ink,{r:.018}); for(const k of [-.55,.55]) soft.tube([[u+k,H+2.6,zf+.53],[u+k,H+3.36,zf+.53]],.008,ink,{n:4,far:false});
        print('menu-'+kind+i%2,1.45,.62,u,H+2.27,zf+.5,turned,b=>{
        b.fill(0,0,1,1,kind==='food'?'#3b1d12':'#1f1712'); b.fill(0,0,1,.02,'#caa876');
        menus.slice(i%2*3,i%2*3+3).forEach(([a,p],j)=>{ const y=.2+j*.3; b.c.fillStyle=['#8a5a34','#d9b27a','#5f7f4a'][(j+i)%3]; dot(b.c,b.W*.1,b.H*y,b.H*.1); b.text(a,.2,y,.17,'#f4ead9',.5,700,'left'); b.text(p,.95,y,.16,'#ffd58a',.26,700,'right'); }); });
      }
      for(let i=0;i<n+1;i++) make.lamp(x+(i-n/2)*(w-1.2)/n,1.78,zf+.2,kind==='cafe'?0x2f2a27:kind==='bakery'?0xb98950:0x8f2f22,.62);
    } else if(kind==='gifts'||kind==='pharmacy') {
      const gifts=kind==='gifts';
      if(!gifts) glazed(x,zf+.12,w-.24,1.4,-1);
      soft.object(x,zf,11);
      if(gifts) {
        for(let j=0;j<4;j++) soft.box(w-.4,.035,.36,x,H+.5+j*.5,zb-.2,oak,{r:.01,k:TIMBER});
        for(let i=0;i<=Math.ceil(w/1.3);i++) soft.box(.04,2.1,.36,x-w/2+.22+i*(w-.44)/Math.ceil(w/1.3),H+1.2,zb-.19,oak,{r:.01,k:TIMBER});
        for(let j=0;j<4;j++) for(let i=0,n=Math.floor((w-.7)/.27);i<n;i++) { const k=(i*7+j*5)%9; if(k<8) make.parcel(x+(i-(n-1)/2)*.27,.518+j*.5,zb-.2,.17+.02*(k%3),.12+.05*(k%4),.2,boxes[(i+j*2)%5],k%2?[0xd9b45a,0xf0e6d2,0xb63d35][k%3]:0); }
      } else shelves('pharmacy',x,H+.42,zb-.24,w-.45,5,.42,turned,.26);
      soft.object(x,zf,11);
      soft.box(w-.4,.4,.36,x,H+.2,zb-.2,gifts?oak:0xdfe4e1,{r:.015,k:gifts?TIMBER:SATIN});
      const cz=gifts?zf+.35:zf+1, cw=gifts?w-1.7:w-1, cx=x+(gifts?.6:0);
      soft.box(cw,.84,.56,cx,H+.43,cz,gifts?0x8a5b3a:white,{r:.04,k:gifts?TIMBER:SATIN,dim:[.66,1]}); soft.box(cw+.06,.05,.66,cx,H+.88,cz,gifts?0xb98a5c:0xd3dad6,{r:.022,k:gifts?TIMBER:SATIN});
      if(gifts) for(let i=0,n=Math.floor((cw-.3)/.36);i<n;i++) { const u=cx+(i-(n-1)/2)*.36, tall=1+i%3; for(let j=0;j<tall;j++) make.parcel(u,.905+j*.075,cz-.05,.26-.03*j,.07,.2-.02*j,boxes[(i*2+j)%5],j===tall-1?0xe9d6a4:0); }
      else {
        make.monitor(cx+cw*.3,.905,cz+.05,0);
        for(let i=0;i<8;i++) { soft.object(cx,cz,8); soft.turn([[.024,0],[.026,.01],[.026,.07],[.018,.08],[.02,.082],[.02,.1],[0,.102]],cx-cw*.35+i*.075,H+.905,cz-.18+.05*(i%2),[0xf0f2f0,0x8a5a2c,0x7fb08e][i%3],{n:9,k:SATIN}); }
        lights.push([.12,.42,.03,x-w/2+.42,H+2.2,zf+.02,0x35c46f],[.42,.12,.03,x-w/2+.42,H+2.2,zf+.02,0x35c46f]);
      }
    } else if(kind==='support') {
      glazed(x,zf+.12,w-.24,1.3,1);
      soft.object(x,zf,11);
      soft.box(w-1.6,.93,.5,x-.3,H+.47,zf+1.05,0x9aa7ad,{r:.04,k:SATIN,dim:[.68,1]}); soft.box(w-1.5,.05,.66,x-.3,H+.97,zf+1.05,white,{r:.022,k:SATIN});
      for(let i=0;i<3;i++) soft.box(.3,1.85,.34,x+w/2-.9+i*.32,H+.93,zb-.2,0x8b98a0,{r:.012,k:SATIN});
      make.monitor(x-.5,.995,zf+1.1,0);
      if(d>2.2) make.officeChair(x-.4,zf+1.75,turned,0x33475a);
      for(const k of [-.7,.5]) make.officeChair(x-.3+k,zf+.5,0,accent);
    } else if(kind==='toilets') {
      const tile=0xdfe6e6;
      // A tiled screen in the middle, with a way in on either side of it.
      soft.object(x,zf,12);
      soft.box(w*.3,2.6,.14,x,H+1.3,zf+.3,tile,{r:.02,k:TILE,dim:[.78,1]}); soft.box(.1,3.2,d-.5,x,H+1.6,mid+.2,tile,{r:.02,k:TILE});
      for(const k of [-1,1]) {
        const u=x+k*w*.31, col=k>0?'#2464a4':'#b8474d';
        lights.push([.05,2.5,.02,x+k*w*.152,H+1.35,zf+.225,hex(col)]);
        // Wash basins and a mirror seen through the entrance.
        soft.object(u,zf,12);
        soft.box(w*.3,.09,.46,u,H+.86,zb-.25,0xd6dad8,{r:.03,k:SATIN}); soft.box(w*.28,.5,.34,u,H+.42,zb-.2,0x8b6a4c,{r:.02,k:TIMBER});
        const n=w*.3>1.25?2:1;
        for(let i=0;i<n;i++) make.basin(u+(i-(n-1)/2)*.62,.905,zb-.26,turned);
        soft.object(u,zf,12);
        soft.box(w*.28+.06,.96,.03,u,H+1.62,zb-.02,steel,{r:.012,k:STEEL}); lights.push([w*.28,.9,.02,u,H+1.62,zb-.03,0x6d8087],[w*.26,.035,.05,u,H+2.16,zb-.06,0xfff4e0]);
        soft.box(.26,.34,.16,x+k*(w/2-.21),H+1.2,mid+.1,0xe7eaea,{r:.05,k:SATIN});
        print('wc-'+k,w*.13,.62,x+k*w*.074,H+1.75,zf+.226,turned,b=>{ b.fill(0,0,1,1,'#f3f6f6'); b.icon(k>0?'man':'woman',.5,.42,Math.min(.72,b.ratio*1.1),col,'#f3f6f6'); b.text(k>0?'남자 Men':'여자 Women',.5,.89,.14,col,.94,800); });
      }
    } else if(kind==='lockers'||kind==='vending') {
      const z=zf+.55;
      if(kind==='lockers') {
        const n=Math.floor((w-.3)/.46), pay=n>>1;
        soft.object(x,zf,10);
        soft.box(w-.2,2.32,.7,x,H+1.16,z+.36,0x4e5961,{r:.02}); soft.box(w-.2,.08,.66,x,H+.04,z+.35,ink,{r:.01});
        for(let i=0;i<n;i++) {
          const u=x+(i-(n-1)/2)*(w-.3)/n, dw=(w-.3)/n-.018;
          if(i===pay) { soft.box(.42,2.2,.05,u,H+1.14,z,0x2c3942,{r:.02,k:SATIN}); lights.push([.3,.24,.012,u,H+1.4,z-.036,0x33596b]); soft.box(.36,.3,.02,u,H+1.4,z-.024,ink,{r:.008}); soft.box(.2,.12,.05,u,H+1.1,z-.03,steel,{r:.02,k:STEEL}); soft.box(.12,.02,.02,u,H+.92,z-.03,ink,{r:.006,far:false}); continue; }
          let y=.08;
          for(const h of i%3?[.86,.6,.38,.38]:[.55,.55,.55,.55]) {
            soft.box(dw,h-.018,.045,u,H+y+h/2,z,(i+(y*10|0))%4?0xd9dcda:0x6f97ad,{r:.014,k:SATIN});
            soft.box(.05,.1,.022,u+dw/2-.05,H+y+h/2,z-.028,ink,{r:.01,far:false}); soft.turn([[.014,0],[.012,.01],[0,.012]],u+dw/2-.05,H+y+h/2+.02,z-.038,steel,{n:9,rx:-Math.PI/2,k:STEEL,far:false});
            print('number-'+((i*4+(y*4|0))%12),.07,.035,u-dw/2+.06,H+y+h-.05,z-.024,turned,b=>{ b.fill(0,0,1,1,'#26343d'); b.text(String(101+(i*4+(y*4|0))%12),.5,.54,.8,'#fff',.9,700); });
            if((i*3+(y*7|0))%5<2) lights.push([.018,.018,.01,u+dw/2-.05,H+y+h/2+.075,z-.025,0xe0483c]);
            y+=h+.005;
          }
        }
      } else for(let i=0;i<Math.floor((w-.3)/1.1);i++) make.vending(x+(i-(Math.floor((w-.3)/1.1)-1)/2)*1.12,z+.35,i,turned);
    }
  }
  // A glass front with a doorway: k is the side of the doorway.
  function glazed(x,z,w,door,k) {
    const a=x-w/2,b=x+w/2,at=x+k*w*.12,parts=[[a,at-door/2],[at+door/2,b]];
    soft.object(x,z,11);
    for(const [l,r] of parts) {
      if(r-l<.2) continue;
      const mid=(l+r)/2;
      panes.push([r-l,2.45,.03,mid,H+1.32,z,0xffffff]);
      soft.box(r-l,.1,.08,mid,H+.05,z,steel,{r:.02,k:STEEL});
      for(const u of [l+.02,r-.02]) soft.box(.05,2.6,.08,u,H+1.3,z,steel,{r:.018,k:STEEL});
      for(let i=1;i<(r-l)/1.5;i++) soft.box(.035,2.5,.05,l+i*(r-l)/Math.ceil((r-l)/1.5),H+1.3,z,steel,{r:.012,k:STEEL});
    }
    // Bar handles beside the doorway
    for(const q of [-1,1]) { const u=at+q*(door/2+.1); soft.tube([[u,H+.75,z-.02],[u,H+.8,z-.075],[u,H+1.35,z-.075],[u,H+1.4,z-.02]],.014,steel,{n:7,k:STEEL,far:false}); }
  }

  for(const s of layout.shops) {
    if(s.kind==='wall') {
      for(let i=0,n=Math.floor((s.w+.4)/2.2);i<n;i++) poster(s.x+(i-(n-1)/2)*2.2,back-.2,Math.PI,i+(s.side>0?2:0));
    } else unit(s);
  }
  function poster(x,z,angle,i,w=1.45,h=2.05,y=1.62) {
    const nx=Math.sin(angle),nz=Math.cos(angle),wide=Math.abs(nx)>.5;
    soft.place(x,H+y,z,angle,12); soft.box(w+.14,h+.14,.1,0,0,0,0x59656d,{r:.03,k:STEEL});
    print('poster-'+i%4,w,h,x+nx*.056,H+y,z+nz*.056,angle,posters[i%4]);
  }
  for(const [i,p] of layout.posters.entries()) poster(p.side*(half-.15),V(p.v),-p.side*Math.PI/2,i+(p.side>0?1:0));

  // Columns: stone foot, steel or timber shaft, screens facing the doors.
  for(const [i,c] of layout.columns.entries()) {
    const z=V(c.v),top=H+height;
    make.column(c.x,z,height,wood,wood?0x986440:0xdfdcd3);
    if(height>5.5) for(const k of [-1,1]) {
      make.screen(.62,1.5,c.x,2,z+k*.36,k>0?0:Math.PI,.12);
      print('screen-'+i%2,.62,1.5,c.x,H+2,z+k*.423,k>0?0:Math.PI,i%2?posters[0]:posters[3]);
    } else { make.screen(.5,.72,c.x,1.75,z-.32,Math.PI,.05); print('pillar',.5,.72,c.x,H+1.75,z-.348,Math.PI,b=>{ b.fill(0,0,1,1,'#fff'); b.fill(0,0,1,.24,'#1f4f86'); b.text('안내',.5,.125,.13,'#fff',.8,800); b.icon('info',.5,.52,.34,'#1f4f86','#ffffff'); b.text('도움이 필요하면 직원에게',.5,.8,.07,'#25323b',.92,700); b.text('Please ask our staff',.5,.9,.06,'#5c6a72',.9,500); }); }
  }

  // Waiting benches: a steel beam, shells for seat and back, arm rests.
  const fabric=wood?0x8a5a3c:accent;
  for(const [i,t] of layout.things.entries()) {
    const x=t.x,z=V(t.v);
    if(t.kind==='bench') {
      make.bench(x,z,t.n,SEAT,fabric);
      // Every third bench has sockets and a screen above it.
      if(i%3===0 && height>4.6) {
        const y=H+2.55;
        soft.place(x,H,z,0,14); soft.tube([[0,.05,0],[0,2.2,0]],.04,steel,{n:10,k:STEEL}); soft.box(1.36,.82,.09,0,y-H,0,ink,{r:.025});
        for(const s of [-1,1]) print('tv',1.26,.71,x,y,z+s*.05,s>0?0:Math.PI,b=>{ b.fill(0,0,1,1,'#16324a'); b.c.fillStyle='#7fb0cc'; dot(b.c,b.W*.27,b.H*.38,b.H*.22); b.c.fillStyle='#4f8a5b'; dot(b.c,b.W*.24,b.H*.36,b.H*.1); dot(b.c,b.W*.31,b.H*.45,b.H*.07);
          b.text('오늘의 날씨',.69,.27,.15,'#fff',.5,800); b.text('전국 대체로 맑음',.69,.47,.1,'#cfe2ee',.5,600); b.fill(0,.76,1,.24,'#b3392f'); b.text('뉴스  열차 안에서는 이어폰을 써 주세요',.5,.885,.11,'#fff',.94,700); });
      }
    } else if(t.kind==='desk') {
      const w=3.2;
      make.desk(x,z,wood?0x9b6f48:0xb98d62,true);
      for(const a of [0,Math.PI]) print('desk',w,.56,x,H+2.72,z-.1+(a?-.103:.103),a,b=>{ b.fill(0,0,1,1,yellow); b.icon('info',.12,.5,.72,'#1d3048',yellow); b.text('안내',.22,.38,.46,'#1d3048',.5,800,'left'); b.text('Information',.22,.77,.24,'#1d3048',.6,700,'left'); });
    } else if(t.kind==='bins') {
      make.bins(x,z);
    } else if(t.kind==='plant') {
      make.plant(x,z,wood);
    } else if(t.kind==='guide') {
      make.guideFrame(x,z-.2);
      print('guide',1.98,1.48,x,H+1.6,z-.152,0,plan(layout));
    } else if(t.kind==='atm') {
      make.atm(x,z);
      print('atm',.74,.24,x,H+1.79,z+.294,0,b=>{ b.fill(0,0,1,1,'#17405f'); b.text('현금 ATM',.5,.38,.44,'#fff',.9,800); b.text('Cash',.5,.78,.26,'#cfe0ec',.8,600); });
    } else if(t.kind==='aed') {
      make.aed(x,z-.2);
      print('aed',.4,.58,x,H+1.31,z-.087,0,b=>{ b.fill(0,0,1,1,'#c8352c'); b.icon('heart',.5,.38,.5,'#fff','#c8352c'); b.text('AED',.5,.75,.2,'#fff',.9,800); b.text('자동심장충격기',.5,.91,.1,'#fff',.94,700); });
    } else if(t.kind==='vend') { for(const k of [0,1]) if(k*1.02<t.w-.7) make.vending(x-.46+k*1.04-(t.w<1.5?-.46:0),z,k+1,0); }
    else if(t.kind==='kiosk') { for(const k of [-.4,.4]) make.kiosk(x+k,z,accent,0); }
    else if(t.kind==='phone') for(const k of [-.32,.32]) make.phone(x+k,z);
  }

  // Overhead direction signs: from the doors, and back from the trains.
  const lead=layout.lead>0?'left':'right', other=layout.lead>0?'right':'left';
  const has=kind=>layout.shops.find(s=>s.kind===kind), wc=has('toilets'), shop=has('store') || has('vending') || has('cafe');
  // A departure board that hangs to one side (rail-terminal.js) needs a shorter sign beside it.
  const roof=station.hub.plan?.ceiling, beside=roof && !['truss','gallery','pillars'].includes(roof), long=half>15 && !beside;
  const wide=long?5.6:3.9, tall=long?.62:.42, y=H+(height>5.5?3.62:3.02), z=V(Math.min(layout.span*.3,5.2));
  soft.object(0,z,30); soft.box(wide+.1,tall+.1,.155,0,y,z,ink,{r:.035});
  for(const k of [-1,1]) soft.tube([[k*wide*.42,y+tall/2,z],[k*wide*.42,H+height,z]],.028,steel,{n:8,k:STEEL});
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
  print('fare',7.6,.86,0,H+.021,gate,Math.PI,b=>{ b.fill(0,0,1,1,'#f2c230'); b.text('운임경계선',.27,.5,.6,'#1b2229',.4,800); b.text('고객신뢰선',.64,.34,.3,'#1b2229',.19,800); b.text('PAID AREA',.64,.74,.26,'#1b2229',.19,800); b.text('승차권을 확인하세요',.87,.36,.22,'#1b2229',.22,700); b.text('Have your ticket ready',.87,.72,.18,'#1b2229',.22,600); },-Math.PI/2);
  for(const k of [-1,1]) {
    const x=k*3.95;
    soft.place(x,H,gate,0,12); soft.box(.36,1.2,.16,0,.6,0,0x2b3a46,{r:.05,k:SATIN}); soft.turn([[.25,0],[.25,.015],[.2,.04],[0,.045]],0,0,0,steel,{n:18,k:STEEL});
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
export function createLuggage(T,scene) {
  // A ribbed hard case with rounded edges, a pulled-out handle and four castors.
  const s=softShapes(T), holder=new T.Group();
  s.object(0,0,Infinity);
  s.box(.38,.56,.25,0,.35,0,0xffffff,{r:.05});
  for(let i=0;i<5;i++) for(const k of [-1,1]) s.box(.02,.48,.012,-.12+i*.06,.35,k*.126,0xdedede,{r:.006});
  s.box(.385,.012,.255,0,.35,0,0x6a6a6a,{r:.004,ry:0}); s.box(.012,.565,.255,0,.35,0,0x8a8a8a,{r:.004});
  s.tube([[-.09,.6,.07],[-.09,1.0,.07],[-.075,1.03,.07],[.075,1.03,.07],[.09,1.0,.07],[.09,.6,.07]],.011,0x9a9a9a,{n:6});
  s.box(.17,.028,.034,0,1.03,.07,0x222222,{r:.012}); s.tube([[-.06,.63,0],[-.05,.66,0],[.05,.66,0],[.06,.63,0]],.009,0x222222,{n:5});
  for(const a of [-1,1]) for(const b of [-1,1]) { s.box(.04,.03,.05,a*.14,.062,b*.085,0x222222,{r:.01}); s.tube([[a*.14-.014,.028,b*.085],[a*.14+.014,.028,b*.085]],.028,0x222222,{n:9,cap:true}); }
  const mesh=s.build(null,holder), {geometry}=mesh;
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
