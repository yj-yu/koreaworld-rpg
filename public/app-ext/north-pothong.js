// Optional Pothong River atlas. No network textures.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintDrinks:cell===8?paintCircus:cell===9?paintMuseum
    :cell===11?paintShip:cell===13?paintMuseumB:cell===14?paintEasternStone:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  if(cell!==12)return false;
  if(!lamps){
    const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    fill(0,0,256,228,'#77766f');
    let seed=3656;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const tones=['#aaa8a0','#b6b4ac','#aba99e','#aaa8a2','#acaea9','#b1afa4'];
    for(let j=0;j<18;j++)for(let i=-1;i<9;i++){
      const x=2+i*28+(j%2)*14,y=2+j*12.1;
      fill(x+.33,y+.22,27.45,11.68,tones[Math.floor(rand()*6)]);
      fill(x+.66,y+.47,26.9,.58,'rgba(255,248,236,.36)');
      fill(x+.24,y+.75,.6,10.75,'rgba(36,32,22,.17)');
    }
    for(let i=0;i<4400;i++)fill(rand()*256,rand()*223,rand()*1.3+.3,.79,
      rand()>.47?'rgba(13,14,19,.09)':'rgba(245,246,249,.16)');
  }
  g.fillStyle=lamps?'#ffe3a2':'#e4e6d6';g.fillRect(0,231,256,25);
  return true;
}

// Original miniature reliefs in the four repeating bronze bays. Rows of
// stone joints stand in for the individual inscriptions around the hall.
function paintMuseum(g,lamps){
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const pen=(c,w,...a)=>{
    g.beginPath();g.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);
    if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  };
  const oval=(x,y,a,b,t,c)=>{
    g.beginPath();g.ellipse(x,y,a,b,t,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const wall=lamps?'#b8a07b':'#eee8df',white=lamps?'#ffe1a1':'#fff9f0',grey=lamps?'#886b46':'#bdb6a8';
  const deep=lamps?'#4a3624':'#413632',patina=lamps?'#765133':'#6c5144';
  const gold=lamps?'#a87949':'#976e55',bright=lamps?'#c29462':'#b28562';
  let seed=31861;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  r(0,0,256,256,wall);
  for(let i=0;i<4;i++){
    const x=33+63*i;
    const f=(c,w,...v)=>pen(c,w,...v.map((a,k)=>k%2?a:x+a));
    // A broken pediment and layered scrolls surround a shallow arched panel.
    f(deep,0,-27,92,-27,24,-23,20,-21,13,-15,12,-11,7,0,5,11,7,15,12,21,13,23,20,27,24,27,92,23,98,15,97,12,101,5,98,0,102,-6,99,-13,101,-15,98,-23,99);
    f(patina,0,-25,89,-25,26,-20,21,-17,15,-9,11,0,9,10,12,16,15,19,21,25,26,25,90,17,94,0,99,-18,95);
    f(bright,.84,-26,87,-26,25,-22,21,-18,15,-9,10,0,8,10,10,17,15,22,22,25,24);
    for(let k=0;k<=17;k++){
      const a=(k-8.5)*.159;
      oval(x+22.9*Math.sin(a),35.3-24.6*Math.cos(a),1.14,1.55,.3-a,gold);
      oval(x+23.5*Math.sin(a),35.3-23.6*Math.cos(a),.62,.73,-a,deep);
    }
    for(let k=-6;k<=6;k++){
      const t=k*.193;
      f(gold,.65,0,37,20*Math.sin(t),35-19*Math.cos(t));
    }
    oval(x,35,7.6,7.6,0,gold);
    oval(x,35.8,6.1,6.1,0,patina);
    for(const d of [-1,1]){
      f(gold,.89,0,97,12*d,92,21*d,84,24*d,72,24*d,31);
      for(let k=0;k<11;k++){
        oval(x+23.5*d,k*4.35+35,1.41,2.2,.56*d,gold);
        oval(x+24*d,k*4.35+35.65,.53,1.3,.56*d,deep);
      }
      for(let k=0;k<5;k++)oval(x+(21-3.75*k)*d,85+k*2.07,2.13,3.5,d*(.57-.2*k),gold);
    }
    const wind=i%2?1:-1;
    if(i<2){
      for(let k=0;k<4;k++){
        const y=24+i*5+k*3.12;
        f(k===1?bright:gold,1.18,-12*wind,y+7,-4*wind,y+4,9*wind,y+6,20*wind,y);
      }
      f(deep,1.41,-12*wind,29,-17*wind,69);
      f(gold,.72,-11*wind,29,-16*wind,69);
    }else if(i===2){
      for(let j=0;j<3;j++){
        const y=j*4.41;
        f(deep,0,-21,52+y,-15,36+y,-9,40+y,-2,25+y,2,27+y,7,37+y,10,32+y,19,47+y,20,61+y);
        f(gold,1.23,-21,52+y,-15,36+y,-9,40+y,-2,25+y,2,27+y,7,37+y,10,32+y,19,47+y);
        f(bright,.68,-10,58+y,-1,27+y,3,33+y);
      }
    }else{
      for(const a of [-14,-5,4,13]){
        f(deep,0,a-3,60,a-3,32+a/3,a+2,33+a/3,a+2,60);
        for(let j=0;j<3;j++)f(gold,.86,a-2,36+j*4+a/3,a+1,36+j*4+a/3);
      }
      f(bright,1.8,-18,42,-11,40,1,37,7,34,15,38);
    }
    f(deep,0,-20,78,-17,60,-14,63,-9,54,4,53,12,59,18,57,21,72,14,82,0,90,-13,84);
    // Distinct poses for adjacent carved groups, with raking light on the edges.
    const poses=[
      [[-12,53,-1],[11,46,1],[1,41,-1]],
      [[-14,51,1],[-5,57,1],[11,53,1],[4,47,-1]],
      [[-12,53,1],[13,50,-1],[1,54,1]],
      [[-13,51,1],[13,56,-1],[0,44,1]]
    ];
    for(const [X,Y,d] of poses[i]){
      const j=X<-4?-1:X>5?1:0;
      for(const k of [1.24,0]){
        const c=k?deep:j?gold:bright;
        oval(x+X+k,Y+k,3.61,4.38,-.27*d,c);
        f(c,2.6,X-4,Y-.92+k,X+1,Y-2+k,X+4.7,Y-1.3+k);
        f(c,6.32,X,Y+4+k,X-d*1.58,Y+11+k,X+d*1.11,Y+17+k);
        const reach=i===2?8:i===3&&j?-6:(i+j+2)%3*4.19-7;
        f(c,3.01,X-d*1.21,Y+6+k,X+d*4,Y+2+k,X+d*7.3,Y+k+reach);
        f(c,3,X,Y+6+k,X-d*5,Y+9+k,X-d*6,Y+2+k);
        f(c,4.18,X,Y+16+k,X-(i===1?6:3)*d,Y+22+k,X-4*d,Y+28+k);
        f(c,3.56,X,Y+16+k,X+(i===2?8:4)*d,Y+20+k,X+6*d,Y+(i===2?23:26)+k);
      }
      f(patina,1.24,X-3,Y+7,X+3,Y+11,X-2,Y+15);
    }
    for(let k=0;k<4;k++)f(k%2?gold:deep,1.02,-18,77+k*2.6,-4*wind,81+k*2.47,12*wind,78+k*2.71,18,82+k*1.87);
    for(let k=0;k<112;k++){
      const u=x-20+rnd()*40,v=22+rnd()*62;
      r(u,v,.56,.8,rnd()>.5?patina:gold);
    }
    for(const d of [-1,1])for(const y of [21,90]){
      oval(x+d*23.8,y,3.45,3.74,0,gold);oval(x+d*24.3,y,2.42,2.49,0,deep);
      oval(x+d*24.5,y-.29,1.16,1.34,0,bright);
    }
  }
  // Reduced landscape mosaic with granite peaks, red cloud and a pine.
  r(2,109,166,81,lamps?'#51382f':'#f4d8c5');
  oval(104,136,15.2,15.2,0,lamps?'#a4513d':'#ce755f');
  for(let i=0;i<7;i++)pen(lamps?'#735339':'#eed4ae',1.34,5,114+i*3,56,118+i*3,91,115+i*3,121,117+i*3,165,116+i*3);
  for(let i=0;i<4;i++){
    const points=[4,188];
    for(let j=0;j<=26;j++)points.push(4+j*6.2,142+11*i+9*Math.sin(j*.8+i)+rnd()*9);
    points.push(166,188);
    pen((lamps?['#6f4e45','#5d4136','#443432','#342920']:['#c99890','#c28576','#9a6a65','#765553'])[i],0,...points);
  }
  pen(deep,5,30,187,26,167,36,152,42,138,59,130);
  for(const [x,y,d] of [[29,155,-1],[40,144,1],[46,138,1],[56,134,-1],[148,171,1],[90,172,1]]){
    pen(deep,2,x,y+10,x+12*d,y-2,x+19*d,y-3);
    for(let k=0;k<9;k++)oval(x+(1+rnd()*16)*d,y-7+rnd()*8,3+rnd()*7,1.4+rnd()*2,-.1*d,deep);
  }
  for(let i=0;i<28;i++)r(5+i*5.9,112,.3,75,lamps?'#534031':'#d3a599');
  for(let i=0;i<14;i++)r(4,113+i*5.59,161,.33,lamps?'#735036':'#d8b0a1');
  // Medal on the two circular halls.
  for(const d of [-1,1]){
    pen(deep,0,209,171,212+22*d,124,212+24*d,151,212+19*d,170,212+9*d,179,212,171);
    for(let i=0;i<8;i++){
      const y=129+i*5.34,u=212+d*(20-.217*i*i);
      pen(gold,2.94,u,y,u+d*4.78,y-4.3,u+d*3.8,y+1.6,u-d*3.3,y+7);
      pen(bright,.88,u,y+1,u+d*2.96,y-2.87);
    }
  }
  for(const [rad,c] of [[9.73,deep],[8.26,gold],[6.61,patina],[4.37,bright]])oval(212,126,rad,rad,0,c);
  pen(bright,3.1,212,140,212,161,218,170,212,176,206,170,212,161);
  for(const [x,w] of [[2,65],[70,63],[136,56],[195,58]]){
    r(x,192,w,62,wall);
    if(lamps)for(let j=0;j<6;j++){
      const palette=['#e8ce99','#ceb17d','#b69b70','#aa8c5f','#bc9765','#d3b276'];
      r(x,192+10.24*j,w,10.7,palette[j]);
    }
    r(x+1,193,w-2,1,grey);r(x+1,195,w-2,1,white);
    for(let j=0;j<4;j++)r(x+1+w*j/4,195,.41,56,grey);
    for(let j=1;j<4;j++)r(x,194+j*14.3,w,.38,grey);
  }
  for(let k=0;k<8;k++)r(78,205+k*5.1,42-4*(k%3),1.49,grey);
  for(const [rad,c] of [[10.1,grey],[9.36,gold],[7.83,grey],[6.8,white],[3,patina]])oval(164,223,rad,rad,0,c);
  for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9;
    oval(164+4.55*Math.sin(a),223+4.55*Math.cos(a),1.31,2.24,-a,gold);
  }
  for(const d of [-1,1])for(let k=0;k<8;k++)oval(224+d*8,202+k*5.3,2.03,5.7,.87*d,gold);
  pen(patina,3.2,224,199,224,244);
  pen(deep,0,201,240,219,239,225,231,244,219,246,231,236,241,231,248,211,248);
}

