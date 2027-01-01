// Colour and light maps for the new gardens, theatre and old town packs.
export function paintHeritage(g,cell,lamps,art) {
  if(cell===15 && art) {
    if(lamps)g.globalAlpha=.45;
    g.drawImage(art,4,4,248,164);
    return true;
  }
  const draw=cell===7?paintGalleries:cell===8?paintPorts:cell===9?paintLanes:
    cell===11?paintTrails:cell===12?paintWestCivic:cell===13?paintSanctuaries:cell===14?paintKumsusan:null;
  if(!draw)return false;
  draw(g,lamps);
  return true;
}

// Original panels for the three theatre exteriors.
function paintGalleries(g,lamps){
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const oval=(x,y,w,h,r,c)=>{
    g.beginPath();g.ellipse(x,y,w,h,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const line=(c,w,x,y,...v)=>{
    g.beginPath();g.moveTo(x,y);
    for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
    if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  };
  const gold='#deb365',brass='#89603a',ivory='#f8f2df',silver='#dde0d8',umber='#503229';
  let seed=6432;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  // A flautist in flight. Staggered dark and pale strokes give the raised
  // brass folds and trailing ribbons depth at middle distances.
  rect(0,158,110,51,lamps?'#344055':'#9ebbd0');
  for(const k of [1.55,0]){
    const c=k?'#58453a':lamps?'#966736':'#cdab6e',b=k?'#615447':lamps?'#cdac6d':'#f6db9f';
    oval(23,170+k,4.6,4.3,-.52,c);
    oval(26,166+k,2,3,1,c);
    line(c,4,23,175+k,30,182+k,37,184+k,48,192+k);
    line(c,2,28,182+k,17,180+k,13,173+k,19,173+k);
    line(c,2.2,28,178+k,40,177+k,46,172+k);
    line(b,1.6,7,172+k,23,174+k,39,176+k,48,173+k);
    line(c,0,32,181+k,51,185+k,62,190+k,93,190+k,80,197+k,55,198+k,42,194+k,34,187+k);
    for(let i=0;i<4;i++){
      const y=180+i*3.6+k;
      line(c,2.1,38,y+3,48,y+6,66,y+3,82,y+4,103-i*5,176+k+3.4*i);
      line(b,.93,38,y+2.5,52,y+6,69,y+2.4,82,y+3.6,102-i*5,176+k+3.4*i);
    }
    line(c,1.7,26,170+k,37,165+k,46,168+k,57,165+k,68,166+k);
    line(b,1.3,27,169+k,38,165+k,46,167+k,58,164+k);
    line(b,1.3,23,176+k,35,185+k,40,185+k,55,193+k,71,193+k);
  }
  if(lamps){
    // The Mansudae drum is blue with bands of warm light and colour at the rim.
    rect(2,1,92,75,'#131f31');
    for(let i=0;i<6;i++){
      rect(4+15*i,6,1.34,63,'#2f566a');
      rect(4,5+12.5*i,88,1.14,'#29435c');
    }
    rect(3,72,90,2,'#496885');
    for(let i=0;i<4;i++){
      rect(98+i*21,5,19,15,'#cab57e');
      rect(98+i*21,22,19,46,i===1||i===2?'#a67338':'#825938');
    }
    rect(1,77,134,80,'#0a1324');
    for(let i=0;i<8;i++){
      const x=4+i*16.25;
      rect(x,78,.69,77,'#1836a6');
      for(let j=0;j<7;j++){
        const y=78+11*j;
        if(j%2===0){
          const off=roll()<.16;
          const tones=off?['#263146','#152236','#746b5b','#aa967c']:['#7f92a5','#91a0aa','#caac89','#ebd6af'];
          rect(x+.24,y+.43,15.6,10.47,tones[j/2]);
          rect(x+2,y+2,12,.84,'#91a3bc');
          rect(x+6,y+.5,.59,9.2,'#413e38');
          rect(x+11,y+.5,.78,9.2,'#5e5750');
          if(!off)rect(x+4,y+.81,8,.69,'#e2daac');
        }else rect(x+.72,y+.18,15.57,10.44,'#0c193d');
        rect(x,y,1.5,1.88,'#8ab4ff');
        if(i%2)rect(x+8,y+4.25,1.5,1.63,'#6585fd');
      }
    }
    rect(186,1,69,75,'#361a0f');
    rect(136,77,56,80,'#2f4960');
    for(let i=0;i<3;i++){
      const x=138+18*i;
      rect(x,79,16.33,75,['#b2a587','#948567','#8c8877'][i]);
      rect(x+2,83,13,2,'#e8dfa9');
      rect(x+7.6,80,.79,73,'#685743');
    }
    rect(196,80,55,71,'#74563e');
    for(let i=0;i<3;i++)for(let j=0;j<4;j++)rect(198+17.75*i,81+17.7*j,16,16,roll()>.5?'#ad7c4e':'#836047');
    rect(111,158,41,51,'#24354b');
    line('#d0a055',2,135,198,126,183,130,166,134,161,136,168,122,181,120,186,125,192,139,192,143,185,135,177);
    rect(154,159,45,48,'#5c4c38');
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      oval(176.5+Math.cos(a)*9,182.5+Math.sin(a)*9,7,3.5,a,'#a38c68');
    }
    rect(202,158,52,50,'#5b6182');
    rect(1,209,91,45,'#382412');
    rect(148,210,55,45,'#305278');
    rect(205,210,16,45,'#6387a8');
    for(let j=0;j<20;j++){
      const t=j/19;
      const tone=(r,g,b)=>'rgb('+[r,g,b].map(v=>Math.round(v*(.38+t*.62))).join(',')+')';
      rect(223,210+j,8,1,tone(92,110,134));
      rect(231,210+j,9,1,tone(145,116,83));
    }
    rect(240,210,7,20,'#ffcc78');
    rect(247,210,9,20,'#dcf2fd');
    for(let i=0;i<4;i++)rect(223,232+i*5.5,32,5.5,['#ff835d','#ffdb9c','#a4f8b5','#50bfe6'][i]);
    return;
  }
  // Wide, lightly mirrored glazing above the East Pyongyang portico.
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){
    const x=2+i*15.5,y=2+j*12.25;
    rect(x,y,16,13,['#62aabc','#62a5bb','#67b1c1','#58a3b5'][Math.floor(roll()*4)]);
    rect(x,y,15.5,12.2,j<3?'#d4f5ff18':'#1d5d6518');
    rect(x,y,15.5,.78,'#234956aa');rect(x,y,.88,12.3,'#204354aa');
    rect(x+1,y,1,12,'#cbf5fc47');
  }
  // Aluminium door leaves at street level and the timber pair at Moranbong.
  rect(95,0,90,76,'#323d3f');
  for(let i=0;i<4;i++){
    const x=97+i*21.5;
    rect(x,3,20,69,i===1||i===3?'#47555a':'#38474e');
    rect(x,4,20,13,'#60757a');
    rect(x,23,19,4,'#213037');
    line('#d0edea2a',0,x,30,x+19,22,x+17,44,x,59);
    rect(x,3,1.35,70,silver);rect(x,19,21,2,'#bab8aa');
    rect(x+1,66,19,6,'#898b82');
    rect(x+1,66,20,1,'#c2bbaa');rect(x+1,62,18,3,'#1722238f');
    rect(x+(i%2?4:16),37,1.5,12,gold);
  }
  rect(186,1,69,75,umber);
  for(const x of [189,220]){
    rect(x,4,30,68,'#884f3c');
    for(const [y,h] of [[7,29],[39,8],[50,19]]){
      rect(x+2,y,26,h,'#a36b4e');rect(x+3,y+1,24,h-1,umber);
      rect(x+4,y+2,23,h-3,'#734430');rect(x+6,y+3,19,h-5,'#98563b');
    }
    for(let i=0;i<16;i++)rect(x+30*roll(),6,.6,65,'#4a272221');
    oval(x+15,22,7,10,0,'#683827');
    oval(x+15,22,6,9,0,'#ac6b48');
    for(let i=0;i<6;i++)oval(x+15,22,5,1,i*Math.PI/6,'#683529');
  }
  for(const x of [215,224]){
    oval(x,42.5,1.7,3,0,'#cfa566');rect(x-.65,40,1.4,6,'#f2d492');
  }
  // Each fold in the curved curtain wall catches a different patch of sky.
  const hues=['#3d6267','#45676c','#507374','#3b5f63','#537576','#355c61','#395b61','#2b484d'];
  for(let i=0;i<8;i++){
    const x=3+i*16.25;
    rect(x,76,17,81,hues[i]);
    rect(x+9,77,7,80,'#11232f30');rect(x,77,1.1,80,'#223c3e');
    for(let j=0;j<7;j++){
      const y=78+11*j;
      rect(x+1,y,15,1,'#192d3242');rect(x+1,y,8,10,roll()>.6?'#badad122':'#2d333411');
      if(i>5){
        const u=x+(i===6?4:1)+1.42*Math.sin(j*1.95+i);
        const w=i===6?7:10.5;
        rect(u,y,w,11,'#101e24db');
        for(let k=0;k<3;k++){
          const v=y+2+3.45*k;
          line('#adc3c37f',.83,u,v,u+.63*w,v+.76,u+w,v-.06);
          rect(u+.44*w,v,.75,3.25,'#779f9c77');
        }
        rect(u+w,y,.95,11,'#afbebf8c');
      }
    }
    line('#10232977',0,x,155,x,150-roll()*9,x+6,146-roll()*13,x+9,150,x+15,148-roll()*4,x+16,155);
    rect(x+1,78,.75,76,'#b6e8ea70');
  }
  rect(136,77,57,80,'#26373b');
  for(let i=0;i<3;i++){
    const x=138+i*18;
    rect(x,78,17,76,i===1?'#496367':'#354e5a');rect(x,81,16,8,'#26393f');
    rect(x,125,16,6,'#73868750');rect(x+1,80,1,72,'#a6c7cb89');
    rect(x,98,16,2,'#232e34');
  }
  rect(194,76,61,81,'#3c322d');
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
    const x=198+17.75*i,y=81+17.7*j;
    rect(x,y,16,16,roll()>.5?'#655d55':'#5e5c54');rect(x,y,16,2,'#4c4139');
    rect(x+1,y+1,.8,15,'#9d8775');
  }
  rect(111,158,41,51,'#60aaba');
  for(const dx of [1.2,0]){
    const c=dx?'#73503a':gold;
    line(c,2,135+dx,198,130+dx,195,126+dx,183,130+dx,166,134+dx,161,136+dx,168,128+dx,177,122+dx,181,120+dx,186,125+dx,192,139+dx,192,143+dx,185,140+dx,179,135+dx,177,129+dx,182);
    oval(131+dx,200,3.5,2.5,-.48,c);
  }
  // Floral stone rosette and rolled roof sheets.
  rect(153,158,47,51,'#cec5b4');rect(156,161,41,43,ivory);rect(158,163,37,39,'#cabbab');
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,x=176.5+Math.cos(a)*9,y=182.5+Math.sin(a)*9;
    oval(x,y+1,9,4,a,'#877869');oval(x,y-.6,8,3.5,a,ivory);
    oval(x,y,6,.8,a,'#b9ae99');
  }
  oval(176.5,183,5,5,0,'#b4a88f');oval(176.5,182,4,4,0,ivory);
  rect(201,158,55,51,'#62696e');
  for(let i=0;i<4;i++){
    const x=202+i*13;
    rect(x+.8,159,11.9,48,'#c3c8cb');rect(x+2.1,159,2.5,48,'#e1e3e1');
    rect(x+9,159,2.7,48,'#838c91');rect(x,179,13,1,'#939b9e');
    rect(x,198,13,2.1,'#737d85');
  }
  // Two miniature concert posters, each printed from simple strokes.
  for(let i=0;i<2;i++){
    const x=1+i*46;
    rect(x,210,46,45,ivory);rect(x+2,212,42,40,i?'#a34938':'#2a5177');
    for(let j=0;j<18;j++)oval(x+4+roll()*38,215+roll()*29,.45,.6,0,'#f6f3da8e');
    line(i?'#e2b961':'#a84233',0,x+19,228,x+25,227,x+34,246,x+11,246);
    line(ivory,2.4,x+5,218,x+21,223,x+29,227,x+38,224);
    line(ivory,3.2,x+22,222,x+22,230);
    oval(x+21,219,3,3.6,.3,'#29222c');oval(x+22,220,2.4,2.4,0,'#ffcc88');
    oval(x+26,233,7,3.7,.3,i?'#4c5450':'#c78739');
    line(ivory,1,x+20,231,x+32,235);
    rect(x+4,247,38,3,gold);rect(x+9,248,27,.92,brass);
  }
  rect(94,210,53,45,'#2e5155');
  for(let i=0;i<6;i++){
    const x=95+i*8.5;
    rect(x,210,7.3,44,'#426e74');rect(x+1,210,2.1,44,'#679296');
    for(let j=0;j<4;j++)rect(x,211+11*j,8.5,1,'#1f3e45');
  }
  rect(148,210,56,46,'#639491');
  for(let i=0;i<77;i++){
    const x=151+roll()*48,y=212+roll()*40;
    rect(x,y,1+roll()*5,.9+roll(),roll()>.51?'#96bfc17d':'#32595f61');
  }
  rect(205,210,17,46,'#486b77');
  for(let y=211;y<253;y+=6)for(let x=206;x<221;x+=5){
    rect(x,y,4,5,'#7cabb9');rect(x,y,4,1,'#d7dfde');rect(x,y+4,4,1,'#537684');
  }
  rect(223,210,17,21,'#ffffff');
  rect(240,210,7,21,'#fff1bf');rect(247,210,9,21,'#f9fffe');
  rect(223,232,33,23,'#c7cfd1');rect(223,234,33,3,'#ecedec');
  rect(224,232,2,23,'#798187');rect(251,232,2,23,'#949ca1');
}

