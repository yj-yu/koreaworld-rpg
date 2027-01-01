// Regional finishes for walls, memorial stones, halls and public venues.
export function paintHeritage(g,cell,lamps,art) {
  const draw=cell===7?paintRiver:cell===8?paintForts:cell===9?paintShow
    :cell===11?paintHwang5:cell===12?paintTemple:cell===13?paintCoast:null;
  if(!draw)return false;
  draw(g,lamps,art);
  return true;
}

// Separate enamel signs, window reflections and metalwork for three facades.
function paintRiver(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,c,w=1)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();};
  const type=(s,x,y,step,size,c,edge,shadow,lean=0)=>{
    g.save();
    g.translate(x,y);g.transform(1,0,lean,1,0,0);
    g.font='bold '+size+'px "Noto Serif CJK KR","Noto Sans CJK KR",serif';
    g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
    for(let i=0;i<s.length;i++){
      const u=step*(i+.5),w=step*.897;
      if(!lamps){
        g.lineWidth=2.4;g.strokeStyle=shadow;g.strokeText(s[i],u+.65,1.89,w);
        g.lineWidth=1;g.strokeStyle=edge;g.strokeText(s[i],u,0,w);
      }
      g.fillStyle=c;g.fillText(s[i],u,0,w);
    }
    g.restore();
  };
  // Raised museum lettering. The background continues the mint ribs.
  if(!lamps){
    fill(2,2,211,36,'#99bca9');
    fill(2,15.6,211,3.3,'#678578');
    fill(2,14.8,211,2.5,'#dce6dc');
    type('조선우표박물관',7,19.7,28.7,28.6,'#e9c16d','#896435','#42331c',-.138);
    fill(216,2,38,36,'#99bca9');
    // Stylized small gold bird in a perforated lozenge.
    for(const [off,c] of [[1.4,'#735437'],[0,'#dfb767']]){
      for(let k=0;k<4;k++)for(let i=0;i<5;i++){
        const a=k*Math.PI/2,b=a+Math.PI/2,q=i/5;
        dot(235+14.1*((1-q)*Math.cos(a)+q*Math.cos(b)),20+off+14.1*((1-q)*Math.sin(a)+q*Math.sin(b)),1.76,c);
      }
      g.beginPath();g.moveTo(225,20+off);g.lineTo(236,12+off);g.lineTo(233,19+off);
      g.lineTo(241,16+off);g.lineTo(234,23+off);g.lineTo(239,26+off);g.lineTo(228,26+off);
      g.closePath();g.fillStyle=c;g.fill();
    }
  }
  // The restaurant's dark panel and cool dots are separate from the fascia.
  fill(2,42,252,41,lamps?'#05080d':'#355361');
  for(let i=0;i<51;i++){
    const x=4+(i*47.1)%248,y=44+(i*17)%36;
    dot(x,y,.77,lamps?'#43688d':'#527785');
  }
  type('평양대동강수산물식당',5.4,61.9,24.45,26.2,lamps?'#e8f5ff':'#eef3eb','#9faeab','#172a36',-.053);
  if(!lamps) {
    fill(2,87,120,37,'#4f221b');
    fill(4,89,116,33,'#74412c');
    fill(5,90,114,31,'#421d19');
    type('칠골교회',8,105.7,26.84,25.7,'#e7c87e','#916435','#2c100b');
  }
  fill(122,90,4,29,lamps?'#82a8ff':'#c7d8eb');
  // Closed patterned side lights and the church's almost black lancets.
  if(!lamps){
    fill(126,87,50,84,'#829091');
    for(let k=-7;k<6;k++){
      const a=126+Math.max(k*12,0),b=87+Math.max(-k*12,0),d=Math.min(176-a,171-b);
      if(d>0)for(const [c,o] of [['#667875',.3],['#aab7b5',1.5]]){
        line(a,b+o,a+d,b+d+o,c,.93);line(302-a,b+o,302-a-d,b+d+o,c,.93);
      }
    }
    for(let i=0;i<4;i++)for(let j=0;j<7;j++)dot(132+12*i,93+12*j,1.7,'#556a69');
    fill(180,87,33,84,'#1a2223');
    fill(181,88,30,80,'#242c2f');
    line(184,155,209,113,'#49595b',3.3);line(184,163,209,121,'#3c494c',1.23);
    for(let i=0;i<3;i++)fill(186+10*i,87,1.4,83,'#111619');
    for(let j=0;j<4;j++)fill(180,96+j*21,33,1.34,'#101b1d');
    // Copper-coloured oak entrance leaf.
    fill(217,87,37,84,'#8f4e2c');
    for(let j=0;j<4;j++) {
      const y=91+19.4*j;
      fill(220,y,31,16.4,'#bc7541');fill(221.5,y+1,29.6,15.3,'#512f21');
      fill(224,y+3,25,11.5,'#9e5b36');
      for(let i=0;i<6;i++)dot(222+i*5.3,y+1.4,.7,'#d59e56');
    }
  }
  // Cream brick courses and the repeating museum perforation.
  if(!lamps) {
    fill(2,128,47,43,'#99bca9');
    fill(2,146.2,47,8,'#d6e0d6');
    fill(2,148.25,47,4,'#304952');
    dot(25,150,18,'#557268');dot(25,149,17,'#e1e8de');dot(25,149,14.8,'#233e4c');dot(25,148,13.8,'#517489');
    line(18,155,27,138,'#668799',1.8);
    fill(53,128,69,43,'#ded3bc');
    for(let i=0;i<10;i++){
      const a=129+4.32*i;
      line(53,a,122,a,'#bcaf98',.76);
      for(let j=0;j<5;j++){
        const x=54+j*15.53+(i%2)*7.76;
        if(x<122)line(x,a,x,a+4.32,'#c8bda9',.8);
      }
    }
  }
  // The low facing windows reflect trees and a pale block across the street.
  fill(2,175,121,79,lamps?'#0c0d0d':'#61808c');
  if(!lamps){
    fill(2,215,121,34,'#273f43');
    fill(2,190,121,19,'#9ba8a7');
    for(let j=0;j<2;j++)for(let i=0;i<11;i++)fill(3+11*i,193+8*j,7,5,'#4e6873');
    fill(2,209,121,2,'#425863');fill(2,211,121,3,'#a8acab');
    for(const base of [22,96]){
      line(base,225,base-3,194,'#223338',3.23);
      for(let i=0;i<6;i++){
        const x=base+(i%2?1:-1)*(4+3*i);
        line(base-2,198+i*2.32,x,178+i*2,'#233638',1.64);
        line(x,178+i*2,x+(i%2?5:-5),176+i,'#24383b',1.1);
      }
    }
    fill(2,228,121,26,'#173238');
    fill(2,175,121,11,'#1226304c');
  }
  // The long ribbon windows face the river or the road. A subdued warm
  // strip breaks up at the mullions on the second canvas.
  fill(127,175,127,79,lamps?'#211d15':'#284a5a');
  if(!lamps){
    fill(127,189,127,19,'#335467');
    fill(127,208,127,18,'#5e7887');
    fill(127,226,127,11,'#415e67');
    for(let j=0;j<3;j++)for(let i=0;i<9;i++){
      const x=128+i*14,y=192+7.03*j;
      fill(x,y,8,4.1,i%3?'#56727c':'#48616c');
    }
    fill(127,216,127,3,'#93a2a5');fill(127,220,127,2,'#627f83');
    for(let i=0;i<15;i++)dot(132+8*i,226+Math.sin(i*2.31)*2.2,4.46,'#31494b');
    line(153,243,173,182,'#afcfdd2b',4.6);
    line(218,241,239,181,'#afcfdd1d',10.46);
  } else {
    for(let i=0;i<4;i++){
      const x=129+31.25*i;
      fill(x,186,30,52,i===2?'#62503a':'#806d50');
      fill(x+4,184,18,3.3,'#dfc398');
      fill(x,221+i%2*5,15.2,16.31,'#464032');
      fill(x+20,226-i%2*3,10.56,11.86,'#464233');
    }
  }
  for(let i=0;i<5;i++){
    fill(3+i*29.56,175,1.63,79,lamps?'#000':'#20383e');
    fill(127+i*31.26,175,1.7,79,lamps?'#000':'#183440');
  }
  fill(127,184,127,1.38,lamps?'#000':'#244056');
  fill(127,238,127,3.8,lamps?'#000':'#162d3a');
}