// The recessed bronze guide shows the two drums, three curved wings,
// connecting passage, plaza and pools in the orientation seen on site.
function paintMuseumB(g,lamps){
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(c,w,...a)=>{
    g.beginPath();g.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);
    if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  };
  const oval=(x,y,a,b,t,c)=>{
    g.beginPath();g.ellipse(x,y,a,b,t,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const star=(x,y,d,c)=>{
    const points=[];
    for(let i=0;i<10;i++){
      const s=d*(i%2?.41:1);
      points.push(x+s*Math.sin(i*Math.PI/5),y-s*Math.cos(i*Math.PI/5));
    }
    line(c,0,...points);
  };
  const text=(s,x,y,size,w,c)=>{
    g.font='bold '+size+'px sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=c;g.fillText(s,x,y,w);
  };
  const shade=lamps?'#150e0c':'#462e26',warm=lamps?'#7f552a':'#b18257';
  const metal=lamps?'#533725':'#926446',gold=lamps?'#d29a48':'#e3b26e',light=lamps?'#ffd776':'#ffdd8c';
  const ground=lamps?'#211812':'#966945',wall=lamps?'#886c47':'#e7dfd6';
  r(0,0,256,256,lamps?'#000':'#7e5943');
  r(2,2,171,77,shade);r(4,4,167,73,metal);r(5,5,165,71,shade);r(6,6,163,69,ground);
  for(let i=0;i<24;i++)for(let j=0;j<2;j++){
    const a=8+6.44*i,b=7+60*j;
    for(let k=0;k<3;k++)oval(a+1.95*k,b+.86*Math.cos(i*3+k*5),.73,1.04,.38,warm);
  }
  for(let i=0;i<2;i++){
    r(76,14+46*i,58,4,shade);r(76,13+46*i,58,3.2,warm);
    line(warm,.76,63,20+i*36,143,20+i*36,155,27+i*24);
    line(shade,.63,62,28+20*i,143,28+20*i);
    for(let k=0;k<5;k++)r(82+9.76*k,23+i*27,2,4,shade);
  }
  for(let k=0;k<2;k++){
    const c=k?gold:shade,b=k?0:1.75;
    line(c,2.34,17,16+b,34,36+b,47,36+b);
    oval(17,16+b,5.35,5.35,0,c);oval(34,36+b,5.14,5.14,0,c);
    line(c,0,40,32+b,47,32+b,55,27+b,58,23+b,65,26+b,61,35+b,62,42+b,
      65,49+b,59,52+b,52,44+b,44,40+b,40,40+b);
    r(75,35+b,4.9,5.9,c);r(93,37+b,28,1.8,c);
    star(93,38+b,3.19,c);star(121,38+b,3.19,c);
    r(155,31+b,2.76,14,c);
  }
  oval(51,36,3.78,3.78,0,shade);
  for(let i=0;i<4;i++)line(shade,.92,10+i,48+i*2,19+i,40+i*3,42+i,61+i);
  // Paired deep brown doors with amber transom panes and four inset leaves.
  r(175,1,79,79,shade);r(178,4,73,73,metal);
  for(let k=0;k<4;k++){
    const x=179+k*17.94;
    r(x,5,16.88,12,shade);r(x+1.42,6.16,14.06,9.43,lamps?'#efb754':'#815a36');
    r(x+1.7,7,14,1.17,warm);
    r(x,18,16.71,58,shade);r(x+.91,18.52,14.89,56.25,lamps?'#301e11':'#7b4225');
    for(const [y,h] of [[20,32.34],[55,17.23]]){
      r(x+2,y,12.52,h,metal);r(x+3,y+1.18,10.5,h-2.22,shade);
      r(x+3.82,y+2.18,8.83,h-4.08,lamps?'#291707':'#814627');
      r(x+4,y+1.99,8.42,.83,warm);
    }
    r(x+1,18,14.46,1.16,gold);r(x+1,72.88,14.71,1.61,warm);
    r(x+(k%2?1.2:13.26),44,1.67,11.16,light);
    for(const a of [19.4,49.5,69])oval(x+2,a,.78,.69,0,gold);
  }
  // Cast seals and stars are ornament only.
  for(const x of [36.5,194]){
    for(const [d,c] of [[29.01,shade],[28.07,metal],[26.41,warm],[23.19,shade],[20.72,metal],[17.81,warm]]){
      oval(x,116,d,d,0,c);
    }
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16;
      oval(x+24.71*Math.sin(a),116+24.71*Math.cos(a),1.69,2.57,-a+.23,gold);
    }
  }
  for(const d of [-1,1])for(let i=0;i<9;i++){
    oval(36.5+19.61*d*Math.cos(.238*(i-3)),109+i*3.01,1.43,3.22,.59*d,gold);
  }
  star(36.5,99.21,6.39,gold);
  for(let i=0;i<9;i++){
    const a=(i-4)*.25;
    line(gold,.68,36.5,104,36.5+16.71*Math.sin(a),105+13.28*Math.cos(a));
  }
  line(shade,0,21,117,29,113,34,116,42,109,51,116,52,124,20,124);
  line(gold,1.21,21,118,34,118,41,117,51,118,48,121,31,121,23,123,46,124);
  line(gold,2,20,126,24,131,35,133,49,130,53,127);
  star(194.8,117.4,21.32,shade);star(194,116,20.83,gold);
  star(194,116.5,15.58,metal);
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;
    line(light,1,194,116,194+18.58*Math.sin(a),116-18.58*Math.cos(a));
  }
  for(let j=0;j<6;j++)for(let i=0;i<6;i++){
    const x=73+i*14.72,y=82+j*11.35;
    r(x,y,14.78,11.4,lamps?'#261611':(i+j)%3===0?'#a25043':'#904534');
    r(x+.13,y+.07,.62,11.27,shade);r(x,y,14.3,.58,shade);
    r(x+.57,y+1.13,13.03,.48,metal);
  }
  r(227,83,25,68,lamps?'#ffcc78':'#fff7d8');
  r(230,85,19,61,lamps?'#ffeab6':'#fffdf0');
  // The same proper name appears above the public doors and on the gate.
  r(1,152,254,38,wall);
  const title='조국해방전쟁승리기념관';
  text(title,128.6,172.65,21.7,244,shade);
  text(title,127.82,171.2,21.7,244,lamps?'#9e6632':'#ad764d');
  r(5,191,122,25,metal);
  text('1950-1953',67.1,205.3,18.7,113,shade);
  text('1950-1953',66,203.74,18.7,113,light);
  r(130,191,124,25,lamps?'#28120d':'#864534');
  for(const [x,s] of [[159,'1950'],[225,'1953']]){
    text(s,x+.8,205,19.8,50,shade);
    text(s,x,203.75,19.8,50,light);
  }
  r(2,219,126,34,metal);
  for(let i=0;i<14;i++){
    const x=3+8.96*i;
    line(gold,1.78,x,245,x,226,x+6.86,226,x+6.86,242,x+3.31,242,x+3.31,232,x+4.19,232);
  }
  for(const y of [223,248])r(2,y,126,1.62,light);
  r(130,218,124,36,wall);
  for(let i=0;i<9;i++)r(132+14.9*i,220,.87,32,lamps?'#423120':'#b7a793');
  for(const y of [222,249])r(132,y,120,1.24,lamps?'#493a24':'#c6b8a8');
}

