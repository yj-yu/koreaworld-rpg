// Monastic grounds, lakeside walks and civic buildings share one atlas.
export function paintHeritage(g,cell,lamps) {
  const draw=cell===7?paintCapital:cell===8?paintEastern:cell===9?paintForest:
    cell===11?paintKoguryo2:cell===12?paintHyang2:cell===13?paintSongdo:null;
  if(!draw)return false;
  draw(g,lamps);
  return true;
}

// One 256-square atlas cell. The display windows, reliefs and lettering
// are original artwork for these buildings, independent of the photos.
function paintCapital(g,lamps){
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function disk(x,y,w,h,c,a=0){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill();
  }
  function path(c,w,x,y,...p){
    g.beginPath();g.moveTo(x,y);
    for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  }
  function text(s,x,y,w,h,c,serif=false){
    g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+h+'px "Noto '+(serif?'Serif':'Sans')+' CJK KR","Malgun Gothic",sans-serif';
    for(let i=0;i<s.length;i++)g.fillText(s[i],x+w*(i+.5)/s.length,y,w/s.length*.933);
  }
  const white='#fbf7e8',grey='#818888',rim='#f9dfab',red='#ad2e26',black='#101520';
  if(!lamps){
    rect(0,0,256,256,'#fff');
    // Deep raised red type and a thin return in the ceramic facing.
    rect(0,0,170,34,'#e6e2d6');
    for(let i=0;i<18;i++)rect(i*10,0,.37,34,'#bdbbb3');
    for(let i=0;i<4;i++)rect(0,i*10,170,.43,'#c9c6bb');
    text('평양제1백화점',6.5,18.5,160,24,'#764242',true);
    rect(171,0,85,34,'#ac342c');
    rect(174,3,79,28,'#bf4032');
    path('#f0c893',1.1,175,4,252,4,252,29,175,29,175,4);
    rect(0,35,134,32,'#425159');
    // Long metal fretwork below the canopy over the display cases.
    rect(0,35,134,21,'#62706f');
    rect(0,57,134,10,'#e6ddd2');
    for(let i=0;i<15;i++){
      const x=i*9.1;
      path('#9f927d',.97,x,57,x+4,62,x+8,57,x+4,58,x+4,64,x,66);
      path('#b2a38c',1,x,63,x+4,65,x+8,63);
    }
    rect(135,35,50,32,'#d29a80');
    {
      const x=160;
      for(let k=0;k<14;k++){
        const a=k*Math.PI/7,u=x+11.6*Math.cos(a),v=51.4+7.1*Math.sin(a);
        disk(u,v,8.611,3.012,'#774b47',a);
        disk(u-.63,v-.81,7.842,2.734,'#f6dec2',a);
        disk(u-1.61,v-1.48,5.156,.863,'#fff9e7',a);
      }
      disk(x,51,5.873,4.67,'#975b43');
      disk(x-.61,50,4.46,3.39,white);
    }
  }
  text('평양제1백화점',5,16.9,160,24,lamps?'#9a3c24':'#b3342b',true);
  text('일심단결',174.5,16,78.9,21,lamps?'#745641':'#fff5d7',true);
  rect(185,35,24,32,lamps?'#9d2916':'#ae3029');
  rect(210,35,24,32,lamps?'#c67329':'#ebae3e');
  rect(236,35,20,32,lamps?'#ffe8b3':'#fffbe6');

  // Two period shop windows. Peonies, a bolt of cloth and a cut-paper
  // dress in the first. Boxes and enamel kitchenware in the second.
  for(let k=0;k<2;k++){
    const x=67*k;
    rect(x,68,66,57,lamps?'#493d31':k?'#b3aca3':'#b3c5b6');
    rect(x+1,70,64,51,lamps?'#786046':k?'#e9d6b3':'#ebe5c8');
    rect(x+1,70,64,4,lamps?'#c3a873':'#f7edc5');
    rect(x,117,66,6,lamps?'#2e2721':'#54705b');
    if(k){
      for(let j=0;j<3;j++){
        const y=87+j*13;
        for(let i=0;i<6;i++){
          const u=x+5+9.6*i;
          const c=lamps?'#524033':['#54857f','#ba6a4d','#b48b4b','#5d7091'][(i+2*j)%4];
          if(i<4){
            rect(u,y-9,8.44,9,c);
            rect(u+1.4,y-6,5.4,2.34,lamps?'#766545':white);
            rect(u,y-9,8.44,1.33,lamps?'#31261b':'#96574c');
          }else{
            disk(u+5,y-5,5.1,4.15,c);rect(u+2,y-7,6,7,c);
            rect(u+1,y-8.5,8,1.72,lamps?'#8f764c':'#386363');
            rect(u+3.8,y-10,2.17,2,c);
          }
        }
        rect(x+3,y,60,1.83,lamps?'#392d1e':'#6a5e50');
      }
    }else{
      for(let i=0;i<4;i++){
        const u=12+i*6.16,y=90+6*Math.sin(i*2.336);
        path(lamps?'#403523':'#456548',1.36,u-5,117,u-2,102,u,y);
        disk(u-5,105,5.35,2.22,lamps?'#463821':'#4c8b62',-.67);
        for(let n=0;n<5;n++){
          const a=n*Math.PI*.4;
          disk(u+3.721*Math.sin(a),y+3.172*Math.cos(a),3.102,2.73,
            lamps?'#733828':i%2?'#bd4a48':'#9b2735',a);
        }
        disk(u,y,2.41,2.25,lamps?'#8f6644':'#f4b55d');
      }
      const dress=lamps?'#254348':'#31655f';
      disk(47,82,3.74,4.142,lamps?'#503829':'#856149');
      path(dress,0,44,86,50,86,56,92,52,93,52,96,56,106,39,106,43,96,43,93,38,92);
      rect(43,96,9,2.114,lamps?'#a35f33':'#d57b4c');
      for(const dx of [42,49])rect(dx,106,3.117,10,lamps?'#6b4c36':'#b28161');
    }
    if(!lamps)path('#ecfaff45',0,x+17,69,x+25,69,x+7,119,x+2,119);
  }
  // The circular bathhouse has repeated medallions and a narrow dark grille.
  if(!lamps){
    rect(135,68,57,57,'#d6c7aa');
    for(const [r,c] of [[24,'#8b7553'],[22,'#f0e0c0'],[19,'#b3a27f'],[17,'#ede2c8']]){
      disk(163,96,r,r,c);
    }
    for(let k=0;k<12;k++){
      const a=Math.PI*k/6;
      disk(163+Math.cos(a)*10,96+Math.sin(a)*10,5.6,2.27,'#cbb997',a);
    }
    disk(163,96,6.352,6.352,'#fcf3cf');
    rect(193,68,63,57,'#514941');
    for(let i=0;i<8;i++)rect(193+7.85*i,68,3.042,57,'#c3b79f');
    for(let i=0;i<8;i++)rect(193,68+7.91*i,63,1.823,'#978366');
  }
  // Open-book plaque under the three-dimensional flame.
  rect(0,126,121,50,lamps?'#24121a':'#1e334b');
  for(const [v,t,c] of [[131,39,lamps?'#59402d':white],[134,33,lamps?'#4f0f13':'#962d35']])rect(0,v,121,t,c);
  text('항상',3,150,52,25,lamps?'#ebb87d':white);
  text('준비!',61,150,58,25,lamps?'#ebb87d':white);
  if(!lamps){
    rect(122,126,134,51,'#7b8d89');
    for(let i=0;i<6;i++)rect(123+i*22.36,126,2.07,51,'#c0bcac');
    for(let j=0;j<8;j++)rect(122,128+j*6.31,134,.807,'#495957');
    rect(0,177,256,79,'#37434b');
  }
  // The pooled night light is confined to a few rooms and the display cases.
  for(let i=0;i<5;i++){
    const x=i*51;
    const curtain=i<3;
    if(!lamps){
      rect(x+1,179,49,76,curtain?'#b2ada0':'#dcd9c9');
      rect(x+3,181,45,70,curtain?'#475460':'#748381');
      rect(x+3,181,45,7,'#303b43');
      if(curtain){
        for(let k=0;k<9;k++){
          const a=x+4+k*4.77;
          if(k===5||i===0&&k>1&&k<7)continue;
          rect(a,188,4.13,61,k%2?'#707777':'#596267');
        }
      }else for(let k=0;k<6;k++)rect(x+4.5,199+8.56*k,42,.955,'#a4aeae');
      rect(x+3,241,45,2.34,'#536163');
      rect(x+23.8,181,2.31,69,'#c4c0af');
      rect(x+3,193,45,2.348,'#aca990');
      rect(x+1,251,49,3.175,'#f1ead5');
      path('#cfe6ff2c',0,x+12,186,x+22,186,x+9,243,x+3,243);
    }else if(i===2||i===4){
      rect(x+4,188,18,53,i===2?'#c4965d':'#80afbf');
      rect(x+27,188,20,53,i===2?'#9e8358':'#719dac');
      rect(x+3,193,45,2.642,black);
    }
  }
}

