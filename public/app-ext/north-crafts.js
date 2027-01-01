// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintIndustry:cell===8?paintIndustryEdge:cell===9?paintIndustryGate
    :cell===10?paintWestArt:cell===11?paintWestArtEdge:cell===12?paintWestArtGate
    :cell===13?paintFolkArt:cell===14?paintFolkArtEdge:cell===15?paintFolkArtGate:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Hamhung. The split enamel name sits on either side of the station dial.
// The black hands keep the angle seen from the forecourt in the reference.
function paintIndustry(g,lamps) {
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const ln=(x,y,a,b,c,w=1)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const dot=(x,y,s,c)=>{
    g.beginPath();g.arc(x,y,s,0,2*Math.PI);g.fillStyle=c;g.fill();
  };
  const label=(s,x,y,n,c)=>{
    g.font='bold '+n+'px sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=c;g.fillText(s,x,y);
  };
  const dark=lamps?'#020303':'#162935',sky=lamps?'#57534a':'#abc2cc';
  if(!lamps)r(0,0,256,256,'#74878d');
  r(0,0,110,111,lamps?'#312e29':'#abc9c7');
  dot(55,55,51.4,dark);
  dot(55,55,49.8,lamps?'#aa9268':'#e3e3c5');
  dot(55,55,45.4,lamps?'#9b865a':'#d9e1c7');
  for(let i=0;i<60;i++){
    const t=i*Math.PI/30,u=Math.sin(t),v=-Math.cos(t),a=i%5?46:42;
    ln(55+u*a,55+v*a,55+u*48,55+v*48,dark,i%5?1:2);
    if(!(i%5))label(String(i/5||12),55+u*34,55+v*34.7,15,dark);
  }
  for(const [x,y,d] of [[23.6,77.7,3.2],[79.5,61.5,4.7]]){
    ln(55+(55-x)*.22,55+(55-y)*.22,x,y,dark,d);
  }
  dot(55,55,5.8,dark);dot(55,55,2.7,lamps?'#734729':'#92552d');
  for(let k=0;k<2;k++){
    const x=115+61*k;
    r(x-2,1,60,57,lamps?'#060302':'#632f26');
    r(x+1,4,54,51,lamps?'#090402':'#a47545');
    r(x+2,5,52,49,lamps?'#030101':'#572823');
    label('함흥'[k],x+28,29,42,lamps?'#e8ad59':'#fbe4a4');
  }
  for(let k=0;k<4;k++){
    const x=113+35*k;
    r(x,62,35,50,lamps?'#030404':'#162722');
    r(x+2,64,31,46,lamps?'#131714':'#25433f');
    r(x+3,65,29,14,lamps?'#191911':'#496869');
    r(x+3,82,29,18,lamps?'#10100c':'#193330');
    ln(x+4,65,x+30,65,sky,.83);
    if(k%3===1){
      r(x+6,89,16,13,lamps?'#302619':'#516866');
      ln(x+8,93,x+21,93,sky);
    }
    if(k%3)ln(x+5,68,x+13,76,sky,1.7);
  }
  const lattice=(x,y,w,h,cols,rows,door,lit)=>{
    r(x,y,w,h,dark);
    const frame=lamps?'#050605':door?'#b6c1bd':'#c1ccce';
    for(let a=0;a<cols;a++)for(let b=0;b<rows;b++){
      const xx=x+a*w/cols,yy=y+b*h/rows,ww=w/cols,hh=h/rows;
      const v=b?['#365261','#4d6979','#355667'][(a+b)%3]:'#5c7682';
      const t=lit?['#c8a565','#b39962','#d5b17c'][(a+b)%3]:'#1b2126';
      r(xx+1,yy+1,ww-2,hh-2,lamps?t:v);
      r(xx+1,yy+1,ww-2,2.4,lamps?'#090d0e':'#203440');
      ln(xx+1,yy,xx+1,yy+hh,frame,1.6);
      ln(xx,yy+1,xx+ww,yy+1,frame,1.4);
      if(!lamps&&a%2&&b%2){
        ln(xx+2,yy+5,xx+ww*.55,yy+hh*.7,'#657f8a',2.7);
        ln(xx+4,yy+3,xx+ww*.69,yy+hh*.67,'#8598a0',.83);
      }
    }
    if(door){
      r(x,y+h-14,w,13,lamps?'#060707':'#9ba8a6');
      r(x+1,y+h*.36,w-2,3,frame);
      for(const s of [-1,1])r(x+w/2+s*5-1,y+h*.49,2,21,lamps?'#201408':'#dcb674');
    }
  };
  lattice(3,119,68,132,3,4,false,false);
  lattice(78,119,79,132,4,5,false,true);
  lattice(164,119,88,132,4,3,true,false);
}

