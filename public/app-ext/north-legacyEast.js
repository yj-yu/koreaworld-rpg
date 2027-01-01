// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintAcademy:cell===8?paintAcademyEdge:cell===9?paintAcademyGate
    :cell===10?paintEastern:cell===11?paintEasternEdge:cell===12?paintEasternGate
    :cell===13?paintSongdo:cell===14?paintSongdoEdge:cell===15?paintSongdoGate:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Pebbledash, mortar, dressed blocks and the summer skin of the climbing vines.
function paintAcademy(g,lamps){
  if(lamps)return;
  let seed=3721;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const poly=(p,c)=>{
    g.beginPath();g.moveTo(...p[0]);
    for(let i=1;i<p.length;i++)g.lineTo(...p[i]);
    g.fillStyle=c;g.fill();
  };
  r(0,0,256,256,'#c2b6a1');
  r(0,0,140,116,'#c9bda6');
  for(let i=0;i<1310;i++)r(rand()*136,rand()*113,.3+rand(),.45+rand()*.78,
    ['#dfd6bf','#b6aa95','#d7c7ad','#a49681','#d2cab6'][i%5]);
  for(const y of [2,40,80,112]){
    r(1,y,138,.92,'#a99a87');
    r(1,y+1,138,.75,'#e2d7c2');
  }
  const masonry=(x,y,w,h,num,n,base,palette,highlight)=>{
    r(x-1,y-1,w+2,h+2,base);
    const sx=w/num,sy=h/n;
    for(let j=0;j<n;j++)for(let i=0;i<=num;i++){
      const u=x+sx*(i-(j%2)*.5),a=Math.max(u,x),b=Math.min(u+sx,x+w)-a;
      if(b<1.5)continue;
      const z=y+j*sy;
      r(a+.42,z+.41,b-.82,sy-.82,palette[Math.floor(rand()*palette.length)]);
      r(a+.64,z+.44,b-1.31,.74,highlight);
    }
  };
  masonry(144,2,110,112,8,17,'#c5a288',['#974d34','#995239','#8d4635','#b16a48','#8f503e','#a25c46'],'#bd7e5c');
  masonry(2,119,152,73,4,4,'#726e62',['#ab9e87','#928b7e','#988f80','#aeaa95','#9a978f'],'#cbc2ad');
  masonry(2,196,152,57,5,3,'#9d968d',['#c5beb0','#bdb8b0','#c5c1b9','#c2bfb5','#c6beb4'],'#dfd4c3');
  for(let i=0;i<520;i++){
    const x=2+150*rand(),y=119+70*rand();
    r(x,y,1.1+rand()*2,.6+rand()*.65,i%2?'#b6ae98':'#766e62');
  }
  r(157,115,99,141,'#405230');
  for(let i=0;i<290;i++){
    const x=163+rand()*86,y=120+rand()*128,s=2.2+rand()*5,d=(rand()-.5)*s;
    const c=['#557232','#8ca84c','#758e43','#506d34','#b0b64e','#90a951','#5d8734','#7d9d4e'][i%8];
    poly([[x-s,y-s*.38],[x-s*.31,y-s*.33],[x+d*.36,y-s*.73],[x+s*.74,y-s*.47],[x+s*.62,y+s*.25],[x+d,y+s],[x-s*.78,y+.24*s]],c);
    poly([[x+d*.36,y-s*.72],[x+s*.74,y-s*.47],[x+s*.62,y+s*.25],[x+d,y+s],[x,y]],i%4?'#5d7238':'#405427');
  }
}

