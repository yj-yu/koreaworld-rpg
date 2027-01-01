// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintSunchon:cell===8?paintSunchonBays:cell===9?paintSunchonRoad
    :cell===10?paintHuichon:cell===11?paintHuichonBays:cell===12?paintHuichonRoad
    :cell===13?paintTanchon:cell===14?paintTanchonBays:cell===15?paintTanchonRoad:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Original artwork for the three Sunchon cells. The name is drawn with
// strokes so the result is independent of the reader's installed fonts.
function paintSunchon(g,lamps) {
  const ink=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const disk=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();};
  const stroke=(x,y,u,v,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  if(!lamps){
    ink(2,2,252,252,'#dfded5');
    ink(2,2,177,67,'#f7f1e1');
    ink(2,2,177,3,'#dcc9b3');
    ink(2,65,177,3,'#c7bba9');
    for(const [dx,dy,width,c] of [[1,2.4,6.2,'#b09681'],[0,0,6.4,'#872a21'],[-.25,-.5,5,'#ba3928']]){
      const bar=(x,y,X,Y)=>stroke(x+dx,y+dy,X+dx,Y+dy,width,c);
      const l=(x,y,X,Y)=>{bar(x,y,x,Y);bar(x-width*.5,Y,X,Y);};
      // 순
      bar(32,11,20,24);bar(33,11,45,24);
      bar(10,32,54,32);bar(33,32,33,45);
      l(19,40,51,55);
      // 천
      bar(76,11,89,11);bar(66,19,99,19);
      bar(82,19,69,36);bar(82,21,96,36);
      bar(106,10,106,43);bar(96,27,106,27);
      l(78,41,110,55);
      // 역
      disk(137+dx,24+dy,10.7+width*.5,c);disk(137+dx,24+dy,10.7-width*.5,'#f7f1e1');
      bar(163,10,163,38);bar(151,18,163,18);bar(151,30,163,30);
      bar(128,44,166,44);bar(163,44,163,60);
    }
    disk(217,36,33,'#506465');
    disk(217,36,30,'#e8dbba');
    disk(217,36,28,'#f6f1db');
    for(let i=0;i<12;i++){
      const a=Math.PI*i/6,u=Math.sin(a),v=Math.cos(a);
      stroke(217+u*22,36+v*22,217+u*27,36+v*27,i%3?1.5:3,'#35443f');
    }
    stroke(217,36,237,28,2.2,'#273535');stroke(217,36,205,29,3.5,'#273535');
    disk(217,36,3,'#913e26');
    ink(4,211,120,41,'#5f746b');
    for(let i=6;i<124;i+=6){
      ink(i,212,2,39,'#95aca6');ink(i+2,212,1,39,'#c5d2c8');
    }
    ink(130,211,79,41,'#56706d');
    for(let i=213;i<252;i+=6){
      ink(130,i,79,3,'#8fa69a');ink(131,i,77,1,'#a3bab0');
    }
    ink(214,211,38,41,'#fff8dd');
  } else {
    ink(2,2,177,66,'#2b2016');
    disk(217,36,27,'#84744c');
    ink(214,211,38,41,'#edd4a2');
  }
  // Two high fanlights, two recessed windows and two entrance leaves.
  const pane=(x,y,w,h,n,rows,style)=>{
    const light=style===1||style===2||style===5;
    const bright=style===1||style===5;
    if(!lamps){
      ink(x-3,y-3,w+6,h+6,'#747e75');
      ink(x-2,y-2,w+4,h+5,style>3?'#496863':'#e1e2d6');
      ink(x,y,w,h,'#b4c7c1');
      ink(x-2,y+h+1,w+4,2,'#f5f2dd');
    }
    for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
      const u=x+1+i*w/n,v=y+1+j*h/rows,a=w/n-2,b=h/rows-2;
      if(lamps){
        if(light){
          ink(u,v,a,b,bright?'#c58f41':'#7e9ca8');
          ink(u,v,a,b*.42,bright?'#e6c189':'#b0c0bd');
        }
      }else{
        ink(u,v,a,b,j===0?'#718a9a':i%2?'#3e5458':'#3a494d');
        ink(u,v+b*.58,a,b*.42,'#13213155');
        ink(u,v,1,b,'#c5d9e167');
        if(j===0)ink(u,v,a,1.2,'#425862');
      }
    }
    if(style>3){
      ink(x,y+h-13,w,12,lamps?'#000':'#507672');
      ink(x+w*.5-2,y,4,h,lamps?'#000':'#426963');
      if(!lamps){
        ink(x+2,y+h-11,w-4,1.6,'#829890');
        for(const q of [-1,1])ink(x+w*.5+q*5-1,y+h*.61,2,h*.134,'#f8dda8');
      }
    }
  };
  pane(7,79,53,123,3,5,1);pane(70,79,51,123,3,5,0);
  pane(132,79,55,53,3,2,3);pane(194,79,54,53,3,2,2);
  pane(132,141,55,61,2,2,5);pane(194,141,54,61,2,2,4);
  return true;
}