// Cell 8. Stone, packed earth, dry grass and the three site markers.
function paintForts(g,lamps){
  if(lamps)return;
  let seed=3027511;
  const r=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  function box(x,y,w,d,c){g.fillStyle=c;g.fillRect(x,y,w,d);}
  function stroke(x,y,u,v,w,c){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  function speckle(x,y,w,h,n){
    for(let i=0;i<n;i++)box(x+w*r(),y+h*r(),.33+r()*1.77,.41+r()*.9,
      ['#473b2e60','#fffdeba3','#6c5d4649','#7787503b','#fffef7b0'][i%5]);
  }
  box(0,0,256,256,'#e2dbc9');
  // Pale folded bands and the darker fracture crossing each slab.
  for(let j=0;j<24;j++){
    let x=3+r()*23,y=4+r()*49;
    for(let k=0;k<9;k++){
      const u=x+8+r(),v=Math.min(63,Math.max(4,y-1.62+r()*3.75));
      stroke(x,y,u,v,.59+r()*3.44,j%2?'#cab99472':'#fffef9c0');
      stroke(x,y+1.41,u,v+1.41,.9,'#62594954');x=u;y=v;
    }
  }
  for(let i=0;i<14;i++){
    let x=4+r()*70,y=4+r()*37;
    for(let j=0;j<5;j++){
      const u=x+r()*4,v=y+r()*4;
      stroke(x,y,u,v,.57,'#544c3795');x=u;y=v;
    }
  }
  speckle(2,2,104,63,1120);
  // Courses at a distance. The closer wall has individual front stones.
  box(112,0,144,70,'#5d5449');
  for(let row=0;row<7;row++){
    const y=2+row*9.6;
    for(let x=114;x<251;){
      const w=Math.min(254-x,11+21*r()),d=7.82+1.2*r();
      box(x+.5,y,w-.72,d,['#ad9e88','#d2c8ae','#c7bfae','#bab19d','#efe4cd'][Math.floor(r()*5)]);
      box(x+1,y+.45,w-2.15,1.12,'#fff9deaa');
      box(x+1,y+d-1.83,w-2.04,1.86,'#554d4272');
      for(let j=0;j<8;j++){
        const u=x+1.47+(w-2.4)*r(),v=y+1.4+5*r();
        stroke(u,v,u+1.22,v+.7,.8,j%2?'#71685293':'#e8e6d492');
      }
      x+=w;
    }
  }
  speckle(113,1,139,66,670);
  box(0,70,108,73,'#d6d3ab');
  for(let i=0;i<1030;i++){
    const x=3+r()*96,y=83+r()*57,w=.5+1.3*r(),h=2.1+r()*7.8;
    const k=1.73*Math.sin(y*.18+x*.12);
    stroke(x,y,x+2.98*r()+k,y-h,w,['#73764362','#fffed8bb','#62743c57','#95693543'][i%4]);
    if(i%3===1)stroke(x,y,x-1,y-.68*h,.67,'#4d502b8f');
  }
  box(108,70,91,73,'#deccac');
  for(let i=0;i<250;i++){
    const x=111+r()*78,y=74+r()*65;
    stroke(x,y,x+1.2+r()*4.56,y+.27+r()*1.16,1.44,i%3?'#fff5de81':'#6946326b');
  }
  speckle(110,72,85,67,740);
  box(199,70,57,73,'#bfca9f');
  for(let i=0;i<355;i++){
    const x=202+r()*45,y=77+r()*62;
    stroke(x,y,x+4.67*r(),y-3.66*r(),1.1+r()*2.4,i%3?'#69774898':'#fffee0bd');
  }
  // Flagstone paths and a few branches picked out on a bark patch.
  box(0,143,112,49,'#796745');
  for(let j=0;j<4;j++)for(let x=1;x<108;){
    const w=Math.min(111-x,10+r()*17),y=144+j*11.87;
    box(x+.5,y,w-1,10.64,['#e9dec8','#cec2a8','#ece3cf','#b2a58e'][Math.floor(4*r())]);
    box(x+1,y+.25,w-1.77,1.1,'#fff8e7c2');
    stroke(x+1,y+9.88,x+w-1,y+8,.95,'#7c694d74');
    x+=w;
  }
  speckle(2,144,106,45,380);
  box(112,143,48,49,'#bcaa8e');
  for(let i=0;i<82;i++){
    const x=116+38*r(),y=146+21*r();
    stroke(x,y,x+2.71*r(),y+5+17*r(),.58+2.1*r(),i%3?'#4e3b2b6b':'#f6f2d878');
  }
  box(160,143,96,49,'#cdc595');
  for(let i=0;i<439;i++){
    const x=164+85*r(),y=149+38*r();
    stroke(x,y,x+4*r(),y+5*r()-3,1.26+r()*2.6,['#9a6c2d86','#eed591ba','#5e582d66','#fff2a5b8'][i%4]);
  }
  box(0,192,256,64,'#e7e4db');
  speckle(1,193,251,60,790);
  g.textAlign='center';g.textBaseline='middle';
  // Small vertical classification on the shoulder of each narrow stone.
  function upright(x,title,tier,num,c){
    g.fillStyle=c;
    g.font='bold 6px "Noto Serif CJK KR",Batang,serif';
    for(const [s,word] of [[1,tier],[-1,num]])
      for(const [i,t] of [...word].entries())g.fillText(t,x+s*3.74,198.4+i*3.99,5.3);
    g.font='bold 9px "Noto Serif CJK KR",Batang,serif';
    for(const [i,t] of [...title].entries())g.fillText(t,x,222+8.12*i,9.1);
  }
  upright(13,'수양산성','보존급','제241호','#39332b');
  upright(37,'연안읍성','국보유적','제86호','#83101b');
  // The title is readable on the photographs. Keep the worn smaller lines indistinct.
  for(const [x,w,t] of [[52,58,'수 양 산 성'],[116,58,'연 안 읍 성'],[180,72,'청 해 토 성']]){
    g.fillStyle='#433a30';
    g.font='bold 10px "Noto Serif CJK KR",Batang,serif';
    g.fillText(t,x+w/2,203,w-10);
    for(let j=0;j<8;j++){
      const end=x+w-(j%4===3?12:4),y=211.8+j*4.76;
      for(let u=x+4;u<end;u+=2.3+r()){
        const c=t.startsWith('청')&&j<2?'#852a2698':'#483e36a0';
        box(u,y,.5+r()*1.67,.73+1.53*r(),c);
        box(u+.34,y+.98,1.57,.6,c);
      }
    }
  }
}

// Carved stone, cinema nameplate, glass and enamel shop signs in one cell.
function paintShow(g,lamps){
  const {PI,sin,cos}=Math;
  function fill(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function path(c,w,x,y,...a){
    g.beginPath();g.moveTo(x,y);
    for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);
    if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  }
  function oval(c,x,y,w,r=w,a=0){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,r,a,0,2*PI);g.fill();
  }
  const pale='#e1d7be',snow='#f5eddb',gold='#f4d787',rust='#a57349',dark='#685849',ink='#403d37';
  const side=[-1,1];
  if(!lamps){
    fill('#e8dfcc',0,0,256,256);
    // Large mountain and pine panel. Narrow light edges above a recessed
    // contour read as cast stone even from the opposite pavement.
    fill('#9d8f7c',0,0,100,155);
    fill('#c9beab',3,3,94,149);
    for(let i=0;i<22;i++)fill(i%3?'#bdb19e':'#d6cbb7',4.3,4.3+6.8*i,91.4,.213);
    const contour=(a,b,c=dark)=>{
      for(let i=1;i<a.length;i+=2)a[i]+=.855;
      path(c,1.422,...a);
      for(let i=1;i<a.length;i+=2)a[i]-=1.133;
      path(b,.937,...a);
    };
    for(const [x,y,w] of [[5,16,31],[48,16,47],[27,22,43],[9,29,15],[76,28,18],[42,36,12],[72,32,20],[60,46,14]]){
      contour([x,y,x+w,y],snow,'#907e69');
    }
    contour([6,42,13,39,17,40,26,36,31,38,38,33,48,35,54,31,59,29,74,34,79,37,84,36,94,39],snow);
    contour([8,44,22,42,27,43,43,40,49,41,64,39,92,41],pale);
    for(let i=0;i<9;i++)contour([15+7*i,41-(i<6?i:9-i),21+7*i,40-(i<6?i:9-i)],snow);
    path('#a89c87',0,42,78,53,65,59,55,66,53,72,56,76,54,85,70,89,82,54,78);
    contour([41,76,52,64,55,57,61,54,66,54,71,56,75,55,82,65,85,73],pale);
    for(let i=0;i<5;i++)contour([59+3.442*i,57,55+4.562*i,66,59+3.8*i,72],pale);
    contour([6,96,33,90,51,85,60,79,93,75],snow);
    contour([49,113,64,102,73,96,82,85,94,82],snow);
    path('#a09583',0,4,143,18,137,38,137,57,122,69,126,85,112,96,106,96,151,4,151);
    contour([5,144,18,137,37,137,58,122,69,125,85,112,95,106],pale);
    const pine=(x,y,w,h,n)=>{
      path('#796b59',0,x-1,y+h,x,y,x+2.662,y+h);
      for(let j=0;j<n;j++){
        const v=y+j*.914*h/n,d=(.231+.745*j/n)*w;
        for(const s of side){
          const a=[x,v,x+s*d*.27,v+4.966,x+s*d*.51,v+6.711,x+s*d*.639,v+6,x+s*d*.75,v+9,x+s*d,v+7,x+s*d*.797,v+11.733,x+s*d*.506,v+11.94,x+s*d*.309,v+10.354,x,v+12.037];
          path(j%2?'#b6ab97':'#bdb4a4',0,...a);
          contour(a,pale,'#6c6155');
        }
      }
    };
    pine(84.137,50.212,11.501,33.74,4);
    pine(70.441,65.479,11.924,25.845,4);
    pine(24.281,52.869,19.435,68.514,8);
    pine(36.169,77.311,31.764,66.243,7);
    pine(15.137,100.819,10.601,42.58,5);
    for(let i=0;i<17;i++){
      const x=47+42*(.5+.5*cos(i*2.8751)),y=128+21*(.5+.5*sin(i*2.3514));
      contour([x-3,y,x-1,y-1.8,x+2,y-.414,x+5,y-3.134],pale);
    }
    fill('#c2b7a3',100,0,89,53);
    for(let i=0;i<8;i++)for(let j=0;j<5;j++){
      const x=107.217+i*10.663,y=5.818+j*10.284;
      path('#84765f',1.047,x-5.333,y,x,y+5.054,x+5.333,y);
      path(snow,1.128,x-5.333,y,x,y-5.054,x+5.333,y);
      oval('#947f67',x,y+1.067,2.841,1.986);
      for(const s of side)oval(pale,x+s*1.2,y,2.772,.935,-s*.644);
    }
    fill('#c7baa4',190,0,66,53);
    const petal=(x,y,r,n)=>{
      for(let i=0;i<n;i++){
        const a=2*PI*i/n,u=x+cos(a)*r,v=y+sin(a)*r;
        oval('#897861',u,v+1.614,r,r*.398,a);
        oval(snow,u,v,r*.94,r*.336,a);
        oval('#b7ab93',u+.448,v+.286,r*.768,r*.228,a);
      }
      oval('#897862',x,y+.721,r*.648);oval(snow,x,y-.498,r*.549);oval('#c3b29a',x,y,r*.459);
    };
    petal(222.917,26.521,11.2,12);
    fill('#4f3627',100,54,156,27);
    fill('#cdad76',102.166,55.277,151.937,24.271);
    fill('#644531',103.859,56.779,148.252,21.361);
    fill('#cbbca5',100,82,156,37);
    for(const s of side){
      for(let i=0;i<4;i++){
        const x=177.664+s*(21.354+13*i);
        for(const t of side){
          const a=s*t*.53;
          oval('#837661',x,102+6.476*t,9.32,3.555,a);
          oval(pale,x-.53,100.511+6.476*t,9.16,3.223,a);
          oval('#a8967a',x,100.759+6.456*t,6.177,1.419,a);
        }
        path('#7b6d5d',1.128,x-s*6.8,101.312,x+s*7,101.312);
      }
    }
    petal(177.977,100.518,8.612,10);
    fill('#b9b2a3',100,120,156,35);
    for(let i=0;i<8;i++)for(let j=0;j<3;j++){
      fill(j===1?'#d8d4c7':(i+j)%2?'#e9e1d3':'#e7e0d3',100.7+i*19.456,120.613+j*11.556,18.781,10.626);
    }
  }
  g.textBaseline='middle';g.textAlign='center';g.font='bold 18px "Noto Serif CJK KR", serif';
  g.fillStyle=lamps?'#ba7c33':gold;
  g.fillText('대동문영화관',178.221,67.491,137.16);
  for(let i=0;i<5;i++){
    const x=i*51.2;
    if(!lamps){
      fill('#2b3435',x,156.1,51.2,51.8);
      fill(['#304653','#675743','#36494b','#647f85','#3a5d66'][i],x+2.567,158.613,46.117,46.134);
      path('#eeeeee28',0,x+26,158.336,x+42.7,158.336,x+19.8,204.651,x+3.1,204.651);
      for(const t of [2.15,25.027,47.44])fill('#d4c9af',x+t,158.379,1.848,46.975);
      fill('#a3a89f',x+2.4,172.862,46.957,1.551);
      fill('#bbb6a5',x+2.4,201.126,46.957,1.63);
    }else if(i===1||i===3){
      fill(i===1?'#ab8856':'#385060',x+3.33,159.719,44.57,43.59);
      fill('#181e23',x+24.39,159.719,3.721,43.59);
      fill('#141a1e',x+3.33,172.614,44.57,2.939);
    }
  }
  for(let i=0;i<6;i++){
    const x=(i+.5)*256/6;
    if(!lamps){
      const hue=['#487870','#a8493c','#526a8c','#744951','#94632f','#516985'][i];
      fill(ink,x-21.28,209,42.56,47);
      fill(pale,x-19.68,210.417,39.36,44.186);
      fill(hue,x-18.328,212.101,36.656,40.982);
    }
    const c=lamps?'#bc833c':snow;
    if(i===0){
      oval(c,x,229,13.822);oval(lamps?'#130d08':'#467469',x,229,2.365);
      for(let j=0;j<5;j++)oval(lamps?'#130d08':'#457568',x+8.67*cos(j*2*PI/5),229+8.67*sin(j*2*PI/5),3.17);
      path(c,2.12,x-1,241.71,x+13.817,243.533);
    }else if(i===1){
      path(c,0,x-13,229,x+10.726,229,x+9.1,240.217,x+4.105,242.25,x-8.35,242.25);
      path(c,2.47,x+10.621,229.941,x+14.829,231.631,x+13.033,236.382,x+9.114,238.185);
      for(const u of [-6,1,7])path(c,1.736,x+u,226,x+u-2.134,222.182,x+u,218.417);
      path(c,1.68,x-12.767,244.481,x+10.518,244.481);
    }else if(i===2){
      for(const s of side){
        oval(c,x+6.216*s,240,5.122);
        oval(lamps?'#111':'#526a8c',x+6.216*s,240,2.947);
        path(c,2.714,x+5.26*s,236.79,x-9.741*s,218.452);
      }
    }else if(i===3){
      for(let j=0;j<6;j++)oval(c,x+8.553*cos(j*PI/3),232+8.553*sin(j*PI/3),6.272,3.143,j*PI/3);
      oval(c,x,232,2.466);
    }else if(i===4){
      path(c,0,x-13,232,x+13,232,x+10.561,237.9,x+4.092,242.886,x-3.832,242.886,x-10.19,238.062);
      path(c,1.951,x+3.462,229.171,x+8.586,217.987);
      path(c,1.951,x+6.189,230.869,x+14.173,219.131);
      path(c,1.782,x-14.041,229.261,x+2.296,229.261);
    }else{
      oval(c,x,232,10.854,6.061);
      path(c,0,x+4.17,232,x+14.836,223.631,x+14.836,239.572);
      oval(lamps?'#080808':'#516985',x-5.93,231.141,1.62);
    }
  }
}

