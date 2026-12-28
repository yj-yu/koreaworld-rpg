import { restCanvas, redraw } from '../lib/canvas-rest.js';
// Station nameplates, directional light boxes and LED displays are different
// objects. Paint each at its physical aspect ratio. Shrink type uniformly
// for long destinations and never use fillText's width scaling.
const paper='#eef0e9', ink='#20262a', yellow='#ffc932';
const grey='#394349';

// Numbered exits around the middle of their bounding box, north up, in units
// of the board height. x and z are metres, k scales them. Markers which would
// cover each other or the station name are nudged apart, so dense ones are approximate.
export function exitMap(list) {
  const exits=list.filter(e=>e[3]).sort((a,b)=>parseFloat(a[3])-parseFloat(b[3])).slice(0,16);
  if(!exits.length) return {at:[],k:.004};
  const mid=j=>(Math.min(...exits.map(e=>e[j]))+Math.max(...exits.map(e=>e[j])))/2;
  const lat=mid(0), lon=mid(1), east=111320*Math.cos(lat*Math.PI/180);
  const at=exits.map(e=>({no:e[3],x:(e[1]-lon)*east,z:(lat-e[0])*110950}));
  const k=Math.min(.0044,...at.map(p=>.33/Math.max(1,Math.abs(p.x))),...at.map(p=>.29/Math.max(1,Math.abs(p.z))));
  for(const p of at) { p.u=p.x*k; p.v=p.z*k; }
  for(let pass=0;pass<240;pass++) {
    let moved=false;
    at.forEach((p,i)=>{
      for(const q of at.slice(i+1)) {
        const d=Math.hypot(q.u-p.u,q.v-p.v);
        if(d>=.0735) continue;
        const a=d>1e-5?Math.atan2(q.v-p.v,q.u-p.u):i, gap=(.0745-d)/2;
        p.u-=gap*Math.cos(a); p.v-=gap*Math.sin(a);
        q.u+=gap*Math.cos(a); q.v+=gap*Math.sin(a);
        moved=true;
      }
      if(Math.abs(p.u)<.182 && Math.abs(p.v)<.082) { p.v=p.v<0?-.083:.083; moved=true; }
      p.u=Math.max(-.35,Math.min(.35,p.u)); p.v=Math.max(-.33,Math.min(.31,p.v));
    });
    if(!moved) break;
  }
  return {at,k};
}
export function makePlate(T,parent,kind,w,h,x,y,z,angle=0) {
  const canvas=document.createElement('canvas');
  const density=kind==='banner'?102:kind==='speed' || kind==='cabRoute'?1400:['caution','boarding'].includes(kind)?768:['coachScreen','safety','crew'].includes(kind)?640:kind==='info'?360:320;
  canvas.width=Math.min(1536,Math.round(w*density));
  canvas.height=Math.round(canvas.width*h/w);
  const c=canvas.getContext('2d'), W=canvas.width,H=canvas.height;
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
    map:texture,toneMapped:false,alphaTest:.45
  }));
  panel.name='metro-sign-'+kind;
  parent.add(panel);
  panel.position.set(x,y,z);
  panel.rotation.y=angle;
  function text(value,cx,cy,width,height,colour,weight=700) {
    if (!value) return;
    const font=' "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
    const size=Math.floor(H*height);
    c.font=weight+' '+size+'px'+font;
    const fit=Math.min(1,W*width/Math.max(1,c.measureText(value).width));
    if (fit<1) c.font=weight+' '+Math.floor(size*fit)+'px'+font;
    c.fillStyle=colour;
    c.fillText(value,W*cx,H*cy);
  }
  function box(a,b,u,v,colour) {
    c.fillStyle=colour;
    c.fillRect(W*a,H*b,W*u,H*v);
  }
  function disc(cx,cy,r,colour) {
    c.fillStyle=colour;
    c.beginPath();
    c.arc(cx*W,cy*H,r*H,0,Math.PI*2);
    c.fill();
  }
  function capsule(pad,colour) {
    const r=.5-pad;
    box(.5*H/W,pad,1-H/W,2*r,colour);
    for (const cx of [.5*H/W,1-.5*H/W]) disc(cx,.5,r,colour);
  }
  function arrow(x,colour,side=0) {
    c.save();
    c.translate(W*x,H*.5);
    c.scale(H,H);
    if(side) c.rotate(side*Math.PI/2);
    c.strokeStyle=colour;
    c.lineWidth=.065;
    c.beginPath();
    c.moveTo(0,.245); c.lineTo(0,-.235);
    c.moveTo(-.21,-.03); c.lineTo(0,-.24); c.lineTo(.21,-.03);
    c.stroke();
    c.restore();
  }
  // Mainline routes go by the train's name. Their codes are only the game's own.
  const route=line=>({ktx:'KTX',srt:'SRT',mugunghwa:'무궁화'})[line.brand] || line.id;
  function badge(id,cx,col,r,line) {
    disc(cx,.5,r,col);
    text(line?.id===id ? route(line) : id,cx,.518,1.68*r*H/W,.34,paper,800);
  }
  function frame(bg) {
    box(0,0,1,1,'#30383a');
    box(.005,.021,.99,.956,'#818888');
    box(.009,.039,.982,.913,bg);
  }
  // Wall board as at Suyu: a blue heading over three glazed sheets. The map
  // sheet plots the exits from the station data. No streets are drawn, as none are known here.
  function info(stop,run,line,index) {
    const blue='#1f3f93', pale='#f3f3ec', rule='#c9cdc8', col=line.color;
    box(0,0,1,1,'#8d9598');
    box(.008,.012,.984,.158,blue);
    disc(.055,.091,.052,paper);
    text('i',.055,.095,.03,.088,blue,900);
    text('역 주변 안내도',.27,.093,.33,.088,paper,800);
    text('Station Area Guide',.592,.096,.24,.05,paper,500);
    text(stop.labelName || stop.name,.853,.074,.25,.074,paper,800);
    text(stop.signEn,.853,.136,.25,.036,paper,500);
    for(const [x,w] of [[.012,.226],[.25,.5],[.762,.226]]) box(x,.187,w,.795,pale);

    // Stops either side on the line that calls here.
    const order=run.order, first=Math.max(0,Math.min(index-4,order.length-9));
    const stops=order.slice(first,first+9);
    box(.012,.187,.226,.072,col);
    text(line.name || line.id,.125,.226,.2,.046,paper,800);
    const pitch=.7/Math.max(1,stops.length), top=.272+pitch/2;
    box(.045,top,.011,pitch*(stops.length-1),col);
    stops.forEach((s,i)=>{
      const v=top+pitch*i, here=first+i===index;
      disc(.0505,v,here?.024:.017,here?'#d0322e':col);
      disc(.0505,v,here?.011:.008,pale);
      text(s.labelName || s.name,.15,v-.012,.16,here?.045:.036,here?'#ad291f':ink,here?800:600);
      text(s.signEn,.15,v+.021,.16,.02,grey,500);
    });

    const {at,k:scale}=exitMap(stop.exits || []), k=scale*H, n=at.length || 1;
    const cx=.5*W, cy=.585*H;
    c.save();
    c.beginPath(); c.rect(W*.25,H*.187,W*.5,H*.795); c.clip();
    c.strokeStyle='#dfe4dc'; c.lineWidth=H*.004;
    for(let m=-600;m<=600;m+=50) {
      c.beginPath(); c.moveTo(cx+m*k,0); c.lineTo(cx+m*k,H); c.moveTo(0,cy+m*k); c.lineTo(W,cy+m*k); c.stroke();
    }
    c.lineWidth=H*.013; c.strokeStyle='#a9b6c6';
    for(const p of at) { c.beginPath(); c.moveTo(cx,cy); c.lineTo(cx+p.u*H,cy+p.v*H); c.stroke(); }
    c.restore();
    box(.415,.54,.17,.09,col);
    text(stop.labelName || stop.name,.5,.588,.16,.062,paper,800);
    for(const p of at) {
      const u=(cx+p.u*H)/W, v=(cy+p.v*H)/H;
      disc(u,v,.036,ink); disc(u,v,.031,yellow);
      text(p.no,u,v+.004,.034,.042,ink,800);
    }
    text('N',.727,.225,.03,.042,ink,800);
    c.fillStyle=ink; c.beginPath(); c.moveTo(W*.727,H*.247); c.lineTo(W*.717,H*.298); c.lineTo(W*.737,H*.298); c.fill();
    box(.262,.953,50*k/W,.008,ink);
    text('50 m',.262+25*k/W,.93,.08,.03,ink,600);

    // Which way each numbered exit lies from the middle of the station.
    box(.762,.187,.226,.072,yellow);
    text('나가는 곳 Exit',.875,.226,.2,.043,ink,800);
    const ways=['동쪽 E','남동쪽 SE','남쪽 S','남서쪽 SW','서쪽 W','북서쪽 NW','북쪽 N','북동쪽 NE'];
    const step=Math.min(.082,.69/n);
    at.forEach((p,i)=>{
      const v=.272+step*(i+.5);
      box(.774,v+step*.48,.2,.003,rule);
      disc(.795,v,Math.min(.03,step*.42),yellow);
      text(p.no,.795,v+.003,.036,Math.min(.04,step*.62),ink,800);
      text(ways[(Math.round(Math.atan2(p.z,p.x)*4/Math.PI)+8)%8],.892,v+.003,.14,Math.min(.036,step*.56),ink,600);
    });
  }
  let previous;
  function paint(main,sub,line,code) {
    if (previous && previous.main===main && previous.sub===sub &&
        previous.line===line && previous.code===code) return;
    previous={main,sub,line,code};
    redraw(texture);
    draw(previous);
    texture.needsUpdate=true;
  }
  function draw({main,sub,line,code}) {
    // A canvas that was let go has forgotten these two.
    c.textBaseline='middle';
    c.textAlign='center';
    const col=line?.color || grey;
    c.clearRect(0,0,W,H);
    if(kind==='banner') {
      // A skyline cut from layered mountain silhouettes, below the title.
      box(0,0,1,1,col);
      text(main,.5,.183,.85,.122,paper,800);
      text(sub,.5,.29,.88,.051,paper);
      disc(.7,.564,.105,'#edac61');
      for(let j=0;j<3;j++) {
        c.fillStyle=['#92bfc1','#4e909a','#183c56'][j];
        c.beginPath();c.moveTo(0,H);
        for(let i=0;i<=15;i++) c.lineTo(W*i/15,H*(.66+j*.105+.042*Math.cos(.7*i+j*3)+.012*Math.sin(i*17)));
        c.lineTo(W,H);c.closePath();c.fill();
      }
      // The tower on Namsan belongs to the capital only.
      if(['서울역','용산역','영등포역','청량리역','수서역'].includes(main)) {
        box(.314,.435,.014,.24,paper);box(.29,.51,.062,.038,paper);
        box(.307,.54,.028,.135,paper);
      }
    } else if(kind==='departures') {
      // main: up to six trains, sub: the time of day in the game.
      box(0,0,1,1,'#2a3238'); box(.006,.02,.988,.96,'#080d12');
      box(.006,.02,.988,.15,'#123a5e');
      text('출발 안내',.105,.097,.17,.098,'#ffffff',800);
      text('Departures',.262,.1,.13,.066,'#bcd3e4',600);
      text(sub || '',.925,.1,.12,.106,'#ffe08a',800);
      for(const [i,[ko,en]] of [['열차','Train'],['행선지','To'],['타는 곳','Track'],['출발','Departs']].entries()) {
        text(ko,[.16,.47,.7,.885][i],.205,.12,.05,'#8fa6b6',700);
        text(en,[.235,.535,.765,.95][i],.207,.09,.038,'#667c8b',500);
      }
      main.forEach((row,i)=>{
        const cy=.3+i*.118;
        if(i%2===0) box(.006,cy-.057,.988,.114,'#111b24');
        const [brand,...rest]=row.name.split(' '), tone={KTX:'#1b62ae',SRT:'#7a3f7c'}[brand] || '#b5402f';
        box(.022,cy-.042,.115,.084,tone);
        text(brand,.0795,cy+.003,.105,.064,'#ffffff',800);
        text(rest.join(' '),.235,cy+.002,.175,.066,'#dfe8ee',600);
        text(row.dest,.495,cy,.23,.086,'#ffdf7a',800);
        text(String(row.number),.725,cy,.1,.086,'#ffffff',800);
        text(row.wait?row.wait+'초':'승차 중',.905,cy,.15,.076,row.wait?'#ffffff':'#69f0b4',700);
      });
    } else if(kind==='rail-name') {
      text(main,.5,.345,.96,.61,paper,800);
      text(sub,.5,.81,.94,.25,paper,600);
    } else if(kind==='rail-entry') {
      frame(col);
      text(main,.325,.507,.55,.624,paper,800);
      box(.615,.184,.005,.632,paper);
      text(sub,.797,.501,.33,.35,paper);
    } else if(kind==='neighbours') {
      // Looking from the platform, positive track X runs to the left.
      box(0,0,1,1,'#e2e7e6');
      function neighbour(stop,x) {
        if(!stop) return;
        badge(stop.codes?.[line.id] || line.id,x-.091,col,.121,line);
        text(stop.labelName,x+.019,.393,.162,.216,ink);
        text(stop.signEn,x+.019,.667,.162,.119,grey,500);
      }
      neighbour(sub,.141);
      neighbour(code,.863);
      if(sub) {
        c.beginPath();
        c.strokeStyle=ink;
        c.lineWidth=H*.027;
        c.moveTo(.313*W,.5*H); c.lineTo(.269*W,.5*H);
        c.moveTo(.285*W,.365*H); c.lineTo(.269*W,.5*H); c.lineTo(.285*W,.635*H);
        c.stroke();
      }
      badge(main.codes?.[line.id] || line.id,.374,col,.194,line);
      text(main.labelName,.493,.508,.169,.372,ink,800);
      text(main.signEn,.661,.52,.154,.16,grey,600);
    } else if(kind==='caution') {
      capsule(.012,'#493838');
      c.beginPath();
      c.moveTo(W*.166,H*.174); c.lineTo(W*.07,H*.768); c.lineTo(W*.264,H*.768);
      c.closePath(); c.fillStyle=yellow; c.fill();
      text('!',.166,.568,.076,.407,ink,900);
      text('발빠짐 주의',.594,.384,.598,.344,yellow,800);
      text('Watch your step',.594,.716,.604,.173,paper,600);
    } else if(kind==='boarding') {
      // Centre lane is for alighting. Wait for the train on either side.
      for(const [x,d] of [[.137,1],[.5,-1],[.863,1]]) {
        c.fillStyle=d>0?ink:'#486c51';
        c.beginPath(); c.moveTo(W*x,H*(.5-d*.393));
        c.lineTo(W*(x-.063),H*(.5+d*.393));
        c.lineTo(W*(x+.063),H*(.5+d*.393)); c.closePath(); c.fill();
      }
      box(.21,.163,.158,.674,ink);
      text(main,.289,.526,.126,.46,paper,800);
    } else if(kind==='station') {
      capsule(0,'#182327');
      capsule(.016,col);
      capsule(.078,'#a8b4ae');
      capsule(.094,paper);
      badge(code || line.id,.14,col,.295,line);
      if(code==='214' && line.id==='2') {
        text(main,.399,.374,.297,.355,ink,800);
        text('(동서울터미널)',.698,.391,.322,.165,ink,600);
        text(sub,.4,.67,.302,.158,grey,700);
        text('(Dongseoul Bus Terminal)',.703,.676,.323,.127,grey,500);
      } else {
        text(main,.56,.36,.62,.378,ink,800);
        text(sub,.56,.694,.64,.202,grey,600);
      }
    } else if(kind==='info') {
      info(main,sub,line,code);
    } else if (kind==='fire') {
      box(0,0,1,1,'#bac1c1');
      text(main,.5,.357,.89,.59,'#a61810');
      text(sub,.5,.794,.88,.188,'#92302a');
    } else if(kind==='exitPost') {
      const bright=sub==='yellow',type=bright?ink:paper;
      box(0,0,1,1,bright?yellow:ink);
      text('↖',.5,.147,.68,.119,type);
      text('나가는 곳',.5,.289,.89,.054,type);
      text('Exit',.5,.344,.82,.049,type,500);
      box(.174,.407,.652,.103,bright?ink:yellow);
      text(main,.5,.459,.58,.083,bright?yellow:ink);
    } else if(kind==='exit') {
      frame(ink);
      box(.01,.04,.227,.91,yellow);
      arrow(.12,ink,code);
      text('나가는 곳',.48,.367,.412,.356,yellow);
      text('Exit',.48,.73,.36,.227,paper,500);
      box(.747,.146,.207,.703,yellow);
      text(main,.85,.526,.186,.537,ink,800);
    } else if(kind==='speed') {
      // Dial with a digital readout, and the brake pressure beside it.
      const limit=Math.ceil((line?.maxKmh ?? 300)/300)*300, cx=.3*W, cy=.56*H, r=.4*H;
      const angle=v=>Math.PI*(.8+1.4*Math.min(1,v));
      box(0,0,1,1,'#0b1216');
      c.lineCap='butt';
      c.lineWidth=H*.05; c.strokeStyle='#243640';
      c.beginPath(); c.arc(cx,cy,r,angle(0),angle(1)); c.stroke();
      c.strokeStyle='#61dda3';
      c.beginPath(); c.arc(cx,cy,r,angle(0),angle(main/limit)+.001); c.stroke();
      for(let i=0;i<=30;i++) {
        const a=angle(i/30),big=i%5===0,q=r*(big?.8:.87);
        c.lineWidth=H*(big?.014:.007); c.strokeStyle='#cfdde2';
        c.beginPath(); c.moveTo(cx+q*Math.cos(a),cy+q*Math.sin(a));
        c.lineTo(cx+r*.92*Math.cos(a),cy+r*.92*Math.sin(a)); c.stroke();
        if(i%10===0) text(String(Math.round(limit*i/30)),(cx+r*.62*Math.cos(a))/W,(cy+r*.62*Math.sin(a))/H,.1,.075,'#9fb5bf',500);
      }
      const a=angle(main/limit);
      c.lineWidth=H*.018; c.strokeStyle='#ff8a3c';
      c.beginPath(); c.moveTo(cx+r*.44*Math.cos(a),cy+r*.44*Math.sin(a));
      c.lineTo(cx+r*.95*Math.cos(a),cy+r*.95*Math.sin(a)); c.stroke();
      text(String(main),.3,.6,.2,.24,'#eefffa');
      text('km/h',.3,.78,.14,.085,'#9fb5bf',500);
      text('열차 속도',.3,.93,.25,.075,'#9fb5bf',500);
      box(.6,.1,.003,.8,'#2b3d46');
      // Main reservoir and brake cylinder, in bar.
      for(const [j,name,value,colour] of [[0,'MR',9,'#5db4e6'],[1,'BC',sub || 0,'#f2b14a']]) {
        const u=.68+j*.15;
        text(name,u+.03,.13,.1,.085,'#9fb5bf',600);
        box(u,.21,.06,.58,'#1b2a32');
        box(u,.21+.58*(1-value/10),.06,.58*value/10,colour);
        for(let i=0;i<=5;i++) box(u+.066,.21+.58*i/5-.004,.014,.008,'#7f959f');
        text(value.toFixed(1),u+.03,.88,.1,.095,'#eefffa');
      }
    } else if(kind==='cabRoute') {
      box(0,0,1,1,'#0b1216');
      box(0,0,1,.17,'#1a2d38');
      box(0,0,.02,.17,col);
      text(line?.name,.19,.09,.3,.092,'#e6f1f4',600);
      text(sub?'정차 중':'운행 정보',.8,.09,.34,.092,sub?'#f9be68':'#aabfc6',600);
      text(main,.5,.37,.88,.215,'#f2fbf8',800);
      // The set seen from above: cab ends, cars and the state of the doors.
      for(let i=0;i<3;i++) {
        const u=.1+i*.272;
        box(u,.58,.256,.18,'#35505c');
        box(u+.006,.594,.244,.152,'#16262e');
        text(String(i+1),u+.128,.672,.05,.095,'#cfdde2',600);
        for(let d=0;d<4;d++) box(u+.024+d*.058,.745,.036,.03,sub?'#f9be68':'#4dbd86');
      }
      text('출입문',.17,.885,.16,.085,'#9fb5bf',500);
      text(sub?'열림':'닫힘',.35,.885,.16,.095,sub?'#f9be68':'#61dda3');
      text('차상 신호',.62,.885,.2,.085,'#9fb5bf',500);
      disc(.79,.885,.034,'#61dda3');
    } else if(kind==='coachScreen') {
      box(0,0,1,1,'#0d1a28');
      box(0,0,1,.16,'#1d4e7c');
      text(main,.5,.42,.92,.2,'#ffffff',800);
      text(sub,.5,.7,.92,.1,'#b9d4e8',500);
      box(.06,.86,.88,.012,'#3c617f');
    } else if(kind==='safety') {
      // Notice by the gangway: what to do in an emergency.
      box(0,0,1,1,'#aab3b6'); box(.012,.009,.976,.982,'#f4f4ef');
      box(.012,.009,.976,.13,'#b3241d');
      text('비상시 행동 요령',.5,.077,.86,.062,paper,800);
      for(const [i,[head,line2]] of [['비상통화장치로 알리기','Call the driver'],['소화기 사용하기','Use the extinguisher'],
        ['비상 손잡이로 문 열기','Open the door by hand'],['안내에 따라 대피하기','Follow directions out']].entries()) {
        const v=.2+i*.195;
        box(.05,v,.9,.165,i%2?'#e6ebea':'#dfe7ec');
        c.fillStyle='#b3241d'; c.beginPath(); c.arc(W*.15,H*(v+.0825),H*.052,0,Math.PI*2); c.fill();
        text(String(i+1),.15,v+.086,.1,.062,paper,800);
        text(head,.6,v+.06,.66,.043,ink,700);
        text(line2,.6,v+.115,.66,.03,grey,500);
      }
    } else if(kind==='crew') {
      box(0,0,1,1,'#30383a'); box(.01,.04,.98,.92,paper);
      text('운전실',.5,.32,.9,.4,'#b3241d',800);
      text('관계자 외 출입금지',.5,.72,.9,.26,ink,600);
    } else if(kind==='priority') {
      box(0,0,1,1,'#e4b53a');
      text('교통약자석',.3,.52,.5,.62,ink,800);
      text('Priority seats',.74,.54,.42,.44,ink,600);
    } else if(kind==='headcode') {
      frame('#181f21');
      text(sub,.186,.52,.295,.58,'#b9edb3');
      text(main,.651,.52,.625,.711,'#ff9a49');
    } else if(kind==='route') {
      frame(paper);
      const span=.94/main.length;
      box(.03,.62,.94,.086,col);
      main.forEach((name,i)=>{
        const x=.03+span*(i+.5);
        disc(x,.66,i===sub ? .166 : .121,i===sub?'#d0322e':col);
        disc(x,.66,.067,paper);
        text(name,x,.344,span*.916,.26,i===sub?'#ad291f':ink,600);
      });
    } else if(kind==='led') {
      frame('#101915');
      text(main,.5,.331,.9,.41,'#f8d980');
      text(sub,.5,.735,.92,.243,'#b6dcc7',500);
      for(let i=2;i<H-2;i+=3) box(.01,i/H,.98,.65/H,'#111b1750');
    } else if(kind==='change') {
      frame('#22252b');
      arrow(.071,paper);
      badge(line.id,.208,col,.322,line);
      text(main,.493,sub?.35:.51,.38,.339,paper);
      text(sub,.493,.719,.38,.197,'#ccd1d1',500);
      box(.713,.176,.003,.648,'#818888');
      text('갈아타는 곳',.852,.369,.24,.218,paper);
      text('Transfer',.852,.689,.24,.164,'#ccd1d1',500);
    } else if(kind==='platform' || kind==='passage') {
      frame(paper);
      box(.01,.04,.233,.91,col);
      disc(.126,.5,.324,paper);
      text(route(line),.126,.515,route(line).length>2?.12:.162,.433,ink,800);
      text(main,.548,.37,.545,.334,ink);
      text(sub,.548,.726,.55,.195,grey,500);
      arrow(.91,ink,kind==='platform'?code:0);
    } else {
      frame(ink);
      text(main,.5,.357,.89,.366,paper);
      text(sub,.5,.721,.9,.211,'#b8c9cc',500);
    }
    if(['boarding','caution','speed','cabRoute','coachScreen','safety','priority','crew'].includes(kind)) return;
    // A broad highlight under the diffuser lip and a shaded bottom seam.
    for(let i=0;i<8;i++) {
      const pad=kind==='station'?.5*H/W:.012;
      box(pad,.03+i*.015,1-2*pad,.016,'rgba(255,255,255,'+(.155-.018*i)+')');
      box(pad,.968-i*.01,1-2*pad,.011,'rgba(0,0,0,'+(.18-.02*i)+')');
    }
  }
  // One station and its train have more than a hundred plates, about 100 MB of canvases.
  restCanvas(texture,{paint:()=>{ if(previous) draw(previous); }});
  return {panel,paint};
}