// Each row gives a different arrangement of paired and narrow windows.
// Warm and cool night lighting stays inside the individual panes.
function paintSunchonBays(g,lamps) {
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  for(let iy=0;iy<4;iy++)for(let ix=0;ix<4;ix++){
    const x=4+ix*62,y=4+iy*62,j=4*iy+ix;
    const shop=iy===3,door=shop&&ix===2,blind=shop&&ix===3;
    const n=shop?(door?2:4):iy===2?3:ix===2?3:2;
    const w=shop?52:iy===2?43:ix===2?37:32,h=shop?45:iy===2?35:32;
    const px=x+(62-w)/2,py=y+(shop?9:13),frame=shop?'#456863':j%3===1?'#a7b7b3':'#f3eee2';
    const night=[1,4,6,11,12,14].includes(j);
    if(!lamps){
      box(x,y,62,62,j%4===2?'#f0eee4':'#f8f5ec');
      box(x,y,62,1.1,'#2b27351d');
      box(x+.1,y+1.5,1.2,60,'#42384816');
      if(shop)box(x,y+55,62,7,'#8f8b7e');
      box(px-3,py-2,w+5,h+5,'#676760');
      box(px-1,py,w+2,h+1,frame);
      box(px-3,py+h+1,w+6,2.3,'#e5e6d7');
      if(blind){
        box(px,py,w,h,'#788b8b');
        for(let v=py+2;v<py+h;v+=4)box(px,v,w,1.4,'#acc2bb');
      }
    }
    if(blind)continue;
    for(let i=0;i<n;i++){
      const u=px+w*i/n+1,a=w/n-2;
      const curtain=!shop&&(i+j)%4===1,split=shop?11:7;
      if(lamps){
        if(night){
          box(u,py+1,a,split-1,j%2?'#8b744d':'#7a939c');
          box(u,py+split+2,a,h-split-4,j%2?'#b89256':'#80999c');
          if(curtain)box(u,py+split+2,a*.49,h-split-4,'#2825229f');
        }
      }else{
        box(u,py+1,a,h-2,'#566667');
        box(u,py+2,a,split-1,'#748691');
        box(u,py+split,a,2,frame);
        box(u,py+split+2,a,h-split-4,(i+j)%3?'#424d51':'#2e3a3e');
        box(u,py+split+2,1,h-split-4,'#c3d2cd7b');
        if(curtain){
          box(u,py+split+3,a*.52,h-split-5,'#b1afa4');
          box(u+1,py+split+4,1,h-split-6,'#d7d0c1');
        }
        if(door){
          box(u,py+h-11,a,9,'#5e7b72');
          box(u+a*.39,py+24,1.5,7,'#d7c69c');
        }
      }
    }
    if(!lamps&&iy===2){
      box(px-1,py+h-5,w+2,1.5,'#36393a');
      for(let k=2;k<w;k+=6)box(px+k,py+h-4,1,6,'#535b5b');
      box(px-3,py+h+3,w+6,1.5,'#4536294f');
    }
  }
  return true;
}