// Wonsan archive and Kalma waterfront. The decorative panels in atlas cell 8
// use their own co-ordinates, including the blue glazing and luminous trims.
function paintPorts(g,lamps){
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(c,t,...a)=>{
    g.strokeStyle=c;g.lineWidth=t;g.beginPath();g.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);
    g.stroke();
  };
  const poly=(c,...a)=>{
    g.fillStyle=c;g.beginPath();g.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);
    g.fill();
  };
  const text=(s,x,y,h,w,c,f='sans-serif')=>{
    g.font='bold '+h+'px '+f;g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,w);
  };
  let r=1861;
  const rng=()=>((r=Math.imul(r,1664525)+1013904223>>>0)/4294967296);
  box(0,0,256,256,lamps?'#000':'#ece6d7');
  if(!lamps){
    // Transom, painted sash and curtains of the old waiting room.
    box(0,0,92,35,'#e2c99c');text('元  山',46,18,27,81,'#443524','serif');
    box(0,36,40,73,'#53463a');box(5,42,30,61,'#e8d8ad');
    poly('#b1c6b7',6,43,34,43,34,69,5,92);
    poly('#94a897',13,43,34,43,34,57,14,69);
    for(let x=7;x<34;x+=3)box(x,44,.8,58,'#dfc691');
    for(let y=52;y<=91;y+=19)box(4,y,32,2.4,'#675441');
    box(18,41,3,64,'#453b34');box(4,39,32,2,'#8b7460');
    // Ticket windows and the two original-style timetable frames.
    box(42,36,122,73,'#eee9df');
    for(let k=0;k<2;k++){
      const x=47+k*58;
      box(x,39,52,27,'#b8ab98');box(x+1,40,50,25,'#f3efe3');
      for(let i=0;i<22;i++)for(let j=0;j<5;j++)if(rng()>.2)
        box(x+3+i*2.18,46+j*3.35,1.2,1.68,'#726a5e');
      for(let i=0;i<4;i++)box(x+2+i*15.65,45,.7,19,'#958c7c');
      box(x+3,44,46,1,'#8c8270');
      text(k?'列 車 運 賃 表':'列 車 時 間 表',x+26,42,5,40,'#4d4a42','serif');
    }
    for(let i=0;i<3;i++){
      const x=57+i*38;
      box(x-6,68,26,8,'#3b557e');box(x,77,14,29,'#413a33');
      box(x+2,79,10,10,'#8d998e');box(x+2,91,10,10,'#bdb7a2');
      text(['京元線','咸鏡線','東海北部線'][i],x+7,72,6,24,'#eae8dc','serif');
    }
    box(42,104,121,4,'#4d352b');
    // Lobby window and salt-weathered ashlar surround.
    box(166,35,90,79,'#dbd3bb');
    for(let j=0;j<12;j++)for(let i=0;i<6;i++){
      const x=166+i*14.8,y=36+j*6.42;
      box(x,y,14.2,5.95,rng()>.35?'#c2b9a8':'#b6afa2');
      box(x+.5,y+.25,12.9,1,'#f3ebda');
    }
    for(let i=0;i<=54;i++){
      const v=(i-27)/27,y=47+8*v*v;
      box(184+i,y-4,1.1,65-y+44,'#f8e9cb');
      if(i>3&&i<51)box(184+i,y,1.1,105-y,'#363d43');
    }
    box(191,65,41,36,'#74909a');poly('#586e78',192,74,232,66,232,77,192,100);
    for(let i=0;i<3;i++)box(200+i*10,64,2,40,'#d2c7ac');
    box(190,81,42,2,'#cabfa8');box(181,105,62,3,'#fcf5da');
    box(187,45,5,9,'#dfdacd');box(208,41,7,10,'#d9cdb4');box(230,45,5,9,'#dfdacd');
    // Carved balustrade against the balcony recess.
    box(166,115,90,37,'#645744');
    for(let i=0;i<9;i++){
      const x=170+i*9.8;
      box(x,120,3,27,'#f4dfbd');box(x-1,125,6,3,'#f8e5c7');
      box(x-.8,136,5.3,7,'#fff1d6');box(x-1,143,6,2,'#c7b99a');
    }
    box(166,117,90,5,'#ffebc8');box(166,146,90,6,'#d3c5b1');
  }else{
    for(let i=0;i<=42;i++){
      const v=(i-21)/21,y=51+7*v*v;
      box(190+i,y,1.1,103-y,'#b46b35');
    }
    box(192,65,39,34,'#f3ac65');box(207,55,8,47,'#ffda77');
    box(8,55,25,43,'#503a24');
  }
  // Lettering and a stylised gull, drawn independently from reference.
  if(!lamps)box(94,0,162,35,'#554e43');
  const gold=lamps?'#ffc14c':'#ffdda0';
  line(gold,2.6,99,15,105,14,113,16,117,21,124,14,131,12,136,13);
  line(gold,1.7,105,26,125,26,132,23);
  for(let i=0;i<4;i++)box(106+i*5,6+Math.abs(i-1.5)*1.75,2,3,gold);
  text('갈매기호텔',195,18,20,107,gold,'serif');
  if(!lamps)box(0,113,164,39,'#253d55');
  text('을밀봉호텔',82,133,27,147,lamps?'#ffca77':'#fce7bc');
  // Curtain wall. Different bays emit at night. The mullion heads and
  // balcony lips use their own narrow strips from the bottom row.
  for(let i=0;i<8;i++){
    const x=i*24;
    if(!lamps){
      box(x,154,24,64,i%3?'#477792':'#406886');
      box(x,154,23,8,'#273c50');box(x,207,23,10,'#234660');
      poly(i%3?'#6d9bae':'#56859b',x+1,184,x+23,169,x+23,186,x+1,202);
      box(x+21,166,1.5,37,'#99b6bd');box(x+2,162,3,45,'#688993');
      box(x+10,162,1,47,'#254459');box(x,156,1.6,61,'#c6d6d4');
      box(x,178,24,2,'#284e66');
    }else if([0,1,4,6].includes(i)){
      box(x+3,165,17,39,i===1?'#f6d096':i===6?'#dba05d':'#8aa6ac');
      box(x+10,162,2,46,'#563927');
    }
  }
  if(!lamps){
    box(194,154,62,65,'#b99b68');box(198,158,54,56,'#3d5158');
    poly('#77929d',201,170,249,160,249,187,201,203);
    for(let i=0;i<4;i++)box(200+i*16,158,2,55,'#d8c296');
    box(197,168,54,3,'#e7cf9e');box(199,210,54,3,'#ded1b9');
    box(219,188,2,11,'#fff6cf');box(229,188,2,11,'#fff6cf');
    box(0,221,256,35,'#f3dcc4');box(0,234,256,7,'#fff6d1');
    box(0,243,256,13,'#e2ded0');
  }else{
    box(198,158,54,56,'#fcbb68');box(198,158,54,9,'#fbdda8');
    for(let i=0;i<4;i++)box(200+i*16,158,3,55,'#6a4127');
    box(196,168,54,3,'#b47245');box(0,222,256,21,'#ffbf68');
    box(0,245,256,11,'#c7e2f8');
  }
  // The cool light rises from each stone pier. The shorter golden wash
  // falls from the upper capitals, matching the evening forecourt.
  if(!lamps){
    box(112,221,70,35,'#b9b2a3');box(183,221,73,35,'#e4dbca');
    for(let i=0;i<7;i++){
      box(112,223+i*5,70,.54,'#a39d92');
      box(126+23*(i%2),223+i*5,1,4.47,'#aba699');
    }
  }else{
    box(112,221,144,35,'#000');
    for(let i=0;i<34;i++){
      const t=i/33;
      box(112,222+i,70,1,'rgba(150,205,234,'+(.197+.638*t*t)+')');
      box(183,222+i,73,1,'rgba(255,175,74,'+(.054+.673*(1-t)**2)+')');
    }
  }
}