// Majon's two elevations, Tongchon's painted joinery and Chilbo's jointed tuff.
function paintEastern(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const circle=(x,y,r,c)=>{
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  };
  const path=(c,w,...points)=>{
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke();}
    else {g.fillStyle=c;g.fill();}
  };
  let seed=438625;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const text=(s,x,y,h,c)=>{
    g.fillStyle=c;g.font='bold '+h+'px "Noto Serif CJK KR",Batang,AppleMyungjo,serif';
    g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);
  };
  rect(0,0,256,256,lamps?'#000':'#e5e2d7');
  // Brushed metal fascia and three curtain positions. Only occupied
  // rooms, the vestibule and the gold letters appear in the lamp map.
  if(!lamps)for(let i=0;i<9;i++)rect(i*15,0,1,48,'#bebcb5');
  Array.from('마전호텔').forEach((c,i)=>{
    if(!lamps)text(c,22+31*i,26,26,'#72472a');
    text(c,22+31*i,24,26,lamps?'#b67535':'#c29954');
  });
  for(let i=0;i<3;i++){
    const x=54*i;
    if(!lamps){
      rect(x,49,54,58,'#e1f2eb');
      for(let j=0;j<7;j++)rect(x+8*j,52,1,54,'#c5dcd4');
      for(let j=0;j<5;j++)rect(x,55+12*j,54,1,'#c8dcd5');
      rect(x,49,54,5,'#9fbab8');rect(x,102,54,6,'#a3cdca');
      rect(x+9,59,36,34,'#adc2b8');rect(x+8,60,36,32,'#f6f5e7');
      rect(x+7,92,40,2,'#80a2a1');rect(x+6,91,40,2,'#f7f5e8');
    }
    if(lamps&&i!==2)continue;
    for(const d of [0,16]){
      const u=x+11+d;
      rect(u,62,15,27,lamps?'#eeb460':i===1?'#4c6e72':'#43606b');
      rect(u,62,15,5,lamps?'#bb7234':'#263b41');
      path(lamps?'#ffd590':'#5c7c83',0,u,71,u+15,66,u+15,73,u,81);
      if(i!==1)for(let j=0;j<(i?5:3);j++) {
        const a=d?u+13-2*j:u+2*j;
        rect(a,62,2,27,lamps?j%2?'#cc8344':'#f1ad5e':j%2?'#937f71':'#c5b09a');
      }
    }
  }
  rect(165,49,91,59,lamps?'#000':'#736a5c');
  for(let i=0;i<6;i++) {
    const x=166+14.8*i;
    rect(x,51,13,54,lamps?'#edbf76':'#34464c');
    rect(x,51,13,10,lamps?'#ce7d44':'#1c292d');
    rect(x,62,13,1,lamps?'#2f2220':'#ad9b7c');
    path(lamps?'#facd84':'#465c60',0,x,71,x+13,65,x+13,75,x,81);
    if(i===2||i===3)rect(x+(i===2?10:2),78,1.7,13,lamps?'#4c3321':'#d9ae68');
    rect(x,100,13,5,lamps?'#332b20':'#887061');
  }
  if(lamps)return;
  const ivory='#ffedba',red='#a24532',pine='#24504a',jade='#589375',indigo='#26536b';
  rect(138,0,118,48,'#503626');rect(142,3,111,42,'#cf9f55');
  rect(144,5,107,38,'#233b34');rect(147,8,101,32,'#1a302b');
  text('시중대',198,26,28,'#412215');text('시중대',198,24,28,ivory);
  const bloom=(x,y,r,n)=>{
    circle(x,y,r,indigo);
    for(let i=0;i<n;i++) {
      const a=i*2*Math.PI/n,u=x+r*.65*Math.cos(a),v=y+r*.65*Math.sin(a);
      circle(u,v,r*.33,ivory);circle(u,v,r*.25,i%2?red:jade);
    }
    circle(x,y,r*.56,pine);circle(x,y,r*.4,'#c75b37');circle(x,y,r*.21,'#f7cc6d');
  };
  rect(0,110,128,26,pine);
  for(const j of [0,1]) {
    const k=j?1:-1,y=j?133:111;
    rect(0,y,128,1.6,'#c08246');
    for(let i=0;i<4;i++){
      const x=16+32*i;
      path(jade,0,x-14,122,x,y-k*2,x+14,122,x,122+k*4);
      path(ivory,1.2,x-15,122,x-10,122-k*5,x-5,122-k*4,x,122);
    }
  }
  for(let i=0;i<3;i++)bloom(32+i*32,122.6,10.4,6);
  rect(130,110,126,25,'#433733');
  for(let i=0;i<7;i++){
    const x=139+i*18;
    circle(x,123,8.6,'#c39c6a');circle(x,123,7.7,i%2?pine:'#803828');
    circle(x,123,5.6,ivory);circle(x,123,3.8,i%2?red:indigo);circle(x,123,1.9,'#ffecc9');
  }
  // The vertical joints cross ochre, grey and rose strata. Short broken
  // lines and streaks of moss continue along crevices on the cap faces.
  rect(0,137,144,119,'#c9baa9');
  for(let i=0;i<11;i++){
    const y=138+i*11,r=rand()*13,d=rand()*6;
    path(['#c0b4a2','#d6cbb3','#ccc0ac','#cdc1ab'][i%4],0,0,y,70,y+d,143,y+4,143,y+12,63,y+r,0,y+8);
    path('rgba(80,60,41,0.21)',1,0,y+6,52,y+d+6,62,y+3,142,y+9);
  }
  for(let i=0;i<22;i++) {
    const x=4+rand()*135,y=138+rand()*38,w=.7+rand()*3;
    path('rgba(83,49,39,0.15)',0,x,y,x+4*w,y+8,x+w,y+61,x-1,y+77);
  }
  for(let i=0;i<430;i++) {
    const x=rand()*140,y=138+rand()*116;
    rect(x,y,.5+rand()*2,.9+rand()*3,i%2?'rgba(94,62,47,0.146)':'rgba(255,248,229,0.4)');
  }
  for(let i=0;i<7;i++){
    let x=9+20*i,y=139+24*rand();
    for(let j=0;j<6;j++){
      const u=x+rand()*9-4.5,v=y+8+rand()*10;
      path('rgba(77,49,35,0.39)',j%3?1.2:1.8,x,y,u,v);
      path('#d9c4ae',1,x-2,y,u-2,v);
      if(j%2)path('#726650',1,u,v,u+6,v-9,u+9,v-11);
      else for(let k=0;k<4;k++)circle(u+4*rand(),v-4*rand(),rand()*2,'rgba(93,102,57,0.55)');
      x=u;y=v;
    }
  }
  rect(145,138,57,53,'#a3948a');
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)
    rect(145+19*i,138+18*j,17.8,16.8,['#dfd3c4','#d5c6b3','#d1c5b9'][(i*2+j)%3]);
  rect(204,138,52,53,red);rect(206,140,48,49,ivory);
  rect(208,142,44,45,pine);bloom(230,164,19,8);
  rect(145,193,111,63,'#555048');
  for(let i=0;i<5;i++)for(let x=145;x<254;){
    const w=Math.min(256-x,13+rand()*19),y=193+i*12.7;
    rect(x,y,w-1,11.4,['#978e81','#b4a896','#b9af9e','#a5998b'][Math.floor(rand()*4)]);
    rect(x,y,w-1,1.5,'#cabba6');
    for(let k=0;k<10;k++)rect(x+rand()*(w-2),y+rand()*10,1.9,1.4,'rgba(53,44,39,0.2)');
    x+=w;
  }
}