function paintHwang5(g,lamps) {
  if(lamps)return;
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const stroke=(c,w,...p)=>{
    g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.stroke();
  };
  let n=48291;
  const rand=()=>((n=(1664525*n+1013904223)>>>0)/4294967296);
  const mottling=(x,y,w,h,ground,dark,light,moss,count=180)=>{
    fill(ground,x-2,y-2,w+4,h+4);
    for(let i=0;i<count;i++) {
      const a=x+rand()*(w-5),b=y+rand()*(h-2),s=rand();
      fill(i%9===0?moss:i%2?light:dark,a,b,.34+s*s*4,.4+rand());
    }
  };
  const granite=(...p)=>mottling(...p,'#aaa69a','#8e8b82','#c6c2b5','#96956c',135);
  // One recessed double-shouldered window. The lower die repeats it twice.
  granite(4,4,92,49);
  for(const s of [-1,1]) {
    const outline=(dy,c,w)=>{
      const p=[0,7,6,13,12,12,16,14,19,17,25,16,32,19,34,24,39,25,39,36,34,41,0,41];
      for(let i=0;i<p.length;i+=2){p[i]=50+s*p[i];p[i+1]+=dy;}
      stroke(c,w,...p);
    };
    outline(2.6,'#dbd3c1',4);
    outline(0,'#635f56',4);
    outline(-.4,'#848078',1.7);
    stroke('#e2d9c8',1.2,50+s*4,18,50+s*12,18,50+s*17,21,50+s*26,21,50+s*31,25);
    stroke('#87867a',1,50+s*23,36,50+s*29,36,50+s*34,32,50+s*34,30);
  }
  // A carved lotus leaf with a separate shallow ridge and curling side leaves.
  granite(104,4,41,49);
  for(const s of [-1,1]) {
    const p=[124,7,124+s*8,18,124+s*15,25,124+s*17,33,124+s*13,42,124+s*7,47,124,47];
    stroke('#6c695d',3.1,...p);
    stroke('#d8d3be',2.5,124,11,124+s*6,20,124+s*12,26,124+s*14,33,124+s*11,40,124+s*6,43,124,44);
    stroke('#888577',1.8,124+s*1,18,124+s*7,29,124+s*5,38,124,41);
    stroke('#d7cfbe',1.5,124+s*1,23,124+s*4,31,124+s*2,38);
  }
  // The photograph cannot resolve the inscription. Preserve only weathering.
  granite(153,4,44,108);
  fill('#949389',158,10,34,94);
  for(let i=0;i<285;i++){
    const c=rand()>.5?'#b7b6a8':'#807e74';
    fill(c,158+rand()*31,10+rand()*90,1+2*rand(),.45+rand()*4);
  }
  for(let i=0;i<12;i++) {
    const x=158+i*3;
    stroke('#aaa896',.9,x,13,x-.2,18+rand()*60,x+.5,98);
  }
  mottling(205,4,47,108,'#665345','#4d443d','#786655','#514c37');
  for(let i=0;i<22;i++){
    const x=206+rand()*40,y=6+rand()*45;
    stroke(i%2?'#474739':'#887762',1.1,x,y,x+1.2,y+15,x-1,y+34,x+2,y+56);
  }
  // The exposed faces differ from crest to gate in stone, joints and lichen.
  granite(4,61,67,51);
  mottling(78,61,67,51,'#8e8c7e','#736f61','#aaa38e','#7a805d',170);
  for(const a of [4,78]){
    stroke('#777369',1,a+14,62,a+18,68,a+17,74,a+24,78);
    stroke('#777369',1,a+65,93,a+58,98,a+57,104,a+53,111);
    for(let i=0;i<21;i++){
      const x=a+rand()*63,y=63+rand()**3*37;
      fill(i%2?'#9da073':'#808764',x,y,1.4+rand()*2,1.6);
    }
  }
  mottling(4,120,77,59,'#b5a48b','#9f8767','#dcc9a6','#b0a476',220);
  mottling(88,120,78,59,'#8e9656','#787f49','#a7ad65','#a49c5a',220);
  mottling(173,120,79,59,'#766d57','#655d4d','#8e8464','#7d774f',220);
  for(let i=0;i<70;i++){
    const x=91+rand()*70,y=125+rand()*52;
    stroke(i%3?'#777c48':'#c0ba7b',.9,x,y,x+1.2,y-1,x+2,y-3.3);
  }
  for(const a of [4,131]){
    const cool=a===4;
    fill(cool?'#58554b':'#594f40',a-2,184,125,70);
    for(let j=0;j<5;j++){
      let x=a,y=186+j*13.2;
      while(x<a+119){
        let w=13+rand()*23;
        if(x+w>a+108)w=a+121-x;
        const c=cool?['#a9a796','#9a988b','#8d8c7b','#bab4a6']:['#8d8373','#887662','#887f68','#736e60'];
        fill(c[Math.floor(rand()*4)],x+.5,y+.7,w-1,12.1);
        fill(cool?'#c3baa8':'#afa181',x+1,y+1,w-2,1.3);
        for(let i=0;i<16;i++)fill(i%3?'#948974':'#74794e',x+1+rand()*(w-4),y+2+rand()*9,.8+rand()*2,.7+rand());
        x+=w;
      }
    }
  }
}

