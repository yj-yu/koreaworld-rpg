// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintOnmu:cell===8?paintPophung:cell===9?paintMansuam
    :cell===10?paintDalmun:cell===11?paintHaegum:cell===12?paintJudun
    :cell===13?paintNaeri:cell===14?paintKamsin:cell===15?paintSongchong:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Six-petal blossoms and alternating white-edged stars on the Onmu soffit.
function paintOnmu(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000':'#695348');
  if(lamps)return;
  const circle=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();};
  let seed=121;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const flower=(x,y,r,n)=>{
    g.save();g.translate(x,y);g.scale(r,r);
    for(let i=0;i<n;i++){
      g.beginPath();g.moveTo(-.19,.19);
      g.bezierCurveTo(-.39,.36,-.35,.65,0,.98);
      g.bezierCurveTo(.35,.65,.39,.36,.19,.19);
      g.closePath();
      g.fillStyle=i%2?'#b45536':'#c06a3d';g.fill();
      g.strokeStyle='#422929';g.lineWidth=.115;g.stroke();
      g.strokeStyle=i%2?'#edc199':'#fff0d2';g.lineWidth=.061;g.stroke();
      circle(0,.58,.064,'#864432');g.rotate(Math.PI*2/n);
    }
    circle(0,0,.437,'#e8ceb3');circle(0,0,.394,'#293740');
    circle(0,0,.259,'#ae7134');circle(0,0,.113,'#f3c969');
    for(let i=0;i<8;i++){circle(.317,0,.033,'#f6cf84');g.rotate(Math.PI/4);}
    g.restore();
  };
  rect(2,2,128,128,'#c54f36');
  for(const [x,y] of [[35,35],[97,35],[35,97],[97,97]]){
    g.save();g.translate(x,y);g.rotate(Math.PI/4);
    for(const c of [0,1,2,3]){
      rect(-24,-24,48,8,'#432c2a');
      rect(-24,-23,48,1.3,'#ecaf69');rect(-24,-20.5,48,1.8,'#51705d');
      rect(-24,-18,48,.86,'#edbc67');g.rotate(Math.PI*.5);
    }
    flower(0,0,17.5,6);g.restore();
  }
  g.save();g.beginPath();g.rect(4,4,124,124);g.clip();
  for(const x of [4,66,128])for(const y of [4,66,128])flower(x,y,23,8);
  g.restore();
  rect(131,2,123,28,'#434d42');
  for(const y of [3,6,24,27])rect(131,y,123,1,'#cea563');
  for(let j=0;j<2;j++)for(let k=0;k<2;k++){
    g.save();g.translate(j?251:132,k?28:4);g.scale(j?-1:1,k?-1:1);
    for(const [i,c] of ['#372d29','#c68c45','#9d432c','#272f31','#b68552','#5b7a61','#acbea1','#304341'].entries()){
      g.beginPath();g.moveTo(i*3.18+5,0);g.bezierCurveTo(i*3.18+5,9,i*3.18+13,8,i*3.18+14,12);
      g.lineWidth=3.32;g.strokeStyle=c;g.stroke();
    }
    g.restore();
  }
  rect(131,31,45,45,'#273831');flower(153,53,20,6);
  rect(177,31,76,45,'#90503b');
  for(let i=0;i<3;i++){
    const x=190.2+24.2*i;
    circle(x,52,12.6,'#3c2d2d');circle(x,52,11,'#718366');
    flower(x,52,9.6,6);circle(x,70,2.2,'#cbab77');circle(x,35,2.2,'#dfbb82');
  }

  // Uneven bands of old red lacquer on round timber.
  rect(130,77,123,51,'#b96b51');
  for(let i=0;i<250;i++){
    const x=random()*120+132,y=77+random()*51;
    rect(x,y,.5+random()*2.1,Math.min(128-y,random()*40),i%2?'#f8dbab39':'#4b30252c');
  }
  for(let i=0;i<470;i++)rect(132+random()*118,125-random()**2*43,.47+random()*2,.75+random()*1.8,'#efe1be3b');

  // Six joined barrel-and-pan courses per patch. The horizontal laps are offset.
  const roof=(x,y,w,h)=>{
    rect(x-1,y-1,w+2,h+2,'#4d4840');
    for(let i=0;i<6;i++){
      const a=x+w*i/6;
      for(let j=0;j<3;j++){
        const z=y+j*h/3;
        const c=g.createLinearGradient(a,0,a+w/6,0);
        for(const [p,s] of [[0,'#665f59'],[.24,'#a9a79f'],[.50,'#8a8a82'],[.56,'#4b4a44'],[.69,'#a6a39c'],[.8,'#bcb9ab'],[1,'#72706a']])c.addColorStop(p,s);
        rect(a,z,w/6+.19,h/3+.22,c);
        if(random()>.47)rect(a,z,w/6,h/3,'#4d39251b');
        rect(a,z+h/3-2,w/10,1.33,'#252423a8');rect(a+w*.098,z+9,w*.068,1.91,'#3434319f');
        rect(a+w*.102,z+8,w*.052,1.09,'#c3bead');
      }
    }
  };
  roof(4,133,120,117);
  rect(129,130,124,59,'#797060');
  g.save();g.beginPath();g.rect(130,131,121,56);g.clip();
  g.translate(142,138);g.rotate(.68);
  for(let j=-4;j<4;j++)for(let i=-1;i<6;i++){
    const x=i*26+(j%2)*13,y=j*17;
    rect(x,y,25.4,16.35,['#d8c9ad','#ddcbb0','#afa695','#c2baa6','#d1c6b7'][Math.floor(random()*5)]);
    rect(x+1,y,23,.83,'#eee5d0');rect(x+1,y+15,23,.86,'#8b826b');
  }
  g.restore();
  rect(129,190,124,62,'#eeeae4');
  for(let i=0;i<5200;i++){
    const x=131+random()*118,y=131+random()*118;
    rect(x,y,random()*1.9+.34,random()*1.23+.33,random()>.45?'#43392a25':'#fff9eb36');
  }
}

