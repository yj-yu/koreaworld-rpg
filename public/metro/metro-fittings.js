import { restCanvas } from '../lib/canvas-rest.js';

// Things that stand against the walls of a fare hall: light boxes, lockers,
// a certificate machine, hydrant, maps and benches. All bodies join the
// hall's own box batch. Every printed face shares one atlas, so the whole
// hall costs a single extra draw. Layout and sizes are estimates. The
// posters are our own public notices, never real campaigns or brands.
const W=1024, H=560;
const cells={
  spring:[0,0,320,180],rail:[320,0,320,180],books:[640,0,320,180],aed:[962,0,62,180],
  network:[0,184,300,184],area:[304,184,184,184],lifts:[492,184,120,184],quiet:[616,184,120,184],
  lockers:[740,184,284,42],civic:[740,230,284,42],hydrant:[740,276,120,42],screen:[864,276,100,88],
  locker:[740,322,120,46],office:[0,372,420,188],vend:[424,372,200,60],reload:[728,372,140,108],ticket:[424,436,300,50],
  bins:[424,490,300,40],escape:[872,372,130,52],pay:[872,428,60,100],receipt:[936,428,80,40]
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
  // Behind the window of the station office: a lit room seen through glass.
  for(let i=0;i<94;i++) {const t=i/93,k=q=>Math.round(q*(1-t*t*.42));box(0,372+i*2,420,2,`rgb(${k(233)},${k(236)},${k(230)})`);}
  for(let i=0;i<4;i++) {box(20+i*108,376,64,7,'#ffffff');box(12+i*108,383,80,3,'#b8beb8');}
  box(24,404,86,112,'#a3aaa8');for(let i=0;i<3;i++) box(30,410+i*35,74,30,'#b9c0bd');
  for(let i=0;i<14;i++) box(33+i*5,414+(i%3)*35,4,24,['#3f6b8e','#c9583f','#e2b64f','#5a8a62'][i%4]);
  box(128,398,150,66,'#26343d');
  for(let i=0;i<8;i++) {const x=132+i%4*36,y=402+(i>>2)*31;box(x,y,33,27,['#5f7f8c','#7b8f86','#6d7a90','#8c8a78'][i%4]);
    box(x,y+17,33,10,'#4a5b62');box(x+5+i*3%15,y+11,3,9,'#26343d');box(x+16+i*5%12,y+12,3,8,'#33424a');}
  box(300,404,96,78,'#f3f3ec');for(let i=0;i<6;i++) box(306,412+i*11,30+i*17%46,4,'#7d8a93');box(300,404,96,5,'#2f6d9a');
  box(0,506,420,54,'#6b5a48');box(0,502,420,7,'#a98d6d');
  // Two of the staff at their desks, with monitors in front.
  for(const [x,h] of [[196,'#2a2523'],[338,'#352c28']]) {
    disc(x,472,13,'#e0b796');c.fillStyle=h;c.beginPath();c.arc(x,468,13.5,Math.PI,0);c.fill();
    c.fillStyle='#2d5272';c.beginPath();c.moveTo(x-29,512);c.quadraticCurveTo(x-25,487,x,486);c.quadraticCurveTo(x+25,487,x+29,512);c.fill();
    box(x-3,488,6,14,'#e9ecef');box(x+24,474,46,30,'#1a2126');box(x+27,477,40,24,'#4f8fae');box(x+44,504,6,6,'#1a2126');
  }
  // Slanted reflections of the hall in the glass.
  c.save();c.beginPath();c.rect(0,372,420,188);c.clip();c.fillStyle='rgba(255,255,255,.10)';
  for(const x of [40,86,300]) {c.beginPath();c.moveTo(x,560);c.lineTo(x+90,372);c.lineTo(x+124,372);c.lineTo(x+34,560);c.fill();}
  c.restore();
  box(424,372,200,60,'#123f73');text('시원한 음료',524,396,24,'#ffffff',800);text('COLD DRINKS',524,419,12,'#a9cbea',600);
  box(424,436,300,50,'#17507e');text('1회용 발매  교통카드 충전',574,455,20,'#ffffff',800);text('Tickets and card reload',574,475,11,'#c5dcec',600);
  box(424,490,150,40,'#2f6db0');box(574,490,150,40,'#5c6468');text('캔, 병',499,506,16,'#ffffff');text('Cans, bottles',499,522,9,'#d8e6f4',600);
  text('일반쓰레기',649,506,16,'#ffffff');text('General waste',649,522,9,'#dde2e4',600);
  box(728,372,140,108,'#0d3a5c');box(728,372,140,18,'#1b75ad');text('교통카드 충전',798,381,11,'#ffffff');
  for(let i=0;i<6;i++) {const x=733+i%3*45,y=395+(i/3|0)*32;box(x,y,40,27,i===4?'#f3b63d':'#e6f0f5');text(['1천','2천','5천','1만','2만','5만'][i],x+20,y+14,12,i===4?'#3a2c08':'#1f4a68');}
  box(733,461,130,14,'#2b8a5a');text('카드를 올려 주세요',798,468,9,'#ffffff');
  // Escape route light: a running figure and the open door.
  box(872,372,130,52,'#12894f');box(946,380,26,37,'#f4fff8');
  c.strokeStyle='#f4fff8';c.lineWidth=6;c.lineCap='round';c.beginPath();
  c.moveTo(916,393);c.lineTo(908,405);c.lineTo(918,411);c.lineTo(912,419);c.moveTo(908,405);c.lineTo(895,412);c.moveTo(915,394);c.lineTo(926,401);c.moveTo(915,394);c.lineTo(902,395);c.stroke();
  disc(920,384,5,'#f4fff8');
  c.beginPath();c.lineWidth=4;c.moveTo(982,398);c.lineTo(996,398);c.moveTo(990,391);c.lineTo(997,398);c.lineTo(990,405);c.stroke();
  // Payment panel of the drinks machine.
  box(872,428,60,100,'#1a2024');box(878,433,48,20,'#0f7f73');text('카드, 현금',902,443,9,'#d9fff6');
  box(884,458,36,4,'#4c565b');for(let i=0;i<6;i++) box(880+i%3*16,468+(i>>1>1?14:(i/3|0)*14),12,10,'#c4cbce');
  box(886,500,32,20,'#2f7fc4');text('T',902,510,14,'#ffffff');
  box(936,428,80,40,'#e9edee');text('거스름돈',976,441,12,'#39434a');text('Change',976,457,10,'#6a757b',600);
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

const widths={ad:3.12,lockers:3.02,civic:.94,hydrant:1.42,maps:3.3,bench:2.1,notice:1.02,vending:1.9,bins:1.16};
const plan=['ad','hydrant','lockers','ad','maps','bins','civic','ad','bench','notice','ad','vending','bench','ad','lockers','hydrant','notice','ad','bins'];
// One of each per this many metres of wall.
const every={civic:400,maps:75,lockers:62,vending:58,hydrant:27,bench:22,bins:34,notice:20,ad:9};
const drinks=[0x3f9fc4,0xe2892c,0xefeae0,0x5f9a4d,0xc64338,0x2c3f7a,0xe5c33a,0x7b4a2d];

export function fitHall({T,root,face,soft,lights,path,floor}) {
  const {hall,gate,room}=path,{half}=room,F=-5.1,back=gate-1.3,faces=[];
  const bays=runs(path), total=bays.reduce((sum,b)=>sum+b.to-b.from,0);
  // A round knob, dome or lens that points off the wall.
  const knob=(profile,u,y,d,hex,n=12)=>soft.turn(profile,u,y,d,hex,{n,rx:Math.PI/2,k:3,far:false});
  const used={};
  let next=0,poster=0;
  for(const {side,from,to} of bays) {
    // Take items in turn until the run is full, then space them evenly.
    const row=[];
    let length=0;
    for(let pass=0;pass<1+(to-from)/30;pass++) for(let i=0;i<plan.length;i++) {
      const kind=plan[(next+i)%plan.length],w=widths[kind];
      if((used[kind]||0)>=Math.ceil(total/every[kind]) || length+w+.5>to-from) continue;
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
  // The bank wall: reload machines at one end, drinks and the office at the other.
  item('reload',2,-half+.99,1.78);
  item('vending',2,half-.99,1.9);
  if(half>11) item('office',2,half-3.48,2.66);
  for(const m of room.mouths) {
    const {print,put}=frame(m.side,m.side && m.side!==2?m.z:m.x,5);
    put(.5,.21,.05,0,3.36,0,0xd9dddb,{r:.012});
    print('escape',.44,.176,0,3.36,.054);
  }
  // Local frame on a wall: u runs to the viewer's right, d comes off the wall.
  function frame(side,at,reach) {
    const dir=side<0||side===2?-1:1, yaw=side===2?Math.PI:-side*Math.PI/2;
    const x=side===2?at:side?side*(half-.085):at, z=side===2?back-.08:side?at:hall+.085;
    soft.place(x,F,z,yaw,reach);
    const at3=(u,y,d)=>side===2?[at-u,F+y,back-.08-d]:side?[side*(half-.085-d),F+y,at+dir*u]:[at+u,F+y,hall+.085+d];
    return {
      put:(b,h,d,u,y,off,hex,o)=>soft.box(b,h,d,u,y,off+d/2,hex,o),
      print:(cell,b,h,u,y,off)=>faces.push({cell,b,h,u:at+dir*u,y:F+y,off:.085+off,side,dir}),
      lamp:(b,h,d,u,y,off,hex)=>lights.push([...(side && side!==2?[d,h,b]:[b,h,d]),...at3(u,y,off+d/2),hex])
    };
  }
  function item(kind,side,at,w) {
    const {put,print,lamp}=frame(side,at,kind==='ad'||kind==='maps'?9:7.5);
    const stand=(b,d,u=0)=>soft.shade(b,d,u,.005,d/2,floor,{k:34,spread:.3,dark:.67,fill:false});
    if(kind==='ad') {
      // Light box with a deep extruded frame, mitred by its rounded corners.
      put(w-.06,1.8,.07,0,1.86,0,ink,{r:.01});
      for(const s of [-1,1]) {
        put(w,.075,.125,0,1.86+s*.892,0,steel,{k:3,r:.022});
        put(.075,1.86,.125,s*(w/2-.0375),1.86,0,steel,{k:3,r:.022});
      }
      print(['spring','rail','books'][poster++%3],2.95,1.66,0,1.86,.076);
      for(const [u,y] of [[-1.4,2.752],[1.4,2.752],[-1.4,.968],[1.4,.968]]) knob([[0,.004],[.012,.003],[.012,0]],u,y,.125,0x59646b,8);
    } else if(kind==='lockers') {
      stand(w,.52);
      put(w-.06,.1,.44,0,.05,0,ink);
      put(w,1.92,.5,0,1.06,0,0x59676f,{r:.02});
      put(w,.3,.54,0,2.17,0,0x29465c,{r:.035});
      print('lockers',1.95,.27,0,2.17,.543);
      for(let i=0;i<6;i++) {
        const x=(i-2.5)*.495;
        // The payment terminal takes the place of two doors.
        const tall=i%2?[.6,.6,.6]:[.45,.45,.45,.45];
        let y=.14;
        for(const [j,h] of tall.entries()) {
          if(i===2 && j===2) {
            put(.47,.9,.03,x,y+.45,.5,ink,{r:.012});
            print('locker',.4,.153,x,y+.58,.533);
            put(.22,.02,.1,x,y+.2,.52,steel,{k:3,rx:.25});
            put(.12,.16,.03,x+.13,y+.35,.52,0x39454c,{far:false});
            lamp(.09,.012,.006,x+.13,y+.4,.552,0x4fd0ff);
            break;
          }
          put(.476,h-.018,.026,x,y+h/2,.5,j===(i*2)%3?0x9fb7c4:pale,{r:.008});
          // Pull handle, number plate and the lamp that shows a free box.
          soft.tube([[x+.185,y+h/2-.055,.527],[x+.185,y+h/2-.045,.553],[x+.185,y+h/2+.045,.553],[x+.185,y+h/2+.055,.527]],.007,steel,{k:3,n:5,far:false});
          put(.085,.034,.004,x-.15,y+h-.055,.526,0x2b3a43,{far:false});
          knob([[0,.006],[.011,.004],[.013,0]],x+.185,y+h-.055,.526,(i+j)%4?0x3fae72:0xd0483a,8);
          y+=h;
        }
      }
    } else if(kind==='civic') {
      stand(.86,.5);
      put(.82,.1,.46,0,.05,0,ink);
      put(.86,1.6,.5,0,.86,0,pale,{r:.04});
      put(.9,.28,.46,0,1.8,0,0x1f6b58,{r:.045});
      print('civic',.86,.127,0,1.8,.463);
      put(.64,.54,.05,0,1.28,.48,ink,{r:.02});
      print('screen',.54,.475,0,1.28,.533);
      // Key shelf, fingerprint reader, paper slot.
      soft.sheet([[.70,.90],[.69,.925],[.54,.97],[.49,.975]],.72,.03,0,0,0,steel,{k:3});
      put(.2,.012,.09,.16,.957,.56,ink,{rx:.3,far:false});
      put(.09,.03,.08,-.2,.965,.55,0x2b3338,{r:.012,rx:.3,far:false});
      put(.38,.09,.03,-.1,.7,.49,ink,{r:.012});
      put(.12,.18,.04,.28,.74,.49,0x39454c,{r:.012});
      lamp(.3,.008,.006,-.1,.735,.52,0x3bd08d);
    } else if(kind==='hydrant') {
      put(.76,1.26,.1,-.3,.9,0,steel,{k:3,r:.02});
      put(.68,.74,.03,-.3,.7,.095,0xcfd4d4,{r:.012});
      put(.68,.36,.03,-.3,1.3,.095,red,{r:.012});
      print('hydrant',.6,.21,-.3,1.3,.128);
      // Recessed ring pull, alarm bell, push button and the red lamp.
      knob([[.045,0],[.045,.012],[.03,.014],[.028,.004],[0,.004]],-.05,.74,.125,0x5d686d,14);
      put(.44,.2,.05,-.3,1.68,0,steel,{k:3,r:.018});
      knob([[.055,0],[.058,.02],[.04,.045],[0,.05]],-.42,1.68,.05,red,16);
      knob([[.03,0],[.03,.012],[.014,.014],[.012,.008],[0,.008]],-.3,1.68,.05,0xe6e8e4,14);
      lamp(.075,.075,.045,-.16,1.68,.05,0xe23a2e);
      // Two extinguishers in a low rack, each with a valve and hose.
      put(.5,.04,.26,.42,.02,.02,ink,{r:.012});
      stand(.5,.26,.42);
      for(const x of [.30,.54]) {
        soft.turn([[0,.04],[.072,.045],[.08,.07],[.08,.40],[.066,.455],[.03,.485],[.024,.52]],x,0,.15,red,{n:14});
        soft.turn([[.082,.20],[.082,.31]],x,0,.15,0xf0ece2,{n:14,far:false});
        put(.035,.06,.05,x,.535,.125,0x20262a,{r:.01});
        soft.tube([[x,.565,.15],[x+.01,.59,.19],[x+.01,.585,.25]],.008,0x20262a,{n:5,far:false});
        soft.tube([[x,.53,.17],[x+.04,.52,.22],[x+.09,.44,.21],[x+.092,.26,.18],[x+.085,.14,.16]],.009,0x15191b,{n:6,far:false});
      }
    } else if(kind==='maps') {
      put(w,1.4,.05,0,1.72,0,0x8a969d,{r:.015});
      for(const s of [-1,1]) put(w+.02,.05,.09,0,1.72+s*.70,0,steel,{k:3,r:.02});
      for(const u of [-1.66,.42,1.66]) put(.05,1.4,.085,u,1.72,0,steel,{k:3,r:.02});
      print('network',1.96,1.202,-.62,1.72,.055);
      print('area',1.12,1.12,1.04,1.72,.055);
    } else if(kind==='notice') {
      put(.92,1.36,.04,0,1.74,0,ink,{r:.01});
      for(const s of [-1,1]) {
        put(.96,.045,.06,0,1.74+s*.68,0,steel,{k:3,r:.018});
        put(.045,1.4,.06,s*.46,1.74,0,steel,{k:3,r:.018});
      }
      print(poster%2?'lifts':'quiet',.86,1.318,0,1.74,.046);
      poster++;
    } else if(kind==='bins') {
      stand(w-.06,.42);
      for(const s of [-1,1]) {
        const u=s*.28, c=s<0?0x2f6db0:0x5c6468;
        put(.52,.86,.42,u,.47,.03,steel,{k:3,r:.045});
        put(.5,.05,.4,u,.03,.04,ink,{r:.02});
        // Sloping lid with a round mouth for cans and a slot for the rest.
        put(.53,.10,.43,u,.93,.03,c,{r:.045});
        put(.40,.22,.02,u,.70,.445,c,{r:.01});
        if(s<0) knob([[0,.002],[.07,.003],[.078,.016],[.086,0]],u,.70,.463,0x11171a,16);
        else put(.28,.075,.01,u,.70,.461,0x11171a,{r:.004});
      }
      print('bins',1.04,.139,0,.50,.455);
    } else if(kind==='vending') {
      stand(w-.06,.5);
      for(const s of [-1,1]) drinksMachine(s*.47,s);
    } else if(kind==='reload') {
      stand(w,.5);
      for(const s of [-1,1]) {
        const u=s*.445;
        put(.8,.09,.42,u,.045,0,ink);
        put(.86,1.66,.46,u,.92,0,steel,{k:3,r:.03});
        put(.78,.92,.03,u,1.24,.45,0x12283c,{r:.02});
        // Screen in a leaning bezel, then card tray, note slot and change cup.
        put(.62,.50,.04,u-.03,1.40,.46,ink,{r:.02,rx:-.06});
        print('reload',.54,.416,u-.03,1.40,.506);
        soft.sheet([[.60,.985],[.59,.995],[.50,1.02],[.475,1.05]],.30,.02,u-.14,0,0,0x2f7fc4,{});
        put(.15,.13,.05,u+.2,1.02,.47,0x39454c,{r:.014});
        put(.1,.012,.02,u+.2,1.03,.51,0xf0b531,{far:false});
        lamp(.1,.008,.006,u+.2,1.062,.52,0x55e08a);
        put(.36,.17,.03,u,.60,.452,0x2a3237,{r:.014});
        put(.30,.11,.012,u,.585,.478,0x0c1012,{r:.004});
        knob([[.02,0],[.02,.008],[.008,.01],[0,.004]],u+.34,.30,.46,0x4c575d);
      }
      put(1.78,.27,.5,0,1.89,0,0x17507e,{r:.04});
      print('ticket',1.5,.25,0,1.89,.503);
    } else if(kind==='office') {
      // Deep window frame, stone counter and a speaking grille in the glass.
      put(2.66,2.9,.05,0,1.45,0,0xc9cdcb,{k:32,r:.012});
      print('office',2.40,1.074,0,1.60,.056);
      for(const s of [-1,1]) put(.1,1.24,.16,s*1.25,1.60,0,steel,{k:3,r:.02});
      put(2.6,.1,.16,0,2.185,0,steel,{k:3,r:.02});
      put(.045,1.09,.09,.42,1.60,0,steel,{k:3,r:.012});
      put(2.74,.05,.42,0,1.035,0,0x4b4f50,{r:.018});
      put(2.6,.16,.22,0,.93,0,steel,{k:3,r:.02});
      for(const y of [1.40,1.43,1.46]) put(.14,.008,.008,-.4,y,.056,0x7f8a90,{far:false});
      put(.2,.03,.14,-.4,1.075,.2,steel,{k:3,r:.01});
      // Bell, leaflets and a sign that tells whether the desk is staffed.
      soft.turn([[.045,0],[.045,.012],[.036,.03],[.006,.042],[.006,.05],[0,.052]],.98,1.06,.28,0xc7a64e,{k:3,n:14,far:false});
      for(let i=0;i<3;i++) put(.11,.17,.035,-1.06+i*.13,1.15,.13,[0x3c86b8,0xe0a63c,0x5f9a5c][i],{rx:-.18,r:.004});
      put(2.62,.56,.13,0,2.54,0,0x1d2529,{r:.02});
      face(root,'office',2.5,.426,at,F+2.54,back-.215,Math.PI).paint('고객안전실','Station Office');
    } else {
      // Three pressed seats on one beam. The defibrillator hangs above.
      stand(w-.1,.42);
      soft.tube([[-w/2+.05,.36,.27],[w/2-.05,.36,.27]],.026,ink,{n:8});
      for(const x of [-.78,.78]) {
        soft.tube([[x,.02,.27],[x,.36,.27]],.024,steel,{k:3,n:8});
        soft.tube([[x,.022,.06],[x,.022,.48]],.02,steel,{k:3,n:8,cap:true});
      }
      const line=[[.53,.405],[.525,.425],[.50,.437],[.34,.422],[.20,.43],[.135,.47],[.105,.55],[.075,.78],[.06,.815]];
      for(let i=-1;i<=1;i++) {
        soft.sheet(line,.62,.012,i*.66,0,0,steel,{k:3,across:4,dish:.012,round:.05,far:false});
        soft.sheet([line[0],line[2],line[5],line[8]],.62,.012,i*.66,0,0,steel,{k:3,only:'far'});
      }
      for(const x of [-.99,-.33,.33,.99]) soft.tube([[x,.36,.30],[x,.60,.33],[x,.63,.36],[x,.63,.46],[x,.60,.48]],.013,ink,{n:6,far:false});
      put(.38,1.0,.13,0,1.62,0,0x0b7c4c,{r:.03});
      print('aed',.3,.87,0,1.62,.134);
      lamp(.05,.02,.02,0,2.145,.04,0x57ff9c);
    }
    function drinksMachine(u,s) {
      put(.84,.1,.42,u,.05,0,ink);
      put(.91,1.74,.12,u,.95,0,s<0?0x1d4f83:0xa33a31,{r:.02});
      // Sides, sill and head around the lit case.
      const body=s<0?0x1d4f83:0xa33a31;
      put(.045,1.74,.5,u-.432,.95,0,body,{r:.02});
      put(.23,1.74,.5,u+.34,.95,0,body,{r:.02});
      put(.68,.55,.5,u-.09,.355,0,body,{r:.02});
      put(.91,.24,.52,u,1.80,0,body,{r:.03});
      print('vend',.76,.215,u,1.80,.523);
      put(.66,1.05,.01,u-.09,1.155,.12,0xeef3f3,{sharp:true});
      for(const e of [-1,1]) put(.008,1.05,.34,u-.092+e*.312,1.155,.12,0xdfe6e8,{sharp:true});
      for(let j=0;j<3;j++) {
        const y=.68+j*.345;
        put(.64,.02,.33,u-.09,y-.012,.13,0xcfd6d8,{r:.004});
        lamp(.62,.012,.012,u-.09,y+.31,.42,0xe9f6ff);
        for(let i=0;i<6;i++) {
          const x=u-.09+(i-2.5)*.104, hex=drinks[(i*3+j*5+(s>0?2:0))%drinks.length];
          soft.plane(.06,(j+i)%3?.168:.215,x,y+((j+i)%3?.084:.107),.40,hex,{only:'far'});
          if((j+i)%3) soft.turn([[.032,0],[.034,.01],[.034,.155],[.028,.168],[0,.168]],x,y,.37,hex,{n:7,far:false});
          else {
            soft.turn([[.031,0],[.033,.01],[.033,.17],[.013,.225],[.012,.245]],x,y,.37,hex,{n:7,far:false});
            soft.turn([[.015,.243],[.015,.262],[0,.262]],x,y,.37,0xf3f3ee,{n:6,far:false});
          }
          put(.05,.018,.012,x,y-.012,.462,(i+j)%5?0x2b7de0:0xd0483a,{r:.004,far:false});
        }
      }
      print('pay',.17,.283,u+.34,1.25,.503);
      print('receipt',.17,.085,u+.34,.99,.503);
      put(.42,.17,.03,u-.09,.32,.485,0x12171a,{r:.02});
      put(.38,.13,.014,u-.09,.31,.508,0x343d42,{r:.006});
    }
  }
  if(!faces.length) return;
  const n=faces.length,P=new Float32Array(n*12),U=new Float32Array(n*8),I=[];
  faces.forEach(({cell,b,h,u,y,off,side,dir},i)=>{
    const [cx,cy,cw,ch]=cells[cell];
    for(let k=0;k<4;k++) {
      const r=k%2,t=k>>1,s=u+dir*(r-.5)*b;
      P.set(side===2?[s,y+(t-.5)*h,back+.005-off]:[side?side*(half-off):s,y+(t-.5)*h,side?s:hall+off],(i*4+k)*3);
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