// Rounded upper panes and shallow segmental lower transoms are both
// visible on the teaching hall. The darker alternate has an open casement.
function paintAcademyEdge(g,lamps){
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,c,w)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const rim=lamps?'#040403':'#423e36',sash=lamps?'#171510':'#f3eee2';
  const reveal=lamps?'#080806':'#817b6f',cream=lamps?'#090807':'#c8bfaa';
  const glass=lamps?'#11100d':'#536973',deep=lamps?'#030407':'#202c36';
  r(0,0,256,256,cream);
  function pane(x,y,w,h,rise,k){
    const hole=(pad,c)=>{
      const b=w/2-pad,t=rise-pad*.77;
      g.beginPath();g.moveTo(x+pad,y+h-pad);
      for(let i=0;i<=20;i++){
        const a=Math.PI*i/20;
        g.lineTo(x+w/2-b*Math.cos(a),y+rise+pad*.23-t*Math.sin(a));
      }
      g.lineTo(x+w-pad,y+h-pad);g.fillStyle=c;g.fill();
    };
    const bar=y+rise+3.1;
    const light=lamps&&k===1;
    const reflected=light?'#d5b175':glass;
    hole(0,reveal);hole(2.9,rim);hole(5.6,sash);hole(8.5,light?'#917347':deep);
    r(x+8,bar,w-16,h+y-bar-8,k===2?deep:reflected);
    if(k!==2){
      for(const i of [0,1]){
        const u=x+8.6+i*(w/2-8);
        r(u,bar+4,w/2-10,(h-rise)*.46,light?'#c6a46d':lamps?rim:i?'#3c4f57':'#374651');
        r(u+1.1,bar+5,2.4,h+y-bar-14,light?'#efe2a6':lamps?rim:'#9bacae');
      }
    }
    r(x+6.8,bar-.7,w-13.6,5,sash);
    r(x+w/2-1.5,y+7,3.2,h-14,sash);
    if(k===2){
      r(x+w/2+2.3,bar+4.5,w/2-11,h+y-bar-13,glass);
      line(x+7,bar+4.7,x+w/2-6,bar+11,sash,1.8);
      line(x+w/2-6,bar+11,x+w/2-6,y+h-16,sash,2.7);
      line(x+w/2-6,y+h-16,x+7,y+h-8,sash,1.8);
    }
    for(let j=1;j<4;j++){
      const v=bar+(h+y-bar-5)*j/4;
      r(k===2?x+w/2:x+6.7,v,k===2?w*.5-6.7:w-13,1.6,sash);
    }
    r(x+2,y+h-5,w-4,4,sash);
  }
  pane(4,5,75,126,36,0);pane(91,5,75,126,14,1);pane(177,5,75,126,36,2);
  r(4,141,59,75,reveal);r(7,145,53,68,rim);r(10,149,46,61,deep);
  r(32,146,2.3,64,cream);r(8,166,50,2.3,cream);
  r(4,225,60,25,rim);
  for(let i=0;i<6;i++)r(6,226+i*4,56,1.7,cream);
  r(71,142,93,109,reveal);r(74,145,87,106,sash);
  const wood=lamps?'#090707':'#612e24';
  r(78,148,79,19,deep);r(78,171,79,80,wood);
  for(let i=0;i<2;i++){
    const a=81+39*i;
    r(a,174,34,44,rim);
    r(a+2,176,30,38,lamps?'#6c5638':'#3a464c');
    r(a+1,222,32,24,lamps?rim:'#8d4a30');
    r(a+3,223,28,20,wood);
    r(a+(i?1:30),210,2.8,14,lamps?deep:'#d0b478');
  }
  r(116,147,2.5,20,sash);
  for(let i=0;i<2;i++)pane(173+40*i,142,39,109,20,0);
}