function paintSunchonRoad(g,lamps) {
  if(lamps)return true;
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  let seed=983;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const dust=(x,y,w,h,n)=>{
    for(let i=0;i<n;i++)box(x+rnd()*(w-2),y+rnd()*(h-1),.4+1.35*rnd(),.3+1.1*rnd(),rnd()<.5?'#261d1221':'#fffcea28');
  };
  box(1,1,254,254,'#938778');
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const x=4+31*i,y=4+31*j;
    box(x,y,30.1,30.1,['#d9cdb8','#d4cbb8','#d8cfbe','#d5cdbc'][(i*7+j*j+1)%4]);
    box(x+.5,y+.5,29,1.2,'#efe7d3');
    box(x+.5,y+.5,1.2,29,'#e8dfcc');
  }
  dust(4,4,123,122,1520);
  box(130,2,124,128,'#71809f');
  for(let i=0;i<15;i++){
    const x=132+8*i;
    box(x,3,6,125,i%4?'#8b9dbc':'#92a2c1');
    box(x,3,1.6,125,'#aec9ec');box(x+6,3,1.1,125,'#4c6389');
  }
  for(let y=27;y<128;y+=41)box(131,y,121,1,'#2f46685f');
  dust(133,4,118,123,510);
  box(2,130,126,76,'#555751');
  for(let i=0;i<12;i++)for(let j=0;j<7;j++){
    const x=4+i*10.3,y=132+j*10.3;
    box(x,y,9.5,8.8,(i+3*j)%5?'#89877e':'#8e8f85');
    box(x,y,3.8,9.7,'#a9a79b');box(x+.5,y,1.5,9,'#d3d2c2');
  }
  box(130,130,124,76,'#9b9990');
  for(let j=0;j<3;j++)for(let i=-1;i<5;i++){
    const x=132+i*30+(j%2)*15,y=132+j*24;
    const left=Math.max(132,x),right=Math.min(252,x+28);
    if(right<=left)continue;
    box(left,y,right-left,22.7,(i+j)%2?'#eee8d6':'#e5dfd1');
    box(left,y,right-left,1.8,'#f9f2e4');
  }
  dust(132,133,119,70,440);
  box(3,209,249,44,'#aea897');
  for(let i=0;i<7;i++){
    const x=4+35.43*i;
    box(x,211,34,40,i%3===0?'#d0ccbe':'#cac4b6');
    box(x,211,34,1.2,'#e3dfd1');
    box(x,218,1.6,29,'#e2dfcc');
  }
  dust(4,211,246,39,1070);
  return true;
}

// Civic cell 10. Granite plinth, tooled limestone and three-light sashes.
function paintHuichon(g,lamps){
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill(0,0,256,256,lamps?'#000':'#cebfae');
  function frame(x,y,w,h,light){
    if(!lamps){
      fill(x,y,w,h,'#666b60');
      fill(x+1,y+2,w-2,h-2,'#b8c0b0');
      fill(x+2,y+3,w-5,h-6,'#788883');
    }
    for(let j=0;j<2;j++)for(let i=0;i<2;i++){
      const a=x+4+(w-6)*i/2,b=y+(j?25:5),u=(w-6)/2-2,v=j?h-30:17;
      if(lamps){
        if(light){
          fill(a,b,u,v,i?'#745330':'#785937');
          fill(a+.8,b+1.2,u-1.6,v-2,i?'#977341':'#8f6d40');
          fill(a+u*.38,b,1.43,v,'#705036');
        }
      }else{
        fill(a,b,u,v,j?'#26363b':'#3d494f');
        fill(a+1,b+2,u-2,v-4,j?'#344448':'#4a585c');
        if(j){
          for(let s=0;s<9;s++){
            const h=4+6*Math.sin(.81*s+i*.42)+7;
            fill(a+1+s*(u-2)/9,b+v-h,(u-2)/9+.16,h-.3,s%2?'#29383a':'#2d3e3d');
          }
          fill(a+u*.43,b+3,.86,v-14,'#526161');
        }
      }
    }
    if(lamps)return;
    fill(x+1,y+22,w-2,1.5,'#dadbca');
    fill(x+w*.5-1.3,y+2,1.3,h-3,'#d8d9c6');
    fill(x,y+h-2,w,2,'#f0eddd');
  }
  frame(113,88,59,74,false);frame(178,88,69,74,true);
  if(lamps)return;
  let seed=731;
  const pick=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*n;
  function cut(x,y,w,h,dark,light,middle){
    fill(x,y,w,h,dark);fill(x+1,y+1,w-2,h-2,light);
    fill(x+2,y+2,w-3,h-3,middle);
  }
  for(const [x,gold]of [[3,false],[130,true]]){
    for(let j=0;j<2;j++)for(let i=0;i<4;i++){
      const a=x+31*i,b=3+39*j;
      cut(a,b,31,39,gold?'#897c69':'#796b60',gold?'#e7dac0':'#decbbb',
        (gold?['#c1ad8d','#ccb998','#cbbb9e']:['#b6a79b','#b9ada0','#b3a79c'])[(i+j*2)%3]);
      for(let k=0;k<24;k++)fill(a+2+pick(26),b+2+pick(34),.3+pick(1.6),.6,k%2?'#cdbfab':'#9e9489');
    }
  }
  fill(3,87,44,165,'#d7ccb3');
  for(let i=0;i<5;i++){
    const a=4+i*8.5;
    fill(a,87,5.1,165,'#ded4c0');fill(a,87,1.7,165,'#bba98f');
    fill(a+5.1,87,1.8,165,'#f1e7d2');
  }
  for(const y of [93,137,184,231,245]){
    fill(4,y,42,.8,'#c0b298');
    fill(4,y+1,42,.72,'#eee7d4');
  }
  // Unlettered infill. No reproductions of the original poster artwork.
  cut(52,87,56,76,'#844e3e','#dfb57c','#8c4e42');
  cut(55,90,50,70,'#c19b64','#785041','#83473b');
  for(let i=0;i<8;i++)fill(58+i*5.88,94,3.8,62,i%2?'#934e3e':'#8b483c');
  for(const y of [91,157])fill(56,y,48,1.4,'#c7a476');
  fill(52,167,117,37,'#a5957c');
  for(let i=0;i<6;i++)cut(53+19.2*i,169,18.3,31,'#806f5c','#d1c6b0','#b3a788');
  for(const y of [169,197])fill(52,y,117,3.3,'#e7d9bb');
  cut(173,167,75,37,'#787a6c','#c1c4b8','#2b3837');
  for(let y=174;y<201;y+=4){
    fill(177,y,67,1.36,'#596563');fill(177,y+1.4,67,1.41,'#1d292a');
  }
  cut(52,208,197,43,'#626764','#c6c9b5','#6c8281');
  for(const y of [211,245])fill(56,y,188,1.7,'#cab999');
  for(let i=0;i<6;i++)fill(58+i*36.6,215,1.17,27,'#5a726f');
}