// Rajin. Use the corresponding original, fixed paintings for two stations.
// The caller supplies art from the existing regional image resource.
function paintIndustryEdge(g,lamps,art) {
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const c=lamps?'#080809':'#ebe9e2',iron=lamps?'#040506':'#34404a';
  if(!lamps)r(0,0,256,256,'#929897');
  r(1,1,161,110,c);
  r(3,3,157,106,lamps?'#242223':'#7c9097');
  if(art){
    g.save();
    if(lamps)g.globalAlpha=.33;
    g.drawImage(art,4,4,156,104);
    g.restore();
  }
  const pane=(x,y,w,h,n,b)=>{
    r(x,y,w,h,iron);
    for(let i=0;i<n;i++){
      const p=x+i*w/n,a=w/n;
      r(p+1,y+1,a-2,h-2,c);
      for(let j=0;j<2;j++){
        const t=j?y+h*.22+2:y+4,s=j?h*.78-6:h*.22-4;
        r(p+3,t,a-6,s,iron);
        r(p+4,t+1,a-8,s-4,lamps?(b?'#c8a16d':'#1d252a'):['#3a4950','#657b83','#4c626e'][(i+j)%3]);
        if(!lamps)r(p+a-7,t+2,1.5,s-8,'#8da2a8');
      }
      if(b){
        r(p+2,y+h*.72,a-4,2.3,c);
        r(p+4,y+h*.53,1.8,h*.16,lamps?'#140d08':'#bfb08b');
      }
    }
  };
  pane(167,4,85,105,3,false);
  pane(118,191,63,61,3,true);
  pane(187,191,65,61,2,false);
  const patch=(x,y,w,h,n,b)=>{
    for(let i=0;i<n;i++)for(let j=0;j<b;j++){
      const a=x+i*w/n,p=y+j*h/b,l=w/n,v=h/b;
      const t=['#cdd9da','#d6e3e3','#d6dfde','#d1dfdc','#d5e0db','#cbd6d7'][(i*3+j*5+i*j)%6];
      r(a,p,l,v,lamps?'#181815':'#a5b9bf');
      r(a+.67,p+.71,l-.84,v-.76,lamps?'#201f1e':t);
      if(!lamps)r(a+1.1,p+.75,l-1.7,1.02,'#e9f1ed');
    }
  };
  patch(1,115,254,69,5,3);
  patch(2,189,109,65,5,3);
  g.font='bold 43px sans-serif';g.textAlign='center';g.textBaseline='middle';
  for(let k=0;k<3;k++){
    const x=82+46*k;
    if(!lamps){
      g.fillStyle='#918b88';g.fillText('라진역'[k],x+1,148);
      g.fillStyle='#5e2727';g.fillText('라진역'[k],x,146);
    }
    g.fillStyle=lamps?'#812f23':'#8f2525';g.fillText('라진역'[k],x,144);
  }
}