// Reuse the supplied still artwork only above the main entrance.
function paintAcademyGate(g,lamps,art){
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const rim=lamps?'#090808':'#633d24',gold=lamps?'#282015':'#c59649';
  r(0,0,256,256,lamps?'#000000':'#a39b8b');
  r(0,0,163,111,lamps?'#131414':'#878d8e');
  if(art){
    g.save();
    if(lamps)g.globalAlpha=.33;
    g.drawImage(art,4,4,156,104);
    g.restore();
  }
  const wood=lamps?'#070503':'#643324',dark=lamps?'#060605':'#201e1a';
  r(167,116,87,139,dark);r(169,118,82,133,lamps?'#0c0a09':'#93543a');
  for(let i=0;i<2;i++){
    const x=172+39*i;
    r(x,121,37,19,wood);
    r(x,143,37,108,wood);
    for(let j=0;j<3;j++){
      r(x+3,147+j*34,31,31,dark);
      r(x+4,148+j*34,29,29,lamps?rim:'#87513a');
      r(x+6,149+j*34,26,27,wood);
    }
    r(x+(i?1:32),185,3.5,19,rim);
    r(x+(i?1.2:32.2),186,2.2,16,gold);
  }
  if(lamps)return;
  let seed=1728;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  r(165,2,91,111,'#4f4b40');
  for(let j=0;j<7;j++){
    const y=3+15.3*j;
    for(let x=166;x<252;){
      const w=Math.min(252-x,13+rand()*13);
      if(w<=2)break;
      g.beginPath();g.moveTo(x,y+3);g.lineTo(x+w*.44,y+.3);
      g.lineTo(x+w-.7,y+2);g.lineTo(x+w-1,y+11);
      g.lineTo(x+w*.58,y+14.9);g.lineTo(x+.6,y+12);
      g.fillStyle=['#81705d','#857f70','#736653','#685846','#91836f'][Math.floor(rand()*5)];g.fill();
      r(x+2,y+2,w*.45,.8,'#af9c83');
      x+=w;
    }
  }
  r(1,115,159,140,'#50645e');
  for(let i=0;i<73;i++){
    const x=4+rand()*136,y=118+rand()*112;
    r(x,y,6+rand()*12,4+rand()*15,i%2?'#49605a':'#455951');
  }
  for(let i=0;i<295;i++){
    const x=3+rand()*138,y=117+rand()*134;
    r(x,y,1.5+rand()*14,.52+rand()*.85,['#708280','#586e69','#88938b','#374c46','#586f67'][i%5]);
  }
}

function paintEastern(g,lamps){
  if(lamps)return;
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  let n=3927;
  const next=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  const pick=p=>p[Math.floor(next()*p.length)];
  const stone=(x,y,w,h,cols,rows,pal,shade,rim)=>{
    r(x,y,w,h,shade);
    const dx=w/cols,dy=h/rows;
    for(let j=0;j<rows;j++)for(let i=0;i<=cols;i++){
      const a=(i-(j%2)/2)*dx,l=Math.max(0,a),v=Math.min(w,a+dx)-l;
      if(v<=1)continue;
      r(x+l+.51,y+j*dy+.42,v-.81,dy-.87,pick(pal));
      r(x+l+1,y+j*dy+.66,v-1.43,.74,rim);
    }
  };
  r(0,0,256,256,'#cfd1cd');
  for(let i=0;i<52;i++)r(next()*137,3+next()*72,.6+next()*1.4,1+next()*12,pick(['#c6c9c6','#d1d3d0','#d8dad7']));
  for(let i=0;i<624;i++)r(2+next()*140,2+next()*83,.7+next(),.6+next(),pick(['#adb4b1','#e4e3db','#bfc1b9','#c1c5c7']));
  for(const y of [3,44,85]){
    r(1,y,145,.8,'#b8bcbb');
    r(1,y+.8,145,.77,'#dadcd9');
  }
  r(148,0,108,99,'#567b8d');
  for(let i=0;i<6;i++){
    const x=150+17*i;
    r(x,1,16,96,pick(['#50829a','#6094ab','#5e8ca3','#588ea2']));
    r(x,2,1.5,95,'#9ec0cf');
    r(x+1.5,2,1.3,95,'#34566a');
    for(const y of [6,45,87])r(x+4,y,10,.76,'#4c7083');
  }
  stone(1,91,145,76,4,5,['#a49883','#baac99','#b3aa98','#c2b9a8','#ada392','#b1a897'],'#766b60','#d5cdbb');
  for(let i=0;i<418;i++)r(2+next()*139,93+next()*71,1+next()*2,.6+next()*.71,pick(['#888074','#c9bba4','#cbbfab']));
  stone(1,170,145,85,4,3,['#b6b0a4','#bbb6ae','#bfb6a4','#bfb8ad','#bfbab2'],'#9a9487','#d4cbba');
  for(let i=0;i<292;i++)r(2+next()*139,171+next()*80,.7+next()*2.4,.54+next()*.7,pick(['#b5af9d','#c9c1b4','#9f998e']));
  stone(150,102,105,76,5,7,['#d1cec8','#d5d3ce','#d9d7cf','#dbd8ce','#dddbd6'],'#a7a79f','#eeede6');
  r(149,182,107,74,'#3b522e');
  for(let i=0;i<266;i++){
    const x=156+next()*91,y=189+next()*61,h=1.2+next()*5.3,w=2+next()*5.7;
    g.beginPath();g.moveTo(x-w,y+.21*h);g.lineTo(x-.31*w,y-.32*h);
    g.lineTo(x+.44*w,y-h);g.lineTo(x+w,y-.17*h);g.lineTo(x-.54*w,y+.77*h);
    g.fillStyle=pick(['#5a733b','#718446','#455f33','#677b4b','#78924a','#576a39']);
    g.fill();
  }
}