// Civic cell 11. Double doors, cast transoms and the reduced street elevations.
function paintHuichonBays(g,lamps){
  const f=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,c,w=1)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  f(0,0,256,256,lamps?'#000':'#b6ac92');
  function pane(x,y,w,h,light,curtains){
    if(lamps){
      if(!light)return;
      f(x,y,w,h,'#75552d');f(x+1.18,y+1,w-2.36,h-2,'#927048');
      if(curtains)f(x+w*.65,y+1,w*.27,h-2,'#6b4c36');
      return;
    }
    f(x,y,w,h,'#253438');f(x+.81,y+1.27,w-1.52,h*.39,'#465759');
    f(x+1,y+h*.47,w-2,h*.44,'#2c4144');
    line(x+1,y+h*.24,x+w*.67,y+2,'#607271',1.26);
    if(curtains)for(let j=0;j<3;j++)f(x+w*.61+j*w*.105,y+1,w*.096,h-2,j%2?'#626862':'#7a7d72');
  }
  if(!lamps){
    f(4,3,64,120,'#4e342b');f(7,6,58,113,'#844833');
    f(72,3,89,120,'#4c615b');f(76,6,81,112,'#97a89a');
    f(165,3,84,120,'#80918f');f(168,6,78,112,'#3e4b49');
  }
  for(let i=0;i<2;i++){
    const x=10+i*27;
    pane(x,8,24,13,true,false);
    pane(x,26,23.8,51,true,false);
    if(!lamps){
      f(x,81,24,31,'#492f27');f(x+2,83,21,28,'#a36845');
      f(x+3,84,18,25,'#844a39');
      f(x+(i?2:19),66,2,8,'#deb982');
      f(x-2,23,1.23,88,'#b87553');
      f(x-2,114,26,2.3,'#baa286');
    }
  }
  for(let i=0;i<5;i++){
    const x=77+i*16;
    pane(x,7,13.1,23.4,false,false);pane(x,34,13.2,80,i===3||i===4,false);
    if(!lamps){
      f(x-1,32,.88,80,'#cdd5be');f(x,76,14,.82,'#7c9184');
    }
  }
  for(let j=0;j<6;j++)for(let i=0;i<3;i++){
    const x=170+i*25.5,y=6+j*19;
    pane(x,y,22.85,17.46,j<2&&i===1,false);
    if(!lamps)f(x-.7,y+.16,.97,17.5,'#9ea4a0');
  }
  for(const x of [5,67]){
    if(!lamps){
      f(x-1,129,58,72,'#d4d4c2');f(x,131,55,66,'#577170');
    }
    for(let i=0;i<2;i++){
      pane(x+3+i*26,133,23,13,x===67,false);
      pane(x+3+i*26,149,23,46,x===67,i===1);
    }
  }
  if(!lamps){
    f(128,128,57,121,'#d5cbb9');
    f(130,131,6,115,'#a99d85');f(132,131,4,115,'#f1e9d1');
    f(178,131,5,115,'#968c77');f(180,131,2.1,115,'#c6c0a8');
    f(129,210,54,4,'#9b907c');f(129,210,54,1.4,'#eee4d0');
    f(189,128,60,121,'#c6a47d');
  }
  for(let i=0;i<3;i++)pane(142,135+i*38,29,21,i===1,false);
  for(let i=0;i<4;i++){
    const y=131+i*29;
    pane(194,y+4,6.3,15,false,false);pane(204,y+1,26,20,i===2,true);pane(238,y+4,6.3,15,false,false);
    if(lamps)continue;
    f(204,y+1,6,18,'#769498');f(228,y+2,5,18,'#86a6a1');
    f(202,y+17,31,9,'#af825f');f(202,y+16,31,1.6,'#ddc69e');f(202,y+26,30,1.74,'#805e51');
  }
  if(lamps)f(8,209,112,36,'#8a764e');
  if(!lamps){
    f(5,206,119,43,'#b4b7b2');
    for(let j=0;j<11;j++)f(7+j*10.54,208,7.2,39,j%2?'#dad9c3':'#bdbfaf');
  }
}