// Tokwon. Header courses break the stretcher bond at the springing line.
// A semicircular fanlight, an upright casement and an arched entrance.
function paintIndustryGate(g,lamps) {
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const ln=(x,y,a,b,c,w=1)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const brick=['#904e3c','#945141','#96584a','#865049','#9a5a45','#8d5042','#935446','#965647','#8c4d40','#9e5d47','#884732'];
  const roof=['#42494b','#50575b','#575d62','#4d5157','#4b5356'];
  if(!lamps){
    r(0,0,256,256,'#8d5445');
    r(0,0,132,99,'#ae8272');
    for(let j=0;j<18;j++){
      const d=j%5?12:6;
      for(let i=0;i<24;i++){
        const x=Math.max(0,i*d-(j%2)*d/2),y=j*5.5;
        if(x>=131)break;
        r(x,y,Math.min(132-x,d-.64),4.88,brick[(i*41+j*7+i*j)%11]);
        if((i*19+j*3)%7===0)r(x+.46,y+.2,Math.min(131-x,d*.47),.71,'#b5715e');
      }
    }
    r(136,0,120,99,'#323c3d');
    for(let j=0;j<8;j++)for(let i=0;i<14;i++){
      const x=136+i*8.57,y=j*12.34;
      r(x,y,8.21,11.76,roof[(i*7+j*9+i*j)%5]);
      r(x+.7,y,1.9,11.72,'#676d6b');
      r(x+3,y,1.1,11.21,'#3f4444');
      r(x,y+10.8,8.31,.71,'#808681');
    }
  }
  for(const [a,b,n,f]of [[3,74,3,0],[80,138,2,1],[144,190,2,0],[196,253,2,2]]){
    const left=a+2,right=b-2,w=right-left,h=247,mid=(a+b)*.5,c=104+w*.5;
    const bar=lamps?'#0e0a07':f===2?'#87624b':'#e7e0cd',dark=lamps?'#010100':'#2b3135';
    const glass=lamps?f===1?'#77593b':f===2?'#a4794d':'#151915':'#435763';
    const arc=(rad,col)=>{
      g.beginPath();
      for(let i=0;i<=18;i++){
        const t=i*Math.PI/18,x=mid-rad*Math.cos(t),y=c-rad*Math.sin(t);
        if(i)g.lineTo(x,y);else g.moveTo(x,y);
      }
      g.fillStyle=col;g.fill();
    };
    r(a,102,b-a,151,lamps?'#010101':'#86493b');
    arc(w/2+2,dark);arc(w/2,bar);arc(w/2-2.6,glass);
    for(let j=1;j<6;j++){
      const t=Math.PI*j/6;
      ln(mid,c,mid+(w/2-1)*Math.cos(t),c-(w/2-1)*Math.sin(t),bar,1.1);
    }
    r(left-1,c-2,w+2,h-c+4,dark);
    r(left,c-1,w,h-c,bar);
    for(let j=0;j<n;j++){
      const x=left+1+w/n*j,d=w/n-2;
      for(let k=0;k<4;k++){
        const y=c+1+(h-c-3)*k/4,v=(h-c-3)/4;
        r(x+.5,y+.47,d-1,v-1,dark);
        r(x+1.1,y+2,d-2.4,v-3.48,f===2&&k>1?(lamps?'#0e0906':'#5b392b'):glass);
        if(!lamps){
          ln(x+2,y+2,x+2,y+v-3,f===2?'#a38161':'#7f8b8a',1.14);
          if(f<2)ln(x+4,y+2,x+d-3,y+8,'#5e7278',2.2);
        }
      }
    }
    r(left,c-2,w,3,bar);
    r(left,h-3,w,3,bar);
  }
}

// Granite, mineral speckles and small flake scars. Neutral in the light map.
function paintWestArt(g,lamps) {
  g.fillStyle=lamps?'#000':'#efeee8';
  g.fillRect(0,0,256,256);
  if(lamps)return;
  let seed=379013;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let k=0;k<95;k++) {
    const x=r()*266-5,y=r()*266-5;
    g.fillStyle=k%3?'rgba(121,111,97,.035)':'rgba(253,253,250,.21)';
    g.beginPath();g.ellipse(x,y,3+11*r(),6+22*r(),.26*r(),0,Math.PI*2);g.fill();
  }
  for(let i=0;i<6612;i++){
    const a=r()*256,b=r()*256,t=r(),f=.48+r()*(i%7?1.413:2.36);
    g.fillStyle=t<.04?'rgba(46,41,39,.45)':t<.31?'rgba(75,72,62,.194)':
      t<.51?'rgba(192,146,98,.126)':'rgba(255,255,254,.72)';
    g.fillRect(a,b,f,f*(.46+1.02*r()));
  }
  for(let i=0;i<31;i++){
    let x=256*r(),y=256*r();
    g.strokeStyle='rgba(99,89,73,.225)';g.lineWidth=.35+r()*.7;
    g.beginPath();g.moveTo(x,y);
    for(let a=0;a<6;a++)g.lineTo(x+=r()*2.7-1.22,y+=.62+1.41*r());
    g.stroke();
  }
}