// Transoms, paired casements, folded curtains and glazed lantern panes.
function paintEasternEdge(g,lamps){
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const p=(a,c)=>{
    g.beginPath();g.moveTo(...a[0]);
    for(let i=1;i<a.length;i++)g.lineTo(...a[i]);
    g.fillStyle=c;g.fill();
  };
  const c=lamps?'#060809':'#f6f6ee',s=lamps?'#080a0c':'#9babae';
  const rim=lamps?'#000000':'#344049',ink=lamps?'#020406':'#23323b';
  r(0,0,256,256,rim);
  function pane(x,y,w,h,k){
    const drape=k===1||k===4,open=k===2,sky=k===3,light=k===1||k===3||k===5;
    const a=lamps?(light?'#d9b47d':'#151a21'):(sky?'#b9d4de':drape?'#879597':'#607985');
    const b=lamps?(light?'#967554':'#040508'):(sky?'#86a8b8':drape?'#859093':'#304451');
    r(x,y,w,h,c);r(x+2,y+2,w-4,h-4,s);r(x+4,y+4,w-8,h-8,rim);
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const u=x+5+(w*.5-3)*i,v=y+(j?h*.265+2:5);
      const dw=w*.5-7,dh=j?h*.735-7:h*.265-7;
      r(u,v,dw,dh,ink);
      r(u+1,v+2,dw-2,dh-3,b);
      p([[u+1,v+2],[u+dw-1,v+2],[u+dw-1,v+dh*.42],[u+1,v+dh*.67]],a);
      if(drape&&j){
        for(let n=0;n<6;n++){
          const t=u+2+n*(dw-3)/6;
          const pale=lamps?(light?'#d4ad72':'#171715'):'#c9c8bb';
          const side=lamps?(light?'#81613c':'#10110e'):'#aba793';
          const z=v+dh*(.11+.024*(n%3));
          r(t,z,(dw-3)/6,v+dh-z-2,n%2?pale:side);
        }
      }
      if(open&&j&&!i){
        r(u,v,dw,dh,ink);
        p([[u+1,v],[u+.61*dw,v+.09*dh],[u+.61*dw,v+.92*dh],[u+1,v+dh]],c);
        p([[u+2,v+3],[u+.54*dw,v+.13*dh],[u+.54*dw,v+.88*dh],[u+2,v+dh-3]],b);
      }
      if(!lamps){
        r(u+dw-3,v+2,.73,dh-5,sky?'#d3e0e7':'#94a5a9');
        r(u+2,v+dh-2,dw-4,.82,'#56686d');
      }
    }
    r(x+w*.5-2,y+3,4,h-6,c);r(x+2,y+h*.265-2,w-4,4,c);
    r(x+2,y+h-3,w-4,1.32,c);
    if(!lamps&&!sky)r(x+w*.5-1,y+h*.61,1.62,6.4,'#726d5d');
  }
  for(let k=0;k<6;k++)pane(4+84*(k%3),4+126*Math.floor(k/3),80,120,k);
}