// Each wing repeats the same station name and five-stop route. Keep the
// meshes independently cullable, but give the whole hall one pair of
// canvases. The return platform and the next station own their own pair.
export function hallBoards(T, parent, station, line, half, H, bay, atRear) {
  const copies = [];
  let title, route, labels, selected;
  function copy(source, x) {
    const panel = new T.Mesh(source.geometry, source.material);
    panel.name = source.name;
    panel.position.set(x, source.position.y, source.position.z);
    panel.rotation.y = source.rotation.y;
    parent.add(panel);
    copies.push(panel);
  }
  function wing(side, serviceBoard) {
    const limit = half - (side > 0 && half > 11 ? 6.45 : 3.65);
    for (let x = 6.25; x < limit; x += 26.4) {
      // Slide a service board along the wing to clear a doorway.
      const u = [0, 2.2, 4.4, 6.6, 8.8].map(d => side * (x + d))
        .find(u => !atRear(u, 4) && Math.abs(u) < limit);
      if (u == null) continue;
      serviceBoard(u);
      if (title) {
        copy(title.panel, u);
        copy(route.panel, u);
      } else {
        title = makePlate(T, parent, 'station', 2.84, .6, u, H + 2.29, bay - .076, Math.PI);
        title.paint(station.name, station.signEn, line, station.codes?.[line.id]);
        route = makePlate(T, parent, 'route', 3, .63, u, H + 1.56, bay - .077, Math.PI);
      }
    }
  }
  function dock(order, index) {
    if (!route || order[index] !== station) return;
    const start = Math.max(0, Math.min(index - 2, order.length - 5));
    const name = s => s.labelName || s.name;
    if (selected === index - start && labels.length === Math.min(5, order.length) &&
        labels.every((label, i) => label === name(order[start + i]))) return;
    labels = order.slice(start, start + 5).map(name);
    selected = index - start;
    route.paint(labels, selected, line);
  }
  // The hall's normal scene teardown disposes both originals exactly once.
  function releaseCopies() {
    for (const panel of copies) panel.removeFromParent();
    copies.length = 0;
  }
  return { wing, dock, releaseCopies };
}