// Pothong cell 11. The museum vessel has painted marks, no lit display.
function paintShip(g,lamps) {
  const block=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  if(lamps){block(0,0,256,256,'#000');return;}
  const line=(x,y,u,v,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  const paint='#969fa8',shade='#505c66',dark='#24313d';
  block(0,0,256,256,paint);
  // Chamfered corners and a hard offset shadow are visible on the bow.
  // The larger 2 continues below the other letters across a rubbing strip.
  const paths={
    G:[[.94,.27,.94,.19,.81,.088,.188,.088,.079,.192,.079,.812,.19,.921,.779,.921,.921,.812,.921,.54,.564,.54],[.89,.54,1.027,.54]],
    E:[[.982,.09,.087,.09,.087,.918,.983,.918],[.089,.49,.591,.49]],
    R:[[.086,.999,.086,.087,.766,.087,.921,.215,.921,.398,.755,.501,.09,.501],[.751,.501,.921,.625,.921,.999]],
    '2':[[.066,.242,.247,.102,.744,.102,.909,.243,.909,.409,.765,.54,.291,.54,.122,.707,.122,.912,.98,.912]],
    P:[[.085,.99,.085,.08,.772,.08,.914,.212,.914,.466,.778,.574,.09,.574]],
    U:[[.088,.051,.088,.803,.219,.932,.786,.932,.919,.803,.919,.051]],
    B:[[.088,.072,.088,.928,.766,.928,.911,.807,.911,.617,.768,.508,.088,.508],[.071,.079,.768,.079,.912,.182,.912,.399,.768,.508]],
    L:[[.085,.022,.085,.926,.951,.926]],
    O:[[.243,.081,.775,.081,.915,.214,.915,.803,.766,.919,.229,.919,.089,.808,.089,.211,.243,.081]]
  };
  const mark=(key,x,y,w,h,t)=>{
    g.lineJoin='bevel';g.lineCap='butt';
    const edge=t>4?[[2.7,2.9,t+1.14,'#1b1b24'],[0,0,t,'#ebe8df']]
      :[[.56,.73,t+2.05,'#192028'],[0,0,t,'#eceee8']];
    for(const [dx,dy,width,c] of edge)for(const path of paths[key]){
      g.beginPath();
      for(let j=0;j<path.length;j+=2){
        const X=x+dx+path[j]*w,Y=y+dy+path[j+1]*h;
        if(j===0)g.moveTo(X,Y);else g.lineTo(X,Y);
      }
      g.lineWidth=width;g.strokeStyle=c;g.stroke();
    }
  };
  block(0,37,255,.75,'#9099a3');
  block(0,38,255,.58,'#aab2b8');
  mark('G',10,7,39,33,6.28);
  mark('E',73,7,39,33,6.28);
  mark('R',133,7,36,33,6.28);
  mark('2',188,5,53,68,9.75);
  for(let i=0;i<6;i++)mark('PUEBLO'[i],9.9+i*25.5,88,16.5,22,2.88);

  // A recessed porthole and two horizontal grilles.
  const circle=(x,y,r,c)=>{
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  for(const [r,c] of [[19.6,shade],[18.2,'#bdc3c7'],[16.4,dark],[12.3,'#485762']])
    circle(26,142,r,c);
  circle(22,139,8.7,'#586a75');
  line(15,137,21,132,2.2,'#afb8b5');
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    circle(26+18*Math.cos(a),142+18*Math.sin(a),.933,shade);
  }
  block(50,124,32,35,shade);
  for(let i=0;i<7;i++){
    block(52,126+4.38*i,28,3,'#2a3943');
    block(52,126+4.38*i,28,1.17,'#a3acb1');
  }
  for(const x of [103,149]){
    circle(x,141,14.32,shade);
    circle(x,141,12.81,'#1e2429');
  }
  block(103,127,46,28,shade);block(103,128.4,46,25.2,'#1d2429');
  for(let i=0;i<7;i++)block(101+8*i,128.3,1.74,25.5,'#adb3b2');
  block(100,155,52,1.08,'#c1c5bf');

  // The dark glass sits below a broad sun hood, with a pale river reflection.
  block(169,81,87,69,'#27343c');
  for(let i=0;i<12;i++){
    const c=['#243039','#26333c','#2c3a44','#303f46','#37474e','#3d4c53',
      '#43525a','#48575e','#50616a','#586970','#63747a','#6b7b80'][i];
    block(171,83+i*5.33,83,5.65,c);
  }
  block(172,122,80,7,'#495860');
  line(198,144,241,84,1.26,'#63737a');line(203,146,246,86,.84,'#65767e');

  // Pale paving on the quay. One repeating patch is four by four stones.
  block(0,164,86,92,'#918b82');
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const x=3+i*20,y=167+j*21.5;
    const color=['#cac5b8','#b9b6ae','#c6c3ba','#d0c9bc','#c4bfb3'][(i*7+j*3+i*j)%5];
    block(x+.5,y+.54,19.21,20.67,color);
    block(x+.62,y+.52,18.83,.92,'#ddd8ce');
    block(x+1,y+1,.64,20,'#d9d2c7');
  }
  // Slightly different welded plates and salt staining below the sills.
  block(86,162,81,94,paint);
  block(88,166,78,41,'#96a0a9');block(90,209,75,43,'#939da7');
  block(89,206,75,1,'#8b959e');block(89,207,75,.72,'#aeb7bb');
  block(126,165,.73,41,'#89939b');block(99,208,.73,44,'#87939c');
  block(127,165,.51,41,'#b2b9bc');block(100,208,.51,44,'#aeb3b5');
  for(let i=0;i<13;i++)block(91+(i*53)%71,211,.73,5+(i*43)%20,'#8c96a0');

  // Small ribs on the nonslip gangways and ripples within the low enclosure.
  block(169,152,87,48,'#848891');
  for(let i=-4;i<15;i++){
    const x=173+6*i;
    if(x>=172&&x<=249){
      line(x,156,x+3,164,1.2,'#b9bab2');
      line(x+3,164,x,172,1.15,'#5e666b');
      line(x,177,x+3,185,1.2,'#bbbcb3');
      line(x+3,185,x,193,1.15,'#5e666b');
    }
  }
  block(172,174,81,2,'#656d70');
  block(172,176,81,1,'#c2c6c4');
  block(169,201,87,55,'#3e595a');
  for(let i=0;i<93;i++){
    const x=171+(i*23.84)%78,y=208+(i*7.97)%42;
    line(x,y,x+1+(i*31)%6,y+.46*Math.cos(i),.55+i%3*.3,
      i%4===0?'#647775':i%2?'#405f62':'#344d50');
  }
}

