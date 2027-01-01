// The ridge, parks, highland and historic district packs share this atlas.
export function paintHeritage(g,cell,lamps) {
  const draw=cell===7?paintPyParks:cell===8?paintHamgyong:cell===9?paintKaeHeritage:
    cell===11?paintHighland:cell===12?paintNorthwest:cell===13?paintAncientWest:cell===14?paintHill:null;
  if(!draw)return false;
  draw(g,lamps);
  return true;
}

// Hand-drawn surfaces for the western farm, hilltop and zoo entrance.
function paintPyParks(g,lamps){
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
  const label=(s,x,y,w,n,c)=>{
    g.fillStyle=c;g.font='bold '+n+'px "Noto Serif CJK KR",Batang,serif';
    g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,w);
  };
  let seed=1177;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const ochre='#c08d42',gold='#ffdf96',shadow='#674735',ink='#28272a';
  // Two straw weaves. The roof is dressed downhill. The reed hurdles have
  // alternating courses of exposed blunt ends and horizontal lashings.
  if(!lamps){
    rect(0,0,126,63,'#b29464');
    for(let i=0;i<1750;i++){
      const x=1+roll()*122,y=roll()*54,a=roll()*3-1.5;
      line(['#93714e','#be9961','#dfbf86','#ab875e','#c7a877','#886441'][i%6],.45+roll()*.68,
        x,y,x+a,y+4,x+a*.5,Math.min(61,y+6+roll()*6));
    }
    for(let y=8;y<58;y+=14){
      line('#96734e',.88,0,y,47,y-1,80,y+2,126,y);
      line('#d9b97e',.64,0,y+1,47,y,80,y+3,126,y+1);
    }
    rect(0,63,61,67,'#e6c38d');
    for(let x=.1;x<60;x+=.82)for(let y=63;y<126;y+=22){
      const q=y+18+roll()*7;
      line(['#e2c692','#ab855a','#e1bf89','#f0d7a2','#be965f'][Math.floor(roll()*5)],.84,x,y,x+roll(),y+11,x-.65,q);
    }
    for(let y=73;y<130;y+=21){
      line('#725338',1.7,0,y,16,y+.6,41,y-.9,62,y);
      line('#b9925e',.8,0,y-.65,16,y,41,y-1.5,62,y-.65);
    }
  }
  const paper=lamps?'#735236':'#f6eacb',rail=lamps?'#261b17':'#968066';
  rect(61,63,65,67,lamps?'#120f0c':'#392921');
  for(let x=65;x<120;x+=29){
    rect(x,67,26.2,59,paper);
    for(let i=1;i<5;i++)rect(x+i*5.2,67,.78,59,rail);
    for(let i=1;i<12;i++)rect(x,67+i*4.89,26.2,.8,rail);
    for(let i=0;i<5;i++)rect(x,67+i*14.33,26.2,1.45,lamps?'#281f1e':'#6d513d');
    oval(x+(x<80?22:4),97,1.6,1.82,0,'#4e3a30');
  }
  if(!lamps){
    rect(0,130,126,27,'#ece7d9');
    label('만경대고향집',62,144,114,19,'#874d3e');
    // Chisel marks on the granite, avoiding invented inscriptions.
    rect(0,158,126,48,'#dedcd0');
    for(let x=7;x<=121;x+=7.52)for(let y=162;y<201;y+=3.48){
      if(roll()>.08)for(let k=0;k<5;k++){
        const a=x+roll()*2.23,b=y+roll()*2.24;
        line(['#454139','#756f63','#595247'][k%3],.65,a,b,x+roll()*2.33,y+roll()*2.28);
      }
    }
    // The pelt uses the same metric frame on both cheeks. Eyelids, muzzle,
    // nose, teeth, ears and whiskers are separate geometry.
    rect(126,0,130,128,'#eee6d6');
    const f=(c,w,...xy)=>line(c,w,...xy.map((v,i)=>i%2?126-v*9.76:129+v*14.42));
    const coat='#c27443',sienna='#985134',ebony='#232123',milk='#fffdf0';
    f(coat,0,-.12,12.85,2.28,12.85,2.74,11.6,3.08,10.44,4.84,10.66,8.55,11.44,8.55,8.4,
      7.95,6.72,7.34,5.58,6.78,4.9,6.86,6,5.94,6.48,4.16,7.32,2.69,7.77,1.21,8.31,-.12,8.13);
    f('#d98a56',0,0,12.56,1.32,12.46,1.98,10.22,2.43,9.76,2.4,8.83,1.81,8.26,0,8.48);
    f(milk,0,1.57,12.82,4.9,12.8,5.22,11.22,5.36,10.65,4.97,10.27,3.43,10.54,2.31,9.98,2.08,10.36);
    f('#e6b381',0,7.1,6.68,8.43,8,8.56,3.35,8,3.97,8.38,2.55,7.57,3.59,8.08,1.91,7.39,3,6.92,5.44);
    f('#b4ac9e',0,3.57,6.76,4.46,6.18,5.27,4,4.64,4.65,4.88,1,3.77,.4);
    f(ebony,0,3.61,6.55,4.6,6.32,4.94,5.87,4.8,5.12,4.21,3.06,4.62,5.12,4.09,5.57);
    for(const p of [
      [4.23,7.89,5.12,7.23,5.64,6.38,6.11,5.1,6.42,3.73,6.22,4,6.56,2.45,6.52,.45,6.26,2.13,5.78,3.89,5.74,4.56,5.02,6.54],
      [5.18,8.02,5.9,7.35,6.48,6.01,6.84,5.47,7.28,3.7,7.17,1.97,6.92,.36,6.9,2.06,6.91,3.79,6.39,4.56,5.98,5.32,5.89,6.55],
      [5.77,8.08,6.62,7.45,7.06,6.63,7.49,5.15,7.32,4.24,6.97,5.68,6.12,7.5],
      [4,7.82,4.43,7.6,4.92,6.65,5.36,5.52,5.55,3.49,5.93,2.35,5.32,3.22,5.11,5.11,4.61,6.24],
      [2.47,10,2.81,10.38,3.6,10.45,4.58,10.41,5.18,10.86,5.13,10.44,4.44,9.8,3.91,9.09,3.28,9.05,2.94,9.24,2.66,9.44,1.61,9.13],
      [3.18,9.2,4.56,9.52,4.25,9.03,6.2,8.76,6.98,8.85,6.16,8.29,4.88,8.58,3.13,8.92],
      [1.88,12.56,2.85,11.69,4.24,11.38,3.25,11.22,2.55,11.47],
      [3.33,11.27,4.69,11.56,4.14,11.07,5.44,10.63,4.48,10.89,3.69,10.87,2.34,10.38],
      [.34,12.74,1.27,12.07,1.66,10.52,1.02,11.94],
      [1.29,12.81,1.78,12.1,1.79,11.4,2.44,10.18,1.83,10.86,1.39,12.15],
      [-.08,12.71,.53,12.12,.97,11.36,.24,11.99,-.08,12.09],
      [5.18,10.48,6.11,10.03,7.47,10.35,6.71,9.65,6.22,9.45,5.65,9.52],
      [4.42,9.78,5.43,9.2,6.72,9.54,5.72,8.97,5.08,9.09]
    ])f(ebony,0,...p);
    f('#413c3a',0,3.61,5.76,4.31,5.83,4.7,4.64,4.62,2.78,4.3,4.06,4.21,5.11,3.68,5.38);
    f('#4c4542',0,4.49,5.93,4.943,5.08,5.23,3.84,5.67,1.63,5.11,2.34,4.849,4.393,4.47,5.243);
    f('#786f66',0,3.53,.09,3.813,.21,3.883,3.53,3.768,5.012,3.686,5.24,3.54,4.42);
    f('#d8d2c8',0,3.42,5.62,3.724,5.7,3.983,3.782,3.612,4.562,3.287,5.237);
    f('#58443b',0,2.311,8.977,3.806,8.677,4.812,8.935,5.326,9.388,4.952,8.938,4.318,8.374,3.317,8.668);
    f('#ead7c1',0,2.591,8.87,3.753,8.247,4.287,8.4,3.359,8.51,2.776,8.958);
    f(sienna,1.52,-.08,11.28,.81,11.47,1.67,10.5,2,10);
    f(sienna,1.21,-.08,10.72,.77,10.9,1.52,10.35);
    f(ink,1.52,.04,9.61,.89,9.54,1.39,9.36,1.85,8.81);
    for(let n=0;n<1280;n++){
      const x=roll()*8.26,y=.63+roll()*12.08;
      if(x<3.44&&y<6.1)continue;
      const a=(x>4.1?.05:.18)*roll();
      f([sienna+'6b',milk+'69',ebony+'47',milk+'86'][n%4],.34+roll()*.64,x,y,x+a,y-.49*roll());
    }
    // Oblique sun rays and shallow overlapping processional
    // silhouettes between two scored borders.
    rect(127,129,91,45,'#b5b2a8');
    for(let i=0;i<15;i++){
      const x=128+i*6.3;
      line('#dbd6c9',1.1,x,130,163,160);
    }
    for(let j=0;j<2;j++)for(let i=0;i<8;i++){
      const x=132+i*10.93+(j?4:0),y=139+6.6*j+Math.sin(3.8*i)*4;
      const c=j?'#817d72':'#9d998e';
      oval(x,y,2.7,3.4,-.17,c);
      line(c,0,x-2,y+3,x+2.4,y+3,x+4.8,y+12,x+3,171,x-.6,y+16,x-3.2,171,x-4.3,170,x-4,y+11);
      line('#dfdcd0',1.02,x-1,y+4,x-3.4,y+7,x-4,167);
      line('#e7e4d6',1,x-2.7,y+1,x-2,y-2,x,y-3);
      line(c,2,x+1,y+6,x+5,y+3,x+4,y-7);
    }
    rect(218,129,38,45,'#ecebe3');
    for(let j=0;j<8;j++){
      const y=131+j*5;
      for(let i=0;i<4;i++){
        const x=219+i*11.334-(j%2?0:5.667),u=Math.max(218,x),b=Math.min(255,x+11.334);
        if(u>=b)continue;
        rect(u,y,b-u,5,['#e6e7e2','#f3f2f0','#efeeea','#eae9e4'][Math.floor(roll()*4)]);
        rect(u,y,b-u,.47,'#aca995');
        if(x>=218&&x<254)rect(x,y,.46,5,'#aaa79e');
      }
    }
    rect(127,174,67,33,'#398684');
    for(let x=127;x<194;x+=2.7)for(let y=175;y<206;y+=3.7){
      rect(x,y,2.2,3.1,['#428b89','#3b7f7d','#408586','#519594'][Math.floor(roll()*4)]);
      rect(x,y,2.1,.67,'#66a6a4');
    }
    rect(127,203,67,4,'#ece9d9');
  }
  if(lamps){
    rect(218,129,38,44,'#37312a');
    for(let j=0;j<12;j++){
      const r=35+2*j;
      rect(0,158+j*3.86,126,4,'rgb('+[r,r-3,r-7].join(',')+')');
      rect(127,129+j*3.68,91,4,'rgb('+[r-12,r-15,r-19].join(',')+')');
    }
  }
  rect(195,174,12,33,lamps?'#feecca':'#fffbe9');
  rect(208,174,9,33,lamps?'#97dcf3':'#eff6ff');
  rect(218,173,38,34,lamps?'#191412':'#473328');
  for(let j=0;j<2;j++)for(let i=0;i<3;i++){
    rect(220.3+11.5*i,176+14*j,10.1,12.5,lamps?'#9a7051':'#6794a4');
    rect(220.3+11.5*i,176+14*j,10.1,2,lamps?'#cab489':'#9ababf');
  }
  // Two cranes over rolling clouds. The gold characters are separately
  // spaced to survive minification across the entrance's long fascia.
  if(!lamps){
    rect(0,208,256,48,'#eeeae4');
    rect(16,213,224,1.3,'#af9274');rect(16,249,224,1.3,'#af9274');
  }
  for(const s of [-1,1])for(const q of [1.25,0]){
    const c=q?lamps?'#1f130c':shadow:lamps?'#a17c44':ochre,b=q?c:lamps?'#dda963':gold;
    const m=(col,w,...v)=>line(col,w,...v.map((x,i)=>i%2?x+q:128+s*(128-x)+q*.5));
    m(c,0,17,219,24,217,31,221,41,217,36,223,30,225,23,221);
    m(c,1.42,25,217,22,221,24,225,17,226,14,229);
    m(c,1,35,222,45,220,50,217);
    m(b,1,22,219,27,221,31,224,39,218);
    m(c,0,16,234,23,230,29,233,35,227,34,235,30,237,22,235);
    m(c,1.6,28,236,35,236,40,230,44,231);
    m(b,1,18,234,23,232,28,235,33,232);
    m(c,2.1,9,247,14,244,18,246,28,246,34,245,39,242,48,245,54,244);
    for(const a of [17,27,45])m(c,2.45,a-4,244,a-3,241,a,240,a+4,242,a+3,244,a,244);
  }
  for(const [i,s] of [...'중앙동물원'].entries()){
    const x=76.5+i*25.75;
    label(s,x+.7,233,21.5,23.5,lamps?'#3d2916':shadow);
    label(s,x,231,21.5,23.5,lamps?'#c69655':ochre);
    label(s,x-.21,229.9,21.5,23.5,lamps?'#b48450':gold);
  }
}