// Low-contrast incisions go over modelled lips, lids, brows and cheeks.
// The last quarter gives the tall crown a worn, shallow niche.
function paintWestArtEdge(g,lamps) {
  g.fillStyle=lamps?'#000':'#eeeee9';g.fillRect(0,0,256,256);
  if(lamps)return;
  g.save();g.lineCap='round';g.lineJoin='round';
  function incise(p,w,c) {
    g.strokeStyle=c;g.lineWidth=w;
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let j=2;j+3<p.length;j+=4)g.quadraticCurveTo(p[j],p[j+1],p[j+2],p[j+3]);
    g.stroke();
  }
  function disc(x,y,w,h,c) {
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill();
  }
  const ledge='rgba(255,255,251,.84)',mild='rgba(107,95,83,.48)',
    mid='rgba(107,96,85,.64)',faint='rgba(129,115,98,.24)';
  for(let i=0;i<3;i++){
    g.save();g.translate((i%2)*128+4,Math.floor(i/2)*128+4);
    g.translate(60,0);
    const broad=i===2,smooth=!i,deep=smooth?mild:broad?'rgba(61,53,46,.81)':'rgba(85,78,69,.72)';
    for(const f of [-1,1]){
      g.save();g.scale(f,1);
      // Worn ridges retain more of the line by the inner end of the eye.
      const near=broad?8:9,end=broad?44:41;
      incise([1,52,4,28,23,27,37,25,46,34],5.1,faint);
      incise([3,49,7,28,25,26,37,25,46,32],2.84,smooth?mild:mid);
      incise([4,43,8,24,25,23,38,22,44,28],2.16,ledge);
      incise([near,49,21,35,end,46],6.26,faint);
      incise([near,48,19,broad?36:38,end,45],broad?2.81:2.23,mid);
      incise([near+1,48,21,42,end-3,46],3.6,ledge);
      incise([near,49,23,broad?53:54,end,46],broad?4.51:3.21,deep);
      incise([near+2,54,24,58,37,51],2.22,ledge);
      incise([near+5,57,22,61,36,55],1.53,faint);
      incise([6,45,6,56,9,63,15,69,9,71],1.56,mild);
      incise([2,73,7,76,13,70],2.11,mild);
      disc(7.34,71,3.16,1.61,deep);
      incise([1,80,6,77,18,85],2.31,faint);
      incise([1,81,6,80,16,84],1.1,mild);
      incise([-.7,86,8,87,18,broad?82:83],broad?3.69:2.73,deep);
      incise([.2,89,8,91,14,87],2.16,ledge);
      incise([-.1,92,7,94,13,89],1.54,mild);
      incise([16,83,20,84,20,87],2.11,faint);
      g.restore();
    }
    if(i!==2){
      disc(0,23.7,4.31,4.33,mid);disc(0,22.4,2.37,2.31,i?mild:ledge);
      disc(0,22.2,1.52,1.29,ledge);
    }
    g.restore();
  }
  g.save();g.translate(192,132);
  for(const f of [-1,1]){
    g.save();g.scale(f,1);
    incise([0,17,7,32,17,42,37,64,25,93,19,96,.2,94],2.99,faint);
    incise([0,12,10,24,17,35,43,65,29,98,20,100,.2,99],1.9,mild);
    incise([0,47,8,46,9,54,10,64,4,65,11,67,14,78,21,84,15,88,9,92,.2,91],2.45,mild);
    incise([0,51,6,48,6,56],2.6,ledge);
    incise([0,78,3,80,7,76,13,89,1,86],2.9,faint);
    g.restore();
  }
  g.restore();
  let seed=114290;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<5266;i++){
    g.fillStyle=i%5===1?'rgba(101,104,93,.248)':i%2===0?'rgba(255,255,250,.52)':'rgba(102,98,85,.12)';
    g.fillRect(rand()*256,rand()*256,.76+rand()*1.87,.77+rand()*1.92);
  }
  g.restore();
}