// One fixed pair above the front doors, the station name and the entrance bays.
function paintEasternGate(g,lamps,art){
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const rim=lamps?'#060709':'#38434a',c=lamps?'#080808':'#f2f1e9';
  const brass=lamps?'#1a1916':'#b79962',ink=lamps?'#020304':'#1e262b';
  r(0,0,256,256,rim);
  r(1,1,162,110,c);
  if(art){
    g.save();
    if(lamps)g.globalAlpha=.33;
    g.drawImage(art,4,4,156,104);
    g.restore();
  }
  r(165,1,90,110,ink);
  r(168,3,84,105,lamps?'#17130f':'#684736');
  for(let i=0;i<2;i++){
    const x=171+i*41;
    r(x,7,38,99,lamps?'#090705':'#472f25');
    r(x+3,10,32,28,ink);
    r(x+5,12,28,24,lamps?'#b89569':'#596771');
    for(let j=0;j<2;j++){
      const y=40+31*j;
      r(x+2,y,34,30,lamps?'#211d16':'#87614a');
      r(x+4,y+2,31,27,ink);
      r(x+6,y+4,27,24,lamps?'#141009':'#543329');
    }
  }
  r(0,113,256,68,lamps?'#161211':'#d2d5d3');
  g.textAlign='center';g.textBaseline='middle';g.font='bold 57px sans-serif';
  for(let i=0;i<3;i++){
    const x=33+95*i;
    if(!lamps){g.fillStyle='#998c80';g.fillText('흥남역'[i],x+1,149);}
    g.fillStyle=lamps?'#64251b':'#ad3024';
    g.fillText('흥남역'[i],x,147);
  }
  r(0,184,113,72,c);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    const x=5+35*i,y=j?204:188,h=j?48:14;
    r(x,y,32,h,ink);
    r(x+2,y+1.5,28,h-3,lamps?(i===1?'#d8b16d':'#bf9461'):j?'#425566':'#60717d');
    if(!lamps)r(x+4,y+h*.62,24,h*.29,j?'#344550':'#51606a');
    if(j){
      r(x+3,y+3,1,h-7,lamps?'#8c7251':'#9dafb1');
      r(x+27,y+2,1,h-5,lamps?'#9f7d55':'#8e9fa9');
    }
  }
  r(116,184,70,72,ink);
  r(119,187,64,66,lamps?'#131512':'#50646b');
  for(let i=0;i<2;i++){
    const x=121+31*i;
    r(x,190,28,59,rim);r(x+2,192,24,36,ink);
    r(x+3,193,22,34,lamps?'#867450':'#607783');
    r(x+2,230,24,17,lamps?'#111518':'#7b8c8f');
    r(x+(i?3:21),222,3,13,brass);
  }
  r(189,184,67,72,ink);
  for(let i=0;i<7;i++){
    r(192,188+9*i,61,6,lamps?'#070806':'#475151');
    r(192,188+9*i,61,2,lamps?'#100f0b':'#a2aaa7');
  }
}