// Split larch, end grain, slate-grey footpaths, water and birch bark.
function paintForest(g,lamps){
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill(0,0,256,256,'#10100f');
  if(lamps){
    fill(0,0,256,256,'#000000');
    fill(190,72,24,21,'#747474');
    return;
  }
  let seed=5413;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const dot=(x,y,r,c)=>{g.beginPath();g.fillStyle=c;g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const stroke=(x,y,u,v,w,c)=>{
    g.beginPath();g.strokeStyle=c;g.lineWidth=w;g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  // Directional grain and distortions around knots.
  fill(1,1,183,40,'#d8c2ac');
  for(let j=0;j<108;j++){
    const x=2+rand()*138,y=3+rand()*34;
    stroke(x,y,Math.min(182,x+11+rand()*72),y+rand()*1.54-.67,rand()*1.6+.35,
      ['#dfc8ae','#bf9879','#e2cbad','#f1e0cd','#b78c6a','#9f7f69'][j%6]);
  }
  for(const [x,y,r] of [[42,14,4],[107,25,3.1],[148,10,3.8]]){
    for(let k=0;k<4;k++)for(const s of [-1,1]){
      const b=y+s*(r+.94*k),a=x-r*(1.1+k*.22),c=x+r*(1.5+k*.57);
      const col=k%2?'#e5c7ac':'#957257';
      stroke(x-20,y+.43*(b-y),a,b,.86,col);
      stroke(a,b,c,b+.75*s,.85,col);
      stroke(c,b+.75*s,x+25,y+(b-y)*.63,.85,col);
    }
    dot(x,y,r,'#b89370');dot(x,y,r*.74,'#72533e');dot(x+1,y+.4,r*.41,'#92745a');
  }
  fill(188,1,66,65,'#94765e');
  for(let i=31;i>0;i--)dot(221+.33*Math.cos(i*.44),33+.39*Math.sin(i*.58),i,
    ['#e1c3a1','#ab876c','#e6ccaa','#d5b187','#e0c5a2'][i%5]);
  for(const [x,y,k] of [[252,36,.34],[201,55,.58],[211,5,.41]]){
    stroke(x,y,221+(x-221)*k,33+(y-33)*k,1.22,'#644a39');
  }
  // The shadows under each course and the vertical checks are independent,
  // so a split can terminate above the edge of the shake.
  fill(1,44,183,54,'#473c36');
  for(let j=0;j<12;j++){
    const x=2+j*15,h=47+rand()*3;
    fill(x,45,14.2,h,['#dad5cb','#adaeab','#e3dfd7','#bebab3','#cdcbc0'][j%5]);
    fill(x,45+h-2.7,14.2,2.68,'#ede3ce');
    for(let t=0;t<22;t++){
      const u=x+rand()*13,y=45+rand()*36;
      stroke(u,y,u+rand()-.5,Math.min(y+rand()*32,45+h),rand()*.87+.28,
        ['#eee7de','#b9afa6','#c8bdb3','#92887e'][t%4]);
    }
    stroke(x+5,45+h,x+4.7,45+h-rand()*13,.87,'#574738');
    if(j%3===0)dot(x+5.4,60+j,1.7,'#655344');
  }
  fill(188,70,28,25,'#fbe3ba');
  fill(219,70,34,25,'#eeeae6');
  for(let j=0;j<79;j++)dot(220+rand()*30,72+rand()*20,.7,j%2?'#f9f8f2':'#cfcdbf');

  // Rounded hexagonal blocks, on a repeating staggered lattice.
  fill(1,101,113,99,'#817d77');
  for(let j=0;j<7;j++)for(let i=0;i<6;i++){
    const x=5+i*20+(j%2)*10,y=108.2+j*14.38;
    dot(x,y,9.8,'#eee8e2');
    dot(x,y+.68,9.39,['#cecfcf','#ccc6c1','#c2bfbb','#dcd7cf','#d3cecb'][Math.floor(rand()*5)]);
    for(let k=0;k<21;k++)dot(x+14*rand()-7,y+14*rand()-7,.72*rand()+.3,k%3?'#e3dfd6':'#a9a7a7');
  }
  fill(116,100,138,55,'#91b2cc');
  for(let i=0;i<328;i++){
    const x=118+rand()*123,y=102+rand()*50;
    stroke(x,y,Math.min(252,x+1+rand()*18),y+1.58*rand()-.91,rand()*1.86+.49,
      ['#a5ccdb','#86a0bc','#f1f5f3','#728eae','#c6ddee','#7595ae'][i%6]);
  }
  fill(116,138,138,17,'rgba(189,214,216,0.74)');
  fill(116,158,75,42,'#d7d3cb');
  for(let i=0;i<289;i++){
    const x=118+rand()*69,y=160+rand()*37;
    stroke(x,y,Math.min(x+5*rand(),190),y-rand()*1.98,rand()*2.17+.28,
      ['#e7e6db','#adaba0','#f5efe8','#b5b4af','#c3bbb0'][i%5]);
  }
  fill(194,157,60,43,'#e1ded1');
  for(let i=0;i<102;i++){
    const x=196+rand()*51,y=159+rand()*38;
    stroke(x,y,Math.min(x+12*rand(),254),y+rand()-.4,.58+rand()*1.55,
      ['#eeeae1','#aea798','#8c867c','#ebe7db','#484745'][i%5]);
  }
  fill(2,203,94,51,'#332c2a');
  for(let i=0;i<8;i++){
    const y=204+6*i;
    fill(3,y,92,5.1,'#b79980');
    fill(3,y,92,2.3,'#d3bfae');
    for(let j=0;j<28;j++){
      const x=3+rand()*83;stroke(x,y+2.13,x+8,y+2+rand(),1.21,j%2?'#95755a':'#e9d8c3');
    }
  }
  g.textAlign='center';g.textBaseline='middle';g.font='bold 19px "Noto Serif CJK KR",Batang,serif';
  for(const [y,title] of [[203,'백두산 밀영'],[229,'삼지연 호반']]){
    fill(100,y,154,24,'#315342');
    g.fillStyle='#fff3cc';
    for(let j=0;j<title.length;j++)g.fillText(title[j],114+25*j,y+11.1,22.5);
  }
}

// Cell 11. Original turf, bark, masonry and metalwork for the tomb exteriors.
function paintKoguryo2(g,lamps) {
  if(lamps)return;
  let state=1692263;
  const r=()=>(state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  function fill(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function dash(x,y,u,v,w,c){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  }
  function grain(x,y,w,h,n,colors){
    for(let i=0;i<n;i++)fill(x+r()*w,y+r()*h,.48+r()*1.31,.43+r()*1.1,colors[i%colors.length]);
  }
  // Cut grass, pine needles, straw and the two irregular margins of a trail.
  fill(0,0,128,128,'#e9eddc');
  for(let j=0;j<150;j++){
    const x=5+118*r(),y=8+115*r(),lean=2.32*Math.sin(6*x/128+9*y/128);
    for(let i=0;i<5;i++){
      const a=x+4*r()-2,b=y+2*r();
      dash(a,b,a+lean+i*.65-1.4,b-2-4*r(),.55+.58*r(),i%2?'#fffedfc4':'#81905943');
    }
  }
  grain(3,3,120,120,710,['#fefefe99','#795d3d29','#92a5715e']);
  fill(0,128,128,64,'#b8b3a6');
  for(let i=0;i<6;i++)for(let j=i%2?-1:0;j<3;j++){
    const a=42*j+1+(i%2)*21,b=129+i*10.34;
    const lo=Math.max(0,a),hi=Math.min(128,a+41.44);
    fill(lo,b,hi-lo,9.83,r()<.48?'#f7f3e8':'#ecebe6');
    fill(lo,b,hi-lo,.89,'#ffffffd4');
    fill(lo,b+8.94,hi-lo,.88,'#aca9a056');
    if(a>0)fill(a,b,1.25,9.83,'#b4a99475');
  }
  grain(1,130,124,59,490,['#c697652d','#d5cec67d','#473b3829']);
  // Weathered granite with a few bands of darker mica.
  fill(0,192,128,64,'#ece9e0');
  grain(2,193,123,61,1700,['#7777744d','#584f402d','#fffffebe','#9a9c928b','#504b3d46']);
  for(let i=0;i<8;i++){
    let x=4+28*r(),y=201+41*r();
    for(let j=0;j<8;j++){
      const a=x+10*r()+.3,b=Math.max(195,Math.min(252,y+4*r()-2));
      dash(x,y,a,b,1.2+1.6*r(),i%2?'#7e716426':'#ffffff91');
      x=a;y=b;
    }
  }
  fill(128,0,64,128,'#dccac0');
  for(let i=0;i<73;i++){
    let x=132+56*r(),y=3+86*r();
    for(let j=0;j<5;j++){
      const a=Math.max(130,Math.min(x+r()*5-2.5,190)),b=y+2+5*r();
      dash(x,y,a,b,1.5+r()*1.51,i%3?'#7e57444e':'#ffe1c9a8');
      dash(x+.47,y,a+.47,b,.64,'#5c493a84');
      x=a;y=b;
    }
  }
  fill(192,0,64,128,'#bac892');
  for(let i=0;i<20;i++){
    let x=198+52*r(),y=2+17*r();
    for(let j=0;j<12;j++){
      const dx=Math.min(250,Math.max(198,x+r()*3-1.5)),dy=y+5.1+3*r();
      dash(x,y,dx,dy,.6,'#40492d9f');
      dash(x,y+1,x+(i%2?1:-1)*(2+r()*2),dy,.84+1.48*r(),j%3?'#f7f0afad':'#4f6932bd');
      x=dx;y=dy;
    }
  }
  // A discoloured protective door with heavier staining along the sill.
  fill(128,128,64,128,'#ece8de');
  for(let i=0;i<77;i++){
    const x=129+r()*60;
    fill(x,130,1.18,123,'#aea5911f');
    const h=4+r()**2*28;
    fill(x,254-h,.46+r()*1.3,h,'#a9795064');
  }
  grain(131,133,57,118,280,['#7b674926','#ffffffaf','#97643d37']);
  // Clipped corners and worn, vertical strokes on the modern garden stones.
  // Personal names and uncertain readings are left indistinct.
  fill(192,128,64,128,'#ebe5d4');
  grain(194,129,58,124,640,['#f2f2eacc','#886a4b50','#56544558']);
  for(const [x,n] of [[203,9],[217,8],[240,9]]){
    for(let j=0;j<(n===9?7:n);j++){
      const y=140+j*11+(n%2?0:6);
      for(let k=0;k<5;k++){
        const a=x+r()*5-2.5,b=y+r()*7;
        dash(a,b,a+(k%2?.6:2.2),b+(k%2?2.7:.1),.61+.55*r(),j%3?'#664129ac':'#723e29cf');
      }
    }
  }
  // Both photographed stones retain the legible suffix 의 묘.
  for(const x of [203,240]){
    const stroke=(a,b,c,d)=>dash(x+a,b,x+c,d,.94,'#69402acb');
    stroke(-2.3,218,-.31,219.8);
    stroke(-.31,219.8,-2.3,222);
    stroke(-2.3,222,-3.96,220.1);
    stroke(-3.96,220.1,-2.3,218);
    stroke(-4.6,224,.91,223.5);
    stroke(2.55,217.67,2.31,226);
    stroke(-2.7,234.11,2.43,234);
    stroke(-2.7,234.11,-2.21,237.9);
    stroke(-2.21,237.9,2.21,237.81);
    stroke(2.21,237.81,2.43,234);
    stroke(-1.31,239,-1.39,241.8);
    stroke(1.27,239,1.19,241.8);
    stroke(-4.32,242,4.13,241.48);
  }
}

// Suchung Shrine, Songdong-ri Dharani pillar and Yujom bell.
// The three plaques face the entrance and read from right to left.
function paintHyang2(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000':'#402d24');
  if(lamps)return;
  const oval=(x,y,a,b,d,c)=>{
    g.beginPath();g.ellipse(x,y,a,b,d,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const dot=(x,y,r,c)=>oval(x,y,r,r,0,c);
  const shape=(pts,c,d)=>{
    g.beginPath();g.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    if(d){g.strokeStyle=c;g.lineWidth=d;g.stroke();}
    else {g.closePath();g.fillStyle=c;g.fill();}
  };
  const ink='#212028',cream='#f1deb8',jade='#2b5949',red='#883629',gold='#dfaf5e';
  g.textBaseline='middle';g.textAlign='center';
  function board(x,y,w,h,text,size,bg,fg) {
    rect(x-1,y-1,w+2,h+2,'#492620');
    rect(x+1,y+1,w-2,h-2,bg);
    g.font='bold '+size+'px "Noto Serif CJK KR",serif';g.fillStyle=fg;
    g.fillText(text,x+w*.5,y+h*.466,w-5);
  }
  board(4,4,177,28,'門正糾都宗六十道八',19,'#161724','#f5d89f');
  board(186,4,66,28,'門義忠',19,'#efddbd',ink);
  board(4,37,108,46,'祠忠酬',34,'#efd595',ink);
  for(const x of [9,11])for(let i=0;i<12;i++)rect(x,44+i*2.75,1,1.85,'#53361e');
  function flower(x,y,r,n,c) {
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n;
      oval(x+Math.cos(a)*r*.56,y+Math.sin(a)*r*.56,r*.472,r*.26,a,cream);
      oval(x+Math.cos(a)*r*.527,y+Math.sin(a)*r*.527,r*.39,r*.19,a,c);
    }
    dot(x,y,r*.377,ink);dot(x,y,r*.281,gold);dot(x,y,r*.126,red);
  }
  rect(116,36,137,26,'#452722');rect(117,38,135,22,'#c3a16a');
  rect(117,40,135,18,jade);rect(117,42,135,14,'#94a995');
  rect(122,46,125,6,'#c3c8a4');
  for(const s of [-1,1]){
    g.save();g.translate(s>0?117:252,49);g.scale(s,1);
    for(const [m,c] of [[40,ink],[37,'#ae4427'],[34,cream],[31,jade],[28,'#29415a'],[24,'#c0924c'],[20,red]])
      shape([0,-10,m-7,-10,m-2,-6,m-5,-3,m,0,m-5,3,m-2,6,m-7,10,0,10],c);
    flower(10,0,9,8,'#235e56');dot(19,0,1.7,cream);g.restore();
  }
  rect(116,64,137,23,'#633529');rect(117,66,135,19,'#373a2b');
  for(let i=0;i<8;i++){
    const x=125.5+16.8*i;
    flower(x,75.5,7.48,6,i%2?'#22716a':'#984733');
    shape([x-8.1,69,x-4.96,66,x-3,66],gold,1.63);
    shape([x+8.2,82,x+4.8,85,x+2.99,85],gold,1.63);
  }
  rect(3,88,130,28,'#763825');rect(5,106,126,5,'#3c6658');
  for(let i=0;i<8;i++){
    const x=12+i*16;
    dot(x,97,6.92,'#202936');dot(x,97,5.6,'#b07f4d');
    flower(x,97,4.58,5,'#6c3d22');
    dot(x,108.8,4.66,ink);dot(x,108.8,3.75,'#24786c');dot(x,108.8,1.28,cream);
  }
  rect(136,89,117,27,'#62605e');
  for(let i=0;i<8;i++){
    const x=137+i*14.38;
    rect(x,90,3.2,25,'#333139');rect(x+3.24,90,4.64,25,'#999691');
    rect(x+7.9,90,2.08,25,'#787470');rect(x+10,90,2.28,25,'#464245');
    for(const y of [95,101,107,113])rect(x+2.1,y,8.711,1.03,'#36363b');
  }
  // Free-laid fieldstone under the low tiled walls.
  let seed=5129;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  rect(3,119,127,68,'#615345');
  g.save();g.beginPath();g.rect(4,120,125,66);g.clip();
  for(let j=0;j<4;j++){
    let x=-14*(j%2);
    while(x<130){
      const w=14+random()*18,y=120+16.5*j,t=3+3*random();
      const v=[x,y+t,x+6,y+1,x+w-6,y,x+w-.6,y+5,x+w-1.5,y+12,x+w-5,y+15,x+6,y+16,x+.62,y+12.2];
      shape(v,['#b1a18a','#95836f','#c0ad95','#a3937e','#aaa299'][Math.floor(random()*5)]);
      shape(v.slice(0,7).concat([y+5]),'#cabda8',1.5);x+=w;
    }
  }
  g.restore();
  // Dark, fine paper lattices, with a red diamond-patterned lower board.
  rect(133,119,45,68,'#482726');rect(136,122,39,62,'#b5aa8e');
  for(let j=0;j<16;j++)rect(136,123+j*3.75,39,1.44,'#4e3a33');
  for(let i=0;i<10;i++)rect(137+i*4,121,1.64,63,'#332c29');
  rect(135,151,41,4,'#532e24');rect(152,120,4,65,'#332a23');
  rect(181,222,72,31,'#874534');rect(183,224,68,27,'#536e57');
  for(const x of [199.4,234.4]){
    rect(x-15,225,30,25,'#9e4428');
    shape([x-9,237,x,229,x+9,237,x,245,x-9,237],cream,2.4);
    dot(x,237,3.64,jade);dot(x,237,2,gold);
  }
  // Lettering on the stele and fine incisions on the six shaft faces
  // are represented by changes in stone tone, without transcribing a text.
  rect(181,119,33,100,'#a29383');rect(217,119,36,100,'#dfdbd1');
  rect(133,190,45,63,'#ded8ce');
  for(let i=0;i<7;i++)for(let j=0;j<23;j++){
    const x=184+4*i,y=126+3.66*j;
    rect(x,y,1.18,2.31,'#736c64');rect(x,y+.8,2.95,1.1,'#706456');
    if(j%2)rect(x+2,y-.1,1.03,2.61,'#756c5b');
  }
  for(let j=0;j<17;j++)for(let i=0;i<11;i++){
    const x=219+2.96*i,y=139+4.29*j;
    rect(x,y,2.08,1.17,'#bcb5ab');rect(x+random(),y,.98,3.12,'#c7bcb0');
  }
  g.font='bold 9px "Noto Sans CJK KR",sans-serif';g.fillStyle='#6c5d50';
  for(let i=0;i<5;i++)g.fillText('祠忠酬山香'[i],222.2+6.44*i,130,6.13);
  for(let i=0;i<9;i++)for(let j=0;j<14;j++){
    const x=135+i*4.43,y=193+j*4;
    shape([x+.08,y,x+2.84,y+.165,x+1.1,y+2.09,x+3.2,y+2.35],i%2?'#b9b4ae':'#c1bcb4',.81);
    if(random()>.39)rect(x+1.77,y+.04,.8,2.91,'#b3ada7');
  }
  // Cast floral scroll, shoulder and faint patina of the Yujom bell.
  rect(3,190,127,63,'#554f40');rect(4,191,125,23,'#3f4841');rect(4,218,125,34,'#3d463e');
  for(let i=0;i<250;i++){
    const x=5+123*random(),y=192+58*random();
    rect(x,y,1.32,.99,random()>.7?'#8b7d57':'#58634b');
  }
  for(let i=0;i<6;i++){
    const x=14.4+i*20.86;
    for(let j=0;j<5;j++){
      const a=2*Math.PI*j/5;
      oval(x+Math.cos(a)*5.4,202+Math.sin(a)*5.4,4.48,2.286,a,'#847352');
    }
    dot(x,202,3.7,'#a09161');dot(x,202,2,'#424738');
    for(let j=0;j<2;j++){
      const u=x-8+10.4*j;
      shape([u,225,u+3.7,220,u+6.3,223,u+3.7,226,u,225,u+2.3,231,u+6.8,229,u+4.8,227],'#a08d63',1.36);
      for(let n=0;n<4;n++)rect(u+random()*5,234+3.31*n,2.61,1.32,'#827952');
    }
  }
}

// Songdo region, cell 13. All reliefs and trim are drawn locally.
function paintSongdo(g,lamps){
  if(lamps)return;
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
  function stroke(c,w,p){
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.stroke();
  }
  function marks(x,y,w,h,c,n,m){
    const dx=w/n,dy=h/m;
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      if((i*19+j*13)%29>26||(n===3&&i===2&&j===2))continue;
      const X=x+(i+.49)*dx,Y=y+(j+.55)*dy,l=i*3+j;
      const u=dx*(.261+.053*Math.sin(3*l)),v=dy*(.292+.045*Math.cos(i*11+j*7));
      stroke(c,dx*.118,[X-u,Y-v,X+u,Y-v*.75,X+u*.8,Y+v*.52]);
      if(l%3)stroke(c,dx*.12,[X-u*.6,Y-v*.6,X-u*.82,Y+v,X+u,Y+v]);
      if(l%4)stroke(c,dx*.12,[X-.1*u,Y-v,X+.15*u,Y+v*.47]);
      stroke(c,dx*.12,[X-u*.65,Y+v*.2,X+u*.7,Y-v*.1]);
    }
  }
  g.lineJoin='round';g.lineCap='round';
  fill(0,0,256,256,'#5e4b40');
  fill(1,1,149,56,'#702d27');fill(5,5,141,48,'#241e21');
  g.textAlign='center';g.textBaseline='middle';g.font='bold 43px "Noto Serif CJK KR","Batang",serif';
  for(let i=0;i<3;i++){
    g.fillStyle='#b48d70';g.fillText('殿雄大'[i],31+44*i,30);
    g.fillStyle='#faf2dc';g.fillText('殿雄大'[i],30+44*i,28);
  }
  const teal='#265858',mint='#71a187',gold='#e7b366',ivory='#f2deab',red='#a23e2f',ink='#242e43';
  fill(152,2,103,54,teal);
  for(const y of [6,49]){
    fill(154,y,98,2,ivory);fill(154,y+2,98,2,red);
  }
  for(const a of [-1,1]){
    for(const b of [-1,1]){
      const p=[216,29,225,14,237,13,244,18,241,24,233,23,232,19].map((v,i)=>i%2?29+b*(v-29):203+a*(v-203));
      stroke(ink,9,p);stroke(mint,6,p);stroke(ivory,1.4,p);
    }
    dot(203+45*a,29,6,gold);dot(203+45*a,29,4,red);
  }
  for(const [r,c] of [[21,ink],[19,gold],[17,red],[15,ink]])dot(203,29,r,c);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    dot(203+10*Math.cos(a),29+10*Math.sin(a),4.5,i%2?ivory:mint);
  }
  dot(203,29,7,red);dot(203,29,4,gold);
  fill(2,58,73,95,'#35403b');
  for(const s of [-1,1])for(let i=-7;i<=7;i++){
    const q=i*16;
    const a=Math.max(-33,-42-q),b=Math.min(33,42-q);
    if(a>=b)continue;
    const p=[38+s*a,105+a+q,38+s*b,105+b+q];
    stroke('#6d512e',5.7,p);stroke('#ccb06a',3.2,p);stroke('#f2d691',1.2,p);
  }
  const lo='#8d8173',hi='#f5edda',body='#cfc2ac';
  for(const [x,y,w,h]of [[77,58,126,94],[2,154,107,101],[111,154,92,101],[205,154,50,52]]){
    fill(x,y,w,h,body);
    for(let i=0;i<w*h/12;i++){
      const u=x+Math.sin(33.202*i+13)*w*.494+w*.5,v=y+Math.sin(71.362*i+27)*h*.494+h*.5;
      fill(u,v,1.2,1.7,i%2?'#bbac96':'#e2d6c0');
    }
  }
  function chisel(p,w=2.3){
    stroke(hi,w+1,p.map((v,i)=>v+(i%2?1.5:1)));stroke(lo,w,p);
  }
  function roundel(x,y,r){
    dot(x+1,y+1,r+1,hi);dot(x,y,r,lo);dot(x,y,r-1.7,body);
  }
  function mirror(X,p,w){
    for(const s of [-1,1])chisel(p.map((v,i)=>i%2?v:X+s*v),w);
  }
  // Protective figure with a long robe, weapon and curling ribbons.
  roundel(109,82,17);roundel(109,86,10);
  mirror(109,[0,68,5,77,13,73,10,80,0,79],1.8);
  mirror(109,[1,85,6,83,8,85],1.6);
  mirror(109,[0,92,5,89,10,94,23,101,25,109,20,113,18,107,7,105,0,108],2);
  mirror(109,[1,110,10,111,20,129,11,131,15,138,22,141,18,144,10,142,0,130],2.1);
  mirror(109,[2,116,11,127,12,131],1.8);
  chisel([88,137,93,123,104,102,126,93,129,84],3.4);
  chisel([90,94,89,81,99,89,97,99,105,102]);
  // Recessed arch and seated figure on the six surviving pagoda stages.
  mirror(173,[0,64,5,70,16,74,16,82,25,88,24,123,19,134,21,143,0,143],2.6);
  roundel(173,90,14);roundel(173,91,8);
  mirror(173,[0,100,8,99,13,105,13,117,20,123,17,130,0,131],2);
  mirror(173,[6,108,5,116,1,120,13,125],1.8);
  chisel([180,102,172,111,163,115]);chisel([159,124,173,120,182,121]);
  mirror(173,[0,86,4,84,1,79],2.1);
  chisel([155,135,191,135]);
  // Worn inscriptions are represented with strokes, without personal names.
  fill(205,58,50,94,'#605d54');fill(207,60,46,90,'#403e39');
  marks(210,65,40,80,'#b4a790',7,12);
  marks(212,158,36,43,lo,3,3);
  // Horned stone screen guardian, shoulder folds and clouds.
  roundel(55,204,44);roundel(55,204,40);
  mirror(55,[0,184,10,181,13,172,9,170,4,176,12,178,15,176,21,180,20,186,16,190,23,186,26,192,18,198,14,196],2.5);
  mirror(55,[1,186,9,186,14,193,11,199,4,202,0,201],2.4);
  mirror(55,[3,194,8,191,12,192],2.2);
  mirror(55,[1,204,15,201,23,205,30,201,32,197,36,203,30,211,23,212,12,209,8,215,21,221,15,227,3,218,0,222],2.6);
  mirror(55,[4,225,12,232,19,232,9,237,1,230],2.5);
  mirror(55,[0,159,21,160,33,167,41,177,46,191],2);
  mirror(55,[0,249,21,248,33,241,41,231,46,217],2);
  // Flat lotus relief projected onto the moulding of the stone dais.
  mirror(157,[0,161,21,171,33,192,39,226,31,238,0,245],3.8);
  mirror(157,[0,174,15,188,18,214,11,231,0,233],3.2);
  chisel([157,183,157,217],3.7);
  fill(205,208,50,47,'#523a30');
  for(let i=0;i<5;i++)for(let j=0;j<5;j++)fill(208+9*i,210+9*j,6.7,6.7,'#b2a584');
}