// The Tapdong field marker has a vertical title and a small number at
// its left. The dirt and turf are separate to allow seasonal colour.
function paintWestArtGate(g,lamps) {
  g.fillStyle=lamps?'#000':'#ebe9e6';g.fillRect(0,0,256,256);
  if(lamps)return;
  let seed=59121;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  g.fillStyle='#dacdb2';g.fillRect(55,0,201,128);
  g.fillStyle='#e6e4dd';g.fillRect(55,128,201,128);
  for(let i=0;i<4031;i++){
    const x=55+rand()*201,y=rand()*256;
    g.fillStyle=i%7===0?'rgba(52,53,41,.23)':i%3===2?'rgba(157,122,81,.28)':'rgba(255,255,247,.34)';
    g.fillRect(x,y,.91+rand()*(y>128?1.5:3.89),.88+rand()*2.91);
  }
  g.save();
  g.strokeStyle='#403b38';g.lineWidth=1.43;g.lineJoin='round';g.lineCap='round';
  const letters={
    '보':[[3,1,3,8,13,8,13,1],[3,4,13,4],[8,8,8,14],[1,14,15,14]],
    '존':[[3,1,13,1,8,3.1,3,4.8],[8,3,13,5],[8,6,8,8.6],[1,8.6,15,8.6],[4,11,4,15,14,15]],
    '유':[[8,4.5,4.7],[1,10.4,15,10.4],[5.1,10.4,5.1,15],[11,10.4,11,15]],
    '적':[[1,1,8,1,5,5.5,1,8],[5,5.5,8,7.9],[9,4.8,13,4.8],[13,0,13,9],[3,11,13,11,13,15]],
    '탑':[[8.66,1,1,1,1,8.5,8.55,8.5],[1,4.6,7.1,4.6],[11,0,11,9],[11,4,15,4],[3,10.5,3,15,12,15,12,10.5],[3,12.51,12,12.51]],
    '동':[[13,1,3,1,3,5.2,13,5.2],[8,5.2,8,7.6],[1,8,15,8],[8,12.8,3.97]],
    '층':[[6,0,10,0],[3,2.4,13,2.4],[8,2.4,8,3.59,3,6.25],[8,3.59,13,6.25],[1,8.41,15,8.41],[8,12.91,3.76]],
    '호':[[6,1,10,1],[2,3.48,14,3.48],[8,7.49,4.41],[8,10,8,14],[1,14,15,14]],
    '5':[[13,1,4,1,3,7,7,5.7,11,6.5,13,8.73,12,13,9,15,5,14,3,12]],
    '3':[[3,2,7,1,11,2,12,4.21,11,6.41,7,7.4,11,7.96,13,10,12,13,9,15,5,15,2.49,12]],
    '9':[[13,6,10,9,6,9,3.61,7,3.61,3.12,6,1,10,1,13,4.12,13,8.51,11,13,8,15,5,14]]
  };
  function vertical(text,x,y,k,dy) {
    for(const letter of text){
      g.save();g.translate(x,y);g.scale(k,k);
      for(const q of letters[letter]){
        g.beginPath();
        if(q.length===3)g.ellipse(q[0],q[1],q[2],q[2]*.58,0,0,Math.PI*2);
        else for(let i=0;i<q.length;i+=2)if(i)g.lineTo(q[i],q[i+1]);else g.moveTo(q[i],q[i+1]);
        g.stroke();
      }
      g.restore();y+=dy;
    }
  }
  vertical('보존유적',27,15,1.07,20);
  vertical('539호',10,30,.77,14.43);
  vertical('탑동3층탑',21,101,1.452,28.5);
  for(let i=0;i<1137;i++){
    g.fillStyle=i%2?'rgba(68,60,56,.18)':'rgba(241,239,231,.34)';
    g.fillRect(52*rand(),256*rand(),.61+1.45*rand(),.84+1.8*rand());
  }
  g.restore();
}