// Civic cell 12. Local paving, weathered tiles and hand-laid masonry.
function paintHuichonRoad(g,lamps){
  const f=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  f(0,0,256,256,lamps?'#000':'#c5b69e');
  if(lamps)return;
  let seed=148;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const colours=['#d5cbbd','#ccc4b7','#d8cdbd','#d2c9b9','#d9d1c4'];
  for(const [x,y,w,h,n,m]of [[4,3,123,77,4,1],[131,3,120,77,5,5]]){
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const a=x+i*w/n,b=y+j*h/m;
      f(a,b,w/n,h/m,'#a49a8b');
      f(a+.9,b+.82,w/n-1.16,h/m-.94,colours[Math.floor(r()*5)]);
      f(a+1,b+1,w/n-1.25,.79,'#e6dbcc');
    }
  }
  f(4,66,123,3.3,'#b7a995');f(4,71,123,4.2,'#e1d7c7');
  f(4,83,122,78,'#bda284');
  for(let j=0;j<16;j++)for(let i=0;i<10;i++){
    const x=4.2+i*13.1-(j%2)*6.5;
    const a=Math.max(4,x),w=Math.min(126,x+12.6)-a;
    if(w>.1)f(a,84.2+j*4.74,w,4.48,['#c8a27c','#dcb683','#d2ae85','#deb588','#cfa880'][Math.floor(r()*5)]);
  }
  f(131,84,120,77,'#443e3a');
  for(let i=0;i<19;i++)for(let j=0;j<8;j++){
    const x=131.5+i*6.26,y=85+j*9.51;
    f(x,y,5.95,8.4,['#77716a','#797573','#746b61','#807d75'][Math.floor(r()*4)]);
    f(x,y,1.58,8.4,'#a8a499');f(x+4.6,y,1.42,8.4,'#554f4b');
    f(x,y+8,5.8,.91,'#615b53');
  }
  f(5,165,80,84,'#9e9581');f(89,165,58,84,'#a8957c');f(151,165,100,85,'#ddd5c5');
  for(let j=0;j<12;j++){
    f(92,167+j*6.97,52,4.84,'#313839');f(92,167+j*6.97,51,1,'#1f2528');
    f(91,172+j*6.97,54,.94,'#c1c4b1');
  }
  for(const x of [94,114,134])f(x,166,4,82,'#626565');
  for(let k=0;k<900;k++){
    const x=r()*249,y=r()*246;
    if((x>85&&x<148&&y>162)||x>128&&y>83&&y<161)continue;
    const tone=x<86&&y>163?(r()<.5?'#ab9e81':'#89816c'):r()<.5?'#b9b19d':'#ddc8ab';
    f(x,y,.39+r()*1.18,.4+r()*.5,tone);
  }
}