// Hamgyong. All patterns are drawn here in local coordinates of cell 8.
function paintHamgyong(g,lamps){
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  box(0,0,256,256,lamps?'#000':'#6c573f');
  if(lamps)return;
  const spot=(x,y,r,c)=>{
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  };
  const path=(color,w,...a)=>{
    g.beginPath();g.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);
    if(w){g.strokeStyle=color;g.lineWidth=w;g.stroke();}
    else{g.fillStyle=color;g.fill();}
  };
  const letters=(s,x,y,h,w,c)=>{
    g.font='bold '+h+'px "Noto Serif CJK KR",Batang,AppleMyungjo,serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(s,x,y,w);
  };
  let seed=7205;
  const pick=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Each hanging board is read from right to left.
  ['門城守','閣天九','殿雄大','樓霞雲','寺興龍','山雲白'].forEach((s,i)=>{
    const x=3+i%3*84,y=3+Math.floor(i/3)*36;
    box(x-1,y-1,84,36,i<2?'#b4a275':'#922f21');
    box(x+1,y+1,80,32,i===1?'#1a2823':'#211716');
    letters(s,x+41,y+16.7,24,74,i===1?'#eee9dc':'#ffeabe');
  });
  // Irregular boulders on the rampart, regular cut granite at the lookout.
  box(0,76,149,89,'#6e604e');
  const rock=['#bfac8c','#b2a694','#c9bd9d','#d4c7af','#ccbea6','#c9ae89','#c6b69b'];
  const cells=[];
  for(let j=0;j<4;j++)for(let i=0;i<6;i++){
    cells.push([(i+.5)*24.65+pick()*16-8,87+22*j+pick()*13-6.5]);
  }
  // Bisect neighbouring stones to keep the mortar fine without straight courses.
  for(const [x,y] of cells){
    let shape=[[1,76],[148,76],[148,164],[1,164]];
    for(const [u,v] of cells){
      if((u===x&&v===y)||Math.abs(x-u)>72||Math.abs(y-v)>64)continue;
      const cut=([a,b])=>(a-(x+u)/2)*(x-u)+(b-(y+v)/2)*(y-v),out=[];
      for(let i=0;i<shape.length;i++){
        const a=shape[i],b=shape[(i+1)%shape.length],s=cut(a),t=cut(b);
        if(s>=0)out.push(a);
        if((s<0)!==(t<0))out.push([a[0]+(b[0]-a[0])*s/(s-t),a[1]+(b[1]-a[1])*s/(s-t)]);
      }
      shape=out;
    }
    const pts=shape.map(([u,v])=>[x+(u-x)*.936,y+(v-y)*.936]);
    path(rock[Math.floor(pick()*rock.length)],0,...pts.flat());
    for(let i=0;i<pts.length;i++){
      const [a,b]=pts[i],[u,v]=pts[(i+1)%pts.length];
      const k=pick()*.16+.03;
      path(b+v<2*y?'#ddcfb8':'#a1907e',0,a,b,u,v,(a+u)*.5*(1-k)+x*k,(b+v)*.5*(1-k)+y*k);
    }
  }
  box(150,76,106,89,'#847e71');
  for(let j=0;j<8;j++)for(let a=151;a<253;){
    const x=Math.min(255,a+10+Math.round(pick()*16)),y=76+j*11;
    box(a,y,x-a-.9,10.2,pick()<.54?'#c8c5b7':'#d3cdbe');
    box(a+.3,y,x-a-.9,1.2,'#e6dccc');
    a=x;
  }
  for(let j=0;j<980;j++)box(1+pick()*253,77+pick()*85,1+pick()*1.55,.82,pick()<.48?'rgba(65,54,42,0.27)':'rgba(243,235,202,0.31)');
  // Painted beam ends, lotus petals and intertwined borders.
  const teal='#26514a',brick='#953722',gold='#e4ba78',leaf='#61916e',ivory='#f8dfbc';
  box(0,166,256,35,teal);
  for(const y of [168,197]){
    box(2,y,252,2,gold);box(2,y+1,252,1,brick);
  }
  for(let i=0;i<4;i++){
    const x=18+30*i,y=183;
    path(leaf,2,x-14,y,x,y-12,x+14,y,x,y+12,x-14,y);
    for(let j=0;j<6;j++){
      const q=j*Math.PI/3,dx=7*Math.cos(q),dy=7*Math.sin(q);
      spot(x+dx,y+dy,3.75,gold);spot(x+dx*.89,y+dy*.89,2.6,brick);
    }
    spot(x,y,4.6,ivory);spot(x,y,2.7,'#bf7145');
  }
  box(129,170,126,27,'#342a22');
  for(let x=139;x<252;x+=23){
    spot(x,179,9.6,'#826a51');spot(x,179,7.6,'#493d33');
    for(let i=0;i<6;i++)spot(x+4*Math.cos(i*Math.PI/3),179+4*Math.sin(i*Math.PI/3),1.75,gold);
    spot(x,179,2.4,leaf);box(x-5,189,10,6,brick);box(x-3,190,6,4,gold);
  }
  // Timber screens, informational granite plaque, verse strips and plank doors.
  box(1,202,53,53,'#182c22');
  for(let i=0;i<13;i++){box(3+i*4,203,.8,50,'#506048');box(3,204+i*4,49,.7,'#3e573c');}
  for(const x of [4,49])box(x,204,1.8,48,leaf);
  for(const y of [204,216,241,251])box(3,y,48,1.7,leaf);
  box(4,243,46,7,'#653120');
  for(const x of [16,37]){spot(x,246,3,gold);spot(x,246,2,teal);}
  box(56,202,70,53,'#d9d5cd');
  letters('구 천 각',91,210,9,48,'#8c3b2a');
  for(let i=0;i<8;i++)for(let j=0;j<22;j++)if(pick()>.13)box(60+j*2.8,218+i*4,1.9,1.7,'#867066');
  box(129,202,15,53,'#ebefe0');
  for(let i=0;i<9;i++){
    const x=135+pick()*2,y=206+i*5.2;
    path('#212a24',1,x-2,y,x+2,y-2,x,y+2,x-3,y+1,x+3,y+1);
  }
  box(146,202,109,53,'#4b2018');
  for(let i=0;i<9;i++)box(148+12*i,203,11,52,i%2?'#753224':'#823e29');
  for(const y of [211,228,245]){
    box(147,y-2,107,4,'#493127');
    for(let x=153;x<254;x+=12){spot(x,y,2.6,'#241c18');spot(x-.7,y-.85,1.14,'#c39962');}
  }
}