// Fine grained, lichen-spotted granite, roof pottery and ornamental joinery.
function paintTemple(g,lamps){
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000000':'#c3ba9d');
  if(lamps)return;
  const dot=(x,y,r,c)=>{g.beginPath();g.fillStyle=c;g.arc(x,y,r,0,2*Math.PI);g.fill();};
  const line=(x,y,a,b,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const ink=(pts,w,c)=>{for(let i=1;i<pts.length;i++)line(...pts[i-1],...pts[i],w,c);};
  let seed=17789;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grain=(x,y,w,h,colors,n,max)=>{
    for(let j=0;j<n;j++)dot(x+rnd()*w,y+rnd()*h,.19+max*rnd(),colors[j%colors.length]);
  };

  rect(0,0,96,86,'#d4cbbd');
  grain(3,3,89,80,['#b8afa4','#e3e1d9','#c5beb0','#918981','#b6ada2'],220,2);
  for(let i=0;i<13;i++){
    const u=4+rnd()*79,v=5+rnd()*72;
    grain(u,v,8,6,['#8f8675','#8c856c','#aba079','#716657','#757060','#cac38d'],17,1.6);
  }
  grain(1,1,93,83,['#f4eddc','#8b7c71','#ede6d3','#7e766f','#bcb29c','#fbf9ec','#a7a67e'],2100,.58);
  // The incisions suggest columns of weathered text. No epigraph is copied.
  rect(96,0,72,86,'#cbc3ba');
  grain(97,1,69,82,['#e4ded1','#aaa79c','#e3ddd9','#aaa092','#d6d1ba'],533,.71);
  for(let i=0;i<17;i++)for(let j=0;j<18;j++){
    if(rnd()<.083)continue;
    const x=99+i*3.95,y=4+j*3;
    for(let k=0;k<4;k++){
      const u=x+rnd()*2,v=y+rnd()*1.48;
      line(u,v+.45,u+.5,v+.82,.54,'#ede6d8');
      line(u,v,u+.49,v+.37,.55,k%2?'#756958':'#877e6b');
    }
  }
  rect(96,59,72,27,'#dedbd6');
  g.textBaseline='middle';g.textAlign='center';g.fillStyle='#963d35';
  g.font='700 14px "Noto Serif CJK KR",serif';g.fillText('강계아사',132,71);
  rect(168,0,88,86,'#8c8274');
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const x=171+i*16.7+(j%2)*6,y=4+j*16.3;
    if(x>244)continue;
    const pts=[[x,y+4],[x+6,y],[x+14,y+4],[x+14,y+10],[x+7,y+14],[x,y+10],[x,y+4]];
    ink(pts,2.1,'#e7dfcd');
    ink(pts.map(([a,b])=>[a*.72+(x+6.9)*.28,b*.72+(y+7)*.28]),1.25,'#cdc7b8');
    dot(x+7,y+6,3.3,'#b6a895');
  }
  grain(171,1,81,81,['#f3ebdf','#8a8072','#d1c1b3','#d2cec2'],521,.96);
  rect(0,86,82,55,'#b6be72');
  grain(3,89,75,49,['#93a14d','#b7bc7a','#8f9b5b','#99ab5c','#bbc786','#c7bd75'],252,2.54);
  for(let i=0;i<568;i++){
    const x=4+rnd()*74,y=88+rnd()*47;
    line(x,y,x+rnd()*4-2,y+1+rnd()*4,.38+rnd()*.67,['#ddcc77','#889651','#687b4b','#859349','#b9b885'][i%5]);
  }
  rect(82,86,97,55,'#746e60');
  // Mortared rubble, broken into individually bevelled irregular stones.
  for(let j=0;j<4;j++)for(let a=83;a<175;){
    const w=Math.min(178-a,9+rnd()*10),y=87+j*13.4,u=a+1+rnd()*3,v=a+w-1-rnd()*3;
    const c=['#bdb6a8','#a0a5a5','#c8bcb2','#b9b9ac','#959895'][Math.floor(rnd()*5)];
    for(let t=0;t<12;t++){
      const p=t<4?1-t/4:t>8?(t-8)/4:0;
      const edge=(a+w-v)*p;
      rect(a+p*(u-a),y+t,Math.max(.5,w-1.3-p*(u-a)-edge),1.15,c);
    }
    line(u,y,v,y,1.48,'#e2d6c6');line(u,y,a,y+4,1.19,'#d9d2c3');
    a+=w;
  }
  grain(84,88,92,50,['#cac3b8','#8e837c','#e8ddd9','#938777'],463,.8);
  rect(179,86,77,55,'#e5dfd4');
  grain(181,88,72,51,['#c8c3bc','#d8d3c7','#fbfaf8','#bcb7ae','#ded7c8'],492,.5);
  rect(0,141,79,63,'#53565d');
  for(let i=0;i<6;i++){
    const x=4.5+i*13.9;
    for(const [j,c] of ['#303136','#48484a','#747771','#989990','#7c7d78','#58585c','#414349'].entries()){
      rect(x-3.3+j,142,1.1,62,c);
    }
    for(let j=0;j<5;j++){
      const y=144+12.5*j;
      line(x-2.8,y,x+2.7,y,.82,'#b4b2a5');
      if(i<5)line(x+4.3,y+4,x+10,y+4,.82,'#37393d');
    }
  }
  rect(79,141,89,63,'#365148');
  const flower=(x,y,r,c,center='#efbb6b')=>{
    for(let i=0;i<7;i++)dot(x+r*Math.cos(2*i*Math.PI/7),y+r*Math.sin(2*i*Math.PI/7),r*.61,c);
    dot(x,y,r*.76,center);dot(x,y,r*.33,'#83392a');
  };
  for(let j=0;j<2;j++){
    const y=157+31*j;
    for(const s of [-1,1]){
      for(const [i,c]of ['#e5c689','#592b2a','#b77045','#732d28','#6a987a'].entries())line(80,y+s*(12.75-i*1.27),167,y+s*(12.75-i*1.27),1.5,c);
      const end=123+s*38;
      for(let k=0;k<4;k++){
        const x=end-s*k*4.3;
        ink([[x,y-8],[x-5*s,y-6],[x-8*s,y],[x-5*s,y+6],[x,y+8]],2.15,['#a04026','#cc9363','#1e3437','#9db498'][k]);
      }
    }
    flower(123,y,5.2,j?'#c9bb9a':'#d16239');
    for(const s of [-1,1])flower(123+s*12.3,y,3,j?'#d88348':'#719999');
  }
  // Confucian school and magistrate's hall screens have different joinery.
  rect(168,141,44,63,'#774c37');
  rect(172,144,36,54,'#eadfcd');
  for(const x of [173,177,202,206])line(x,144,x,190,.96,'#905239');
  for(const y of [146,150,160,174,184,188])line(173,y,206,y,1.16,'#8a5943');
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=189.5+s*13,y=167+t*17;
    ink([[x-s*3,y+t*4],[x-s*3,y-t*3],[x+4*s,y-t*3]],1,'#784732');
  }
  for(const x of [181,198]){
    rect(x-7,190,14,9,'#af5730');flower(x,194,2.9,'#d1c2a7','#4d7671');
  }
  rect(212,141,44,63,'#23594b');
  rect(216,145,36,54,'#9dae97');
  for(let x=216;x<253;x+=3)line(x,145,x,199,1.2,'#246452');
  for(let y=145;y<200;y+=3)line(216,y,252,y,1.1,'#286451');
  for(const y of [146,155,189,198])line(216,y,252,y,1.88,'#245143');
  // The fluting at the base of the upright and below the ringed spires.
  rect(0,204,79,52,'#877c70');
  for(const x of [13,39,65]){
    const p=[[x-12,247],[x-10,225],[x,211],[x+10,225],[x+12,247],[x,251],[x-12,247]];
    for(let j=0;j<7;j++)ink(p.map(([u,v])=>[x+(u-x)*(1-j*.142),231+(v-231)*(1-j*.138)]),3.56,
      ['#6e6255','#d8cebf','#ab9c8d','#918775','#d6c9b4','#b9a78e','#877a66'][j]);
  }
  grain(3,207,71,45,['#e0d7c5','#a89a88','#c2b59f'],203,.77);
  const plate=(x,w,t,c)=>{
    rect(x,204,w,52,'#e2dfd5');
    rect(x+4,208,w-8,44,'#b3afa4');
    rect(x+5,209,w-10,42,'#e2ded2');
    g.textBaseline='middle';g.textAlign='center';g.fillStyle=c;
    g.font='700 16px "Noto Serif CJK KR",serif';g.fillText(t,x+w/2,219);
    line(x+11,230,x+w-11,230,.85,c);
    for(let k=0;k<3;k++)for(let j=x+12;j<x+w-11;j+=3.37){
      if(rnd()>.12)rect(j,234+k*4.4,2.61,2.04,k?'#898378':c);
    }
  };
  plate(79,92,'백화암 부도','#8a322e');plate(171,85,'창성향교','#51483b');
}