// The drink stand. The wall lettering uses hand-built strokes so it does
// not depend on a cursive Korean typeface being present on the device.
function paintDrinks(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();
  };
  const stroke=(pts,c,b)=>{
    g.beginPath();g.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    g.strokeStyle=c;g.lineWidth=b;g.stroke();
  };
  // Pink glazed strips, narrow mortar and a deeper joint every other row.
  const tiles=(x,y,w,h,n,r)=>{
    const colors=['#dda79d','#e4afa3','#dda89e','#e2aba3','#e3b1a7','#dfaca3'];
    fill(x-2,y-2,w+4,h+4,lamps?'#180e0c':'#523d3b');
    if(lamps)return;
    const a=w/n,b=h/r;
    for(let j=0;j<r;j++)for(let i=0;i<n;i++) {
      const u=x+i*a,v=y+j*b;
      fill(u+.22,v+.16,a-.38,b-(j%2?1.31:.47),colors[(i*5+j*2+(i*j)%5)%6]);
      fill(u+.33,v+.33,.45,b-.97,'#fff5e662');
    }
  };
  tiles(4,4,248,51,64,5);
  tiles(4,170,66,80,18,8);
  g.lineJoin='round';g.lineCap='round';
  const sign=[
    [[1,7,7,3,12,4,10,11,2,12,1,7],[19,1,15,13],[15,8,22,6],[6,16,4,21,11,21,19,19]],
    [[12,2,9,8,2,12],[10,7,17,10],[0,16,9,15,20,13],[10,15,8,22]],
    [[2,6,10,3,18,2,15,11],[6,12,4,19],[11,11,10,18],[0,20,10,19,20,17]],
    [[8,1,9,3],[2,7,7,6,13,4],[8,6,6,9,1,13],[6,9,11,12],[13,9,18,8],[20,1,17,13],[12,14,6,15,4,19,8,22,14,20,15,17,12,14]],
    [[2,4,11,2,9,6,3,7,1,12,11,10],[17,1,15,12],[17,5,21,4],[16,9,20,8],[11,14,6,15,4,19,8,22,14,20,15,17,11,14]],
    [[13,2,8,2,4,5,6,8,12,8,16,5,13,2],[1,13,11,12,20,10],[5,17,15,15,13,20,4,22,5,17]],
    [[3,4,15,2,14,6,4,7,3,12,17,10],[7,12,5,20],[13,11,11,19],[0,21,11,19,20,18]],
    [[2,5,8,4,13,3],[8,5,7,8,1,13],[7,8,12,11],[13,8,18,7],[20,1,17,12],[6,16,17,14,15,20,4,22,6,16]]
  ];
  for(let i=0;i<sign.length;i++){
    const jade=i<3;
    g.save();
    g.translate(jade?10+23*i:132+(i-3)*23.15,jade?24.8:15.3);
    g.transform(.91,-.017,jade?-.132:-.18,jade?.82:1.19,jade?1.6:2.7,0);
    const edge=jade?'#133d34':'#14234f';
    const ink=jade?'#1a7967':'#203f97';
    const layers=lamps?[[0,4.4,'#6a6058'],[0,2.51,jade?'#306155':'#35487e']]
      :[[2.26,6.12,'#2919247a'],[1.12,5.624,edge],[0,5.09,'#fff6ea'],[0,3.18,ink],[0,1.92,jade?'#377f6e':'#344a9a']];
    for(const [offset,size,c] of layers)for(const path of sign[i]){
      stroke(path.map((v,k)=>k%2?v+offset:v),c,size);
    }
    g.restore();
  }
  // Swept metallic eaves between the two enamel names.
  for(const [width,c] of (lamps?[[1.55,'#846029']]:[[2.8,'#70493c'],[1.82,'#d3aa66'],[.75,'#fff5cf']])){
    const arch=(x,y,w,h)=>{
      g.beginPath();g.moveTo(x,y);
      g.bezierCurveTo(x+w*.55,y+h*.45,x+w*.72,y+h*.41,x+w*.89,y+h*.21);
      g.bezierCurveTo(x+w*.83,y+h*.58,x+w*.71,y+h*.75,x+w*.61,y+h*.75);
      g.bezierCurveTo(x+w*.46,y+h*.75,x+w*.2,y+h*.26,x,y);
      g.strokeStyle=c;g.lineWidth=width;g.stroke();
    };
    arch(59,8,61,16);arch(71,19,61,15);
    stroke([84,24,97,31,105,34,113,35,123,35,127,34,123,38,114,39,104,37,95,32],c,width);
    stroke([103,37,115,44,128,47,244,49],c,width);
    stroke([78,13,90,14,96,12,98,10,99,14],c,width);
  }

  // Seven illustrated panels from an interior photograph.
  fill(2,60,252,104,lamps?'#251206':'#694431');
  const glyphs={
    주:[62,8,20,34,127,8,8], 원:[50,74,54,122,18,32,62], 료:[62,2,62,32,62,20,127],
    보:[34,62,34,62,8,8,127], 리:[122,10,122,66,66,122,2],
    흰:[34,122,50,74,50,122,32,62], 쌀:[42,42,43,86,62,2,62,32,62],
    흑:[8,62,20,20,127,62,2], 맥:[117,85,87,117,62,2,2]
  };
  const label=(s,x,y,h,c)=>{
    if(typeof s==='string' && glyphs[s[0]]){
      const [word,num]=s.split(' '),a=Math.round(x-word.length*4-(num?6.5:0));
      for(let j=0;j<word.length;j++){
        const rows=glyphs[word[j]],b=Math.round(y-rows.length*.5);
        for(let r=0;r<rows.length;r++)for(let k=0;k<7;k++)if(rows[r]&(64>>k))fill(a+8*j+k,b+r,1,1,c);
      }
      if(num)label(num,x+8.4,y,6.21,c);
      return;
    }
    g.fillStyle=c;g.font='bold '+h+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,30);
  };
  const rows=[['보리','100%'],['보리 70%','흰쌀 30%'],['보리 50%','흰쌀 50%'],['보리 30%','흰쌀 70%'],
    ['흰쌀','100%'],['보리 80%','흰쌀 20%','흑맥주','13°'],['보리 80%','흰쌀 20%','흑맥주','11°']];
  for(let i=0;i<7;i++){
    const x=4+i*35.6,u=x+16.7;
    fill(x,62,33.6,100,lamps?'#837c51':'#ddd7bd');
    fill(x+1,63,31.6,98,lamps?'#455d32':'#327c3a');
    for(let j=0;j<20;j++){
      const op=.85*Math.sin((j+.65)*Math.PI/20);
      fill(x+1,63+j*4.9,31.6,5.05,'rgba(230,215,67,'+op+')');
      fill(x+1,63+j*4.9,11,5.05,'rgba(245,236,191,'+(.53-.023*j)+')');
    }
    for(let k=0;k<4;k++){
      const a=x+3+k*7;
      stroke([u+(k-2)*1.8,145,a,101+k*2,a+4,92+k*2],'#ecdb777d',.6);
      for(let h=0;h<6;h++)stroke([a,102+h*3,a+(h%2?2:-2),98+h*3],'#fff0bb9c',.68);
    }
    label(i+1,u+.44,72.8,15,'#fff4d4');
    label(i+1,u,72,15,'#b2221e');
    label('주원료',u,85,7.6,'#1b2344');
    rows[i].forEach((s,j)=>label(s,u,(i===0||i===4?96+j*13:94+j*8.81),i===0||i===4?7.7:6.3,'#531e15'));
    const y=i<5?123:129,h=154-y;
    fill(x+4,154,23,3,'#15281c75');
    stroke([x+20,y+6,x+25,y+5,x+28,y+9,x+28,y+h-7,x+25,y+h-5,x+21,y+h-6],'#d3d7c8',2);
    fill(x+5,y+1,18,h,'#ceccb3');
    fill(x+6,y+5,16,h-6,['#9b3d0d','#c25708','#c76a0d','#db7c12','#eba327','#3a1c14','#321b19'][i]);
    fill(x+7,y+h-5,14,2,'#4d140e66');fill(x+7,y+5,1.75,h-9,'#ffe4b370');
    fill(x+16,y+5,1.32,h-9,'#ffdf8f4d');fill(x+20,y+5,1.43,h-8,'#200d0555');
    fill(x+5.5,y,17.2,5.7,'#f3e1c8');dot(x+10,y+5,2.15,'#f1dfc3');
    for(let j=0;j<6;j++)dot(x+7+j*2.55,y,1.6,'#fff8e5');
    if(lamps)fill(x,62,33.6,100,'#25100379');
  }

  // Dark bronze window glass catches the park and the street opposite.
  fill(77,168,80,85,lamps?'#2a1a10':'#655349');
  if(!lamps){
    for(let j=0;j<10;j++)fill(78,174+j*7,78,7,'rgba(177,200,211,'+(.68-.051*j)+')');
    for(let j=0;j<5;j++){
      const x=78+j*13,y=203+4*Math.cos(j*2.11);
      fill(x,y,12.7,29,'#927c659a');
      for(let k=0;k<3;k++)for(let i=0;i<4;i++)
        fill(x+1+2.93*i,y+2+k*5,2.27,3.4,'#4d4d4ea7');
    }
    for(let j=0;j<29;j++){
      const x=80+j*2.53,y=219+6.4*Math.sin(.48*j)+3.47*Math.sin(7.45*j);
      fill(x,y,2.33,242-y,'#35433985');
      for(let i=0;i<3;i++){
        const v=i*3.4+(j*7+i*3)%4;
        dot(x,y+v,1.95+i*.52,(j+i)%2?'#34372cb3':'#495238bd');
      }
    }
    fill(78,233,78,14,'#4439318c');
    fill(78,175,78,9,'#33261fd9');
    for(let j=0;j<4;j++)stroke([79,207+j*8.6,155,205+j*8.3],'#f0e8ce20',.68);
    for(let k=0;k<4;k++){
      fill(80+k*19.3,171,1.6,80,'#392f2b');
      fill(81+k*19.3,171,.6,80,'#f6deb0');
    }
    fill(79,191,77,.88,'#241f1d');fill(79,232,77,.86,'#241f1d');
    fill(80,186,75,4,'#fffbfc1f');
  } else for(let k=0;k<4;k++){
    fill(81+19*k,187,14,39,k===1?'#62422b':'#433225');
    fill(82+19*k,186,8,1,'#c58f55');
    fill(81+19*k,233,15,3,'#98774d');
  }
  fill(162,168,37,85,lamps?'#24180f':'#3d312c');
  fill(165,170,31,77,lamps?'#584127':'#504137');
  for(let j=0;j<6;j++){
    fill(166,174+11*j,29,9.8,lamps?'#432718':'#372f2b');
    fill(167,174+11*j,8,10,lamps?'#352416':'#726258');
  }
  if(!lamps){
    for(let i=0;i<13;i++)dot(165+i*2.5,214+3.82*Math.sin(i*4.13),2.4,'#252f23a9');
    fill(164,186,33,26,'#edddaa0e');
    stroke([166,191,196,204],'#f8e5bc2f',1.7);
  }
  fill(164,190,33,1,lamps?'#1b0c06':'#a98863');
  fill(204,168,49,31,lamps?'#070807':'#302d2c');
  if(!lamps)for(let j=0;j<12;j++)fill(205,170+j*2.25,47,.79,'#a29d90');
  fill(204,204,49,21,lamps?'#000':'#9e806b');
  if(!lamps)for(let i=0;i<10;i++)fill(205+i*4.8,205,4.25,19,'#e3d6bf');
  fill(204,230,21,22,lamps?'#ffdfa0':'#ffefd9');
  fill(230,230,23,22,lamps?'#705234':'#f4eedd');
}