// One street in Tanchon. These three cells share no state or external images.
function paintTanchon(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const poly=(c,...p)=>{
    g.beginPath();
    for(let i=0;i<p.length;i+=2)i?g.lineTo(p[i],p[i+1]):g.moveTo(p[i],p[i+1]);
    g.fillStyle=c;g.fill();
  };
  fill(0,0,256,256,lamps?'#000':'#706459');
  // Vertical lettering on the projecting end, with an open book on its return.
  fill(2,2,56,217,lamps?'#230603':'#923222');
  fill(6,6,48,209,lamps?'#410903':'#bb452e');
  for(let i=0;i<4;i++) {
    const y=9+51*i;
    if(!lamps) {
      fill(7,y,46,47,'#e5ad7d');fill(8,y+1,44,45,i%2?'#a83223':'#b43b24');
      fill(8,y+1,2,44,'#d95b41');fill(3,y+45,53,2,'#752619');
    }
    g.font='900 39px "Noto Sans KR", sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    if(!lamps){g.fillStyle='#762116';g.fillText('단천책방'[i],31,y+26);}
    g.fillStyle=lamps?'#ad7e43':'#fff2ce';g.fillText('단천책방'[i],30,y+24);
  }
  fill(4,222,52,31,lamps?'#081819':'#45818a');
  const page=lamps?'#79a29b':'#dcebe1';
  poly(page,6,225,18,224,30,228,42,224,54,225,54,249,42,247,30,251,17,247,6,249);
  for(const side of [-1,1]){
    const x=30+side*2,u=30+side*12,v=30+side*21;
    poly(lamps?'#163234':'#669ba3',x,230,u,227,v,228,v,245,u,244,x,247);
    for(let j=0;j<2;j++)poly(page,x,242-5*j,u,239-5*j,v,240-5*j,v,241-5*j,u,240-5*j,x,243-5*j);
  }

  // Four panes set in a dark rebate. The sky and the lower strip of book spines
  // are painted on opaque glass. Only the two right panes catch lamplight.
  if(!lamps){
    fill(59,2,94,132,'#252b26');fill(63,5,85,120,'#27372e');
    fill(64,7,82,120,'#626957');fill(65,8,82,120,'#37473e');
  }
  for(let i=0;i<2;i++) {
    const x=68+i*40;
    for(let j=0;j<2;j++){
      const y=j?46:11,h=j?78:30;
      if(lamps) {
        fill(x,y,35,h,i?'#594633':'#34281e');
        if(!j)fill(x+2,y+20,27,3,i?'#eac693':'#a88a59');
        continue;
      }
      fill(x,y,35,h,j?'#6b908b':'#81a8a1');
      fill(x+1,y+2,33,h-6,i?'#8badab':'#729b9c');
      fill(x,y,35,4,'#567370');
      fill(x+2,y+6,31,3,'#b0ccc0');
      if(j) {
        poly('#9ebfbd',x+1,59,x+33,58,x+33,89,x+2,94);
        poly('#b0cfc9',x+1,75,x+34,74,x+34,84,x+1,90);
        poly('#6d9595',x+3,91,x+28,87,x+33,85,x+33,106,x+2,108);
        poly('#526d67',x,103,x+20,102,x+30,98,x+35,100,x+35,123,x,123);
        for(let k=0;k<7;k++) {
          const b=x+2+k*4.4,h=6+((k*3+4*i)%8);
          fill(b,119-h,3.84,h,['#6e8785','#ac9a7c','#859897','#7e6b5f','#8ea79e'][(k+i)%5]);
          fill(b+.2,121-h,3,.88,'#c8c6af');
        }
        fill(x+1,119,34,2,'#334839');
      }
      poly('#c2dbd23b',x+3,y+2,x+11,y+2,x+18,y+h,x+8,y+h);
      fill(x-1.6,y,1,h,'#68766a');
    }
  }
  // The double entrance has short lights above deep fielded panels.
  if(!lamps){fill(154,1,100,133,'#21251f');fill(158,5,92,125,'#4c4a39');}
  for(let i=0;i<2;i++){
    const u=160+i*45;
    if(!lamps) {
      fill(u,7,43,121,'#262f28');fill(u+1,8,41,119,'#394636');
      fill(u+4,70,35,54,'#5c5746');fill(u+5,71,34,52,'#1d231e');
      fill(u+7,72,30,49,'#31392e');fill(u+8,73,28,46,'#424b3b');
      fill(u+9,75,26,42,'#30392e');
    }
    for(let j=0;j<4;j++){
      const x=u+4+(j%2)*18.4,y=12+(j>>1)*27;
      fill(x,y,16,24,lamps?'#726049':i?'#5e8987':'#698f83');
      fill(x+2,y+3,10,18,lamps?'#997e57':'#769e8f');
      if(!lamps)poly('#9eb5a468',x,y+18,x+16,y+12,x+16,y+21,x,y+23);
    }
    if(!lamps)fill(u+(i?2:38),67,3,16,'#a49273');
  }
  if(lamps)return;
  // Pale granite facing with fine vertical seams.
  fill(59,135,195,118,'#60584c');
  let seed=517;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const x=61+i*48,y=137+j*38;
    fill(x,y,47,37,['#c1b6a7','#c5bbae','#b9b0a5','#c1b9b0','#bdb7a9'][(i*3+j*4)%5]);
    fill(x,y,46,1,'#ded3bf');fill(x,y,1,36,'#d7cbbd');
    fill(x+45,y+1,1,36,'#a59b91');fill(x+2,y+36,45,.8,'#958d81');
    for(let k=0;k<28;k++) {
      const a=x+2+rand()*38,b=y+2+rand()*29;
      fill(a,b,1+rand()*3,1+rand()*2,rand()<.5?'#806d532d':'#f6edda58');
    }
  }
}