// Hand-drawn signs, glazing and joinery shared by the two halls and Anhwa.
function paintKaeHeritage(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const rule=(x,y,u,v,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  const label=(s,x,y,size,c)=>{
    g.fillStyle=c;g.font='bold '+size+'px "Noto Serif CJK KR", "AppleMyungjo", serif';
    g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);
  };
  const ash='#c7bfb2',red='#843927',ink='#352d27',pine='#24544b',gold='#dbb365';
  if(lamps) {
    rect(8,49,25,11,'#4c3621');
    rect(8,63,25,31,'#6e4925');
    rect(136,48,34,7,'#543c24');
    rect(136,58,34,35,'#785332');
    for(let i=0;i<3;i++)rect(184+10*i,47,7,46,'#4e2e12');
    return;
  }
  let seed=12811;
  const rng=()=>{seed=(seed*48271)%2147483647;return seed/2147483647;};
  // Stone, dark wood and incised letters.
  rect(2,2,127,38,'#211915');rect(4,4,123,34,'#634835');rect(5,5,121,32,'#30221c');
  label('판 문 각',65,20,28,'#eed393');
  rect(131,2,123,38,ash);
  label('정전협정조인장',192,11,16,'#802b20');
  label('정전담판회의장',192,30,16,'#812d22');
  rect(2,41,37,60,'#514d44');
  rect(6,44,29,53,'#343733');
  rect(8,47,25,11,'#607071');rect(8,62,25,32,'#42484a');
  for(let i=0;i<7;i++)rect(9+i*3.45,65,1,28,'#585956');
  rule(9,87,24,63,1,'#677375');rule(8,54,13,48,1.2,'#9a9d93');
  rect(2,59,36,2,ink);rect(19,61,2,36,ink);
  // Three conference huts. Keep the fleck sequence of the other halls
  // independent. The gravel, painted sheet, glazing and grilles share the
  // two old blue rectangles in this cell, including their mip gutters.
  {
    let value=5381;
    const rnd=()=>((value=Math.imul(value,1664525)+1013904223)>>>0)/4294967296;
    rect(40,41,20,38,'#41769e');
    rect(42,43,16,34,'#6caadd');
    for(let j=0;j<3;j++){
      rect(43,44+j*10.3,14,10,'#8cc8e7');
      rect(43.6,44.9+j*10.3,13.2,8.9,'#5d9dc7');
    }
    rect(41,75,18,2,'#44505a');
    // Painted boards with folds, rivet rows and a band of shade under
    // the eaves. The sheet runs vertically on the fronts.
    rect(60,41,18,38,'#6bb4e2');
    for(let i=0;i<3;i++){
      const x=61+5*i;
      rect(x,42,.7,36,'#5299c9');rect(x+.7,42,.6,36,'#87c8ea');
      for(const y of [46,59,69,76]){
        dot(x+1.3,y,.48,'#3d7299');dot(x+1.45,y+.27,.26,'#d1e6f2');
      }
    }
    for(let j=0;j<9;j++)rect(60,41+j,18,1,'rgba(16,49,79,'+(.52-j*.057)+')');
    rect(40,79,24,22,'#d0dcea');
    rect(42,81,20,18,'#435666');rect(43,82,18,16,'#182d3f');
    for(let i=0;i<15;i++)rect(43,82+i,18,1,'rgba(89,125,153,'+(.045*i)+')');
    rule(45,93,51,83,.85,'#6e8da1');rule(46,94,51,86,.45,'#587289');
    rect(44,94,5,3,'#dce0d4');rect(56,95,4,2,'#c7cac3');
    rect(42,98,20,1,'#f5f3ea');
    // Drainage grilles parallel to the long walls.
    rect(64,79,14,22,'#282c2e');
    for(let y=79;y<=100;y+=2.5){
      rect(64,y,14,1.12,'#737a7b');rect(64,y,14,.38,'#b4b6b1');
    }
    for(const x of [65,68,71,74,76])rect(x,79,.58,22,'#8e9591');
    // Individual light and dark stones. A shadow lip gives each dry
    // pebble an irregular silhouette without hundreds of extra meshes.
    rect(78,41,50,60,'#554f48');
    const tones=['#857d74','#a09083','#585451','#756e64','#aca9a2','#797367','#b4aea5','#645744','#504e4b','#c9c2ae'];
    for(let i=0;i<670;i++){
      const x=79+47*rnd(),y=42+57.5*rnd(),w=.65+1.63*rnd(),h=.52+1.79*rnd();
      rect(x-.2,y+.53,w+.37,h,'#383735');
      rect(x,y,w,h,tones[Math.floor(tones.length*rnd())]);
      rect(x+.18,y,.47*w,.33,'#ffffff66');
    }
  }
  rect(129,41,49,60,'#322f2b');
  rect(132,44,43,51,'#3d4143');rect(134,46,39,10,'#4a585a');
  for(let j=0;j<9;j++)rect(134+4.4*j,59,1.4,35,j%3?'#545553':'#484c50');
  rect(132,56,43,2,ink);rect(151,43,2,53,ink);
  rule(163,86,172,70,1.6,'#68706d');
  // Traditional museum window with staggered rectangular muntins.
  rect(179,41,37,60,'#412824');
  rect(182,44,31,53,'#273032');
  for(let k=0;k<3;k++)for(let i=0;i<3;i++){
    const x=183+i*10,y=45+k*17;
    rect(x,y,9,15,'#48312c');rect(x+1,y+1,7,12,'#654236');
    rect(x+2,y+2,5,10,'#33383a');
    rect(x,y+5.5,9,1.4,'#774f3c');rect(x+4,y+10,1.5,6,'#77503e');
  }
  rect(217,41,37,60,'#deddd4');
  for(const y of [46,62]){
    rect(221,y,29,14,'#9f9f94');rect(222,y+1,27,12,'#262c2b');
    for(let i=1;i<=4;i++)rect(222+i*5.3,y+1,.9,12,'#524a43');
    rect(222,y+6,27,1,'#534943');
  }
  for(const y of [78,87]){rect(221,y,29,7,'#a7a99a');rect(222,y+1,28,6,'#d2d1c5');}
  rect(2,102,67,54,ash);
  for(let j=0;j<1030;j++){
    const x=4+63*rng(),y=104+49*rng();
    rect(x,y,.3+rng(),.3+rng(),['#a79d93','#dad2c6','#9b9591','#e5ddd2'][j%4]);
  }
  rect(70,102,62,54,'#a9a99f');
  for(let i=0;i<14;i++){
    const x=71+i*4.3;
    rect(x,103,1.26,52,'#898d87');rect(x+1.5,103,1.45,52,'#c8c7b8');
    if(i%3===0)rect(x+1.6,120+rng()*23,1.4,8,'#a79981');
  }
  rect(133,102,59,54,'#48372b');
  rect(135,104,55,50,'#5c775f');
  for(let i=0;i<3;i++){
    const x=136+17.8*i;
    rect(x,106,15.6,33,'#c8b889');
    for(let j=0;j<4;j++)rect(x+.3+j*4.3,106,1.7,33,pine);
    for(let j=0;j<7;j++)rect(x,107+j*4.9,16,1.6,pine);
    rect(x,141,16,11,'#814732');rect(x+2,142,12,8,'#99533c');
    dot(x+8,146,3.1,'#d5a55b');dot(x+8,146,1.77,pine);
  }
  // Rows of pale seated figures are drawn as individual silhouettes.
  rect(193,102,61,54,'#502e22');
  for(let j=0;j<4;j++){
    const y=103+j*13;
    rect(194,y+11,59,2,'#a3543b');
    for(let i=0;i<5;i++){
      const x=200+i*11.5;
      dot(x,y+2,1.3,'#cead74');
      dot(x,y+3.5,2.1,'#f0dfbd');
      dot(x,y+7,3,'#dbc695');
      for(const s of [-1,1])dot(x+s*2.5,y+8.7,2,'#f2e9d7');
      rect(x-4.5,y+10,9,1.2,'#b99e62');
      rule(x-1,y+5,x+1.9,y+7.8,1,'#fbf1d1');
    }
  }
  rect(2,157,136,35,ash);
  label('1953',39,166,15,'#7a291e');label('7.27',39,182,14,'#812e22');
  label('1951',108,166,13,'#812e22');label('1953',108,182,13,'#812e22');
  const tablet=(x,y,w,h,t)=>{
    rect(x,y,w,h,'#211d18');rect(x+1,y+1,w-2,h-2,'#826842');
    rect(x+2,y+2,w-4,h-4,'#30251d');label(t,x+w*.5,y+h*.46,23,'#e8d397');
  };
  tablet(139,157,115,35,'大 雄 殿');
  tablet(2,221,108,33,'五 百 殿');
  rect(2,193,115,27,pine);
  for(const y of [194,215]){
    rect(2,y,115,2.6,gold);rect(2,y+2,115,1.3,red);
  }
  for(let i=0;i<5;i++){
    const x=14+i*22.65;
    for(let j=0;j<8;j++){
      const u=x+6.8*Math.cos(j*.7854),v=206+6.8*Math.sin(j*.7854);
      dot(u,v,3.4,'#417969');dot(u,v,1.9,'#88a67d');
    }
    dot(x,206,5,'#923f34');dot(x,206,2.6,gold);dot(x,206,1.25,pine);
  }
  rect(118,193,136,27,'#392a21');
  for(let i=0;i<14;i++){
    const x=119+i*9.65;
    rect(x,194,6.5,25,'#7b4030');rect(x,194,1.5,24,'#a96545');
    dot(x+3,215,2.8,ash);
  }
  rect(111,221,71,33,'#523930');
  for(let j=0;j<4;j++)for(let i=0;i<6;i++){
    const x=114+i*11,y=223+j*7.4;
    rect(x,y,9.5,5.8,'#40504f');rect(x+1,y+1,8.4,4.9,'#263230');
    if(!j)rect(x,y,8,1,'#728387');
  }
  rect(183,221,71,33,'#284a2e');
  for(let i=0;i<140;i++){
    const x=187+63*rng(),y=224+26*rng();
    dot(x,y,1.5+1.9*rng(),['#3e6036','#52733a','#6f874c','#294929'][i%4]);
    if(!(i%6))rule(x-1,y+1,x+1,y-1,.95,'#90a261');
  }
}