// Four eastern facades. Glass patches stay opaque even between the mullions.
function paintCoast(g,lamps) {
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(c,w,...p)=>{
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const words=(s,x,y,d,h,c)=>{
    g.fillStyle=c;g.font='bold '+h+'px sans-serif';g.textAlign='center';g.textBaseline='middle';
    Array.from(s).forEach((a,i)=>g.fillText(a,x+i*d,y));
  };
  let state=403;
  const noise=()=>(state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  r(0,0,256,256,lamps?'#000':'#c5c4bc');
  // Theatre mirrors with softly stepped horizon reflections. The narrow
  // top lights, the entrance and a few rooms carry the night map.
  for(const [x,y,w,h,n,type]of [[3,38,106,72,5,0],[114,38,68,72,2,1],
    [3,115,76,71,2,2],[84,115,80,71,3,3],[3,191,101,61,5,4],[109,191,73,61,3,5]]){
    const gap=w/n;
    if(!lamps)r(x-1,y-1,w+2,h+2,['#606f75','#d8d6cb','#dee2e2','#643826','#39596c','#3e322b'][type]);
    const light=['#aaccd8','#e6cf9d','#f3ca83','#f4bd71','#b7ced5','#edb070'][type];
    for(let j=0;j<n;j++){
      const a=x+gap*j,Q=gap-1.7;
      if(lamps){
        if(type===1||type===3&&j!==0||type===2&&j===1||type===5&&j<2)r(a+2,y+5,Q-2,h-10,light);
        if(type===0&&j%2)r(a+2,y+5,Q-2,9,light);
        if(type===4&&j===2)r(a+2,y+6,Q-2,h-15,light);
        continue;
      }
      r(a+1,y+1,Q,h-2,['#89afb9','#667f87','#263438','#584a3b','#324651','#403f3b'][type]);
      if(type===0){
        for(let k=0;k<7;k++){
          const b=y+1+k*10;
          r(a+1,b,Q,9.3,['#7b9aa9','#91b2c3','#8aafc2','#85aabd','#7294a5','#648899','#65818b'][k]);
          r(a+1,b,Q,.85,'#9db5be');
        }
        line('#607c89',2.1,a+1,y+60-3*j,a+Q,y+57-3*j);
        continue;
      }
      const timber=type===3||type===5,metal=timber?'#986443':'#c4cbca';
      r(a+1.8,y+5,Q-2,h*.15,timber?'#7c6551':'#6e8a99');
      r(a+1,y+h*.23,Q,1.8,metal);
      r(a+2,y+h*.28,Q-2,3,timber?'#51493e':'#22353e');
      line(timber?'#696356':'#4b626e',2,a+2,y+h*.56,a+Q,y+h*.43);
      if(type===2){
        r(a+1,y+1,Q,6,'#aebdbd');
        r(a+2,y+7,4,h-9,'#869897');r(a+Q-3,y+7,2,h-10,'#70827f');
      }else if(type===1){
        r(a+1,y+h-9,Q,8,'#b9bbb0');
        r(a+(j?4:Q-4),y+.58*h,2.5,14,'#dfc890');
        r(a+1,y+4,1.3,h-6,'#f1f3eb');
      }else if(type===3){
        r(a+2,y+h-8,Q-2,4,'#8b7051');
        r(a+1,y,1.6,h,'#ac6c44');
      }
    }
    if(!lamps)r(x,y+h-2,w,1.7,type===0?'#4b6978':type===4?'#537987':'#a39683');
  }
  if(lamps)return;
  r(1,1,127,34,'#f4f2e9');
  words('라진호텔',20,18,29,24,'#922e28');
  r(130,1,125,34,'#965c35');
  for(let i=0;i<56;i++)r(132+noise()*87,3+noise()*28,3+noise()*30,.74,i%2?'#87512d':'#aa7448');
  words('마식령호텔',144,15.6,24,19,'#573829');words('마식령호텔',144,14,24,19,'#f4e4cb');
  words('MASIKRYONG HOTEL',141,28,6.8,6,'#ecd7b5');

  // Pale recessed grilles and the horizontal log cladding of the ski lodge.
  r(186,37,68,74,'#797668');
  for(let j=0;j<21;j++){
    const y=39+3.32*j;
    r(188,y,64,2.61,j%3?'#b2a996':'#a9a38f');r(188,y,64,.82,'#cec1ab');
  }
  r(169,114,85,74,'#623722');
  for(let j=0;j<7;j++){
    const y=115+j*10.2;
    r(170,y,82,8.9,j%2?'#995634':'#854b30');r(170,y+.9,82,2,'#ba764d');
    r(170,y+7.5,82,1.5,'#623c25');
    for(let k=0;k<7;k++)r(171+noise()*62,y+1+noise()*6,3+noise()*15,.72,k%3?'#945b3e':'#6a442b');
  }
  // Pairs of clay pavers alternate orientation along the shore.
  r(186,190,69,64,'#966856');
  for(let j=0;j<8;j++)for(let i=0;i<8;i++){
    const x=187+i*8.125,y=191+j*7.625;
    for(let k=0;k<2;k++){
      const c=['#995c48','#ac6851','#a0644f','#aa735c','#905542'][Math.floor(noise()*5)];
      if((i+j)%2)r(x+.18,y+.19+3.8125*k,7.76,3.45,c);
      else r(x+.18+4.0625*k,y+.19,3.71,7.25,c);
    }
  }
}