// New drawings for Kwandok Pavilion. The small stone tablet gives a
// modern account of the recorded dates and bays in place of a transcription.
function kwandokBrush(g,seed){
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function dot(x,y,r,c){
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  function stroke(pts,c,width,fill=false){
    g.beginPath();g.moveTo(...pts[0]);
    for(const p of pts.slice(1))g.lineTo(...p);
    if(fill){g.closePath();g.fillStyle=fill;g.fill();}
    if(width){g.strokeStyle=c;g.lineWidth=width;g.stroke();}
  }
  function freckle(x,y,w,h,n,k=.96){
    for(let i=0;i<n;i++)rect(x+w*random(),y+h*random(),(.55+random()*.92)*k,
      (.44+random()*.63)*k,random()<.5?'rgba(20,16,12,.20)':'rgba(255,255,239,.26)');
  }
  function ink(t,x,y,h,w,c){
    g.textBaseline='middle';g.textAlign='center';g.fillStyle=c;
    g.font='bold '+h+'px "Noto Serif CJK KR","Noto Serif CJK JP","AppleMyungjo","Batang",serif';
    g.fillText(t,x,y,w);
  }
  return {random,rect,dot,stroke,freckle,ink};
}

function paintSongdo(g,lamps){
  if(lamps)return;
  const {rect,dot,stroke,ink,freckle,random}=kwandokBrush(g,1780);
  rect(0,0,256,256,'#cdc8b9');
  rect(0,0,256,87,'#582b1c');
  rect(4,4,248,79,'#8a4331');
  rect(8,8,240,71,'#40241e');
  rect(11,11,234,65,'#f4e9d3');
  for(let i=0;i<97;i++)rect(11+random()*150,12+random()*61,23+random()*50,.7,'rgba(113,62,37,.08)');
  // Read the three characters from the right.
  for(const [c,x,a]of [['亭',55,-.066],['德',127,-.035],['觀',201,.031]]){
    g.save();g.translate(x,43);g.rotate(a);g.transform(1,0,-.115,1,0,0);
    ink(c,1,1.5,60,62,'#b09a7e');ink(c,0,0,60,62,'#30201a');g.restore();
  }
  for(const x of [7,249])for(const y of [10,76])dot(x,y,1.7,'#301d15');
  freckle(3,3,249,79,1260,.75);
  // Dressed stone and the red title at the side of the approach.
  rect(0,88,256,168,'#c2bfb4');
  for(let i=0;i<14;i++){
    const x=random()*256,y=90+random()*158;
    stroke([[x,y],[x+5+random()*20,y+5],[x+13+random()*34,y+1]],'#b7b4ac',.8);
  }
  freckle(0,88,255,168,5900);
  ink('관  덕  정',128,115,34,168,'#7b221d');
  rect(41,137,174,1.4,'#80776b');
  ink('보존급 제527호',128,154,20,186,'#383432');
  ink('정면 3칸   측면 2칸',128,179,19,208,'#383432');
  ink('1780년 개축',128,203,19,187,'#383432');
  ink('1954년 복구',128,227,19,187,'#383432');
  for(const x of [18,238])for(const y of [105,237]){
    stroke([[x-4,y],[x,y-4],[x+4,y],[x,y+4]],'#6c6253',1,'#b1aba0');
  }
}

// Moru dancheong concentrates decoration at the two heads of a beam.
// The long centre retains a quiet green ground.
function paintSongdoEdge(g,lamps){
  if(lamps)return;
  const {rect,dot,stroke,freckle}=kwandokBrush(g,527);
  const black='#281c1c',pine='#2b5148',jade='#54775d',verm='#b54829',orange='#dd793a';
  const ochre='#ddae65',pearl='#f2e8c6',blue='#355769',olive='#729174';
  function flower(x,y,r,n=8){
    dot(x,y,r,black);dot(x,y,r*.94,pearl);
    for(let j=0;j<n;j++){
      const a=j*Math.PI*2/n,u=x+r*.61*Math.cos(a),v=y+r*.61*Math.sin(a);
      dot(u,v,r*.29,verm);dot(u,v,r*.16,orange);
    }
    dot(x,y,r*.36,black);dot(x,y,r*.275,ochre);dot(x,y,r*.156,verm);
  }
  rect(0,0,256,256,pine);
  rect(0,1,256,68,'#273330');
  rect(0,7,256,55,jade);
  for(const y of [11,54])rect(0,y,256,3,black);
  for(const y of [4,63])rect(0,y,256,2,ochre);
  rect(0,17,256,36,'#36483d');
  for(let j=0;j<2;j++){
    g.save();
    if(j){g.translate(256,0);g.scale(-1,1);}
    for(const [k,c]of [[13,black],[10,ochre],[8,verm],[4,blue],[1,black],[-3,pearl],[-5,pine],[-9,black],[-11,verm]]){
      stroke([[0,5],[39+k,5],[45+k,13],[41+k,22],[52+k,34],[41+k,47],[45+k,56],[39+k,63],[0,63]],
        black,1,c);
    }
    stroke([[0,5],[13,5],[22,17],[16,25],[24,35],[16,43],[22,52],[13,63],[0,63]],black,1.5,jade);
    flower(19,34,14.8);
    for(const s of [-1,1]){
      stroke([[25,34],[31,34+s*5],[27,34+s*15],[38,34+s*22],[26,34+s*20],[23,34+s*13]],
        black,1.5,orange);
    }
    stroke([[66,24],[107,24],[112,33],[105,44],[66,44],[61,34]],black,2,olive);
    stroke([[66,28],[104,28],[106,34],[103,40],[66,40],[63,34]],pearl,1,pine);
    g.restore();
  }
  stroke([[117,34],[128,22],[139,34],[128,46]],black,2,ochre);
  stroke([[122,34],[128,27],[134,34],[128,41]],pearl,1,verm);
  rect(0,70,256,50,'#3e2420');
  for(const [y,c]of [[72,verm],[76,orange],[79,black],[83,olive],[108,black],[111,ochre],[114,verm]])rect(0,y,256,3,c);
  rect(0,86,256,22,pine);
  for(let i=0;i<6;i++){
    const x=22+42*i;
    for(const s of [-1,1])stroke([[x,96],[x+s*20,88],[x+s*15,96],[x+s*20,105]],black,1,jade);
    flower(x,96,13.4);
  }
  // Bracket scroll and projecting rafter ends.
  rect(0,122,256,69,'#542a23');
  for(const [x,c]of [[0,black],[4,orange],[7,verm],[12,black],[15,pearl],[17,blue],[21,olive],[25,pine]]){
    stroke([[4,189-x],[47,181-x],[65,164-x*.7],[85,165-x*.7],[108,175-x*.8],[154,124]],c,5);
  }
  flower(55,150,19);
  flower(114,151,12);
  rect(158,122,98,67,pine);
  for(const u of [192,237]){
    const r=u===192?30:16;
    dot(u,155,r+2,black);flower(u,155,r);
  }
  rect(0,191,256,65,'#eee6d5');
  for(let j=0;j<6;j++){
    const y=194+j*11;
    rect(0,y,256,1.7,'#b5ab97');
    for(let x=j%2?12:0;x<256;x+=25)rect(x,y+1,1,10,'#c8c3b9');
  }
  freckle(0,0,255,255,1900,.7);
}

function paintSongdoGate(g,lamps){
  if(lamps)return;
  const {rect,stroke,freckle,random,dot}=kwandokBrush(g,1954);
  rect(0,0,256,256,'#dbd5c7');
  // Four channels of weathered giwa and the transverse lap joints.
  rect(0,0,132,161,'#373932');
  for(let i=0;i<4;i++){
    const x=i*31+4;
    for(let j=0;j<6;j++){
      const y=j*25+4;
      const tone=153+Math.floor(random()*24);
      rect(x,y,31,25,'rgb('+tone+','+(tone+1)+','+(tone-5)+')');
      for(let k=0;k<31;k++)rect(x+k,y,1,25,'rgba(58,60,60,'+(.09+.43*Math.abs(k-15)/15)+')');
      rect(x,y+21,31,1.6,'#d0c9b7');rect(x,y+23,31,2,'#79786f');
      for(let k=0;k<5;k++)rect(x+random()*28,y+20+random()*3,2,1.2,'rgba(167,180,118,.49)');
    }
  }
  freckle(3,3,126,154,1470,.8);
  // Narrow cap tile, with a different lap interval.
  rect(134,0,35,160,'#afa99c');
  for(let i=0;i<6;i++){
    const y=i*25+4;
    rect(134,y,35,20,i%2?'#b4afa1':'#bcb8ae');
    rect(134,y+20,35,2,'#d4ccbb');rect(134,y+22,35,3,'#817c72');
  }
  freckle(134,2,34,153,480);
  // Long grain for maru boards and the red ochre pine columns.
  rect(171,0,85,161,'#dad2be');
  for(let j=0;j<145;j++){
    const x=173+random()*80,y=4+random()*140;
    const d=2+random()*58,b=random()*1.96-1;
    stroke([[x,y],[x+b,y+d*.33],[x+b*2,y+d*.84],[x,y+d]],random()>.3?'rgba(64,42,31,.22)':'rgba(244,223,178,.41)',.45+random());
  }
  for(let i=0;i<3;i++){
    const x=180+random()*66,y=15+random()*117;
    g.save();g.translate(x,y);g.scale(.45,1.5);
    for(const [v,c]of [[9,'#c2b8a1'],[6,'#a99376'],[3,'#887458']])dot(0,0,v,c);
    g.restore();
  }
  rect(0,161,256,95,'#ede8de');
  for(let i=0;i<7800;i++){
    const x=random()*256,y=random()*92+162;
    const c=random()<.52?'rgba(48,41,40,.17)':'rgba(255,255,244,.39)';
    rect(x,y,.58+random()*1.44,.56+random()*1.33,c);
  }
  for(let i=0;i<29;i++){
    const x=random()*256,y=random()*91+161;
    rect(x,y,random()*7,random()*3,'rgba(94,82,76,.15)');
  }
}
