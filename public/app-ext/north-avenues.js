// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintKaechon:cell===8?paintKaechonBays:cell===9?paintKaechonRoad
    :cell===10?paintSinpho:cell===11?paintSinphoBays:cell===12?paintSinphoRoad:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Kaechon. The sole caption is the mapped name. Its lettering, the
// plaster, barred windows and folding panels are drawn here by hand.
function paintKaechon(g,lamps) {
  let seed=591;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(p,c,w)=>{
    g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.stroke();
  };
  box(0,0,256,256,lamps?'#000':'#d4d1c3');
  {
    const word=[
      [[4,9,21,9,20,23,17,29,11,35,5,39],[30,3,30,45],[31,22,42,22],[42,2,42,47]],
      [[7,3,21,3],[2,10,28,10],[15,11,14,16,9,22,3,26],[15,14,21,21,27,24],[38,3,38,33],[29,17,38,17],[10,31,10,43,41,43]],
      [[17,7,16,19,12,28,4,37],[16,15,22,28,29,34],[39,3,39,46]],
      [[3,6,26,6],[16,7,14,13,9,18,3,22],[14,11,20,17,26,20],[35,3,35,23],[35,13,43,13],[23,26,16,27,11,31,10,36,12,41,17,44,24,45,31,44,36,40,37,35,35,30,30,27,23,26]]
    ];
    box(2,2,252,70,lamps?'#130e09':'#e8e1d7');
    if(lamps)for(const x of [43,128,213]){
      const cone=g.createRadialGradient(x,2,1,x,2,87);
      cone.addColorStop(0,'#412c17');cone.addColorStop(1,'#27140800');
      box(2,2,252,70,cone);
    }
    g.save();g.lineJoin='round';g.lineCap='square';
    for(const [j,t]of word.entries()){
      g.save();g.translate(15+j*57.7,12);
      for(const p of t){
        if(lamps){line(p,'#0b0302',5.6);continue;}
        line(p.map((x,i)=>x+(i%2?2.6:1.3)),'#6c5147',5.7);
        line(p,'#983829',5.4);
        line(p,'#ae4436',3.5);
        line(p.map((x,i)=>x-(i%2?1.3:.66)),'#c8614c',.91);
      }
      g.restore();
    }
    g.restore();
  }
  for(const [j,x,w,n]of [[0,4,90,3],[1,98,74,4],[2,176,76,2]]){
    const trim=lamps?'#000':j===1?'#542f29':'#33454b';
    box(x-1,73,w+2,104,trim);
    const d=(w-6)/n;
    for(let k=0;k<n;k++){
      const u=x+4+k*d;
      if(j===1){
        if(lamps)continue;
        box(u,78,d-2,92,k%2?'#894432':'#713725');
        box(u+1.5,80,d-5,30,'#422b26');
        box(u+2.4,81,d-7,27,'#3d4644');
        for(let v=0;v<7;v++)box(u+1,83+v*4,d-5,1,'#85503f');
        for(const y of [113,141]){
          box(u+1,y,d-4,25,'#4a2721');box(u+2,y+1,d-6,22,'#874539');
          box(u+2,y+2,d-6,.79,'#ad725c');
        }
        box(u+.5,81,.95,83,'#b37663');
        box(u+d-4,128,1.5,8,'#ded1b7');
        continue;
      }
      const tone=g.createLinearGradient(u,78,u+5,172);
      for(const [v,c]of [[0,'#387081'],[.25,'#7397a1'],[.4,'#30505d'],[.72,'#244051'],[1,'#273537']])tone.addColorStop(v,c);
      const c=lamps?j===0?(k===1?'#281b10':'#382616'):'#694525':tone;
      box(u,78,d-2,19,c);box(u,100,d-2,70,c);
      if(!lamps){
        box(u+.4,78,.97,91,'#c1cac3');
        box(u+2,101,2.61,46,'#c0dcdf37');
        box(u+.6,97,d-2,.84,'#adb6af');
        if(j===0){
          box(u+d*.46,78,2,92,trim);
          for(let i=0;i<4;i++)box(u,111+i*15,d-2,1.38,trim);
        }else{
          box(u,147,d-2,22,'#3d6a6e');
          box(u,147,d-2,1.8,'#263839');
          box(u+(k?2:d-6),127,2,12,'#c6bca5');
        }
      }
    }
  }
  if(lamps)return;
  box(3,179,120,74,'#e3dfd6');
  for(let i=0;i<86;i++){
    const x=4+rand()*115;
    box(x,180,rand()*1.54,.5+rand()*31,'#8361411c');
    if(i%5===0)box(x+2,231,.82,20,'#6d6a4915');
  }
  for(let i=0;i<892;i++)box(4+rand()*115,180+rand()*70,.52+rand()*1.11,.52+rand()*1.8,i%2?'#584d3623':'#e0dbc3a9');
  box(125,179,128,74,'#837c70');
  for(let i=0;i<5;i++)for(let j=0;j<6;j++){
    const a=126+j*25-(i%2?12:0),b=180+i*14.4;
    const x=Math.max(126,a);
    box(x,b,Math.max(0,Math.min(a+24,252)-x),13.2,['#ada395','#bcb1a2','#b9a796','#afa59a'][Math.floor(rand()*4)]);
    box(x,b+.37,Math.max(0,Math.min(a+24,252)-x),.82,'#d3cabb');
  }
}