// One highland cell. The eaves and corbels share the temple UV coordinates.
function paintHighland(g,lamps) {
  if(lamps)return;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const stroke=(a,b,x,y,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke();
  };
  let n=24167;
  const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  const cream='#f8eebb',gold='#e5a461',pink='#f59479',wine='#742724',red='#a6332a';
  const blue='#2b4451',jade='#29664e',mint='#77ac78',green='#387058',ink='#291e1b';
  function lotus(x,y,r,k){
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4+k,u=x+r*.69*Math.cos(a),v=y+r*.69*Math.sin(a);
      dot(u,v,.325*r,cream);dot(u,v,.23*r,j%2?pink:red);
    }
    dot(x,y,r*.52,gold);dot(x,y,r*.379,jade);dot(x,y,r*.231,cream);dot(x,y,r*.12,red);
  }
  rect(0,0,256,256,'#bdb5a3');
  // Fracture planes, horizontal bedding and dark mineral veins.
  rect(1,1,115,132,'#e4e1dc');
  for(let i=0;i<298;i++) {
    const u=5+rand()*106,v=7+rand()*116;
    stroke(u,v,Math.min(113,u+rand()*32),v-1.9+rand()*5,.4+rand()*6.53,
      ['#d3d2ce','#e9dfd3','#fcf8f6','#cecac4','#efebe1'][i%5]);
  }
  for(let i=0;i<45;i++){
    let u=3+rand()*102,v=13+rand()*103;
    const dx=i%3?2*rand()-1:5,dy=i%3?4:1.4*rand()-.7;
    for(let j=0;j<11;j++){
      const x=u+dx+3*rand()-1,y=v+dy+3*rand()-1;
      if(x<3||x>112||y<4||y>128)break;
      stroke(u+1,v-1,x+1,y-1,.62+rand(),i%3?'#f8f5ed':'#fffcea');
      stroke(u,v,x,y,.29+rand()*.97,i%2?'#aba9a5':'#88847f');
      u=x;v=y;
    }
  }
  for(let i=0;i<4;i++){
    const x=136+32*i;
    rect(x-16,2,32,35,red);rect(x-16,4,32,31,gold);rect(x-16,6,32,27,jade);
    rect(x-15,10,30,20,blue);
    for(const s of [-1,1])for(const t of [-1,1]){
      dot(x+s*11,19.5+t*7,6,mint);dot(x+s*11,19.5+t*7,4.31,wine);
      dot(x+s*11,19.5+t*7,2.69,gold);
    }
    dot(x,19.5,13,blue);lotus(x,19.5,11.96,i*.29);
  }
  rect(118,39,136,25,jade);
  for(let i=0;i<8;i++){
    const x=129+16*i;
    rect(x-7,39.5,14,23,wine);rect(x-6,40.5,12,21,green);
    dot(x,51,7.935,blue);lotus(x,51,7.21,.257*i);
  }
  rect(118,66,50,66,green);
  for(let j=0;j<5;j++){
    const v=66+j*13,w=46-4*j,x=143-w/2;
    rect(x,v,w,12.7,wine);rect(x+1,v+1,w-2,10.6,mint);
    rect(x+2,v+2,w-4,8.9,j%2?blue:red);lotus(143,v+6.5,5.67,j*.39);
  }
  // Long broken streaks for the descending water, short facets below.
  rect(170,65,83,69,'#e2eaf5');
  for(let j=0;j<169;j++){
    const x=172+78*rand(),y=66+64*rand();
    stroke(x,y,x+.5-rand(),Math.min(132,y+27*rand()),.51+rand()*2.21,
      ['#f6fcff','#ffffff','#bdcfe8','#fafafa'][j%4]);
  }
  rect(1,136,113,25,'#d2e5e1');
  for(let j=0;j<184;j++){
    const x=4+106*rand(),y=138+21*rand();
    stroke(x,y,Math.min(111,x+12*rand()),y+.4-rand(),.6+rand(),j%2?'#f7fffe':'#adcec9');
  }
  // Painted lozenges in the shutters of the lower hall.
  rect(2,164,59,89,wine);rect(4,166,55,85,mint);rect(6,168,51,81,jade);
  rect(8,169,47,64,blue);
  for(let i=0;i<5;i++)for(let j=0;j<7;j++){
    const u=8+i*9.4,v=169+j*9.1;
    stroke(u,v,u+9.4,v+9.1,1.47,ink);stroke(u+9.4,v,u,v+9.1,1.47,ink);
    dot(u+4.7,v+4.55,3.26,(i+j)%2?gold:cream);dot(u+4.7,v+4.55,2.35,(i+j)%2?red:green);
    dot(u+4.7,v+4.55,1.03,cream);
  }
  rect(8,235,47,12,blue);
  for(let i=0;i<5;i++)lotus(13+i*9.2,241,4.995,i*.37);
  rect(63,164,51,50,'#efece6');
  for(let j=0;j<584;j++)rect(64+rand()*47,165+rand()*46,rand()*2.2,.29+rand(),j%3?'#d6d1c9':'#ffffff');
  // Individual portal stones, then the two right-to-left timber boards.
  g.textAlign='center';g.textBaseline='middle';
  function label(x,y,w,h,text,sz,bg,c){
    rect(x,y,w,h,bg);g.fillStyle=c;g.font='bold '+sz+'px "Noto Serif CJK KR",Batang,AppleMyungjo,serif';
    for(let j=0;j<text.length;j++)g.fillText(text[j],x+(j+.5)*w/text.length,y+h*.511,w/text.length-.79);
  }
  for(let j=0;j<4;j++)label(118+34*j,136,33,37,'룡문대굴'[j],31,'#efe7db','#9d3428');
  label(118,175,135,27,'殿寶雄大',24,ink,'#ffedd7');
  label(118,204,135,25,'寺國安山麟鳳',21,'#cbb782',ink);
  label(118,231,135,22,'울림폭포',19,'#e3d6ba','#864132');
  label(64,216,49,16,'안국사',14,'#efefdf',red);
  label(64,232,49,19,'9층탑',14,'#efefdf',red);
}

