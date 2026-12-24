import { restCanvas } from '../lib/canvas-rest.js';

// Things that stand against the walls of a fare hall: light boxes, lockers,
// a certificate machine, hydrant, maps and benches. All bodies join the
// hall's own box batch. Every printed face shares one atlas, so the whole
// hall costs a single extra draw. Layout and sizes are estimates. The
// posters are our own public notices, never real campaigns or brands.
const W=1024, H=368;
const cells={
  spring:[0,0,320,180],rail:[320,0,320,180],books:[640,0,320,180],aed:[962,0,62,180],
  network:[0,184,300,184],area:[304,184,184,184],lifts:[492,184,120,184],quiet:[616,184,120,184],
  lockers:[740,184,284,42],civic:[740,230,284,42],hydrant:[740,276,120,42],screen:[864,276,100,88],
  locker:[740,322,120,46]
};
const steel=0x8394a0, ink=0x252f37, pale=0xdfe2df, red=0xb8322c;

function draw(c) {
  const font=' "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
  c.textAlign='center';
  c.textBaseline='middle';
  const box=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h);};
  const disc=(x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
  const text=(s,x,y,size,f,weight=700)=>{c.font=weight+' '+size+'px'+font;c.fillStyle=f;c.fillText(s,x,y);};
  function hill(x,w,y,h,f,seed) {
    c.fillStyle=f;c.beginPath();c.moveTo(x,180);
    for(let i=0;i<=32;i++) c.lineTo(x+w*i/32,y-h*(.5+.5*Math.sin(i*.31+seed))-h*.18*Math.sin(i*.83+seed*2));
    c.lineTo(x+w,180);c.fill();
  }
  // Spring walk along the river.
  box(0,0,320,180,'#f7dfe1');
  disc(258,46,21,'#fff6e6');
  c.save();c.beginPath();c.rect(0,0,320,180);c.clip();
  hill(0,320,122,30,'#b9cdb8',1);hill(0,320,142,22,'#86ab92',3.4);
  box(0,148,320,32,'#7fb0c4');box(0,158,320,3,'#a8cddb');box(0,169,320,2,'#a8cddb');
  c.strokeStyle='#6b4b45';c.lineWidth=5;c.beginPath();c.moveTo(328,118);c.quadraticCurveTo(268,78,212,92);c.stroke();
  for(let i=0;i<64;i++) disc(212+(i*37%112),72+(i*53%50)+(i%3)*3,4+i%4,['#f3a9ba','#f8c6d0','#ea8da4'][i%3]);
  c.restore();
  text('봄, 걸어서 만나요',108,42,25,'#5d3a45',800);
  text('A spring walk by the river',105,68,12,'#83606a',600);
  // Hold the handrail.
  box(320,0,320,180,'#124a6b');
  for(let i=0;i<7;i++) box(320+150+i*25,150-i*17,200,32,i%2?'#1d6187':'#19577b');
  c.strokeStyle='#ffc932';c.lineWidth=8;c.lineCap='round';c.beginPath();c.moveTo(462,118);c.lineTo(622,9);c.stroke();
  disc(505,34,12,'#f3f3ec');c.strokeStyle='#f3f3ec';c.lineWidth=15;c.beginPath();c.moveTo(505,59);c.lineTo(507,92);c.stroke();
  c.lineWidth=8;c.beginPath();c.moveTo(508,62);c.lineTo(530,72);c.moveTo(505,95);c.lineTo(499,122);c.moveTo(509,95);c.lineTo(521,112);c.stroke();
  text('손잡이를',384,48,27,'#ffffff',800);text('꼭 잡아 주세요',398,82,22,'#ffc932',800);
  text('Hold the handrail',392,112,12,'#bfd8e4',600);
  // One book on the way home.
  box(640,0,320,180,'#efe6d2');box(640,142,320,38,'#c98e54');
  for(let i=0;i<9;i++) {
    const h=54+(i*29%35);
    box(806+i*15,142-h,13,h,['#2f5d62','#b9532f','#e1b04a','#546b8c','#8c4a56'][i%5]);
    box(808+i*15,142-h+9,9,3,'#f6efe0');
  }
  text('퇴근길, 책 한 권',736,31,22,'#3b3a36',800);
  text('Read on the way home',716,56,12,'#756d5d',600);
  text('시민 책 나눔 서가',716,118,14,'#8c4a2f');
  // AED column sign.
  box(962,0,62,180,'#0b7c4c');box(970,8,46,46,'#ffffff');
  c.fillStyle='#d8322c';c.beginPath();c.moveTo(993,48);c.bezierCurveTo(966,30,978,12,993,24);c.bezierCurveTo(1008,12,1020,30,993,48);c.fill();
  text('AED',993,76,20,'#ffffff',800);
  for(const [i,s] of ['자동','심장','충격기'].entries()) text(s,993,106+i*23,17,'#ffffff');
  // Schematic network, without any operator's artwork.
  box(0,184,300,184,'#f5f5f1');box(0,184,300,25,'#2d3b45');
  text('수도권 전철 노선도   Metro Map',150,197,13,'#ffffff');
  c.lineWidth=4;c.lineCap=c.lineJoin='round';
  const line=(f,...p)=>{c.strokeStyle=f;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
    for(let i=1;i<p.length;i++) for(let k=0;k<4;k++) disc(p[i-1][0]+(p[i][0]-p[i-1][0])*k/4,p[i-1][1]+(p[i][1]-p[i-1][1])*k/4,1.7,'#ffffff');};
  box(6,284,288,11,'#cfe3ee');
  line('#0052a4',[14,350],[70,318],[92,262],[150,258],[196,232],[222,214]);
  line('#00a84d',[98,250],[150,247],[206,256],[214,292],[196,320],[132,326],[96,304],[98,250]);
  line('#ef7c1c',[60,216],[118,238],[158,276],[168,330],[242,344]);
  line('#00a5de',[232,218],[176,242],[152,280],[142,322],[128,360]);
  line('#996cac',[14,262],[84,290],[140,264],[212,266],[284,300]);
  line('#cd7c2f',[78,230],[104,262],[160,268],[212,242],[284,238]);
  line('#747f00',[236,218],[236,284],[180,312],[90,340],[24,358]);
  line('#e6186c',[262,262],[250,300],[256,356]);
  line('#bdb092',[14,276],[92,312],[160,312],[216,310],[286,322]);
  // Neighbourhood map.
  box(304,184,184,184,'#e9ece2');box(304,184,184,25,'#2d3b45');text('역 주변 안내도',396,197,13,'#ffffff');
  for(let i=0;i<5;i++) for(let j=0;j<4;j++) if((i*3+j)%5) box(309+i*36,214+j*38,29,31,['#d3d7cb','#dcd3c1','#c6d7bd'][(i+j*2)%3]);
  box(386,209,13,159,'#ffffff');box(304,284,184,12,'#ffffff');
  disc(392,290,8,'#d8322c');text('현 위치',392,308,11,'#d8322c',800);
  // Two portrait notices.
  box(492,184,120,184,'#f3b83a');text('교통약자',552,212,21,'#2c2a24',800);text('승강기 먼저',552,236,17,'#2c2a24',800);
  box(520,256,64,84,'#ffffff');box(550,256,4,84,'#8a9298');disc(536,281,6,'#2b6ca3');box(530,289,12,25,'#2b6ca3');
  disc(568,285,6,'#2b6ca3');box(563,293,8,16,'#2b6ca3');c.strokeStyle='#2b6ca3';c.lineWidth=3;c.beginPath();c.arc(567,315,10,0,Math.PI*2);c.stroke();
  text('Lifts for those who need them',552,354,8,'#4c4433',600);
  box(616,184,120,184,'#eaf0f1');disc(676,268,37,'#3b7f8c');
  c.fillStyle='#ffffff';c.fillRect(656,258,12,20);c.beginPath();c.moveTo(668,258);c.lineTo(684,246);c.lineTo(684,290);c.lineTo(668,278);c.fill();
  c.strokeStyle='#ffffff';c.lineWidth=4;c.beginPath();c.arc(684,268,10,-.7,.7);c.stroke();
  text('통화는 작게',676,212,19,'#22444c',800);text('안전선 안쪽에서',676,326,14,'#22444c');text('Quiet calls, please',676,348,10,'#5c757a',600);
  // Headers and the machine's screen.
  box(740,184,284,42,'#29465c');text('물품보관함',838,205,23,'#ffffff');text('Lockers',958,206,17,'#c8d8e2',600);
  box(740,230,284,42,'#1f6b58');text('무인민원발급기',846,251,22,'#ffffff');text('Certificates',970,252,14,'#cde5dc',600);
  box(740,276,120,42,'#b8322c');text('소화전',800,297,24,'#ffffff',800);
  box(864,276,100,88,'#0f3b57');box(864,276,100,17,'#1c7f9d');text('발급 서비스 선택',914,285,10,'#ffffff');
  for(let i=0;i<6;i++) {const x=870+i%2*46,y=299+(i>>1)*21;box(x,y,42,17,i===1?'#f1b53b':'#dceaf0');box(x+6,y+7,30,3,'#51707f');}
  box(740,322,120,46,'#101a21');box(746,328,60,34,'#2c89ad');text('찾기   맡기기',776,345,8,'#ffffff');
  for(let i=0;i<9;i++) box(814+i%3*14,328+(i/3|0)*12,10,8,'#c9d2d6');
}