function paintTanchonBays(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();};
  let seed=42321;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  fill(0,0,256,256,lamps?'#000':'#736152');
  if(!lamps) {
    // Twelve rolls and nine courses. Deep brown edge shadows keep the
    // alternating pan and cover tiles legible at oblique angles.
    const clay=['#897061','#a68972','#927867','#786354','#87705f','#9b8370','#9e8771'];
    for(let i=0;i<12;i++) {
      const x=4+i*20.6667;
      for(let j=0;j<9;j++) {
        const y=4+j*15;
        fill(x,y,20.74,15,clay[Math.floor(rand()*7)]);
        fill(x,y,5.1,15,'#624e3d77');fill(x+18,y,3,15,'#caa78299');
        fill(x+2,y+11,18.66,1.6,'#e1c297');
        fill(x+3,y+13,17.68,1.9,'#40352c');
        fill(x+rand()*8+8,y+rand()*8,1.6,2.6,'#cbb49388');
      }
      for(let j=0;j<10;j++) {
        const y=1+j*15;
        fill(x,y,7.4,13,'#58483d');
        fill(x,y,6,11.6,rand()<.52?'#ad937c':'#a48f75');
        fill(x+.93,y,2.3,12,'#ccae8b');fill(x+4.66,y,2,12.6,'#705749');
        fill(x+.7,y+11.5,5,1.4,'#d3b799');
      }
    }
    fill(0,141,256,24,'#372f28');
    for(let i=0;i<12;i++) {
      const x=7.1+i*20.6667;
      fill(x,147,16,4,'#86735e');fill(x+6,151,11,2,'#b0977e');
      dot(x,152,6.62,'#493c32');dot(x,151,5.9,'#b29b83');
      dot(x,151,4.6,'#756151');dot(x-.4,150.6,2.76,'#9c8472');
      dot(x-.4,150.7,1.2,'#685348');
    }
    // The neighbouring house has smaller bays and a peach coloured render.
    fill(130,165,125,90,'#cfb79f');
    for(let i=0;i<570;i++)fill(131+rand()*119,166+rand()*86,.6+rand()*4,.4+rand()*2.1,rand()>.5?'#f8ccbb52':'#98685632');
    for(let i=0;i<14;i++)fill(132+rand()*109,166+rand()*5,1+rand()*2,rand()*14+4,'#75564b26');
    fill(2,165,60,88,'#352e29');fill(5,167,55,83,'#9b806d');fill(6,169,53,80,'#dec7ac');
    fill(66,165,62,88,'#45332e');fill(70,168,54,82,'#785745');
  }
  for(let i=0;i<3;i++)for(let j=0;j<2;j++) {
    const x=8+i*17,y=j?192:172,h=j?55:17;
    fill(x,y,14,h,lamps?'#171415':'#46585d');
    fill(x+1,y+2,11,h-5,lamps?i?'#291f17':'#4a3725':i===1?'#738b91':'#819699');
    if(!lamps) {
      fill(x+2,y+3,10,j?24:7,'#a7b9b5');
      fill(x+6,y+3,3,h-6,'#d3dfcc4b');
      if(j)fill(x,y+44,13,9,'#52564c');
    }
  }
  for(let i=0;i<2;i++) {
    const x=72+i*25;
    if(!lamps) {
      fill(x,170,23,77,'#4e4132');fill(x,171,22,75,'#80604a');
      fill(x+3,216,17,27,'#563e30');fill(x+5,217,14,24,'#705443');
      fill(x+(i?1:19),210,2,9,'#ceb690');
    }
    for(let j=0;j<2;j++)fill(x+3,174+j*20,16,17,lamps?'#523f2e':j?'#627a7a':'#759191');
  }
}