// Pophung's dark pine-green lattice and leaf-shaped brackets.
function paintPophung(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000':'#514337');
  if(lamps)return;
  let seed=2841;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const outline=(a,c,l)=>{
    g.beginPath();g.moveTo(...a[0]);for(const p of a.slice(1))g.lineTo(...p);
    g.closePath();g.fillStyle=c;g.fill();if(l){g.strokeStyle=l;g.lineWidth=1;g.stroke();}
  };
  for(const [x,w,n,c] of [[4,73,2,'#62714c'],[82,66,2,'#75614a']]){
    rect(x,4,w,114,'#453521');rect(x+1,6,w-2,110,c);
    const b=w/n;
    for(let i=0;i<n;i++){
      const a=x+i*b;
      rect(a+3,9,b-6,89,'#352e21');
      for(let k=0;k<10;k++)rect(a+4+k*(b-9)/10,11,1.03,85,'#96865e');
      for(let j=0;j<22;j++){
        const v=13+j*3.81;
        rect(a+3,v,b-6,.74,j%3?'#7e7152':'#cfb27b');
      }
      for(let j=0;j<4;j++){
        const v=24.5+j*18.95;
        rect(a+2,v,b-5,2.2,'#493822');
        rect(a+2,v+.2,b-5,1,c);
      }
      rect(a+3,101,b-5,9,'#404027');rect(a+4,102,b-7,7,'#77734b');
      rect(a+b-1.5,6,1.6,109,'#3c3424');
      rect(a+.4,8,1.2,106,'#c7ae75');
      for(const y of [17,85]){
        const x=a+(i?b-7:2);rect(x,y,5,2.3,'#202420');rect(x+2,y,1.34,1.1,'#bfa570');
      }
      const z=a+(i?3:b-8);
      rect(z,75,4,5,'#2c2924');rect(z+.7,76,2,2.6,'#c2b36c');
    }
  }
  rect(151,3,101,56,'#f1e7cd');
  rect(151,61,101,57,'#b48d62');
  for(let i=0;i<14;i++){
    const x=152+i*7.05;
    rect(x,62,.88,55,'#73543d');rect(x+.85,62,.72,54,'#c3a072');
  }
  for(let i=0;i<1460;i++){
    const x=153+rand()*96,y=4+rand()*112;
    rect(x,y,.4+rand()*1.35,y>60?Math.min(117-y,rand()*17):1,rand()>.38?'#533c2428':'#fff1c826');
  }
  // The terrace faces have broken joints and irregular caps.
  rect(3,123,126,129,'#6d6353');
  g.save();g.beginPath();g.rect(3,123,126,129);g.clip();
  const levels=[124,141,163,187,206,231,251];
  for(let i=0;i<6;i++){
    let x=4-rand()*26;
    for(;x<129;){
      const w=16+rand()*20,y=levels[i]+rand()*3-2,b=levels[i+1]+rand()*4-2;
      const c=['#b1a08b','#d1bca6','#b29c82','#9d9585','#d3c1a7','#908a77'][Math.floor(rand()*6)];
      outline([[x,y+6],[x+4,y],[x+w-5,y+1],[x+w,y+5],[x+w-2,b-4],[x+w-5,b],[x+6,b-1],[x+2,b-3]],c,'#5c5345');
      outline([[x+3,y+6],[x+6,y+1],[x+w-5,y+2],[x+w-4,y+5],[x+w*.65,y+4]],'#e3d7bd81');
      outline([[x+2,b-6],[x+8,b-4],[x+w-5,b-7],[x+w-3,b-4],[x+w-6,b-1],[x+6,b-2]],'#6454426e');
      x+=w-.2;
    }
  }
  for(let i=0;i<2695;i++)rect(4+rand()*124,123+rand()*128,.28+rand()*1.75,.5+rand()*1.6,rand()>.6?'#f6edc432':'#49342145');
  g.restore();
  rect(133,123,120,77,'#505640');
  {
    const y=124;
    rect(134,y,117,25,'#5c5736');
    for(const a of [0,22])rect(134,y+a,117,1.2,'#c69f59');
    g.save();g.translate(192,y+12);
    for(let k=0;k<2;k++){
      for(let i=0;i<4;i++){
        const x=i*5+9;
        g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+12,0,x+14,9,46,6);g.bezierCurveTo(59,3,59,-4,51,-5);
        g.lineWidth=1.85;g.strokeStyle=['#cba455','#943e2f','#b4763e','#b6a87d'][i];g.stroke();
      }
      for(let i=0;i<3;i++){
        const x=i*9+6;
        outline([[x-5,-4],[x+1,-8],[x+7,-4],[x+1,0]],'#ae6b3e','#e5cd84');
      }
      g.rotate(Math.PI);
    }
    for(let i=0;i<8;i++){
      outline([[-2,2],[-3,6],[0,9],[3,6],[2,2]],i%2?'#ddbc6e':'#a9532e','#53352c');g.rotate(Math.PI/4);
    }
    g.restore();
  }
  // Mottled granite with flecks of quartz and weathered iron.
  g.save();g.beginPath();g.rect(133,150,120,49);g.clip();
  rect(133,150,120,49,'#c6c0b8');
  for(let i=0;i<3360;i++){
    const x=133+rand()*120,y=150+rand()*49,k=rand();
    const r=i<110?2.3+rand()*3.2:.51+1.28*rand();
    const c=i<110?(k<.7?'#57433821':'#ffffff2c'):
      k<.35?'#fff1f48a':k<.73?'#56423865':k<.95?'#493f4642':'#ab572aab';
    rect(x,y,r,r*(.45+.64*rand()),c);
  }
  g.restore();
  rect(133,201,120,51,'#543927');
  for(let i=0;i<4;i++){
    const x=148+29.25*i;
    for(const [y,r] of [[215,12],[240,10.8]]){
      for(const [s,c] of [[1,'#2f2a25'],[.85,'#e0c79b'],[.68,'#7b6449'],[.44,'#beaa7e'],[.20,'#5f4d39']]){
        g.beginPath();g.arc(x,y,s*r,0,2*Math.PI);g.fillStyle=c;g.fill();
      }
    }
  }
}