// Yongbyon: gate plaques in the order visible on the south elevation,
// temple door leaves, lotus beam ends and two original mural motifs.
function paintNorthwest(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill(0,0,256,256,lamps?'#000':'#493a30');
  if(lamps)return;
  const oval=(x,y,w,h,a,c)=>{
    g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const dot=(x,y,r,c)=>oval(x,y,r,r,0,c);
  const path=(v,c,t=0)=>{
    g.beginPath();g.moveTo(v[0],v[1]);
    for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
    if(t){g.strokeStyle=c;g.lineWidth=t;g.stroke();}
    else{g.closePath();g.fillStyle=c;g.fill();}
  };
  const bloom=(x,y,r)=>{
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const u=x+r*.6*Math.cos(a),v=y+r*.6*Math.sin(a);
      oval(u,v,.47*r,.31*r,a,'#eed498');
      oval(u,v,.36*r,.2*r,a,'#b14c34');
    }
    dot(x,y,r*.46,'#346365');dot(x,y,r*.23,'#ffc478');
  };
  g.textAlign='center';g.textBaseline='middle';
  for(const [x,y,w,h,title] of [[4,4,135,32,'古延州城門'],[144,4,81,32,'萬弩門'],
    [4,41,79,28,'樓柱天'],[88,41,79,28,'臺月望'],[172,41,79,28,'軒日向'],
    [4,74,79,28,'殿雄大'],[88,74,79,28,'殿光普']]){
    fill(x,y,w,h,'#926542');fill(x+1,y+1,w-2,h-2,'#c8ad87');
    fill(x+2,y+2,w-4,h-4,y===4?'#22242d':'#2b2223');
    g.font='bold '+(h-8)+'px "Noto Serif CJK KR", serif';
    g.fillStyle=y===4?'#f1efdc':'#f0d6aa';g.fillText(title,x+w/2,y+h*.466,w-6);
  }
  // Cloud-framed beast head above the connecting gallery of Chonju.
  fill(229,4,23,32,'#3b6055');fill(230,5,21,30,'#733428');
  for(const s of [-1,1]){
    g.save();g.translate(240.5,20);g.scale(s,1);
    const tan='#ecca94',black='#232c2e';
    for(let k=0;k<5;k++)oval(5.4+Math.sin(k*.89)*1.4,-7+k*3.2,3.51,2.79,k*.4,'#337675');
    path([0,-3,6,-10,9,-6,6,-1,8,3,4,7,0,7],black);
    path([0,-3,3,-5,8,-6,5,-1,2,-1],tan);
    dot(3.74,-3.1,1.29,'#8d3724');dot(3.67,-3,.81,black);
    path([1,2,3,6,4,2,6,5,6,1,9,-1,6,3],tan,1.06);
    path([0,8,4,8,8,5,9,2],tan,1.14);
    g.restore();
  }
  oval(240.5,20.7,2.8,1.61,0,'#b75f45');dot(240.5,12,1.94,'#edc579');
  // Pierced lattice, central lock and coloured lower door panel.
  for(const x of [4,47]){
    const green=x===4;
    fill(x,108,38,87,green?'#713232':'#622924');
    fill(x+2,110,34,83,green?'#487460':'#294841');
    fill(x+4,112,30,green?56:79,green?'#a5a2ab':'#666758');
    for(let i=0;i<8;i++)fill(x+4+4*i,112,1.35,green?56:79,green?'#3b4f47':'#28413e');
    for(let i=0;i<(green?12:16);i++)fill(x+4,112+5*i,30,1.5,green?'#4f5141':'#294841');
    for(const i of [124,154])fill(x+3,i,32,2.5,'#31544a');
    if(green){
      fill(x+4,171,30,20,'#7397a4');
      oval(x+19,181,14,9,0,'#345363');bloom(x+19,181,7.9);
    }
    dot(x+31,155,2.4,'#312320');dot(x+31,155,1.35,'#ebc88b');
  }
  // Flat mural silhouettes based on the guardian and cloud motifs.
  const blue='#33686d',clay='#a4402e',cream='#f5d790',ink='#402a2c';
  for(const x of [90,172]){
    fill(x,108,79,87,'#813225');fill(x+2,110,75,83,'#dfba82');fill(x+3,111,73,81,'#809082');
    for(let i=0;i<6;i++){
      const u=x+15+(i%3)*23,v=120+60*(i%2);
      oval(u,v,10,3,.1,'#a0a88a');dot(u+2,v-2,4,'#acb8a5');dot(u-4,v,4,'#b8bfaa');
    }
  }
  for(const sign of [-1,1]){
    g.save();g.translate(129,147);g.scale(sign,1);g.translate(16,sign*2);
    path([-9,5,-15,21,-8,27,-14,34,-6,35,0,21,12,35,13,26,5,5],ink);
    path([-11,23,-6,27,-10,31,-3,28,-1,21],cream);
    path([-13,-9,-8,-13,3,-17,10,-14,15,-5,12,3,8,1,11,14,6,19,-10,16,-7,0,-14,6],sign===1?clay:blue);
    path([-14,-7,-4,-11,-1,-7,5,-11,10,-10,14,-3,8,-6,6,2,-3,2,-6,-4],cream);
    for(const y of [3,7,11])path([-7,y,3,y+3,8,y+1],cream,1.7);
    path([-6,-22,-5,-15,-2,-12,2,-14,5,-20,3,-25],cream);
    path([-8,-20,-4,-26,-5,-33,0,-28,5,-31,7,-24,9,-21,-6,-21],ink);
    path([-8,-22,4,-24,8,-22],clay,2);dot(-3,-18,1.2,ink);
    path([-3,-14,2,-18,5,-13,1,-6],ink);
    path([-12,21,11,-18],ink,2);path([8,-11,17,-26,14,-16],cream,2);
    g.restore();
  }
  // A curling dragon winds across the second field.
  for(let i=0;i<=44;i++){
    const a=i*.185,x=213+Math.cos(a)*23,y=180-1.27*i+7*Math.sin(a);
    dot(x,y,2+i*.098,'#672d21');dot(x,y-1,1.5+i*.091,i%2?cream:blue);
    dot(x,y-2,i*.061,'#457566');
  }
  path([202,131,193,126,189,120,198,122,202,117,214,114,211,120,218,124,211,132],ink);
  path([204,129,194,125,193,122,201,123,208,117,206,123,214,125,210,128],cream);
  dot(203,124,2,clay);dot(203,124,.8,ink);dot(189,134,3.5,'#c7482d');
  for(const s of [-1,1])path([198,125,190,131,188,142,195,150+s*3,190,157],cream,1.5);
  fill(172,74,79,28,'#314f4b');
  for(const [y,h,c] of [[75,2,'#d5ac6c'],[80,3,clay],[84,9,'#497168'],[94,2,clay],[98,2,cream]])
    fill(172,y,79,h,c);
  for(const x of [184,211,239])bloom(x,88,9);
  // Four pairs of projecting rafter ends, soffit bars and a strip of roof tile.
  fill(4,200,111,23,'#352b28');fill(4,209,111,3,'#a45737');
  for(let i=0;i<8;i++){
    const x=10.9+i*13.8;
    fill(x-5,201,10,7,'#37665c');fill(x-3.6,202,7.2,5,'#b76c3c');
    dot(x,216,5.5,'#2d5448');dot(x,216,4,'#e3c383');dot(x,216,2.37,'#8b4130');
  }
  fill(4,228,111,23,'#343538');
  for(let i=0;i<8;i++){
    const x=4+i*13.875;
    fill(x+1,228,12.1,23,'#6f7171');fill(x+2,228,4,23,'#56585d');
    fill(x+2,228,1.45,23,'#a29e92');fill(x+5.2,228,1,23,'#434949');
    for(const y of [228,239])fill(x+5.6,y,7.6,1,'#424447');
    fill(x+1,234,4,1.35,'#404246');fill(x+1,245,4,1.35,'#414043');
  }
  // Irregularly sized blocks with individually weathered edges.
  fill(120,200,131,51,'#655d51');g.save();
  g.beginPath();g.rect(120,200,131,51);g.clip();
  let seed=171;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let row=0;row<5;row++){
    const y=200+row*10.2;
    for(let x=119-10*(row%2);x<251;){
      const w=13+random()*19,h=8.6+random(),t=1+random()*2;
      path([x+1.4,y+2,x+t+1.4,y+.6,x+w-1,y+.7,x+w,y+h-2,x+w-2,y+h,x+1,y+h],
        ['#ac9f8b','#b4a58b','#c3b4a5','#cebca0','#9d9686','#b3a391'][Math.floor(random()*6)]);
      path([x+1,y+5,x+2.8,y+1,x+w-1.7,y+1],'#efe5cd',1);
      for(let i=0;i<11;i++)dot(x+random()*w,y+random()*h,.64,'#302c242e');
      x+=w;
    }
  }
  g.restore();
}