function paintTanchonRoad(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(c,w,...p)=>{
    g.beginPath();
    for(let i=0;i<p.length;i+=2)i?g.lineTo(p[i],p[i+1]):g.moveTo(p[i],p[i+1]);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  fill(0,0,256,256,lamps?'#000':'#786755');
  let seed=32981;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  if(!lamps) {
    // Quiet concrete paving. Hairline cracks and patches replace loud borders.
    fill(1,1,141,138,'#988875');
    for(let i=0;i<4;i++)for(let j=0;j<4;j++) {
      const x=4+i*34,y=4+j*33;
      fill(x,y,33.4,32.6,['#c4b39f','#c0b19c','#c8b7a0','#bdad9c','#cdbda6'][(i*7+3*j)%5]);
      fill(x,y,33,.87,'#d5c8b4');fill(x,y,.89,32,'#d6c4ab');
      for(let k=0;k<28;k++) {
        fill(x+rand()*28,y+rand()*29,.8+rand()*4,1+rand(),rand()>.55?'#8c73502e':'#f8e9d645');
      }
    }
    line('#94806d',.61,38,54,44,59,45,62,57,68,64,70);
    line('#897d70',.42,85,103,96,105,105,114,106,119);
    line('#94806d',.6,30,123,38,131);
    fill(143,1,111,138,'#58483d');
    // Broken stone line under the green handrails.
    for(let j=0;j<12;j++)for(let i=0;i<9;i++) {
      const x=145+i*11.68,y=4+j*11;
      const c=['#735b47','#8c775a','#9d886d','#715644','#524739','#827367'][Math.floor(rand()*6)];
      g.beginPath();
      for(let n=0;n<6;n++) {
        const r=4.1+rand()*3,a=n*Math.PI/3+rand()*.41;
        const u=x+5.33+r*Math.cos(a),v=y+5+r*Math.sin(a);
        if(n)g.lineTo(u,v);else g.moveTo(u,v);
      }
      g.fillStyle=c;g.fill();
      line('#c7ac8460',.8,x+2,y+3,x+6,y+1,x+9,y+3);
    }
    // A low contrast lozenge band below the door canopy.
    fill(1,141,140,33,'#a79c8a');
    fill(1,145,140,3,'#716456');fill(1,167,140,3,'#695f52');
    for(let i=0;i<5;i++){
      const x=4+26*i;
      line('#6c655a',2.6,x,157,x+13,147,x+26,157,x+13,167,x,157);
      line('#d5cab9',1.86,x+5,157,x+13,151,x+21,157,x+13,163,x+5,157);
      fill(x+10,155,6,4,'#776a5c');
    }
    fill(1,175,141,23,'#514636');fill(1,199,141,28,'#395347');fill(1,228,141,26,'#8d7f6c');
    for(let i=0;i<190;i++){
      const x=4+rand()*118;
      fill(x,177+rand()*17,2+rand()*15,.8+rand(),rand()<.5?'#312620a8':'#9480657b');
      fill(x,202+rand()*19,1+rand()*8,.5+rand(),rand()<.5?'#2b37328a':'#6e81665d');
      fill(x,232+rand()*17,2+rand()*9,1+rand(),rand()<.5?'#594c3d69':'#e0c89e41');
    }
    for(let i=0;i<6;i++)fill(4+22*i,230,1,21,'#594c3d');
    fill(143,140,111,78,'#3b3830');fill(148,146,102,66,'#a09279');
    fill(143,219,51,35,'#534f42');fill(197,219,57,35,'#333937');
    for(let i=0;i<6;i++){
      fill(200,222+i*5,51,2.6,'#59605a');fill(200,225+i*5,51,1.5,'#222822');
    }
  }
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){
    const x=149+i*25.3,y=147+33*j;
    fill(x,y,22.3,30,lamps?'#1b140e':j?'#536059':'#728b87');
    if(!lamps) {
      fill(x+1,y+3,20.2,14,'#a4aaa0');
      fill(x+1,y+19,20.2,6,'#667973');
    }
  }
  fill(149,224,40,24,lamps?'#ffe4ba':'#ded5ba');
  fill(153,227,32,18,lamps?'#fff5d3':'#f6eddb');
}