// Cell 9 on the fourth regional sheet. All patterns are drawn at load time.
function paintLanes(g,lamps) {
  const b=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const spot=(x,y,r,c)=>{g.beginPath();g.fillStyle=c;g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const line=(x,y,u,v,w,c)=>{
    g.beginPath();g.strokeStyle=c;g.lineWidth=w;g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  const timber='#55362a',shade='#352d27',paper='#d9cda9',jade='#2d685d';
  if(lamps){
    for(const [x,y,w,h] of [[9,68,11,31],[24,68,11,31],[170,187,19,42],[194,187,18,42],
        [156,64,12,19],[170,64,10,19],[183,64,10,19]])b(x,y,w,h,'#80502a');
    return;
  }
  let s=391;
  const random=()=>{s=s*16807%2147483647;return s/2147483647;};
  // Repointed red brick above a darker masonry foot.
  b(2,2,99,54,'#ede7d7');
  for(let j=0;j<9;j++){
    const w=j<5?12:16;
    for(let i=3-(j%2)*w/2;i<99;i+=w){
      b(Math.max(i,3),3+j*5.8,Math.min(99,i+w-1)-Math.max(i,3),4.65,
        (j<5?['#954e3c','#8a4536','#b06852','#ac5944']:['#67635a','#534e44','#7a776e','#6d675d'])[Math.floor(random()*4)]);
    }
  }
  // Split stone shingles. Uneven edges, laps and occasional patch pieces.
  b(102,2,77,54,'#34373a');
  for(let j=0;j<9;j++){
    let x=103;
    while(x<176){
      const w=Math.min(178-x,7+random()*9),y=3+j*5.8;
      b(x,y,w-.75,4.5+random(),['#6f6e68','#62615d','#74746c','#7b7a74'][Math.floor(random()*4)]);
      line(x,y,x+w-.73,y,.65,'#9b998c');
      x+=w;
    }
  }
  b(180,2,74,54,'#264329');
  for(let i=0;i<164;i++){
    const x=184+65*random(),y=6+44*random();
    const a=['#496333','#678744','#798d49','#587d38','#315e36'][i%5];
    spot(x,y,1+3*random(),a);
    if(i%4===1)line(x-2,y+1,x+1,y-2,1,'#a2ad60');
  }
  // Casement, studded timber gates, temple doors, modern glazing and gable fretwork.
  b(2,57,41,64,shade);b(6,61,33,48,timber);
  for(const x of [9,24]){
    b(x,65,11,37,paper);b(x+1,66,9,35,'#938b72');
    b(x+1,67,9,13,'#b7b8a9');
    for(let j=0;j<3;j++)b(x,73+9*j,11,1.5,timber);
    b(x+4.9,65,1.2,37,timber);
  }
  b(4,111,37,5,'#cebda7');
  for(let i=0;i<2;i++){
    const x=44+i*26;
    b(x,57,26,64,shade);b(x+1.5,59,23,60,i?'#843f2b':'#904734');
    for(let j=0;j<4;j++)b(x+3+j*5,61,1,57,'#6e3427');
    for(let j=0;j<2;j++)b(x+1,66+j*43,24,3.5,'#603324');
    for(let j=0;j<3;j++)for(let k=0;k<2;k++)spot(x+5+j*8,67.5+k*43,1.15,'#c49d64');
    const knob=x+(i?6:20);
    spot(knob,88,2.8,'#413527');spot(knob+.2,88.5,1.35,'#d2ad73');
    spot(knob,92,3,'#ba8c55');spot(knob,92,1.54,shade);
  }
  b(97,57,54,64,'#653528');
  for(let i=0;i<2;i++){
    const x=99+i*26;
    b(x,58,24,62,jade);b(x+2,60,20,40,'#dec59a');
    for(let j=0;j<5;j++)b(x+3.5+j*4,60,1.55,40,'#244d42');
    for(let j=0;j<8;j++)b(x+2,63+j*4.8,20,1.4,'#276458');
    for(const a of [64,89])b(x+2,a,20,2.5,jade);
    b(x+2,103,20,14,'#944132');b(x+4,105,16,10,'#b96043');
    spot(x+12,110,3,'#dbaf61');spot(x+12,110,1.7,'#32584d');
  }
  b(152,57,46,64,'#8b8278');b(154,59,42,60,'#ede7d2');
  for(const x of [156,169,182]){
    b(x,62,11,54,'#263b40');b(x+.75,63,9.5,35,'#485b5b');
    b(x+.75,63,9.5,10,'#778581');b(x,76,11,2,'#e1dfcd');
    line(x+1,98,x+8,80,1.2,'#5d7372');
  }
  b(199,57,55,64,'#e5decb');
  for(let j=0;j<15;j++)for(let i=0;i<12;i++)spot(201+i*4.45+(j%2)*2,60+j*4.12,1.16,'#8d8882');
  for(const red of [0,1]){
    const x=red?127:2;
    b(x,122,124+red*3,23,red?'#713527':'#353739');b(x,141,124+red*3,2,'#d4c8a4');
    for(let j=0;j<10;j++){
      const u=x+6.2+j*12.4;
      spot(u,132,6,red?'#935344':'#565653');
      spot(u,131,4.25,red?'#492b22':'#28292a');
      spot(u,131,2.3,red?'#cb9c75':'#8b877c');
      b(u-5,123,10,1.5,red?'#d4bd98':'#a2a194');
    }
  }
  b(2,146,124,33,'#1f524b');
  for(const y of [147,175]){
    b(2,y,124,2.5,'#df9b53');b(2,y+1,124,1,'#904331');
  }
  for(let i=0;i<5;i++){
    const x=14.5+i*24.6;
    for(let j=0;j<8;j++){
      const u=Math.cos(Math.PI*j/4),v=Math.sin(Math.PI*j/4);
      spot(x+8*u,162+8*v,4,'#397a6a');spot(x+7*u,162+7*v,2.55,'#73b38b');
    }
    spot(x,162,6.1,'#b34d36');spot(x,162,3.4,'#efc778');spot(x,162,1.7,jade);
  }
  b(127,146,127,33,'#342925');
  for(let i=0;i<12;i++){b(129+i*10.3,147,6,31,'#85513b');b(129+i*10.3,147,2,31,'#ad7853');}
  // Small glazed tiles, weathered granite, paper doors and green clerestory.
  b(2,180,77,74,'#4f2823');
  for(let i=0;i<9;i++){
    const x=3.5+i*8.2;
    b(x,180,6.75,73,'#733131');b(x+1.6,180,2.2,73,'#914945');
    for(let j=0;j<6;j++){b(x,181+j*12,6.75,1,'#592b24');b(x+1,182+j*12,5,.75,'#a76555');}
  }
  b(80,180,82,74,'#999183');
  for(let i=0;i<580;i++){
    const x=83+75*random(),y=183+67*random();
    spot(x,y,i<86?1.4+random()*1.6:.4+random()*.65,['#877f72','#a69f8f','#ada694','#7e786c'][i%4]);
  }
  b(80,180,82,26,'#35291f');b(82,182,78,22,'#705236');b(83,183,76,20,'#30251e');
  g.fillStyle='#d8b874';g.font='bold 17px "Noto Serif CJK KR",serif';
  g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<3;i++)g.fillText('寺通靈'[i],99+i*22,193);
  b(163,180,56,74,timber);b(166,183,50,68,'#75513c');
  for(const x of [169,193]){
    b(x,186,20,44,paper);
    b(x+1,235,18,12,'#62412c');
    for(let j=0;j<4;j++)b(x+3+j*4.36,186,1.14,44,'#704632');
    for(let j=0;j<7;j++)b(x,190+j*6,20,1.06,'#85593b');
    for(const y of [191,222])b(x,y,20,1.7,'#603d2e');
  }
  b(220,180,34,74,'#33493d');
  for(let i=0;i<4;i++)for(let j=0;j<8;j++){
    const x=222+i*7.6,y=182+j*8.7;
    b(x,y,6,7.2,(i+j)%3?'#99b79e':'#d7dbc6');
    if((i+2*j)%4===0)b(x+1,y+2,3,3,'#648572');
  }
}

// The Kumgang trails use their own granite, worn incisions and waymarks.
function paintTrails(g,lamps) {
  if(lamps)return;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(a,b,x,y,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke();
  };
  let state=83947;
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const clamp=(v,x,y)=>Math.min(y,Math.max(x,v));
  const grain=(x,y,w,h,n,s,colors)=>{
    for(let j=0;j<n;j++){
      rect(x+w*rand(),y+h*rand(),(.21+rand())*s,(.21+rand())*s,colors[j%colors.length]);
    }
  };
  rect(0,0,256,256,'#ede9e0');
  // Broad granite planes, interrupted by darker seams and iron staining.
  for(let i=0;i<232;i++){
    const x=5+rand()*141,y=18+rand()*121,h=3+rand()*56;
    const pal=['#e3e0da','#f6f3eb','#f9f8f3','#d5d5d0','#ded9d2','#e4d7c5'];
    line(x,Math.max(1,y-.58*h),x+rand()*4-2,Math.min(152,y+h),.55+5*rand(),pal[i%pal.length]);
  }
  for(let k=0;k<36;k++){
    let x=rand()*145+4,y=4+rand()*125;
    const vertical=k%5<3,n=4+Math.floor(rand()*11);
    const dx=vertical?rand()*3-1.5:4.41,dy=vertical?5:rand()*3-1.5;
    for(let j=0;j<n;j++){
      const nx=clamp(x+dx+rand()*5-2.5,3,149),ny=clamp(y+dy+rand()*5-3,3,150);
      if((nx===3||nx===149)||(ny===3||ny===150))break;
      line(x+1,y+1,nx+1,ny+1,1.32,'#fffdfa');
      line(x,y,nx,ny,.35+rand()*(k%4===0?2.05:1.04),j%4?'#bcb9b5':'#979896');
      x=nx;y=ny;
    }
  }
  grain(3,3,145,144,1900,1.35,['#d7d5d0','#f9f9f6','#cccac6','#e7ded2','#f3f1ed','#bfbfb8']);
  // Shallow ripples over a light bed and a finer weathered stone for carving.
  rect(1,153,150,36,'#d9e6df');
  for(let i=0;i<82;i++){
    const x=rand()*142+3,y=156+rand()*29;
    line(x,y,Math.min(150,x+rand()*23),y+1.22*rand(),.32+rand(),i%4?'#adcec9':'#fffdf6');
  }
  rect(1,190,150,66,'#f0ede8');
  grain(3,192,145,60,1460,1.23,['#d9d7d2','#fefdf9','#ece8e2','#e7e2de','#ccc8c2']);
  // Small dry-stacked terrace blocks, in irregular staggered courses.
  rect(153,152,103,104,'#787873');
  const fill=['#e4e0d8','#d6d4ce','#b7b7b3','#c6c6c1','#f8f1e2','#ebebe8'];
  for(let j=0;j<11;j++){
    let x=153;
    while(x<253){
      const w=Math.min(255-x,9+rand()*21),y=152+j*9.48;
      rect(x+.73,y+.75,w-1,8.35,fill[Math.floor(rand()*fill.length)]);
      line(x+.87,y+1.2,x+w-1,y+1.5,.64,'#f6f2ec');x+=w;
    }
  }
  grain(154,154,97,98,826,1.47,['#cccac8','#dcdad7','#f0eae3']);
  // Mineral streak beside the cliff inscription. The actual chisel
  // strokes are bevels in the relief mesh and do not depend on fonts.
  rect(153,1,44,150,'#e2dbce');
  grain(154,2,40,146,777,1.82,['#c3c0ba','#e0dfdd','#efeae1','#aeaead']);
  for(let j=0;j<31;j++){
    const x=157+rand()*32,y=4+rand()*117;
    line(x,y,x+rand()*2-1,y+rand()*21,.73,j%3?'#d2c6b2':'#ece9df');
  }
  // A small modern stone marker reports just the two published dimensions.
  rect(78,191,72,63,'#d3cab9');rect(80,193,68,59,'#ece5d7');
  g.textBaseline='middle';g.textAlign='center';
  g.font='bold 17px "Noto Serif CJK KR",Batang,AppleMyungjo,serif';g.fillStyle='#4d4334';g.fillText('묘길상',114,205);
  line(84,217,144,217,1,'#756350');
  g.font='bold 11px sans-serif';g.fillText('높이 15m',114,226);g.fillText('너비 9.4m',114,241);
  // Short distance-free destination blades inspired by the actual posts.
  ['삼선암','만물상','묘길상','보덕암','장안사터','만천교'].forEach((s,i)=>{
    const y=3+25*i;
    rect(198,y-2,58,24,'#b2c75f');
    rect(199,y,56,20,'#9ebc46');
    g.font=i===4?'bold 13px sans-serif':'bold 16px sans-serif';
    g.fillStyle='#183843';g.fillText(s,226,10+y);
  });
}

// The spring sign, seven lodges on the visitor map, folded curtains,
// painted metal, boarding steps and the sheltered bathing pool.
function paintWestCivic(g,lamps) {
  const fill=(x,y,w,h,c)=>{ g.fillStyle=c;g.fillRect(x,y,w,h); };
  const line=(x,y,s,t,c,w=1)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(s,t);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const mark=(x,y,w,h,c)=>{
    g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const label=(str,x,y,h,w,c)=>{
    g.fillStyle=c;g.font='bold '+h+'px "Noto Serif CJK KR",serif';
    g.textAlign='center';g.textBaseline='middle';g.fillText(str,x,y,w);
  };
  if(lamps) {
    fill(165,7,83,45,'#683d20');
    for(let i=168;i<247;i+=6) fill(i,8,2,42,'#472b1b');
    fill(164,17,87,2,'#090a0a');fill(205,5,2,48,'#08090b');
    fill(202,179,15,64,'#966938');fill(221,179,20,64,'#644932');
    return;
  }
  let seed=613;
  const noise=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  // Burgundy polished slabs catch the canopy at the top of the sign.
  fill(2,2,156,54,'#996655');
  for(let j=0;j<8;j++){
    fill(2,3+2*j,156,2,'rgba(38,33,36,'+(.3-j*.032)+')');
    fill(3+19*j,2,.7,54,'#40282150');
  }
  for(let j=0;j<3;j++)fill(2,3+17*j,156,.7,'#432c2548');
  for(let j=0;j<5;j++){
    const x=30+24*j;
    label('룡강온탕원'[j],x+.7,36,20,23,'#563621');
    label('룡강온탕원'[j],x,35,20,23,'#f6cf80');
  }
  for(let i=-1;i<=1;i++){
    const x=78+i*4;
    g.beginPath();g.moveTo(x+1,17);
    g.bezierCurveTo(x+5,13,x-4,12,x+1,7+Math.abs(i)*2);
    g.strokeStyle='#fcd788';g.lineWidth=1.7;g.stroke();
  }
  for(let i=0;i<2;i++){
    g.beginPath();g.ellipse(79,17,9-i*2,4-i*2,-.1,0,Math.PI);
    g.lineWidth=1.2;g.strokeStyle='#eac076';g.stroke();
  }
  fill(161,2,93,54,'#382f2c');
  for(let i=0;i<28;i++){
    const x=165+3*i;
    fill(x,7,3,45,i%2?'#8a694d':'#534335');
    fill(x,8,1,44,i%2?'#b69267':'#896a52');
  }
  fill(165,6,83,5,'#331d1760');fill(205,4,2,50,'#36281e');
  fill(164,17,86,2,'#211a17');fill(164,19,86,1,'#ae9576');
  // Guide at the hot spring. South faces the top of the real board.
  fill(2,58,101,109,'#a6caa6');fill(5,60,94,104,'#c0e2c6');
  label('종합안내도',52,68,10,81,'#963134');
  const road='#656e80';
  line(23,148,78,148,road,2);line(47,130,47,155,road,2);
  fill(36,108,24,16,'#477449');
  mark(82,127,10,10,'#36587a');mark(76,132,10,5,'#36587a');
  g.beginPath();g.ellipse(49,95,26,10,0,0,Math.PI*2);
  g.strokeStyle=road;g.lineWidth=2;g.stroke();
  for(const x of [36,60])line(x,104,x,126,road,1.8);
  const lodges=[[16,96],[37,79],[54,79],[40,97],[69,85],[83,99],[56,96]];
  lodges.forEach(([x,y],i)=>{
    mark(x,y,7,5,'#eff2e8');fill(x-4,y-2,8,1.6,'#a55344');
    label(String(4+i),x,y+1,6,6,'#464855');
  });
  mark(48,130,16,5,'#a34a3c');fill(16,137,19,6,'#be8b52');
  fill(63,140,19,6,'#be8b52');fill(37,154,22,5,'#a18e75');
  // Coach glazing and fluted aluminium vents.
  fill(105,58,74,49,'#212f38');fill(109,62,66,40,'#536271');
  fill(109,62,66,14,'#627887');fill(109,86,66,16,'#364652');
  for(const x of [109,165])for(let i=0;i<5;i++){
    fill(x+2*i,63,2,38,i%2?'#aea58c':'#756758');
  }
  fill(108,72,69,2,'#232a2c');fill(138,62,1,11,'#111a20');
  fill(183,58,70,50,'#a5afb3');fill(187,62,62,42,'#35454d');
  for(let i=0;i<10;i++)fill(188,63+4*i,60,2,'#ccd4d2');
  fill(216,61,3,44,'#939e9a');
  fill(105,110,149,58,'#dce0de');
  for(let i=0;i<37;i++){
    fill(106+i*4,110,1,58,'#929393');fill(107+i*4,110,1,58,'#ffffff');
  }
  // Small repeatable sand ripples and light on water.
  fill(2,170,86,84,'#eddbb9');fill(90,170,96,84,'#589d9b');
  for(let i=0;i<450;i++){
    const x=5+75*noise(),y=171+80*noise();
    fill(x,y,1+3.5*noise(),.8,i%3===0?'#ad8f6b57':'#fff7d773');
  }
  for(let i=0;i<165;i++){
    const x=91+83*noise(),y=172+78*noise(),v=i%4===0?'#d8f6df96':'#345d664d';
    line(x,y,x+1+10*noise(),y+noise()*1.7,v,.5+noise());
  }
  fill(189,170,65,84,'#f2eee2');fill(193,174,57,74,'#68625a');fill(196,176,51,70,'#4d636d');
  fill(196,177,51,13,'#21303977');
  for(const x of [196,235])for(let j=0;j<6;j++)fill(x+j*2,177,2,68,j%2?'#b4a289':'#dac8a9');
  fill(219,174,3,74,'#cbc1aa');fill(194,190,54,3,'#d9cdb8');
  fill(190,247,64,4,'#979f9e');
}

// Hand-drawn masonry, signs and window glass for the three churches.
// The two signs sit on the entrance arch and on the triangular pediment.
function paintSanctuaries(g,lamps) {
  if(lamps)return;
  let seed=23137;
  const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const rgb=(r,g,b)=>'#'+[r,g,b].map(c=>Math.round(Math.max(0,Math.min(255,c))).toString(16).padStart(2,'0')).join('');
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const grain=(x,y,w,h,n,dark,light)=>{
    for(let i=0;i<n;i++)box(x+rnd()*w,y+rnd()*h,.38+rnd()*1.36,.47+rnd()*.86,rnd()<.57?dark:light);
  };
  // Small coursed red bricks at Changchung.
  box(0,0,128,79,'#926d62');
  for(let j=0;j<12;j++)for(let i=0;i<9;i++){
    const x=4+15*i-(j%2)*7.5,y=4+6*j,k=rnd()*21;
    const a=Math.max(x,1),w=Math.min(x+14.38,126)-a;
    if(w<=0)continue;
    box(a,y,w,5.5,rgb(100+k*1.4,52+k,46+k*.76));
    box(a,y,w,.82,'#f6d5ae28');
    box(a,y+4.97,w,.64,'#230d0a62');
  }
  grain(1,1,124,75,502,'#34232138','#f0d1b939');
  // Protruding, rough-cut ashlar blocks at Pongsu. Broken highlights
  // and shadows on their upper and lower edges keep the joints legible.
  box(128,0,128,79,'#8c8277');
  for(let j=0;j<6;j++){
    let a=129;
    for(let i=0;a<255;i++){
      const b=Math.min(255,a+(i===0&&j%2?11:19)+11*rnd()),y=4+j*12,k=rnd()*24;
      box(a,y,b-a-.17,11.25,rgb(203+k,195+k,180+k));
      box(a,y,b-a,.94,'#fff9ee');
      box(a,y,.83,10.8,'#fff7ee8b');
      box(a,y+10.4,b-a,1.23,'#6a5b524f');
      for(let h=0;h<19;h++){
        const x=a+(b-a-.74)*rnd();
        const edge=h%2;
        box(x,y+(edge?8.13:1.1)+rnd()*1.14,Math.min(.789+3*rnd(),b-x),
          .27+1.41*rnd(),edge?'#4f443339':'#fffaf579');
      }
      a=b;
    }
  }
  grain(129,1,124,75,696,'#332d282a','#fffaf08b');
  // Each path uses hexadecimal pairs for positions on a 16 by 16 grid.
  const glyph=(x,y,paths,c,w=1.28)=>{
    for(const path of paths.split(' ')){
      const a=Array.from(path,k=>parseInt(k,16));
      for(let i=2;i<a.length;i+=2)line(x+a[i-2],y+a[i-1],x+a[i],y+a[i+1],w,c);
    }
  };
  const o=' 4b69799abbcd9f6f4d4b';
  const jang='1181 51532407 5397 b0b9 b4f4'+o;
  const chung='41a1 13d3 73743616 7495d6 08e8 787a 4d5b7a9bad9f5f4d';
  const song='513518 5398 c0c9 84c4'+o;
  const dang='1181 111787 b0b9 b4f4'+o;
  const pong='3126b6b1 33b3 7779 09e9 4d5b7a9bad9f5f4d';
  const su='71644316 7496d7 09e9 797f';
  const kyo='21c1ca 575d 979d 1ded';
  const hoe='3171 0383 25658588692825 494c 0d9c c0cf';
  box(0,79,114,25,'#9a9186');box(114,79,142,25,'#e7e5df');
  [jang,chung,song,dang].forEach((a,i)=>{
    glyph(17+22*i,84,a,'#e0ccac',1.68);glyph(16.5+22*i,83,a,'#301e1b',1.63);
  });
  [pong,su,kyo,hoe].forEach((a,i)=>{
    glyph(138+26*i,84,a,'#67512c',2.24);glyph(137+26*i,83,a,'#efc658',1.77);
  });
  // Cool grey glass with muted sky and reflected tree line.
  box(0,104,65,152,'#5b6970');
  for(let j=0;j<144;j++){
    const k=34*Math.cos(j*.021)+3*rnd();
    box(3,108+j,60,1,rgb(97+k,106+k,111+k));
  }
  for(let i=0;i<72;i++){
    const x=4+56*rnd(),h=14+50*rnd();
    line(x,249,x+1,250-h,.73+2.29*rnd(),'#1c272b2e');
  }
  for(let i=0;i<5;i++)line(4+6*i,226,28+8*i,116,3.14,'#e3eef207');
  // Onion domes. A smooth painted reflection varies around the drum
  // and rises into the gold leaf above the darker equator.
  box(65,104,84,152,'#cda045');
  for(let i=0;i<39;i++)for(let j=0;j<72;j++){
    const a=(i-19)*Math.PI*2/39,h=j/72;
    const shimmer=Math.exp(-17*(a+.645)**2-38*(h-.448)**2);
    const v=52+27*Math.cos(a-.179)+49*Math.cos(h*4.417-1.26)
      +28*Math.cos(a*3+.51)*Math.sin(h*3.18)+18*Math.cos(8*h+2.4)+6*rnd();
    box(68+i*2,108+j*2,2,2,rgb(126+v+128*shimmer,75+v*.973+134*shimmer,26+v*.544+146*shimmer));
  }
  // Folded roof sheets, polished door panels and pale paving stone.
  box(149,104,107,63,'#b6ceda');
  for(let i=0;i<8;i++){
    const x=152+12.5*i,k=9*rnd();
    box(x,108,12.5,56,rgb(163+k,187+k,204+k));
    box(x,108,1.51,56,'#748faa');box(x+1.6,108,.93,56,'#e7f4fe');
  }
  box(149,167,50,89,'#723d29');
  for(let i=0;i<123;i++){
    const x=151+44*rnd(),y=169+32*rnd();
    line(x,y,x+Math.sin(i)*.67,y+18+34*rnd(),.47+rnd(),i%2?'#230d092f':'#ffa45b29');
  }
  box(199,167,57,89,'#dbd8d0');
  grain(200,168,52,85,749,'#4c484335','#fffff6a6');
}

// A carved arch, granite joints, door leaves, wreath, flower bed and metalwork.
// The empty outer pixels keep the cell edges separate in distant views.
function paintKumsusan(g,lamps) {
  const block=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c,w=r,angle=0)=>{
    g.beginPath();g.ellipse(x,y,w,r,angle,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const line=(pts,c,w=1)=>{
    g.beginPath();
    for(const [x,y] of pts)g.lineTo(x,y);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  function star(x,y,r,c) {
    g.beginPath();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,h=r*(i%2?.43:1);
      g.lineTo(x+Math.sin(a)*h,y-Math.cos(a)*h);
    }
    g.fillStyle=c;g.fill();
  }
  if(lamps){
    block(74,4,54,95,'#110a05');
    for(let i=0;i<4;i++)for(let k=0;k<3;k++)
      block(78+i*12,12+14*k,9,11,'#624f2b');
    dot(189,48,44,'#644318');
    return;
  }
  block(0,0,256,256,'#c5c2ba');
  block(3,3,67,161,'#838485');
  block(5,6,63,155,'#cdcac3');
  block(8,8,57,151,'#a8a7a6');
  block(9,10,56,148,'#e2e0d9');
  for(let i=0;i<2;i++) {
    g.beginPath();
    g.arc(37,52,23+i*3,Math.PI,2*Math.PI);
    g.strokeStyle=i?'#b1afab':'#f8f7f2';g.lineWidth=3;g.stroke();
  }
  for(let i=0;i<=12;i++) {
    const a=Math.PI*(i/12+1);
    line([22,27].map(r=>[37+r*Math.cos(a),52+r*Math.sin(a)]),'#91918d',1.1);
  }
  for(let k=0;k<2;k++)for(let i=0;i<21;i++) {
    const a=Math.PI*i/20;
    dot(37+18*Math.cos(a),51+k-18*Math.sin(a),1.4,k?'#aaa7a0':'#fff8e9',3.5,-a);
  }
  dot(37,43,6,'#b6b3ac');dot(37,42,4,'#eeeae0');
  for(let j=0;j<6;j++)block(10,54+j*17,54,1,'#bab9b3');
  for(const x of [12,60])block(x,52,1.2,103,'#bbbcb6');
  block(74,3,54,98,'#4c3824');
  for(let i=0;i<4;i++) {
    const x=77+12*i;
    block(x,7,11,90,'#815534');block(x,7,1.4,90,'#bc9960');
    for(let j=0;j<3;j++)block(x+2,11+14*j,8,12,'#363331');
    block(x+1,57,9,33,'#664227');block(x+3,59,6,30,'#986548');
    dot(x+5.8,53,1.55,'#e3c888');
  }
  // Low relief in gilded bronze. Grooves and leaves pick up grazing light.
  dot(189,48,44,'#876032');
  dot(189,47,42,'#d2a04e');
  dot(189,47,35,'#ac7632');
  for(const d of [-1,1])for(let i=0;i<28;i++){
    const a=.31+i*.094;
    const x=189+d*Math.sin(a)*33,y=49+Math.cos(a)*33;
    dot(x,y+2,2.8,'#8b581a',7,d*(a-2.5));
    dot(x,y,2.3,'#eac478',6.2,d*(a-2.5));
    dot(x,y-.6,.8,'#ffdf96',5,d*(a-2.5));
  }
  star(189,26,10,'#ffe2a1');
  for(let i=-4;i<=4;i++)line([[189+i*5,58],[189+i*3.7,46],[189,35]],'#dcb267',1.9);
  for(let i=0;i<4;i++)block(168+i*3,54+i*4,42-i*6,2.2,'#efc877');
  // A narrow scroll below the frames.
  block(73,104,179,59,'#d6d4cf');
  for(const d of [-1,1])for(let i=0;i<5;i++){
    const x=162+d*(8+16*i),y=139-i*3.2;
    for(let j=0;j<11;j++){
      const a=j*Math.PI*2/11;
      dot(x+Math.sin(a)*6,y+Math.cos(a)*7+2,5,'#8f8e8a',2,-a);
      dot(x+Math.sin(a)*6,y+Math.cos(a)*7,4.7,'#f7f4ee',2.2,-a);
    }
    dot(x,y,4,'#b6b3ad');dot(x-1,y-1,2,'#eeeae5');
    dot(x+d*5,y-15,3,'#aeaaa0',9,d*.72);
  }
  // Stone paving is constant in both distance levels.
  block(3,168,127,84,'#d2cfc7');
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){
    const v=(i*13+j*4+i*j*5)%9;
    block(3+21.2*i,168+14*j,20.6,13.5,'rgb('+(221+v)+','+(217+v)+','+(211+v)+')');
  }
  // Flag and alternating rows of flowers.
  block(134,168,119,51,'#28508f');block(134,175,119,37,'#f2f0e6');
  block(134,177,119,33,'#b92635');dot(172,193,14,'#f2f0e6');star(172,193,13.6,'#bd2b39');
  block(134,222,119,31,'#51723d');
  for(let i=0;i<120;i++){
    const x=136+(i*117.5)%115;
    dot(x,225+(i*6.73)%24,2.3,['#ed6685','#f4dd78','#e2e3db','#c52847'][i%4]);
  }
}