// Cell 13. Original drawings based on the stone types, roof and
// bracket colours in the survey photographs of Anak and Jongbangru.
function paintAncientWest(g,lamps) {
  if(lamps)return;
  let state=7093;
  const random=()=>(state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const rgb=(r,v,b)=>'#'+[r,v,b].map(n=>Math.max(0,Math.min(255,Math.round(n))).toString(16).padStart(2,'0')).join('');
  function line(x,y,u,v,d,c) {
    g.lineWidth=d;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  function fleck(x,y,w,h,n,size,tones) {
    for(let i=0;i<n;i++){
      const a=x+random()*w,b=y+random()*h;
      box(a,b,size*(.38+random()),size*(.29+.83*random()),tones[i%tones.length]);
    }
  }
  // Granite with dark biotite and an irregular quartz vein.
  box(0,0,124,84,'#d7d3c9');
  for(let i=0;i<19;i++){
    let x=2+random()*37,y=9+random()*64;
    for(let j=0;j<8;j++){
      const u=x+6+4*random(),v=Math.min(80,Math.max(4,y+random()*10-4.5));
      line(x,y,u,v,2.78+3.3*random(),i%2?'#918b7b21':'#fffffe48');
      if(i%5===1)line(x,y-.84,u,v-.84,.81,'#ffffffe6');
      x=u;y=v;
    }
  }
  fleck(2,2,118,78,1900,1.24,['#67655752','#ffffffb3','#463c3157','#e6bb7e4b','#fafde98a']);
  // Coarse stones on the curtain wall. The top courses use thinner slabs.
  box(124,0,132,84,'#c8bdae');
  for(let j=0;j<26;j++){
    let x=127+random()*51,y=6+random()*67;
    for(let i=0;i<5;i++){
      const u=x+6+random()*8,v=Math.max(6,Math.min(76,y+random()*7-4));
      line(x,y,u,v,2+random()*6,j%3?'#7a624a34':'#ffffee83');
      if(j%7===0)line(x,y,u,v,.86,'#3b332d97');
      x=u;y=v;
    }
  }
  fleck(126,1,125,79,1160,1.52,['#493d3871','#f1ecdf94','#8173676c','#ffffff78','#9f9c6165']);
  // Mixed grass, short stems and dry tips.
  box(0,84,124,80,'#aabd65');
  fleck(1,86,118,73,1351,1.87,['#243e1b56','#e7d78367','#c8e46e7c','#5a8e3a80','#4260305b']);
  for(let i=0;i<740;i++){
    const x=5+114*random(),y=91+70*random();
    line(x,y,x-2+4*random(),y-.61-4*random(),.72,random()<.55?'#fffeba84':'#36461588');
  }
  // Concave pans, overlap shadows and the raised half-round tiles.
  box(124,84,132,80,'#918d84');
  for(let i=0;i<8;i++){
    const x=128+15.5*i;
    for(let k=0;k<15;k++){
      const q=k/15,a=131+23*Math.cos((q+.19)*6.28);
      box(x+k*15.5/15,86,76/72,76,rgb(a,a+1,a-3));
    }
    for(let j=0;j<4;j++){
      const y=88+18*j,h=random()*1.21;
      box(x,y+15+h,15.5,1.58,'#26283187');
      box(x,y+13.92+h,15.5,1.18,'#e9e5d7b8');
      box(x,y-.31,6.3,18.33,'#676a6a');
      box(x+1.04,y+.16,3.79,16.63,'#adaca0');
      box(x+2.63,y+.69,1.15,16.07,'#ede6cf');
      box(x+5.64,y+.18,1.46,16.88,'#4a4641');
    }
  }
  fleck(127,86,124,73,436,.86,['#24212379','#ffffff9a']);
  // Split timber and hand-laid brick in the soffit.
  box(0,164,124,44,'#7e4236');
  for(let i=0;i<160;i++){
    const x=1+96*random(),y=166+39*random();
    line(x,y,Math.min(122,x+6+46*random()),y+random()*2-1,.49+random()*.7,i%2?'#3b161453':'#e7b0853a');
  }
  box(124,164,132,44,'#504844');
  for(let j=0;j<5;j++){
    for(let i=0;i<9;i++){
      const x=128+15.5*i-(j%2)*7.75,y=168+7.2*j,a=Math.max(125,x);
      const w=Math.min(255,x+14.92)-a;
      if(w<=0)continue;
      const v=95+29*random();
      box(a,y,w,6.39,rgb(v+4,v,v-7));
      box(a,y+.22,w,.68,'#f3e7ca70');
    }
  }
  // Name only, on the explanatory card plotted in UNESCO figure 12.
  box(0,208,124,48,'#d9d6c6');
  for(const y of [214,248])box(7,y,110,1.26,'#797259');
  const ink='#30312a',a=' c0cf c5f5',l=' c0c9';
  const letters=[
    '71744316 7496d7 09e9 797f',
    '513316 5397'+l+' c3f3 3a3ece',
    '118186161b8b'+ ' c0cf',
    '11188881 1383'+l+' 94c4 97c7 2aaaaf',
    '3151 0383 25658588692825 494c 0d9c'+a,
    '21b1b62621 08e8 787f',
    '1181 111787 94c4 c0c9 2bcbcf2f2b'
  ];
  letters.forEach((ch,i)=>{
    for(const part of ch.trim().split(' ')){
      const p=Array.from(part,t=>parseInt(t,16));
      for(let j=2;j<p.length;j+=2)line(10+i*15+p[j-2]*.834,222+p[j-1],10+i*15+p[j]*.834,222+p[j+1],1.41,ink);
    }
  });
  // Restrained green and ochre end painting on weathered red beams.
  box(124,208,132,48,'#43584b');
  for(const i of [-1,1]){
    for(const [u,c] of [[16,'#d6c79c'],[14,'#75291f'],[11,'#71a391']])
      box(126,232+i*u-1,128,1.8,c);
  }
  for(let i=0;i<4;i++){
    const x=143.5+31*i;
    for(let j=0;j<8;j++){
      const k=j*Math.PI/4,a=x+Math.sin(k)*8,b=232+Math.cos(k)*8;
      line(x,232,a,b,4.59,'#352821');
      line(x,232,a,b,3.12,j%2?'#bd7a56':'#e6dbab');
    }
    box(x-3.26,228.74,6.52,6.52,'#893e33');
    box(x-1.3,230.7,2.6,2.6,'#debb79');
  }
}

// Raised gilt name and carved dates. The two dedicatory panels preserve
// different line rhythms and the date. No invented transcription.
function paintHill(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const glyph=(txt,x,y,size)=>{
    g.font='900 '+size+'px sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    for(const [dx,dy,c] of [[2,3,'#4f3b29'],[.75,1.6,'#937441'],[0,0,'#f8d782'],[-.6,-.9,'#f9e195']]){
      g.fillStyle=c;
      g.fillText(txt,x+dx,y+dy);
    }
  };
  if(!lamps)rect(0,0,256,256,'#ecebe7');
  if(lamps)g.globalAlpha=.19;
  for(let i=0;i<3;i++)glyph('해방탑'[i],41,43+78*i,60);
  if(lamps)return;
  for(const [x,lines,step] of [[83,[9,11,10,11,10,11,9,10,10,8],6.92],[168,[18,23,22,24,24,20,22,24,21,19,21,18,13],3.12]]){
    rect(x,4,82,151,'#49342d');
    rect(x+1,5,80,149,'#977559');
    rect(x+2.5,6.6,77,146,'#5e4539');
    for(let j=0;j<lines.length;j++){
      const n=lines[j],y=16+108*j/lines.length;
      for(let i=0;i<n;i++){
        const u=i*step+x+41-n*step*.5,w=step*.72;
        const style=(i+3*j)%5, c=['#ac8764','#b89568','#957057','#9d7a5e','#d2b081'][style];
        if(step<4 && style===2)continue;
        rect(u,y,w,.84,c);
        rect(u,y,.91,5.3,c);
        rect(u+w*.78,y+1.35,.82,3.44,c);
        rect(u,y+5.41,w*(.7+style*.1),.73,c);
        if(step>4)rect(u,y+2.98,w,.79,c);
      }
    }
    glyph('1945. 8. 15',x+40.5,138,9);
  }
  rect(85,162,161,89,'#cbcacc');
  g.fillStyle='#777773';g.strokeStyle='#797977';g.lineWidth=3.1;
  g.beginPath();g.moveTo(96,196);g.lineTo(115,190);g.lineTo(125,184);g.lineTo(137,184);
  g.lineTo(148,178);g.lineTo(182,178);g.lineTo(193,184);g.lineTo(206,184);g.lineTo(218,191);
  g.lineTo(235,196);g.lineTo(235,209);g.lineTo(215,214);g.lineTo(195,226);g.lineTo(186,227);g.lineTo(177,232);
  g.lineTo(151,232);g.lineTo(137,226);g.lineTo(129,226);g.lineTo(113,215);g.lineTo(96,208);g.closePath();g.stroke();
  g.font='bold 28px serif';g.fillText('1945',165,205);
}