// Unlabelled cloth, jars and dry goods. The texture is reused on the
// vertical backs of the stalls and never pasted over an opening.
function paintKaechonBays(g,lamps) {
  let seed=65047;
  const rnd=()=>((seed=(Math.imul(seed,1103515245)+12345)>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const oval=(x,y,w,h,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);g.fill();};
  rect(0,0,256,256,lamps?'#000':'#4a3830');
  if(lamps)return;
  const cloth=['#905246','#355364','#527d77','#b99768','#b56254','#4e687a','#989366','#785868','#d2b893','#af9270'];
  rect(3,3,250,98,'#312b28');
  for(let j=0;j<12;j++){
    const x=5+j*20.55,b=51+23*rnd(),c=cloth[(j*7)%10];
    rect(x,7,19.8,b,c);
    for(let k=0;k<8;k++){
      rect(x+2.4*k,9,1.1,b-2,k%2?'#31282e3f':'#e6ddcd3d');
      if(j%3===1)rect(x,12+k*5.8,19.8,1.8,'#efccaa88');
    }
    for(const t of [6,9])rect(x,b+t-6,19.8,1.37,'#f2debcce');
    for(let i=0;i<5;i++)rect(x+1+i*4,b+6,2,4+rnd(),'#caa97a');
  }
  for(let i=0;i<17;i++)for(let j=0;j<3;j++){
    const x=5+i*14.43,y=79+5.6*j;
    rect(x,y,13.9,5.3,cloth[(i+3*j)%10]);rect(x+1,y+1,11,.85,'#f5d3aa9e');
  }
  rect(3,106,249,87,'#403830');
  for(let j=0;j<3;j++){
    const y=108+27.76*j;
    for(let i=0;i<21;i++){
      const x=6+11.62*i,c=['#92734b','#bdb390','#704130','#728177','#b78349','#d3bf99'][(j*7+i)%6];
      if(i%7<4){
        const b=y+5+4*rnd();
        rect(x+3,b-4,4,6,c);oval(x+5,b+4,5,5,c);
        rect(x,b+4,10,y+23-b,c);rect(x+3,b-5,4,2,'#c5ba9d');
        rect(x+1,b+8,8,5,'#dacb9c');
        rect(x+1,b+3,1.3,11,'#ffefd47f');
      }else{
        for(let u=0;u<3;u++){
          rect(x,y+7+6.65*u,10.9,6.41,c);rect(x,y+7+6.65*u,10.9,1.2,'#dbcbb6');
          rect(x+4,y+7+6.65*u,1.61,5.89,'#785b48');
        }
      }
    }
    rect(4,y+26.2,248,2.14,'#92714f');
  }
  rect(2,195,252,59,'#513c2a');
  for(let i=0;i<7;i++){
    const x=21+35.4*i,y=212+(i%2)*1.97,col=['#b5a171','#97442d','#568048','#d49345','#cea852','#a8be64','#926945'][i];
    oval(x,y+11,16,23,'#a47b4f');
    rect(x-13,y,26,29,'#977348');
    for(let j=0;j<9;j++)rect(x-13,y+2.94*j,26,1.21,'#d2aa75');
    for(let j=0;j<7;j++)rect(x-11+j*3.45,y+2,1.04,22,'#604933');
    oval(x,y,16,9,'#e3b987');oval(x,y,14,7,'#583726');
    for(let j=0;j<46;j++){
      const t=2*Math.PI*rnd(),r=Math.sqrt(rnd()),a=x+12*r*Math.cos(t),b=y-1+6*r*Math.sin(t);
      oval(a,b,2.13,2.4,col);oval(a-.63,b-.87,.86,.63,'#ffe4b564');
    }
  }
}

// Corrugations run downhill from the roof caps. Alternate faded blue
// awnings, wooden crates and woven containers use the same small cell.
function paintKaechonRoad(g,lamps) {
  let seed=431;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000':'#aba491');
  rect(211,207,42,46,lamps?'#cea568':'#fff5de');
  if(lamps)return;
  rect(3,3,168,108,'#d3d3c9');
  for(let i=0;i<28;i++){
    const x=3+i*6;
    rect(x,3,1.35,108,'#969994');
    rect(x+1.48,3,.96,108,'#f0f0df');
    if(i%5===0)rect(x+3,3,2.3,108,'#bebdaa');
    for(const y of [9,55,103])rect(x+.37,y,1.48,1.83,'#555b58');
    const d=8+41*rnd();
    rect(x+2.4,110-d,1.87,d,'#87553624');
  }
  for(const y of [51,54])rect(3,y,168,1.6,'#81827b65');
  rect(175,3,78,108,'#cbb699');
  for(let i=0;i<8;i++){
    const x=176+i*9.45;
    rect(x,4,9.3,105,i%2?'#698e98':'#e4d6bd');
    rect(x+.4,4,1.18,106,'#314c5b45');
    rect(x+1.9,4,1.4,106,'#f1dbbb3c');
  }
  rect(3,113,119,140,'#837f74');
  for(let i=0;i<4;i++)for(let j=0;j<5;j++){
    const x=4+i*29.1,y=114+j*27.51;
    rect(x,y,28.39,26.76,['#b9b2a4','#b6b0a1','#afa897','#b5ab9a','#abb0a4'][Math.floor(5*rnd())]);
    rect(x+.34,y+.37,27,1.15,'#ded7c7a6');rect(x+.52,y+.26,1,25,'#dfceb288');
    if((i+2*j)%5===1){
      rect(x+2,y+3,.73,9.46,'#6a644b83');
      rect(x+3,y+10,4.46,.76,'#84755e8c');
    }
  }
  for(let n=0;n<1963;n++)rect(4+114*rnd(),114+135*rnd(),.52+1.12*rnd(),.37+1.56*rnd(),n%2?'#584a332a':'#fff4df72');
  rect(124,113,85,140,'#503926');
  for(let k=0;k<7;k++){
    const x=125+k*11.84;
    rect(x,114,10.69,138,k%3===1?'#a37c54':'#b18a61');
    for(let j=0;j<14;j++){
      const y=115+119*rnd();
      rect(x+9*rnd(),y,.88,4+Math.min(241-y,15)*rnd(),j%2?'#552b1b53':'#f1d6a459');
    }
    for(const y of [123,241])rect(x+4,y,1.47,2.23,'#5b4937');
  }
  rect(211,113,42,92,'#b08a55');
  for(let j=0;j<25;j++)for(let i=0;i<7;i++){
    const x=212+6*i,y=114+j*3.58;
    rect(x,y,5.84,2.17,(i+j)%2?'#d3ad70':'#8c6c47');
  }
}

// Sinpho Stadium. The title is stroked by hand and the patterned screen
// is derived from a street photograph of a public building in Sinpho.
function paintSinpho(g,lamps){
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  const circle=(x,y,r,c)=>{
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const ivory='#f5edd6';
  if(!lamps){
    box(1,1,254,254,'#e1ddcc');
    box(1,1,254,61,ivory);
    box(1,1,254,4,'#ede0be');
    box(1,58,254,4,'#c6b897');
  }else box(1,1,254,61,'#271b12');
  for(const [x,y,w,c] of lamps?[[0,0,4.6,'#391a0d']]:[[2,2,5.8,'#b3a38c'],[0,0,5.3,'#922d24'],[0,-.43,3.69,'#b73b30']]){
    const glyph=(i,rows,ring=false)=>{
      const dx=x+7+i*48,dy=y+7;
      for(const [a,b,u,v]of rows)line(dx+a,dy+b,dx+u,dy+v,w,c);
      if(ring){
        circle(dx+22,dy+35,8.15+w/2,c);
        circle(dx+22,dy+35,8.15-w/2,lamps?'#271b12':ivory);
      }
    };
    glyph(0,[[15,4,4,24],[14,6,26,23],[35,3,35,31],[10,30,10,43],[8,42,39,42]]);
    glyph(1,[[4,6,40,6],[5,23,39,23],[13,6,13,23],[31,6,31,23],[22,28,22,40],[2,40,42,40]]);
    glyph(2,[[3,5,24,5],[22,5,17,24],[35,3,35,26],[25,10,35,10],[25,19,35,19]],true);
    glyph(3,[[3,7,25,7],[23,7,20,27],[20,26,9,39],[36,3,36,44]]);
    glyph(4,[[4,6,25,6],[15,6,4,23],[14,9,25,22],[33,3,33,27],[33,14,43,14]],true);
  }
  // Lattice band, one ticket window, a perforated door and a lamp.
  if(!lamps){
    box(2,64,252,56,'#705f51');
    for(let j=0;j<2;j++)for(let i=0;i<10;i++){
      const x=15.5+i*25,y=79.5+j*25;
      for(const [u,v]of [[-12.5,0],[12.5,0],[0,-12.5],[0,12.5]]){
        line(x,y,x+u+v,y+v-u,2,'#f8ebc8');
      }
      circle(x,y,8.8,'#d7c39d');circle(x,y,6.1,'#806852');
      for(const s of [-1,1])line(x-5,y+s*5,x+5,y-s*5,1.2,'#ceb99c');
    }
    box(2,122,126,130,'#506662');
    box(4,124,122,126,'#c9ccc1');box(8,128,114,117,'#3d4641');
    box(131,123,81,129,'#49645f');box(134,126,75,123,'#5c8079');
    for(let i=0;i<2;i++)box(139+i*35,209,29,34,'#3c6262');
    box(216,124,36,77,'#f9f2d1');
    box(216,206,36,46,'#6e8789');
    for(let i=0;i<5;i++)box(219,210+i*8,30,2.2,'#9aaa9f');
  }else box(216,124,36,77,'#ffe0a7');
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    const x=11+i*37,y=132+j*53;
    box(x,y,34,50,lamps?j?'#a47539':'#ca9a57':j?'#344344':'#658489');
    if(!lamps){
      box(x,y,34,12,'#2638385a');
      box(x+2,y+1,2,47,'#c2dfd742');
      box(x,y+25,34,1.5,'#4a5c59');
    }
  }
  if(!lamps){
    box(47,215,37,24,'#232421');
    box(46,212,39,4,'#bbc4ba');box(43,239,44,4,'#b49f75');
    for(let i=0;i<14;i++)box(i*8+12,130,1.3,81,'#b8bdb2');
  }
  for(let i=0;i<2;i++){
    const x=139+i*35;
    box(x,131,29,72,lamps?'#273e3b':'#263332');
    for(let j=0;j<4;j++)box(x+2,133+j*18,25,15,lamps?'#3f595b':j?'#485e62':'#7a9497');
  }
  return true;
}

function paintSinphoBays(g,lamps){
  if(lamps)return true;
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  let seed=374;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  box(1,1,254,254,'#989789');
  // Lower retaining course. The mortar is a little darker near the ground.
  for(let j=0;j<7;j++)for(let i=-1;i<8;i++){
    const x=4+31*i+j%2*16,y=4+17.42*j;
    const l=Math.max(4,x),w=Math.min(252,x+29.5)-l;
    if(w<=0)continue;
    box(l,y,w,16.2,['#d4d0be','#bdbfb4','#c8c7bb','#c0bfaf'][Math.floor(rand()*4)]);
    box(l+.1,y,w,1.64,'#efe8d0');
    box(l+.2,y,1.87,16,'#f1e8c854');box(l+.2,y+15,w-1,.81,'#7563557f');
  }
  box(2,111,252,16,'#5247332c');
  box(2,130,252,59,'#e3dcca');
  box(2,130,252,4,'#f2e9d8');
  box(2,185,252,4,'#b7b39f');
  for(let i=0;i<7;i++){
    box(4+i*35.45,133,1.3,52,'#8d8573');
    box(6+i*35.45,134,2,51,'#faf6da');
  }
  box(2,191,252,62,'#cfcbbc');
  for(let i=0;i<7;i++){
    box(4+i*35.45,191,1.3,59,'#8d8573');
    box(7+i*35.45,198,30,32,'#beb8a962');
  }
  box(2,193,252,5,'#988f82');
  box(2,199,252,5,'#b2aa9b');
  for(let k=0;k<3200;k++){
    box(3+rand()*249,3+rand()*246,.4+rand()*1.7,.35+rand()*2,rand()<.5?'#312f251e':'#fff8d523');
  }
  return true;
}

function paintSinphoRoad(g,lamps){
  if(lamps)return true;
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  let seed=377;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const sand=(x,y,w,h,n,c)=>{
    box(x,y,w,h,c);
    for(let i=0;i<n;i++){
      const x0=x+1+rand()*(w-6),y0=y+1+rand()*(h-3);
      box(x0,y0,.6+rand()*3.7,.44+rand(),rand()>.48?'#53462a1f':'#fffae528');
    }
  };
  sand(1,1,128,128,2340,'#e5c691');
  sand(1,130,253,77,1800,'#c39f76');
  box(130,1,124,127,'#aaa398');
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const x=132+24*i,y=4+24*j;
    box(x,y,23,23,['#e6dbca','#ddd2bd','#e3dac7'][Math.floor(rand()*3)]);
    box(x,y,23,1.45,'#f2edde');box(x,y,1.45,23,'#f3eedc');
  }
  box(1,209,253,44,'#c49c70');
  // Six lane numbers cut into the dirt along the start line.
  const segments=[[0,0,18,3],[15,0,3,17],[15,15,3,17],[0,29,18,3],[0,15,3,17],[0,0,3,17],[0,14,18,3]];
  ['12','01643','01623','5612','05623','054632'].forEach((glyph,i)=>{
    for(const k of glyph){
      const [x,y,w,h]=segments[+k];
      box(15+i*41.3+x,215+y,w,h,'#f1e2c2');
    }
  });
  return true;
}