// Wall runs between the numbered doorways, in hall coordinates. The rear
// wall already has the fare bank, service boards and the station office.
function runs(path) {
  const {room,hall,gate}=path,{half,mouths,connection}=room,back=gate-1.3,out=[];
  const doors=connection?[...mouths,connection]:mouths;
  // An elevated hall has windows along the front, so only its ends are free.
  for(const side of room.up?[-1,1]:[0,-1,1]) {
    let from=side?hall+.45:-half+.45;
    const to=side?back-1.2:half-.45;
    const cuts=doors.filter(m=>m.side===side).map(m=>side?m.z:m.x).sort((a,b)=>a-b);
    for(const u of [...cuts,Infinity]) {
      const end=Math.min(to,u-2.3);
      if(end-from>1) out.push({side,from,to:end});
      from=u+2.3;
    }
  }
  return out;
}

const widths={ad:3.12,lockers:3.02,civic:.94,hydrant:.86,maps:3.3,bench:2.1,notice:1.02};
const plan=['ad','hydrant','lockers','ad','maps','civic','ad','bench','notice','ad','lockers','bench','ad','hydrant','notice'];

export function fitHall({T,root,shell,lights,path}) {
  const {hall,room}=path,{half}=room,F=-5.1,faces=[];
  const used={};
  let next=0,poster=0;
  for(const {side,from,to} of runs(path)) {
    // Take items in turn until the run is full, then space them evenly.
    const row=[];
    let length=0;
    for(let i=0;i<plan.length;i++) {
      const kind=plan[(next+i)%plan.length],w=widths[kind];
      const most={civic:1,maps:1,lockers:2,ad:9}[kind] ?? 3;
      if((used[kind]||0)>=most || length+w+.5>to-from) continue;
      used[kind]=(used[kind]||0)+1;
      row.push(kind);
      length+=w+.5;
    }
    next+=row.length;
    const gap=(to-from-length+.5*row.length)/(row.length+1);
    let u=from+gap;
    for(const kind of row) {
      const w=widths[kind];
      item(kind,side,u+w/2,w);
      u+=w+gap;
    }
  }
  // Local frame on a wall: u runs to the viewer's right, d comes off the wall.
  function item(kind,side,at,w) {
    const dir=side<0?-1:1;
    const put=(list,b,h,d,u,y,off,hex,finish)=>{
      const s=at+dir*u,z=.085+off+d/2;
      list.push(side ? [d,h,b,side*(half-z),F+y,s,hex,0,0,0,finish] : [b,h,d,s,F+y,hall+z,hex,0,0,0,finish]);
    };
    const print=(cell,b,h,u,y,off)=>faces.push({cell,b,h,u:at+dir*u,y:F+y,off:.085+off,side,dir});
    if(kind==='ad') {
      put(shell,w,1.86,.1,0,1.86,0,steel);
      put(shell,w-.1,1.76,.012,0,1.86,.1,ink);
      print(['spring','rail','books'][poster++%3],2.94,1.654,0,1.86,.116);
      put(shell,w,.05,.17,0,2.815,0,steel);
      put(lights,w-.3,.014,.05,0,2.783,.11,0xf7fbff);
    } else if(kind==='lockers') {
      put(shell,w,.12,.5,0,.06,0,ink);
      put(shell,w,1.86,.52,0,1.05,0,0x5b6a73);
      put(shell,w,.32,.54,0,2.14,0,0x29465c);
      print('lockers',1.95,.288,0,2.14,.545);
      for(let i=0;i<6;i++) {
        const x=(i-2.5)*.495;
        // The payment terminal takes the place of two doors.
        const tall=i%2?[.6,.6,.6]:[.45,.45,.45,.45];
        let y=.13;
        for(const [j,h] of tall.entries()) {
          if(i===2 && j===2) {
            put(shell,.47,.9,.022,x,y+.45,.52,ink);
            print('locker',.4,.153,x,y+.55,.545);
            put(shell,.2,.03,.03,x,y+.2,.542,steel);
            break;
          }
          put(shell,.47,h-.022,.022,x,y+h/2,.52,j===(i*2)%3?0x9fb7c4:pale);
          put(shell,.034,.1,.02,x+.17,y+h/2,.542,ink);
          put(shell,.09,.035,.006,x-.13,y+h-.08,.542,(i+j)%4?0x3f9a6b:0xc6483b);
          y+=h;
        }
      }
    } else if(kind==='civic') {
      put(shell,.86,1.62,.5,0,.81,0,pale);
      put(shell,.88,.1,.52,0,.05,0,ink);
      put(shell,.9,.3,.42,0,1.8,0,0x1f6b58);
      print('civic',.86,.127,0,1.8,.425);
      put(shell,.62,.52,.03,0,1.27,.5,ink);
      print('screen',.52,.458,0,1.27,.535);
      put(shell,.7,.05,.14,0,.93,.5,steel);
      put(shell,.36,.07,.03,-.1,.72,.5,ink);
      put(shell,.12,.16,.04,.28,.78,.5,ink);
      put(lights,.3,.012,.012,-.1,.765,.525,0x3bd08d);
    } else if(kind==='hydrant') {
      put(shell,.72,1.22,.16,0,.88,0,0xbfc5c6);
      put(shell,.64,.72,.02,0,.68,.16,0xd4d8d8);
      put(shell,.64,.34,.02,0,1.27,.16,red);
      print('hydrant',.6,.21,0,1.27,.185);
      put(shell,.04,.14,.03,.24,.74,.18,ink);
      put(lights,.09,.09,.06,-.2,1.62,0,0xe23a2e);
      put(shell,.3,.2,.05,0,1.62,0,steel);
      // A pair of extinguishers on the floor beside it.
      for(const x of [.5,.68]) {
        put(shell,.13,.42,.13,x,.25,.04,red);
        put(shell,.07,.09,.07,x,.5,.07,ink);
      }
    } else if(kind==='maps') {
      put(shell,w,1.36,.07,0,1.72,0,steel);
      print('network',1.96,1.202,-.58,1.72,.075);
      print('area',1.12,1.12,1.02,1.72,.075);
      put(shell,w,.04,.12,0,2.42,0,ink);
    } else if(kind==='notice') {
      put(shell,.94,1.38,.05,0,1.74,0,steel);
      print(poster%2?'lifts':'quiet',.86,1.318,0,1.74,.055);
      poster++;
    } else {
      put(shell,w,.05,.44,0,.45,.06,steel);
      put(shell,w,.07,.05,0,.41,.42,ink);
      for(const x of [-.8,0,.8]) {
        put(shell,.05,.42,.36,x,.21,.09,ink);
        if(x) put(shell,.04,.2,.4,x*.45,.56,.07,ink);
      }
      put(shell,.32,.95,.15,0,1.62,0,0x0b7c4c);
      print('aed',.3,.87,0,1.62,.155);
    }
  }
  if(!faces.length) return;
  const n=faces.length,P=new Float32Array(n*12),U=new Float32Array(n*8),I=[];
  faces.forEach(({cell,b,h,u,y,off,side,dir},i)=>{
    const [cx,cy,cw,ch]=cells[cell];
    for(let k=0;k<4;k++) {
      const r=k%2,t=k>>1,s=u+dir*(r-.5)*b;
      P.set([side?side*(half-off):s,y+(t-.5)*h,side?s:hall+off],(i*4+k)*3);
      U.set([(cx+.5+r*(cw-1))/W,1-(cy+ch-.5-t*(ch-1))/H],(i*4+k)*2);
    }
    I.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(P,3));
  g.setAttribute('uv',new T.BufferAttribute(U,2));
  g.setIndex(I);
  g.computeBoundingSphere();
  const canvas=document.createElement('canvas');
  canvas.width=W; canvas.height=H;
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  const paint=()=>draw(canvas.getContext('2d'));
  paint();
  restCanvas(texture,{paint});
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map:texture,toneMapped:false}));
  mesh.name='metro-hall-prints';
  root.add(mesh);
}