// Mansuam. The pale tablet is read right to left from the court.
function paintMansuam(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000':'#67503b');
  if(lamps)return;
  let seed=330;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const brush=(a,c,w)=>{
    g.beginPath();g.moveTo(...a[0]);for(const p of a.slice(1))g.lineTo(...p);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  rect(3,3,127,49,'#b59d74');rect(5,5,123,45,'#5b4537');
  rect(6,6,121,43,'#ece4c4');rect(8,8,117,39,'#dfd5af');
  for(let i=0;i<260;i++)rect(8+rand()*116,8+rand()*38,1+rand()*1.6,1,'#47382120');
  const script=[
    [
      [[4,4],[19,3],[18,10],[4,10]],[[5,5],[5,16],[4,25],[1,32]],
      [[8,12],[9,23]],[[15,12],[15,22]],[[6,17],[18,16]],[[5,23],[19,22]],
      [[11,25],[6,30]],[[14,25],[17,29]],[[22,4],[28,3],[28,10],[31,11],[33,8]],
      [[23,3],[22,10],[19,14]],[[21,15],[31,14],[29,21],[24,28],[18,31]],
      [[22,17],[25,22],[30,27],[35,29]]
    ],
    [
      [[1,9],[13,8]],[[9,3],[7,15],[1,26]],[[11,16],[6,27],[13,24]],[[11,21],[15,28]],
      [[20,2],[17,11],[13,16]],[[17,10],[17,33]],[[24,2],[27,7]],
      [[17,10],[33,9]],[[25,9],[25,29]],[[18,16],[31,15]],[[17,22],[31,21]],[[17,29],[34,28]]
    ],
    [[[2,14],[31,11]],[[17,1],[16,14],[12,23],[6,28],[1,31]],[[17,14],[22,20],[27,26],[34,29]]]
  ];
  g.lineCap='round';g.lineJoin='round';
  for(const [i,segments] of script.entries()){
    g.save();g.translate(11+38.5*i,11.3);
    for(const a of segments){
      brush(a,'#332822',i===2?3.5:2.08);
      brush(a.slice(0,2),'#2f2923',i===2?3.86:2.65);
    }
    g.restore();
  }
  for(const x of [4,73]){
    rect(x,55,66,124,'#41382b');rect(x+1.5,56,63,121,'#948163');
    rect(x+4,60,58,113,'#46382b');
    g.save();g.beginPath();g.rect(x+5,61,56,96);g.clip();
    for(let i=-16;i<20;i++){
      if(x===73){
        brush([[x+i*7+3,59],[x+i*7+89,164]],'#b0a284',1.11);
        brush([[x+i*7+2,161],[x+i*7+88,56]],'#a19473',1.09);
      }
      else if(i>=0)rect(x+5+i*3.02,60,1.02,96,'#898163');
    }
    g.restore();
    for(let i=0;i<6;i++){
      const y=61+19*i;
      if(x===73&&i>0&&i<5)continue;
      rect(x+3,y,60,2.55,'#6f5b42');rect(x+3,y,59,.7,'#c4b288');
    }
    rect(x+5,160,56,11,'#765841');
    rect(x+32,58,3,116,'#806647');rect(x+34,58,1.12,114,'#c1ae87');
    for(const y of [63,147])for(const p of [x+1,x+58]){
      rect(p,y,7,3,'#342f2a');rect(p+2,y+.8,1,.8,'#c2ad88');
    }
    for(const p of [x+27,x+39]){
      g.beginPath();g.arc(p,128,2.74,0,Math.PI*2);g.lineWidth=1.36;g.strokeStyle='#211f1a';g.stroke();
      rect(p-1.3,124,2.6,2.6,'#99836a');
    }
  }
  rect(143,3,111,64,'#cabc9b');
  for(let i=0;i<270;i++){
    const x=145+rand()*104,y=5+rand()*56;
    rect(x,y,rand()*1.2,Math.min(64-y,rand()*17),i%2?'#e5dabc65':'#66523c43');
  }
  rect(143,69,111,111,'#656254');
  for(let k=0;k<6;k++){
    const x=144+k*18;
    for(let j=0;j<4;j++){
      const y=70+27*j;
      const h=g.createLinearGradient(x,0,x+18,0);
      for(const [p,s] of [[0,'#887c65'],[.12,'#5e574b'],[.35,'#97947d'],[.46,'#d4cab0'],[.58,'#877f6d'],[.7,'#454332'],[.85,'#bcb69e'],[1,'#b2a991']])h.addColorStop(p,s);
      rect(x,y,18.2,27.3,h);
      if(rand()>.65)rect(x,y,18.1,27.1,'#625a363d');
      rect(x+11,y+23,7,1.5,'#322b23a5');rect(x+11,y+22,6,.7,'#d1cbb4');
      rect(x+3,y+7.5,8,1.3,'#4f4939');rect(x+4,y+6.4,7,1,'#decfad');
    }
  }
  rect(3,183,250,69,'#b39879');
  for(let i=0;i<230;i++){
    const x=5+rand()*242,y=185+rand()*63;
    rect(x,y,Math.min(250-x,rand()*110),rand()*1.6,i%3?'#5c463136':'#f7e0af77');
  }
  for(const x of [33,164,210]){
    for(let i=0;i<3;i++){
      g.beginPath();g.ellipse(x,201+x%13,6+i*6,1.43+i*1.23,.05,0,Math.PI*2);
      g.lineWidth=1;g.strokeStyle='#57453494';g.stroke();
    }
  }
}

// Each cliff has a different grain. The fissures receive a narrow
// reflected edge beside the shadow, and stop at changes of bedding.
function drawStrand(g,n) {
  let seed=11217+179*n;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(p,w,c)=>{
    g.lineWidth=w;g.strokeStyle=c;
    g.beginPath();g.moveTo(...p[0]);
    for(let i=1;i<p.length;i++)g.lineTo(...p[i]);
    g.stroke();
  };
  g.save();g.beginPath();g.rect(0,0,256,256);g.clip();
  fill(0,0,256,256,'#e5dfd5');
  const split=(p,w,a,b)=>{
    line(p.map(([x,y])=>[x+1,y+1.17]),w*1.27,a);
    line(p,w,b);
  };
  for(const [x,width,h]of(n===2?[[0,170,256]]:[[0,128,184],[128,128,184]])){
    g.save();g.beginPath();g.rect(x,0,width,h);g.clip();
    const red=n===0&&x===0;
    fill(x,0,width,h,red?'#efd9bf':x?'#deddd8':'#eee8dc');
    for(let j=0;j<36;j++){
      const u=x+width*rnd(),v=rnd()*h;
      const k=n===1?34:9;
      line([[u,v-k],[u-1.8,v],[u+.9,v+23]],.85+rnd()*5.62,
        ['#695c4320','#fff8da43','#ffffff34','#47372e16'][j%4]);
    }
    const fracture=(u,v,a,w,l)=>{
      const path=[[u,v]];
      let delta=0;
      for(let k=0;k<l;k++){
        if(k%3===0)delta=(rnd()-.5)*.63;
        const t=a+delta+.12*rnd(),len=1.5+8*rnd();
        u+=len*Math.cos(t);v+=len*Math.sin(t);
        if(k===7)u+=3;
        path.push([u,v]);
        if(k===6){
          const q=1-2*rnd();
          line([[u,v],[u+q*9,v+5],[u+q*12,v+5],[u+q*17,v+13]],.53,'#45383281');
        }
      }
      split(path,w,'#fffdf3a8','#48392c78');
    };
    for(let i=0;i<(red?12:9);i++){
      const angle=n===1?1.55+.12*rnd():i%2===0?.59+.39*rnd():-.55;
      fracture(x+rnd()*width,7+rnd()*(h-37),angle,.45+.66*rnd(),6+Math.floor(14*rnd()));
    }
    for(let j=0;j<(n===2?12:5);j++){
      const u=x+rnd()*width,v=rnd()*h;
      fracture(u,v,n===1?.21:-.12,.48+.48*rnd(),12);
    }
    for(let k=0;k<(n===2?2000:1100);k++){
      const u=x+rnd()*width,v=h*rnd(),s=rnd()**2;
      const c=['#fffbee88','#9f702639','#6953464c','#312a2348','#ffffffe8'][k%5];
      fill(u,v,.44+1.58*s,.49+1.95*s,c);
      if(k%14===0)fill(u+1,v+.4,2,1.83,'#93633145');
    }
    if(n===2)for(let j=0;j<44;j++){
      const u=rnd()*155,v=rnd()*238;
      for(let i=0;i<8;i++)fill(u+8*rnd(),v+12*rnd(),1+3*rnd(),1+3*rnd(),j%4?'#9e9d4f48':'#4a533e5b');
    }
    g.restore();
  }
  if(n===2){
    // The stream occupies its own patch, isolated from the granite.
    fill(170,0,86,256,'#9ecdc6');
    for(let i=0;i<175;i++){
      const u=171+rnd()*85,v=rnd()*285-31,w=.31+3.7*rnd()**3;
      const p=[[u,v],[u+2*rnd(),v+9],[u-1,v+16],[u+2,v+25],[u+5*rnd(),v+42]];
      line(p,w,['#40736f6a','#ecfff4a0','#fffdfade','#17556242'][i%4]);
    }
    for(let j=0;j<11;j++){
      const x=171+62*rnd(),y=rnd()*236;
      for(let i=0;i<16;i++)fill(x+19*rnd(),y+9*rnd(),1.07+3*rnd(),1.03+2*rnd(),'#ffffff99');
    }
  } else {
    // Grit along the rock shelf and the sand below the lookout.
    fill(0,184,256,72,n?'#e8dbc0':'#dfd3bd');
    for(let j=0;j<18;j++){
      const u=rnd()*256,v=188+64*rnd(),d=6+23*rnd();
      split([[u,v],[u+3,v+.75],[u+d,v-1.27],[u+d+4,v]],.76,'#fffaf89e','#745e4644');
    }
    for(let i=0;i<730;i++){
      const u=rnd()*256,v=184+72*rnd(),r=.25+1.53*rnd()**3;
      fill(u,v,2*r,1.08*r,i%2?'#755f4361':'#b696684d');
      fill(u,v+.28,r,.94*r,'#fff8dfa9');
    }
  }
  g.restore();
}
function paintDalmun(g,lamps) {
  if(!lamps)drawStrand(g,0);
}
function paintHaegum(g,lamps) {
  if(!lamps)drawStrand(g,1);
}
function paintJudun(g,lamps) {
  if(!lamps)drawStrand(g,2);
}

// Three studies of the ground outside the chambers. All marks are procedural.
// The neutral turf takes the hill colour and snow cover from vertex colours.
function funeraryGround(g,kind) {
  let state=[14723,27974,4897][kind];
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const stroke=(x,y,X,Y,r,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=r;g.stroke();
  };
  const fill=(p,c)=>{
    g.beginPath();g.moveTo(...p[0]);
    for(let j=1;j<p.length;j++)g.lineTo(...p[j]);
    g.fillStyle=c;
    g.fill();
  };
  const flake=(x,y,w,h,c)=>{
    const d=(rand()-.5)*h;
    fill([[x-w,y],[x-w*.45,y-h*.76+d],[x+w*.32,y-h],[x+w,y],[x+w*.28,y+h*.75],[x-w*.46,y+h+d]],c);
  };
  const flecks=(x,y,w,h,n,s,c,d)=>{
    for(let j=0;j<n;j++){
      const a=.28+rand()*s,b=.31+rand()*s*.48;
      rect(x+rand()*(w-a),y+rand()*(h-b),a,b,rand()<.45?c:d);
    }
  };
  rect(0,0,256,256,'#dcdad1');
  rect(0,0,155,155,kind===0?'#deded7':kind===1?'#e1dfdb':'#dddacf');
  for(let i=0;i<96;i++){
    const x=11+rand()*132,y=10+rand()*134;
    flake(x,y,4+rand()*7,1+rand()*4,rand()<.48?'#fdfcf634':'#70674d1a');
    for(let j=0;j<4;j++){
      const u=x-5+rand()*10,v=y-2+rand()*5;
      const len=(kind===0?5:kind===2?3:2)*rand();
      stroke(u,v,u-2+rand()*5,v-len,.57+rand(),j%2?'#685e483b':'#fffdf275');
    }
  }
  flecks(1,1,152,152,890,1.9,'#817d6948','#ffffff72');

  // A chalky worn middle with fragments of fieldstone and cereal chaff.
  rect(156,0,100,109,'#dbd4c4');
  for(let i=0;i<80;i++){
    const x=161+rand()*89,y=4+rand()*99;
    const w=.7+rand()*2.37,h=.5+rand()*1.23;
    flake(x,y+.44,w,h,'#80776c79');
    flake(x-.19,y-.47,w*.9,h*.89,rand()<.66?'#f7efe3ba':'#d2c5acbd');
    if(i%3===0)stroke(x-2,y+1.82,x+2,y-2.84,.84,'#fff0c886');
  }
  flecks(158,1,96,106,401,1.8,'#7364543e','#fff4e892');

  // Split, weathered fieldstones. The small stone in front of the Star
  // Tomb has a plain face, with no speculative text or decoration.
  rect(0,156,98,100,'#e1dfd5');
  for(let i=0;i<99;i++)flake(6+rand()*85,161+rand()*89,1+rand()*4.22,.91+rand()*2.6,rand()<.5?'#776f6029':'#fffffb55');
  for(let i=0;i<9;i++){
    let x=8+rand()*65,y=162+rand()*75;
    for(let j=0;j<4;j++){
      const u=x+1.61+rand()*4,v=y-3.3+rand()*7;
      stroke(x,y,u,v,.95,'#6a65572b');stroke(x,y-.64,u,v-.64,.68,'#ffffff58');x=u;y=v;
    }
  }
  flecks(1,157,95,97,639,1.6,'#615e5449','#fffdf2a2');

  // Old trunks, pruned ends and smooth young bark.
  rect(196,156,60,100,kind===1?'#c9beb1':'#d4c8bb');
  for(let j=0;j<36;j++){
    let x=203+rand()*46,y=159+rand()*7;
    for(let i=0;i<7;i++){
      const u=Math.max(199,Math.min(252,x+rand()*5-2.5)),v=y+7+rand()*5;
      stroke(x,y,u,v,.89+rand()*1.7,rand()<.6?'#5840346d':'#f7dfb6a8');
      x=u;y=v;
    }
  }
  flecks(198,158,56,96,142,2.3,'#67443256','#f9e6c57d');

  rect(99,156,96,100,'#c4c9af');
  for(let i=0;i<115;i++){
    const x=106+rand()*80,y=166+rand()*80;
    const a=rand()*Math.PI*2,u=Math.cos(a),v=Math.sin(a);
    const color=rand()<.37?'#687d575d':rand()<.5?'#edfabfbd':'#fffdf1a8';
    if(kind===0){
      for(let j=-1;j<2;j++){
        const r=5.21+rand()*3;
        stroke(x,y,x+r*u-2*j*v,y+r*v+2*j*u,.87,color);
      }
    } else {
      const r=4+rand()*2.34;
      fill([[x,y],[x+u*2-v*2,y+v*2+u*2],[x+u*r,y+v*r],[x+u*3+v,y+v*3-u]],color);
      stroke(x,y,x+u*r*.84,y+v*r*.84,.6,'#54543f66');
    }
  }

  // Pink petal rosettes in the orchard, seed heads and pine bud scales
  // elsewhere. This strip also supplies the highlight on close grass stems.
  rect(156,110,100,45,kind===1?'#d68ca4':'#ddcfb0');
  for(let i=0;i<(kind===1?22:46);i++){
    const x=165+rand()*81,y=119+rand()*26;
    if(kind===1){
      const a=rand()*6.28;
      for(let j=0;j<5;j++){
        const t=a+j*1.256637;
        flake(x+Math.cos(t)*3,y+Math.sin(t)*3,2.46,2.03,j%2?'#fedde5':'#fff4f1');
      }
      rect(x-1.72,y-1.4,3.44,2.8,'#e65e87');rect(x-.51,y-.7,1.11,1.06,'#f7ce69');
    }else{
      stroke(x-2,y+4,x+3,y-6,.82,'#91673972');
      for(let j=-1;j<2;j++)stroke(x+j,y-j*2,x+3+j,y-j*2-1,1.55,'#fff3d7ce');
    }
  }
}
function paintNaeri(g,lamps) {
  if(!lamps)funeraryGround(g,0);
}
function paintKamsin(g,lamps) {
  if(!lamps)funeraryGround(g,1);
}
function paintSongchong(g,lamps) {
  if(!lamps)funeraryGround(g,2);
}