// Kanggye. Timber lattice, dark roof courses, rubbed earth and woven bedding.
function paintFolkArt(g,lamps){
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  rect(0,0,256,256,lamps?'#000':'#695a4d');
  if(lamps)return;
  let seed=51901;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const line=(x,y,u,v,w,c)=>{
    g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  const oval=(x,y,w,h,a,c)=>{
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill();
  };
  rect(2,2,148,96,'#242329');
  for(let r=0;r<12;r++)for(let j=0;j<16;j++){
    const x=4+9*j,y=3+r*7.68+.6*random();
    rect(x,y,8.9,7.1,['#605e5e','#545358','#646263','#53535c'][Math.floor(4*random())]);
    rect(x,y,2.2,6.95,'#3e3e42');
    rect(x+6.5,y,1.2,6.7,'#7b7978');
    rect(x+.6,y+6.4,7.1,1,'#34343a');
    rect(x+1,y+5.1,7,.65,'#928e85');
  }
  rect(152,2,102,96,'#edc585');
  for(let i=0;i<370;i++){
    const x=153+96*random(),y=3+94*random();
    line(x,y,x+random()*4,y+.55*random(),.35+random(),i%3?'#bd91574d':'#ffe6b975');
  }
  rect(2,99,53,79,'#e7ded2');
  for(let j=0;j<2;j++){
    const x=4+j*24;
    rect(x,101,2,76,'#242324');
    for(let i=0;i<2;i++){
      const y=101+i*37;
      for(const [u,v] of [[4,18],[20,18],[8,28],[16,28]])line(x+u,y+18-v*.5,x+u,y+18+v*.5,1.5,'#302b2b');
      for(const [v,w]of[[4,8],[32,8],[9,16],[27,16],[0,24]])line(x+12-w*.5,y+v,x+12+w*.5,y+v,1.5,'#302b2b');
    }
  }
  rect(51,101,2,76,'#242324');rect(4,174,49,2,'#242324');
  rect(58,99,94,79,'#7b572f');
  for(let j=0;j<5;j++){
    let x=58;
    for(let i=0;i<5&&x<149;i++){
      const w=Math.min(151-x,14+random()*19),y=100+15.2*j;
      const q=['#c79a5d','#d4a968','#b98950','#c49458','#b6884c'][Math.floor(random()*5)];
      rect(x+.8,y+.52,w-.95,14.6,q);
      rect(x+.88,y+.55,w-2.2,1.2,'#efd293');
      rect(x+1,y+13,w-1.45,1.5,'#996635');
      for(let k=0;k<13;k++)rect(x+1+(w-3)*random(),y+2+random()*10,1.8*random(),1,k%2?'#f4c489ab':'#8555306b');
      x+=w;
    }
  }
  rect(155,99,99,79,'#544137');
  for(let i=0;i<183;i++){
    const y=100+random()*76,x=156+random()*52;
    line(x,y,x+random()*44,y+random()*2-1,.48+random()*.45,i%3?'#92776273':'#302a2b7c');
  }
  for(let i=0;i<3;i++)oval(207+i*14,119+i*21,6-i,1.3,0,'#302a2b');
  for(let k=0;k<2;k++){
    const x=3+k*85;
    rect(x,180,81,74,k?'#325f46':'#923135');
    for(let j=0;j<8;j++)line(x,182+j*9,x+81,182+j*9,.67,k?'#456b50':'#ab4545');
    for(let j=0;j<3;j++)for(let i=0;i<4;i++){
      const u=x+10.3+i*20.1,v=191+j*24;
      line(u-8,v+8,u+6,v-9,1.4,k?'#8a904e':'#6f283a');
      for(const side of [-1,1])oval(u+side*5,v+7,3.25,1.65,-side*.5,k?'#779159':'#523834');
      for(let a=0;a<6;a++){
        const r=a*Math.PI/3;
        oval(u+3.15*Math.cos(r),v+3.15*Math.sin(r),3.16,1.66,r,k?'#ba7947':'#d6755f');
      }
      oval(u,v,1.67,1.67,0,'#f1c573');
    }
  }
  rect(172,180,82,74,'#ba995a');
  for(let i=0;i<18;i++)for(let j=0;j<11;j++){
    const x=173+7.22*j,y=182+i*3.86;
    rect(x+.22,y,6.92,1.46,(i+j)%2?'#d5b371':'#8f6b3e');
    rect(x+2,y,1.55,3.86,(i+j)%2?'#987340':'#e4c188');
  }
}

// Sea Chilbo. Fired clay ridges, alternating courses of river stones and glass.
function paintFolkArtEdge(g,lamps){
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  rect(0,0,256,256,lamps?'#000':'#af957b');
  if(lamps){
    rect(9,112,64,56,'#161616');
    rect(91,113,34,32,'#121212');
    for(let i=0;i<3;i++)rect(158+i*32,203,21,35,'#101010');
    return;
  }
  let seed=3319;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const line=(x,y,u,v,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  const stone=(x,y,r,h,a,c)=>{
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,h,a,0,Math.PI*2);g.fill();
  };
  rect(2,2,148,99,'#503829');
  for(let j=0;j<12;j++)for(let i=0;i<9;i++){
    const x=4+j*12,y=3+i*10.6;
    const c=['#a67052','#b07958','#b4815e','#95684c','#a16a4d'][Math.floor(5*random())];
    rect(x,y,12,9.9,c);
    rect(x+2,y,2,9.65,'#704732');
    rect(x+4.4,y,1.1,9.2,'#875739');
    rect(x+9,y,1.6,9.8,'#d19e69');
    rect(x+10.8,y,1.2,9.5,'#c2895f');
    line(x+3,y+9.5,x+10,y+9.5,.8,'#d2a272');
    line(x+8,y+8.3,x+10.8,y+7.5,.85,'#bc8154');
  }
  rect(152,2,102,99,'#555146');
  rect(153,2,100,9,'#d4c4a1');
  for(let r=0;r<4;r++){
    const y=11+21.34*r;
    for(let j=0;j<11;j++){
      const x=154+9.2*j,a=(r%2===0?1:-1)*.267;
      stone(x,y+9.46,4.03,9.61,a,'#252b29');
      stone(x+.77,y+8.72,3.85,8.95,a,['#c0c0ae','#a6aaaa','#bec2b6','#bcb4a6','#b9b7ad'][Math.floor(5*random())]);
      stone(x+1.77,y+6.88,1.45,5.16,a,'#e4dbb9');
    }
    rect(152,y+18.55,102,1.5,'#c9bc9c');
    rect(152,y+20.1,102,.88,'#343329');
  }
  const windowPane=(x,y,w,h,cols)=>{
    rect(x,y,w,h,'#603f29');
    rect(x+1.5,y+1.5,w-3,h-3,'#c69a60');
    const pitch=(w-5)/cols;
    for(let j=0;j<cols;j++){
      const a=x+3+j*pitch;
      rect(a,y+4,pitch-2,h-7,'#596e73');
      rect(a+.6,y+5,pitch-3,h*.26,'#829999');
      rect(a+1.3,y+6,1.6,h-10,'#b4c0b4');
      rect(a+pitch*.59,y+h*.54,pitch*.27,h*.37,'#656157');
    }
    rect(x+2,y+h*.33,w-4,2,'#c0965f');
  };
  windowPane(3,103,76,74,3);
  rect(81,102,55,75,'#855333');
  rect(84,105,49,69,'#be9154');
  windowPane(86,107,45,43,2);
  rect(89,154,39,15,'#98663c');rect(90,155,37,13,'#cc9a60');
  rect(127,144,4,5,'#392d23');
  rect(137,102,59,76,'#efe5c9');
  for(let i=0;i<154;i++)rect(138+random()*54,103+random()*73,1.2,1.3,'#b69f775d');
  rect(198,102,56,76,'#7a7770');
  for(let j=0;j<5;j++){
    const y=103+14.6*j;
    let x=198;
    while(x<251){
      const w=Math.min(254-x,13+random()*14);
      rect(x+.6,y,w-1,13.95,['#c6bca7','#bdb5a7','#9c9c90','#b4b0a2'][Math.floor(4*random())]);
      rect(x+.65,y,w-1.6,1.1,'#d3cbbd');
      x+=w;
    }
  }
  rect(2,180,143,74,'#f7e4ac');
  for(let i=0;i<11;i++)line(5+i*13.6,182,5+i*13.6,252,1.8,'#867258');
  for(const s of [-1,1])for(let k=0;k<3;k++)line(73.5,182+21.4*k,73.5+s*(68-20*k),251,2,'#725b45');
  for(const x of [45,102]){
    stone(x,243,2.92,5.28,0,'#a8855a');
    stone(x,242,2.24,4.62,0,'#272019');
  }
  rect(147,180,107,74,'#f0e6cd');
  rect(147,180,107,13,'#b5a98b');
  for(let i=0;i<3;i++)windowPane(154+i*32,199,26,40,2);
  rect(147,246,107,8,'#a69479');
}

// Vegetable beds, vine leaves, chestnut rafters, grey stone and stepped walks.
function paintFolkArtGate(g,lamps){
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  rect(0,0,256,256,lamps?'#000':'#817966');
  if(lamps)return;
  let seed=78211;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const line=(x,y,u,v,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  const speckle=(x,y,w,h,bg,t,n,r)=>{
    rect(x,y,w,h,bg);
    for(let i=0;i<n;i++){
      const u=x+rand()*(w-r),v=y+rand()*(h-r);
      rect(u,v,.38+rand()*r,.42+rand()*r*.54,t[Math.floor(rand()*t.length)]);
    }
  };
  speckle(2,2,128,93,'#baa478',['#a28c5d','#cfbb90','#8f805d9a','#d0be92af'],660,2.14);
  rect(132,2,122,93,'#533d25');
  for(let i=0;i<10;i++){
    const x=133+12*i;
    rect(x,2,8.9,92,'#80603d');rect(x+.4,2,2.4,92,'#956c43');
    for(let j=0;j<11;j++){
      const y=4+j*8.16;
      for(let k=0;k<5;k++){
        const a=k*1.256+rand(),r=3.53+rand();
        line(x+4.4,y+2,x+4.4+r*Math.cos(a),y+2+r*Math.sin(a),2+rand()*1.5,['#4f601c','#728030','#8b9637','#5e7621'][Math.floor(rand()*4)]);
      }
      rect(x+3,y,2,1.5,'#acb451');
    }
  }
  rect(2,97,81,79,'#71863f');
  for(let j=0;j<60;j++){
    const x=8+rand()*67,y=105+rand()*61;
    const a=rand()*6.28;
    g.fillStyle=['#68843b','#96ae5a','#82984c','#4a692e'][j%4];
    g.beginPath();g.ellipse(x,y,7,4.6,a,0,Math.PI*2);g.fill();
    line(x-6*Math.cos(a),y-6*Math.sin(a),x+6*Math.cos(a),y+6*Math.sin(a),.63,'#c1c47f');
  }
  for(let k=0;k<2;k++){
    const x=k?2:84,y=k?179:97,w=k?95:73,h=k?75:79;
    rect(x,y,w,h,k?'#7c6146':'#ca9658');
    for(let i=0;i<138;i++){
      const u=x+rand()*(w*.74),v=y+2+rand()*(h-4);
      line(u,v,u+rand()*w*.25,v+rand()*2-1,.4+rand()*.95,i%2?'#412b207d':'#ffe4a16d');
    }
  }
  rect(159,97,95,80,'#6c3122');
  for(let i=0;i<6;i++)for(let j=0;j<5;j++){
    const x=160+15.5*i,y=98+15.46*j;
    rect(x,y,14.7,14.47,(i+j)%2?'#ae573f':'#9a4530');rect(x,y,14.7,1.2,'#c37359');
  }
  speckle(98,179,80,75,'#b9afa1',['#908573','#978d80','#c8c0ad','#d4cebb'],395,2.53);
  rect(179,179,75,75,'#857d6d');
  for(let i=0;i<4;i++){
    const x=179.5+18.6*i;
    for(let j=0;j<3;j++){
      const y=179.5+24.6*j;
      rect(x+.63,y+.54,17.52,23.55,'#b7ae95');
      rect(x+.63,y+.54,17.42,1.48,'#d2c9ab');
      for(let r=0;r<22;r++)rect(x+2+rand()*13,y+3+rand()*18,rand()*1.36,.9,r%2?'#d1c49c':'#998f7c');
    }
  }
}