// Orchestra theatre. Amber bands in the second atlas represent the pools of
// light below each column, at the capitals and in the two entrance niches.
function paintCircus(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const point=(x,y,r,c)=>{
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();
  };
  const stroke=(x,y,r,a,b,c,w)=>{
    g.beginPath();g.arc(x,y,r,a,b);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  const line=(x,y,u,v,c,w=1)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  const bloom=(x,y,r,c)=>{
    for(let k=0;k<8;k++){
      const a=Math.PI*k/4;
      point(x+r*.7*Math.cos(a),y+r*.7*Math.sin(a),r*.27,c);
    }
    point(x,y,r*.34,c);
  };
  const shell=(x,y,r,c,s)=>{
    stroke(x,y,r,Math.PI,Math.PI*2,c,1.25);
    line(x-r,y,x+r,y,c);
    bloom(x,y-r*.32,r*.34,c);
    for(const k of [-1,1]){
      line(x,y,x+k*.65*r,y-r*.28,c,.83);
      line(x+k*.21*r,y-r*.12,x+k*.46*r,y-r*.46,c,.87);
      point(x+k*.47*r,y-r*.46,r*.08,s);
    }
  };
  const chalk=lamps?'#ebbb5d':'#f6f0df',warm=lamps?'#c68f41':'#ded6c3';
  const ochre=lamps?'#865425':'#b79780',brown=lamps?'#613b14':'#997765';
  const cold=lamps?'#251609':'#8d8176',shadow=lamps?'#281909':'#6c554a';
  const to=lamps?'#f6b942':'#d3a74e',off=lamps?'#080604':'#362c27';
  for(const x of [4,43]){
    const divided=x>4;
    fill(x-2,2,38,158,ochre);
    fill(x,5,34,30,lamps?'#916029':'#b6a086');
    fill(x,34,34,7,lamps?'#ae6727':'#a9846a');
    for(const [r,c,w] of [[15.8,brown,3.8],[15.2,chalk,2.1],[13.8,shadow,1.6],[12.6,warm,.8]]){
      stroke(x+17,35.5,r,Math.PI,Math.PI*2,c,w);
    }
    shell(x+17,33.5,9.1,warm,chalk);
    fill(x+15,17,4,4,shadow);fill(x+15.4,15.6,3.2,4.1,chalk);
    for(const dx of [0,30.4]){
      fill(x+dx,35,3.6,120,lamps?'#985c25':'#dbdbd3');
      fill(x+dx,132,3.6,22,lamps?'#f4c76f':'#d7d4ca');
      fill(x+dx,36,3.6,9,lamps?'#e2aa52':'#b7b2aa');
    }
    fill(x+3.5,41,27,109,shadow);
    fill(x+4.3,42.4,25.5,106.7,lamps?'#100c06':'#342e28');
    if(!lamps){
      for(let j=0;j<27;j++)fill(x+5,44+3.8*j,24,3.87,'rgba(165,147,135,'+(.44-.012*j)+')');
      fill(x+5,61,24,1,'#382d29b0');fill(x+6,95,22,.8,'#242522');
      fill(x+5,111,24,38,'#1c2e2cd8');
      for(let j=0;j<8;j++) {
        const a=x+5+j*3.06,h=19+((j*j+7*x)%21);
        fill(a,124-h,2.92,h,j%2?'#252b26b9':'#3b3b37cd');
        for(let k=0;k<5;k++)point(a,121-h+k*4.9,1.15+j%2*.5,j%3?'#1e2a23a1':'#414439af');
        if(j>4)continue;
        const d=x+5+j*4.5,e=56+4*Math.sin(j);
        fill(d,e,4.21,22,'#9b878343');
        for(let k=0;k<4;k++)fill(d,e+k*4.91,3.25,3,'#443e3e52');
      }
      // Reflections of crowns and sky only reach the top half of the pane.
      for(let j=0;j<22;j++){
        const u=x+8+(j*5.1)%18.7,h=77+4.1*Math.sin(j*1.98)-4*Math.cos(j*.17);
        point(u,h,1.31+j%4*.39,j%3?'#28322b81':'#45524885');
      }
      for(let k=0;k<7;k++)line(x+5,55+k*8.2,x+28.8,51+8.48*k,'#f4e5ce1e',.73);
      fill(x+5.8,43,1,105,'#d4d2cc69');fill(x+27.5,43,.62,105,'#d7d0b84c');
    } else {
      fill(x+5,44,24,7,'#281906');fill(x+6,45,23,2,'#5e3617');
      fill(x+6,138,22,6,'#140d06');
    }
    if(divided) {
      fill(x+2.8,83.8,28.3,17,ochre);fill(x+3,84.1,28,1.4,chalk);
      fill(x+3.7,86,26.6,2,brown);fill(x+3.4,99.4,27,2.5,chalk);
    }
    fill(x+3.7,40,26.6,1.4,warm);
    fill(x+.1,148.1,33.8,2,brown);
    fill(x+.1,156,33.8,2,warm);
  }
  // Cast-stone pilaster, edge lighting and the darker side reveal.
  fill(81,2,22,158,lamps?'#925c25':'#d4d1c7');
  for(let j=0;j<25;j++){
    fill(82,154-3*j,20,4,'rgba(255,230,161,'+(lamps?.98*Math.exp(-j*.14):.04)+')');
    fill(82,4+j*2.5,20,3,'rgba(255,207,114,'+(lamps?.62*Math.exp(-j*.19):.017)+')');
  }
  fill(81,3,4,155,lamps?'#44290e6b':'#4a4a412e');
  fill(100,3,3,155,lamps?'#ffe39d28':'#fffced35');
  for(let k=0;k<8;k++)fill(83,16+k*18,18,.6,lamps?'#66170019':'#69655d32');
  fill(2,164,23,89,lamps?'#6c4218':'#a7a197');
  for(let j=0;j<10;j++)fill(3,247-j*4,21,5,'rgba(248,188,90,'+(lamps?.63*Math.exp(-j*.23):.025)+')');

  // The arc crown has a relief fan inside and a wider hood outside.
  fill(108,2,51,64,lamps?'#976127':'#af937e');
  shell(133.5,50,22,warm,chalk);
  stroke(133.5,51,23.8,Math.PI,2*Math.PI,shadow,1.2);
  fill(108,53,51,1.2,brown);
  fill(108,57,51,2.2,warm);
  for(const x of [165,210]){
    const lobby=x===165;
    fill(x-1,2,43,64,lobby?(lamps?'#815124':'#c09f82'):ochre);
    if(lobby){
      for(let k=0;k<16;k++)fill(x,3+k*3,41,3.25,'rgba(255,208,102,'+(lamps?.97*Math.exp(-k*.18):.06)+')');
      fill(x+1,61,39,1,brown);
    } else {
      stroke(x+20,24,15,Math.PI,2*Math.PI,warm,2);
      stroke(x+20,24,12,Math.PI,2*Math.PI,chalk,.85);
      for(const a of [4,34])fill(x+a,24,2,41,warm);
      for(const a of [7.5,31.5])fill(x+a,24,1,41,warm);
      point(x+20,25,5,warm);bloom(x+20,25,4.8,chalk);
    }
  }

  // Repeating foliage in the recessed frieze below the upper cornice.
  fill(108,71,87,33,ochre);
  fill(109,72,85,30,brown);
  fill(110,73.7,83,27,lamps?'#89541d':'#a98771');
  for(const k of [-1,1]){
    const x=151.5;
    for(const j of [-1,1]) {
      g.beginPath();g.moveTo(x,87);
      g.bezierCurveTo(x+k*11,87+j*22,x+k*21,87-j*12,x+k*31,87);
      g.lineWidth=1.7;g.strokeStyle=chalk;g.stroke();
      line(x+k*17,87+j*3,x+k*25,87+j*7,chalk,1.5);
      point(x+k*28,87+j*7.1,1.55,warm);
    }
    bloom(x+18*k,87,3.8,chalk);bloom(x+32*k,87,3.1,chalk);
  }
  bloom(151.5,87,6.9,chalk);point(151.5,87,1.7,to);
  fill(199,71,54,33,lamps?'#683f17':'#b99585');
  stroke(226,99,15.35,Math.PI,Math.PI*2,warm,3.1);
  stroke(226,99,11.35,Math.PI,Math.PI*2,brown,2.1);
  fill(200,72,3,31,chalk);fill(249,72,3,31,chalk);
  fill(200,72,52,2,warm);fill(200,98,52,4,chalk);
  bloom(226,95,3.7,chalk);

  // Brass rails and recessed wooden panels on the outer double doors.
  fill(108,109,47,69,lamps?'#120903':'#40281f');
  for(const x of [110.2,131.7]){
    fill(x,110,20.1,66,lamps?'#1e1007':'#733f2b');
    for(const [y,h] of [[114,28],[146,20]]){
      fill(x+2.5,y,15,h,lamps?'#2d1707':'#966849');
      fill(x+3.75,y+1.2,12.6,h-2.5,lamps?'#120904':'#4c271c');
      fill(x+5,y+2.55,10.1,h-4.8,lamps?'#291205':'#794736');
    }
    bloom(x+10.1,128,3.8,lamps?'#382107':'#bc8851');
    fill(x+.3,170,19.4,4.2,lamps?'#4c2d10':'#c39a57');
  }
  // Pink metal dome sheets and the edging to both tiers of roof.
  fill(202,109,51,68,lamps?'#3e0a0a':'#ce5b6a');
  for(let j=0;j<16;j++)fill(203,109+j*4.25,49,4.32,'rgba(247,192,187,'+(lamps?.011:(.35-.018*j))+')');
  for(let j=0;j<6;j++)fill(203,117+j*10.5,49,.9,lamps?'#330c08':'#843b4c64');
  fill(203,109,2.6,68,lamps?'#1e0406':'#7e3240');
  fill(206,109,1.7,68,lamps?'#41120c':'#f4a099');
  fill(157,108,41,71,lamps?'#865522':'#a29f95');
  for(let i=0;i<8;i++)fill(159,110+i*8.5,37,7.99,lamps?'#906232':'#dad6cc');

  // Side windows beyond the low connecting gallery.
  fill(107,181,66,72,ochre);
  for(let j=0;j<6;j++)fill(108,185+j*12.55,64,1,warm);
  fill(113,184,5,68,warm);fill(161,184,5,68,warm);
  fill(121,192,37,48,shadow);
  fill(122.8,194,33.5,43.5,lamps?'#211509':'#4a463e');
  fill(124,194,30.5,17,lamps?'#392509':'#787068');
  fill(138.6,191,2,50,warm);fill(121,210,36,2,warm);
  fill(117,239,45,3,chalk);
  fill(28,164,69,49,lamps?'#000':'#929295');
  if(!lamps)for(let i=0;i<590;i++){
    const x=30+(i*29.773%64),y=166+(i*17.829%44);
    fill(x,y,1.3,.79,i%2?'#d9dddf2e':'#3b3d4524');
  }
  fill(28,218,69,35,lamps?'#704116':'#f3efe7');
  for(let j=0;j<4;j++){
    fill(31+j*16.4,223,8,24,lamps?'#bd7d2d':'#f9f4ee');
    fill(39+j*16.4,222,2,26,lamps?'#532d13':'#9f8c78');
  }
  fill(177,181,31,72,lamps?'#432509':'#ddd8cf');
  for(let j=0;j<15;j++)fill(179,247-4*j,27,4.26,'rgba(255,211,131,'+(lamps?.97*Math.exp(-j*.15):.055)+')');
  const light=['#ffefae','#ebbd68','#cd974c','#895b27','#e2a437','#fff1bc'];
  const pigment=['#fff7e7','#f3ece0','#eddfd0','#dac9bb','#dbad53','#ffefc4'];
  for(let i=0;i<6;i++)fill(213+i%2*20,181+Math.floor(i/2)*24,19,23,lamps?light[i]:pigment[i]);
}

// The bronze and concrete palette leaves this cell to the mountain scenes.
// Light grain on the carved face, coarser weathering on the backs of stones.
// Pixel bounds are shared with eastern-stone.mjs.
function paintEasternStone(g,lamps) {
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  rect(0,0,256,256,lamps?'#000':'#c7c3b6');
  if(lamps)return;
  let seed=4679;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const line=(p,w,color)=>{
    g.beginPath();
    for(let i=0;i<p.length;i+=2){
      if(i)g.lineTo(p[i],p[i+1]);
      else g.moveTo(p[i],p[i+1]);
    }
    g.strokeStyle=color;g.lineWidth=w;g.stroke();
  };
  const grain=(x,y,w,h,n)=>{
    const chips=['#716d666b','#9a937ba3','#554f4277','#fffdf8bf','#fffef9a3','#817e75a3'];
    for(let i=0;i<n;i++){
      const u=x+(w-1.5)*r(),v=y+(h-1.35)*r();
      rect(u,v,.26+1.13*r(),.35+.92*r(),chips[(r()*chips.length)|0]);
    }
  };
  rect(0,0,134,212,'#e0dfda');
  rect(135,0,121,119,'#ddd9cd');
  rect(0,212,134,44,'#d4c5ad');
  rect(193,119,63,68,'#c8e4df');
  rect(193,187,63,69,'#bcbfbb');
  for(let i=0;i<140;i++){
    const x=r()*107,y=r()*200;
    line([x,y,x+9,y+.73,x+14,y+1.6,x+22,y+2.9],.4+3*r(),i%3?'#b0b3a114':'#ffffff2b');
  }
  // Fine scoring between the carved folds. The position of a stroke is in
  // metres above the natural rock ledge beneath the two feet.
  const scratch=(p,w,c)=>line(p.map((a,i)=>i%2?208-204*a/4.84:67+126*a/2.96),w,c);
  const thread=(p,w=.68)=>{
    scratch(p,w+.54,'#867f718f');
    scratch(p.map((q,j)=>j%2?q+.014:q),w*.89,'#fcf8e9c4');
  };
  for(const s of [-1,1]){
    thread([s*.043,4.187,s*.14,4.232,s*.211,4.219,s*.245,4.184],1.29);
    scratch([s*.052,4.057,s*.095,4.082,s*.169,4.096,s*.219,4.082],1.14,'#685f50ce');
    thread([s*.09,4.024,s*.169,4.047,s*.211,4.038],.44);
    scratch([s*.054,3.96,s*.095,3.951],.93,'#685f50bf');
    thread([s*.31,4.132,s*.355,4.192,s*.367,4.13,s*.335,3.979,s*.347,3.896],.84);
  }
  scratch([-.124,3.839,-.063,3.83,0,3.844,.063,3.83,.123,3.841],1.29,'#766956bd');
  thread([-.089,3.794,0,3.783,.085,3.799],.57);
  for(const [a,b] of [[2.98,.28],[2.85,.39],[2.54,.54],[2.33,.61],[2.1,.59],[1.83,.59],[1.54,.59],[1.25,.59],[.96,.59],[.68,.57]]){
    const p=[];
    for(let i=-7;i<=7;i++){
      const u=i/7;
      p.push(.032+u*b*.7,a+u*u*b*.327+u*b*.084);
    }
    thread(p);
  }
  for(let k=0;k<5;k++){
    const x=.666+k*.037,y=2.066-k*.054;
    thread([x,y,x+.026,y-.108,x+.012,y-.169],.56);
  }
  for(let k=0;k<3;k++){
    const x=-.49+k*.055;
    thread([x,3.19,x-.016,3.27,x+.007,3.345],.49);
  }
  grain(1,1,132,210,3201);
  // Split granite, long feldspar bands and shorter iron stained seams.
  for(let i=0;i<38;i++){
    const x=137+18*r(),y=4+r()*99,d=3+r()*7;
    const p=[x,y,x+13,y+d*.69,x+31,y+d*.67,x+42,y+d,x+66,y+d*.49,x+85,y+d*.82,x+99,y+d*.57];
    line(p,i%3?.81:3.2,i%2?'#aea38b6e':'#fffdf889');
    if(i%4===1)line(p.map((q,j)=>j%2?q+1.15:q),1.12,'#82776562');
  }
  for(let i=0;i<6;i++){
    const a=152+16*i-4*r(),b=3+27*r();
    line([a,b,a-4,b+13,a+1,b+24,a+8,b+62,a+7,b+82],.77,'#6358486c');
  }
  grain(136,1,119,117,1561);
  for(let i=0;i<22;i++){
    const u=2+110*r(),v=215+35*r();
    line([u,v,u+6,v-1.25,u+14,v+.34,u+19,v+.13],.57,'#69553b99');
  }
  grain(1,214,130,41,586);
  for(let i=0;i<115;i++){
    const x=196+r()*56;
    if(i<64){
      const y=190+r()*25;
      line([x,y,x+1,y+7,x-2,y+21,x+.36,y+39],.3+1.67*r(),i%3?'#65757269':'#fff9e798');
    }
    const y=123+r()*58,a=196+43*r();
    line([a,y,a+7,y-1,a+9,y+.38,a+15,y-.12],.42+1.21*r(),i%3?'#fbffffb3':'#70a2a397');
  }
  grain(196,189,59,66,415);
  // Only this strip is sampled by the falling water shader.
  rect(135,120,57,136,'#f2fbff');
  for(let i=0;i<143;i++){
    const x=139+49*r(),y=121+126*r(),d=5+(252-y)*r();
    const c=i%3===1?'#a2c3d575':i%5?'#fcffffe3':'#c0dfe8dd';
    line([x,y,x-.73,y+.42*d,x+.62,y+.69*d,x,y+d],.32+1.51*r(),c);
  }
}
