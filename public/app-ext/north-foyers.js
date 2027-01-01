// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintAncient:cell===8?paintAncientEdge:cell===9?paintAncientGate
    :cell===10?paintAmnok:cell===11?paintAmnokEdge:cell===12?paintAmnokGate
    :cell===13?paintPhyong:cell===14?paintPhyongEdge:cell===15?paintPhyongGate:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Original 256 px finishes for the Seopohang field trenches. Colours and
// the arrangement of shell lenses are interpretive, not a sampled section.
function ancientBrush(g,seed){
  let n=seed;
  const rand=()=>(n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296;
  const rect=(x,y,w,h,t)=>{g.fillStyle=t;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,w,t)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.lineWidth=w;g.strokeStyle=t;g.stroke();
  };
  function shape(p,t){
    g.beginPath();g.moveTo(...p[0]);
    for(let j=1;j<p.length;j++)g.lineTo(...p[j]);
    g.fillStyle=t;g.fill();
  }
  function sand(x,y,w,h,N,scale=1){
    for(let i=0;i<N;i++){
      const d=scale*(.4+1.59*rand());
      rect(x+w*rand(),y+h*rand(),d,d*(.32+.76*rand()),['#38251647','#fff9dc99','#88573452','#fff6e763'][i%4]);
    }
  }
  function shell(x,y,w,h,t){
    shape([[x-w,y],[x-.66*w,y-.88*h],[x,y-h],[x+.83*w,y-.67*h],[x+w,y],[x+.13*w,y+.56*h],[x-.6*w,y+.37*h]],t);
    line(x-.74*w,y-.13*h,x+.25*w,y+.28*h,.65,'#6747378e');
  }
  return {rand,rect,line,shape,sand,shell};
}

function paintAncient(g,lamps){
  if(lamps)return;
  const {rand,rect,line,shape,sand,shell}=ancientBrush(g,9273);
  rect(0,0,256,256,'#a77852');
  // Continuous layers loop at the ends of the texture.
  const wave=(x,i)=>Math.sin(x*Math.PI/64+i)*2.53+Math.cos(x*Math.PI/32-i)*1.4;
  const layers=[[19,'#6f512f'],[41,'#7c5635'],[57,'#976343'],[82,'#ab7951'],
    [96,'#bb9062'],[115,'#ceb599'],[134,'#a47754'],[142,'#8e5d40'],
    [156,'#bda180'],[184,'#956c4e'],[211,'#ab7c55'],[247,'#96673d'],[269,'#84583e']];
  let previous=[[0,0],[256,0]];
  for(const [i,[y,c]]of layers.entries()){
    const edge=Array.from({length:65},(_,j)=>[j*4,Math.min(256,y+wave(j*4,i)+Math.sin(Math.PI*j/16)*3.82+(j%64?rand()*4:2))]);
    shape(previous.concat(edge.slice().reverse()),c);previous=edge;
  }
  for(let i=0;i<483;i++){
    const x=3+rand()*231,y=5+rand()*242,d=2+rand()*17;
    line(x,y,x+d,y+rand()*4-2,.49+rand()*1.73,i%3?'#f4c68c42':'#3824134c');
  }
  for(let i=0;i<22;i++){
    let x=13+rand()*226,y=5+rand()*36;
    for(let j=0;j<4;j++){
      const X=Math.max(2,Math.min(252,x+rand()*6-4)),Y=y+rand()*8;
      line(x,y,X,Y,1.7-.29*j,j%2?'#4b311ca1':'#5f452c76');x=X;y=Y;
    }
  }
  for(let i=0;i<394;i++){
    const x=6+244*rand(),j=i%4?5:8;
    const y=(j===5?105:149)+wave(x,j)+(rand()-.5)*(i%7===0?97:17);
    const w=.87+rand()*3.8;
    shell(x,y,w,.655*w,['#f1e0c7','#ceac7c','#dbcfb5','#baa485','#675d4a'][i%5]);
  }
  for(let i=0;i<92;i++){
    const x=8+rand()*240,y=180+rand()*67;
    shell(x,y,1.22+4.54*rand(),1.04+3.54*rand(),['#59423587','#857e6599','#bba382bf'][i%3]);
  }
  sand(1,1,251,251,5316);
}

function paintAncientEdge(g,lamps){
  if(lamps)return;
  const {rand,rect,line,shape,sand,shell}=ancientBrush(g,45116);
  rect(0,0,128,128,'#fbfaf5');rect(128,0,128,128,'#d4ccc1');
  rect(0,128,128,128,'#ffffff');rect(128,128,128,128,'#94806a');
  for(let i=0;i<97;i++){
    const x=5+rand()*114,y=4+119*rand(),d=.8+rand()*3.2;
    shell(x,y,d,d*.76,i%2?'#eee1c2ba':'#95765a80');
    const a=135+rand()*98,b=8+rand()*110;
    line(a,b,a+rand()*17,b+rand()*7-4,.66+rand()*.8,i%3?'#614d3e41':'#f4e8ce99');
  }
  for(let i=0;i<183;i++){
    const x=10+rand()*107,y=142+rand()*110,d=rand()*.9+.24;
    for(let j=0;j<4;j++){
      const a=x-2+j;
      line(a,y,a-3.5+rand()*7.5,y-3-rand()*9,d,['#73753f31','#e3d67c6d','#32522d25','#baca5e2c'][j]);
    }
  }
  for(let i=0;i<478;i++){
    const x=135+rand()*114,y=135+rand()*114,a=1.4+rand()*5;
    shape([[x-a*.81,y],[x-a*.54,y-a*.87],[x+a,y-a*.2],[x+a*.52,y+a*.52],[x-a*.42,y+a*.79]],
      ['#38271db6','#624e46d4','#c89761d7','#968777a0','#e1c4985c'][i%5]);
    line(x-a*.6,y,x+a*.58,y-.33*a,.46,'#ffe3af5a');
  }
  sand(1,1,251,125,2048,.83);
  sand(129,132,122,118,961,.83);
}

// Three ceramic bodies, a veined stone face and radial shell ribs.
function paintAncientGate(g,lamps){
  if(lamps)return;
  const {rand,rect,line,shape,sand}=ancientBrush(g,8324);
  rect(0,0,256,61,'#b17149');rect(0,61,256,65,'#b78d67');
  rect(0,126,256,40,'#ae5736');rect(0,166,126,90,'#998975');rect(126,166,130,90,'#ebddc6');
  for(let i=0;i<39;i++){
    const x=5+6.39*i;
    line(x,9,x+3,14,2.59,'#683923');line(x-.3,8,x+3.31,13,1.03,'#e5c490');
    line(x+2,22,x+4.6,25,2.31,'#613923');line(x+2.4,22,x+5,24.47,.88,'#d6945a');
  }
  for(const y of [5,17,19,30,35,83,88,113,117,139,154]){
    line(1,y,255,y,.91,y>119?'#67311a52':'#713d25ba');
    line(1,y+1.7,255,y+1.7,.94,y>119?'#f3bf7646':'#f4d39bbd');
  }
  for(let i=0;i<24;i++){
    const x=9+i*9.95;
    for(let j=0;j<3;j++){
      const u=x+1.74*j;
      for(const [a,b,c,d]of [[u,67,u+9,80],[u+8,90,u-6,108]]){
        line(a,b,c,d,1.09,'#613716dc');line(a+.85,b,c+.85,d,.58,'#eecda0cc');
      }
    }
  }
  for(let i=0;i<107;i++){
    const x=7+rand()*98,y=177+rand()*67;
    line(x,y,x+rand()*16,y-6+rand()*8,.63+rand()*2,i%5?'#f2e0c13d':'#3f362983');
  }
  for(let i=0;i<=32;i++){
    const x=131+3.73*i,y=171+.022*(x-191)**2;
    line(191+(x-191)*.16,250,x,y,.63+.62*rand(),i%2?'#88695174':'#ffffeffa');
  }
  for(let i=0;i<9;i++){
    const y=182+i*6.63,w=53-i*4.4;
    for(let j=-8;j<8;j++)line(191+j*w/8,y+.118*j*j,191+(j+1)*w/8,y+.118*(j+1)**2,.86,'#c29d69a6');
  }
  sand(1,1,252,252,3516,.97);
}

// Art theatre, Sinuiju. Original small mosaic scenes in the broad colours
// visible in the two outer panels. No photograph, typeface or image file.
function paintAmnok(g,lamps) {
  let seed=1982;
  const random=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const color=(y,t,...cs)=>{
    const c=g.createLinearGradient(0,y,0,t);
    cs.forEach((s,i)=>c.addColorStop(i/(cs.length-1),s));
    return c;
  };
  // Each argument after the starting point is a line, quadratic or cubic.
  const curve=(ink,width,x,y,...legs)=>{
    g.beginPath();g.moveTo(x,y);
    for(const l of legs) {
      if(l.length===2)g.lineTo(...l);
      else if(l.length===4)g.quadraticCurveTo(...l);
      else g.bezierCurveTo(...l);
    }
    if(width){g.strokeStyle=ink;g.lineWidth=width;g.stroke();}
    else {g.fillStyle=ink;g.fill();}
  };
  const shape=(ink,...q)=>curve(ink,0,...q);
  const oval=(c,x,y,a,b,r=0)=>{
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,Math.PI*2);g.fill();
  };
  const sky='#c8ebe8',cloud='#fffeee',grass='#669d31',leaf='#347044',
    jade='#258589',indigo='#23496c',lapis='#1a3858',gold='#ffca42',sun='#fff6aa',
    blue='#3275ac',wine='#90271c',red='#dc3e25',blush='#fc8757',shadow='#c27855',
    warm='#fac494',lit='#ffdbab',hair='#302435',ivory='#fffaea',cool='#aad1d1';
  const head=(x,y,a,k,bun)=>{
    g.save();g.translate(x,y);g.rotate(a);g.scale(k,k);
    shape(shadow,-3,2,[3,3],[2,9],[-2,10]);
    oval(hair,-.8,-1,5.6,6.7,-.25);
    if(bun)oval(hair,-5,-3,2.8,2.8);
    shape(warm,1,-5,[5,-4,4,0],[5.6,2],[4.2,2.5],[3.8,6.5,1.5,6],
      [-3,5.6,-4,1],[-2,1],[-1,-.5]);
    shape(lit,2,-3,[4,-2],[3,5.2],[1,2.5]);
    curve(wine,.68,1.2,.2,[2,-.35,3,.2]);
    curve(red,.65,1.8,3.4,[3.2,3.4]);
    curve('#6a4241',.8,-4,-3,[-1,-6,2,-5]);
    g.restore();
  };
  const blossom=(x,y,c,r)=>{
    for(let j=0;j<5;j++){
      const a=j*1.25664;
      oval(c,x+r*Math.cos(a),y+r*Math.sin(a),.78*r,.86*r,a);
    }
    oval(gold,x,y,.57*r,.57*r);
  };
  for(let side=0;side<2;side++){
    g.save();g.translate(4+side*74,4);g.beginPath();g.rect(0,0,70,248);g.clip();
    fill(color(0,120,'#51a9d0',sky,cloud),0,0,70,248);
    shape('#fffce6cb',-3,44,[12,41,33,12,47,29],[56,29,67,19,80,23],[80,28],[48,36],[0,54]);
    shape('#8dc2ce',0,79,[16,70],[28,41],[32,53],[44,49],[58,65],[68,57],[75,76],[75,166],[0,166]);
    shape(cloud,18,69,[28,41],[32,53],[44,49],[58,65],[41,54],[36,59],[27,50]);
    if(!side){
      shape('#d4912b',10,75,[49,54,73,55],[75,113],[5,125]);
      for(let j=0;j<45;j++){
        const x=18+random()*52,y=65+random()*48;
        curve(gold,1.25,x,y,[x-5,y-8,x+2,y-13]);
      }
      shape(leaf,-4,45,[14,52,24,95,74,107],[75,250],[-4,250]);
      shape('#6ab974',0,76,[23,93,33,111,72,123],[64,128],[3,111]);
      curve(lapis,2.9,-4,47,[9,10,10,12,45,2],[59,-7]);
      for(let j=0;j<85;j++){
        const x=random()*73,y=20*random()-x*.35+13;
        oval([leaf,'#285639',jade,'#90b652'][j%4],x,y,5,2.3,random()*2.5);
      }
      for(let j=0;j<9;j++)blossom(random()*62,12+random()*15,'#ffdfb3',.95);
    }else{
      shape('#a1bdcb',0,78,[45,62],[75,34],[75,124],[0,126]);
      shape('#6397b7',0,118,[44,84],[75,91],[75,129],[0,148]);
      shape(blue,0,126,[70,117],[70,225],[0,225]);
      for(let j=0;j<60;j++)fill(j%3?'#7bbacc':'#b9dcd9',random()*70,127+random()*82,2+random()*9,.9);
      shape(grass,-3,220,[12,211,24,215,45,201],[72,184],[72,250],[0,250]);
      // A billowing banner and ribbons follow the high diagonal in the photograph.
      shape(jade,24,53,[36,38,37,8,61,10],[70,4],[72,26],[61,23],[45,25,42,59,24,53]);
      shape('#73a652',40,28,[52,14,54,6,72,12],[77,18],[62,16,55,22,40,28]);
      shape(indigo,23,54,[23,46,32,48,39,30],[37,51,36,55,23,54]);
      curve(lapis,1.35,9,97,[69,9]);
      curve('#f4f5ed',5.5,-4,84,[18,87,48,43,74,58]);
    }
    if(!side){
      // Layered skirts and ribbon sleeves of a dance group.
      shape(lapis,14,105,[30,116],[32,167],[5,169]);
      shape(blue,15,112,[18,114],[10,163],[6,163]);
      shape(red,12,95,[20,90],[31,96],[47,87],[50,90],[40,103],[28,104],[25,119],[13,117]);
      shape(blush,12,96,[29,95],[26,101],[15,108]);
      shape(ivory,18,94,[23,101],[28,94],[25,100],[28,111],[19,101]);
      oval(warm,49,86,2.5,5,.8);
      head(20,90,-.18,.91,true);
      shape(indigo,43,158,[60,159],[68,195],[44,205],[26,198]);
      shape(blue,52,162,[60,159],[68,194],[61,196]);
      shape(red,42,148,[47,142],[59,145],[63,160],[49,165],[39,157]);
      shape(ivory,46,144,[51,151],[56,143],[53,151],[62,162],[51,155]);
      g.save();g.translate(52,138);g.scale(-1,1);head(0,0,.03,1,false);g.restore();
      shape(wine,20,140,[37,142],[54,185],[8,178]);
      shape(gold,19,125,[26,123],[37,124],[51,128],[60,120],[64,125],
        [53,140],[33,134],[32,146],[19,145],[17,137],[10,158],[5,155]);
      shape(sun,25,125,[32,130],[55,133],[64,123],[57,134],[51,136],[33,133]);
      shape(red,19,125,[27,132],[33,123],[30,132],[41,151],[34,146],[25,135]);
      head(26,119,-.16,1.06,true);
      for(let j=0;j<10;j++)blossom(47+random()*16,114+random()*9,j%2?gold:ivory,1.5);
      shape(wine,15,167,[34,171],[42,190,50,207,53,213],[35,229,18,220,5,217],[11,197]);
      shape(red,19,171,[29,170],[46,218,38,225,14,214],[18,199,14,186,19,171]);
      curve(blush,1.7,24,180,[19,212]);
      curve('#fc6829',2,29,184,[37,214]);
      shape(cool,13,162,[17,155],[31,155],[39,162],[58,164],[56,171],[35,171],[35,178],[15,175]);
      shape(ivory,16,158,[34,157],[39,163],[55,164],[56,167],[39,169],[34,166],[30,174],[18,173]);
      head(22,149,-.2,1.13,true);
      shape(red,16,156,[25,163],[30,155],[31,163],[41,179],[34,177],[27,167],[26,181],[21,177],[24,165]);
      curve(warm,4,54,167,[63,155]);
      for(let j=0;j<4;j++)blossom(59+random()*7,149+random()*10,ivory,1.34);
    }else{
      // Three original figures, with a high raised sleeve, pale trousers and blue skirt.
      shape(lapis,42,100,[59,93],[68,150],[37,149]);
      shape(lapis,47,108,[39,102],[25,75],[30,72],[43,90],[57,98]);
      shape(indigo,50,107,[51,136],[60,137],[57,104]);
      shape(ivory,41,93,[50,103],[54,93],[48,112]);
      oval(warm,26,72,2.1,5,-.36);
      g.save();g.translate(49,87);g.scale(-1,1);head(0,0,-.29,1.12,false);g.restore();
      shape('#bcd6cc',20,138,[37,135],[47,203],[38,206],[26,165],[27,214],[17,214]);
      shape(ivory,18,141,[25,140],[23,207],[18,205]);
      shape(ivory,28,141,[34,142],[46,199],[43,201]);
      shape(lapis,16,211,[26,211],[25,216],[8,216]);
      shape(wine,22,120,[36,118],[42,136],[31,148],[18,145]);
      shape(red,21,121,[16,130],[4,127],[3,134],[16,141],[28,128],[34,148],[36,137],[30,120]);
      shape(ivory,24,118,[30,126],[35,119],[31,134]);
      head(27,111,-.12,1.04,false);
      shape(gold,38,126,[49,112],[68,122],[65,135],[52,125]);
      shape(shadow,42,182,[54,188],[56,211],[51,211]);
      shape(warm,42,181,[47,181],[47,211],[43,211]);
      shape(lapis,37,161,[55,158],[67,193],[39,196],[32,189]);
      shape(blue,40,164,[52,163],[54,193],[39,193]);
      shape(cool,36,138,[48,132],[55,136],[66,151],[57,166],[35,166],[29,148]);
      shape(ivory,35,137,[48,135],[55,136],[63,149],[56,155],[51,146],[53,161],[39,161],[35,147],[25,160],[20,155]);
      head(44,129,-.1,1.22,true);
      shape('#b62d21',39,135,[47,144],[52,136],[49,145],[52,157],[45,151],[45,145]);
      curve(warm,3,22,157,[29,165,36,149]);
      for(let j=0;j<7;j++)blossom(30+random()*7,149+random()*7,j%2?red:'#ffefbd',1.05);
    }
    for(let j=0;j<190;j++){
      const x=random()*72,y=(side?204:215)+random()*(side?49:39)+7*Math.sin(x*.09);
      oval([leaf,grass,'#abc346','#8ab73f'][j%4],x,y,1+random()*3,1+random()*2,random());
      if(j%23===1)blossom(x,y,sun,.9);
    }
    for(let y=0;y<248;y+=3){
      fill('#37364024',0,y,70,.48);
      for(let x=(y%2)*1.5;x<70;x+=3){
        fill(random()>.5?'#fff9d91f':'#2f3c5019',x,y,2.63,2.64);
        fill('#42382525',x,y,.43,3);
      }
    }
    if(lamps){
      fill('#000000bd',0,0,70,248);
      fill(color(0,247,'#f6aa6026','#d59e4e0a','#a3905e13','#ecbc8722'),0,0,70,248);
    }
    g.restore();
  }
  // Brass framed double doors, a transom with warm light and a side-light.
  for(const [x,y,w,h,n]of [[152,5,100,125,2],[152,137,100,36,4],[152,181,100,70,3]]){
    fill(lamps?'#060807':'#463930',x-2,y-2,w+4,h+4);
    for(let i=0;i<n;i++){
      const u=x+i*w/n,d=w/n;
      fill(lamps?'#0d0a06':'#976c43',u,y,d-1,h-1);
      fill(lamps?'#0f0a05':'#5b4534',u+1,y+2,d-3,h-3);
      const bg=lamps?color(y,y+h,'#d79a47','#62442a','#291e18','#191315'):
        color(y,y+h,'#322e2e','#4b443a','#252c2a','#433d35','#302826');
      const low=y===5?16:4;
      fill(bg,u+3,y+3,d-6,h-low-2);
      if(y===5){
        fill(lamps?'#140e09':'#745337',u+2,y+h-14,d-4,10);
        fill(lamps?'#271803':'#b79c6f',u+2,y+h-14,d-4,1);
      }
      if(!lamps) {
        shape('#9cbec221',u+3,y+3,[u+d-6,y+3],[u+3,y+h*.79]);
        fill('#dfd2b94b',u+3,y+4,1,h-low-6);
        fill('#dfd2b94b',u+d*.6,y+4,.8,h-low-6);
        if(y===5)fill('#ba9871',u+2,y+3,1,h-low-1);
      }
      fill(lamps?'#ffe8a4':'#c9b589',u+6,y+h*.15,d*.35,1);
      fill(lamps?'#d9ac6d':'#978169',u+d*.7,y+h*.15,d*.16,.9);
      if(y===181){
        fill(lamps?'#231606':'#655a4f',u+2,y+h*.3,d-4,2);
        fill(lamps?'#362414':'#423e37',u+d*.5,y+h*.32,1.8,h*.58);
      }
    }
  }
}

// The upper curtain wall. The blue bays and four white strips per side
// are fairly clear. The sky, avenue reflections and lit panes are estimates.
function paintAmnokEdge(g,lamps) {
  const f=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const tone=(y,h,...a)=>{
    const c=g.createLinearGradient(0,y,0,y+h);
    a.forEach((t,i)=>c.addColorStop(i/(a.length-1),t));return c;
  };
  let seed=4;
  const r=()=>(seed=Math.imul(1566083941,seed)+353>>>0)/4294967296;
  const glass=lamps?tone(4,126,'#031b2c','#142839','#212c30','#07151d'):
    tone(4,126,'#87d3f4','#6ec3ee','#5dbae6','#5ab2db','#5097b7');
  f(glass,5,3,246,128);
  if(!lamps){
    for(let i=0;i<65;i++){
      const x=210*r()+30,y=16+31*r()+Math.sin(x*.092)*7;
      g.fillStyle='#f0ffff10';g.beginPath();g.ellipse(x,y,5+r()*21,r()*3,-.13,0,Math.PI*2);g.fill();
    }
    for(let x=8;x<247;x+=5){
      const h=4+5*r(),y=130-h;
      f('#2f55622e',x,y,4,h);
      for(let i=0;i<h;i+=2.6)f('#d4f0ed22',x+1,y+i+1,1.5,.8);
    }
    for(let j=0;j<55;j++){
      const x=44+26*r(),h=9+8*Math.sin(Math.PI*(x-44)/26),y=130-r()*h;
      f('#123d484c',x,y,3+r()*3,2+r()*5);
    }
  }
  for(let i=0;i<22;i++){
    const x=7+i*11,opal=[1,7,9,11].includes(i);
    if(opal)f(lamps?'#445f69':tone(4,126,'#fafefe','#ddf8ff','#fbfdfb','#dfedee'),x,4,11,126);
    for(let j=0;j<7;j++){
      const y=4+18*j;
      if(lamps&&!opal){
        if((j===1||j===4||j===6)&&r()<.39 || j===3&&i===15){
          f(j===6?'#90754e':'#514838',x+.5,y+.8,10,17);
          f('#d49456',x+2,y+1,7,.8);
          f('#18191845',x+1,y+13,9,5);
        }else if(j%2)f('#6198a51e',x+1,y+1,9,16);
      }
      if(!lamps&&!opal)f(r()>.46?'#2863811c':'#e0fff712',x+.6,y+.3,10,17.3);
      f(lamps?'#0a1214':opal?'#98b0b7':'#326d8b',x,y,11,.79);
      if(!lamps)f('#defffc62',x+1,y+1,10,.53);
    }
    f(lamps?'#080d12':opal?'#80a9bf':'#2e6b8c',x-.52,4,1.04,126);
    if(!lamps)f('#aedce478',x+.77,4,.51,126);
  }
  // Recessed coffer, brass perforated screen and two small solid emitters.
  const grey=lamps?'#1c1812':'#c3bbaa';
  f(grey,3,137,162,49);
  for(let i=0;i<6;i++){
    const x=5+26.3*i;
    f(lamps?'#090905':'#847f77',x,138,26,47);
    f(lamps?'#403525':'#d8d1c4',x+1,140,24,44);
    f(lamps?'#806337':'#c8c3b6',x+3,142,20,40);
    f(lamps?'#46311d':'#767573',x+10,144,6,36);
    f(lamps?'#ffe0a2':'#fff9de',x+11,145,4,34);
  }
  f(lamps?'#080605':'#816645',4,192,161,61);
  for(let x=5;x<165;x+=8)for(let y=193;y<252;y+=10){
    for(const [dx,dy] of [[0,0],[4,5]]){
      f(lamps?'#57452e':'#ad9266',x+dx,y+dy,4,5);
      f(lamps?'#dc9e55':'#403831',x+dx+.8,y+dy+1,2.4,3);
    }
  }
  f(lamps?'#080605':'#715140',173,138,79,82);
  for(let x=174;x<251;x+=9.5){
    f(lamps?'#281e14':'#b49465',x,140,7.5,78);
    f(lamps?'#080805':'#4f4337',x+1,145,5.5,68);
    f(lamps?'#235161':'#33636a',x+2,149,3.5,60);
    f(lamps?'#87653a':'#a89068',x+2,175,3.5,8);
  }
  f(lamps?'#ecad54':'#fff9e9',173,226,36,26);
  f(lamps?'#ffe7ac':'#fffffb',216,226,36,26);
}

// Side fenestration, granite cladding and piazza. Hidden elevations use
// the published structural rhythm. Exact casements and joints are inferred.
function paintAmnokGate(g,lamps) {
  const f=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  let seed=1600;
  const r=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const ramp=(x,y,w,h,...tones)=>{
    const c=g.createLinearGradient(x,y,x+w,y+h);
    tones.forEach((t,i)=>c.addColorStop(i/(tones.length-1),t));return c;
  };
  for(let side=0;side<2;side++){
    const y=5+84*side;
    f(lamps?'#030303':'#d4d0c1',4,y,180,77);
    for(let i=0;i<3;i++){
      const x=4+60*i;
      const lit=side?i===1:i!==0;
      f(lamps?'#030303':'#958e7d',x+2,y+1,56,75);
      f(lamps?'#070401':'#ede9db',x+3,y+4,54,72);
      f(lamps?'#030304':'#4f5755',x+6,y+6,48,65);
      for(let j=0;j<3;j++)for(let k=0;k<2;k++){
        const v=x+8+15*j,h=y+8+k*14,d=k?47:12;
        const c=lamps?lit?ramp(0,h,0,d,'#f5ca8d','#ae7542','#533923'):'#102128':
          ramp(0,h,1,d,'#355263','#708992','#456676','#374e51');
        f(c,v,h,13,d);
        if(!lamps){
          f('#d9eee55c',v,h,1,d);f('#2c392e4c',v+1,h,12,1);
          if(k){
            f('#edebcd3b',v+1,h+2,3,42);
            f('#e4d6ba24',v+5,h+2,1,42);
            f('#234d5a73',v+1,h+34-r()*7,11,10);
            f('#e9f3ed5c',v+1,h+41,11,.9);
          }
        }
        if(lamps&&lit&&k===1){
          f('#35241439',v+.6,h+1,3,46);
          f('#ffdeaa',v+3,h+2,8,1);
        }
        if(side&&k)for(let l=0;l<5;l++)
          f(lamps?'#0000005c':'#b8bbb7bc',v,h+4+8*l,13,1.9);
      }
      if(!lamps)f('#fffcef',x+4,y+72,52,2);
    }
  }
  if(lamps){
    f('#171819',191,4,61,162);
    f('#0a0b0a',4,172,120,80);
    f('#11100d',132,172,120,80);
    return;
  }
  // Thin alternating aggregate veins in the stone panels.
  f(ramp(191,4,54,4,'#c1c5c0','#dcded8','#eff2eb','#d4d6d4'),190,3,63,163);
  for(let i=0;i<29;i++){
    let y=r()*149;
    for(let x=191;x<252;x++){
      y+=r()*.92-.27;
      if(y<4||y>165)continue;
      f(i%3?'#edf4ef54':'#7c867d2e',x,y,1.4,1);
    }
  }
  for(let j=0;j<5;j++){
    const y=5+32*j;
    f('#818a84',191,y,61,.9);f('#fffef5b5',191,y+1,61,.9);
    f('#7a7e7752',j%2?235:208,y,1,32);
  }
  f('#97998e',3,172,122,81);
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const x=4+30*i,y=173+j*19.5;
    f(['#c9c7ba','#c2c0b5','#c2c0b1','#cbc7b4','#bbb9ac'][Math.floor(r()*5)],x,y,29.2,18.85);
    f('#e4e3d850',x,y,29,.9);
  }
  for(let j=0;j<1200;j++){
    const x=r(),a=x<.52;
    f(r()<.57?'#fffbe349':'#534d522d',a?192+59*r():4+119*r(),a?5+159*r():173+77*r(),.5+.86*r(),.91);
  }
  // Low-relief frieze with interlocking steps at the returns.
  f('#c7c5bb',132,172,120,80);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    const x=132+40*i,y=172+40*j;
    f('#adada2',x,y,40,39.5);
    f('#e4dfce',x+1,y+1,39,38);
    for(let a=0;a<2;a++){
      const y0=y+8*a+2;
      f('#b8b7aa',x+2+8*a,y0,35-16*a,32-16*a+2);
      f('#dcd9c9',x+6+8*a,y0+4,28-16*a,26-16*a);
    }
    f('#b2935c',x+16,y+16,8,8);
    f('#eddbb0',x+17,y+17,5,5);
  }
}

// Pressed metal squares with diagonal facets. The two lower rows form the
// darker belt visible around the globe between consecutive radial stays.
function paintPhyong(g,lamps) {
  if(lamps)return true;
  let seed=137;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function fill(x,y,w,h,c) { g.fillStyle=c; g.fillRect(x,y,w,h); }
  function wedge(a,b,d,c) {
    g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...d); g.closePath();
    g.fillStyle=c; g.fill();
  }
  fill(0,0,256,256,'#484d56');
  for(let j=0;j<6;j++)for(let i=0;i<6;i++) {
    const x=5+i*41,y=5+j*41,lo=j>=4;
    const grey=Math.floor((lo?192:220)+rnd()*16);
    fill(x+1.2,y+1,39.2,39.5,'rgb('+grey+','+(grey+1)+','+(grey+2)+')');
    const a=[x+2,y+2],b=[x+40,y+2],c=[x+40,y+40],d=[x+2,y+40];
    const p=[x+18+rnd()*6,y+17+rnd()*8];
    wedge(a,b,p,'#fff9da3b'); wedge(b,c,p,'#bbbcc520');
    wedge(c,d,p,'#5660702a'); wedge(d,a,p,'#f6f6ff40');
    fill(x+2,y+2,37,.84,'#fffdeb8a'); fill(x+2,y+3,.7,34,'#fffdf580');
    fill(x+39,y+2,1.2,38,'#554c448a'); fill(x+3,y+39.4,36,1,'#776d6a7a');
    for(let k=0;k<7;k++)fill(x+3+rnd()*34,y+3+rnd()*34,.5+rnd(),1.2+rnd(),'#825d4b25');
    if(lo) {
      fill(x+1,y+1,6,39,'#3332332d'); fill(x+38,y+1,2,39,'#343a4554');
      fill(x+1.2,y+1,2,39,'#36343add'); fill(x+3.3,y+1,1.1,39,'#cbcfc864');
    }
  }
  return true;
}

// Exterior panels, parapets, granite courses, masonry, radial ribs and paving.
function paintPhyongEdge(g,lamps) {
  if(lamps)return true;
  let seed=824;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function fill(x,y,w,h,c) { g.fillStyle=c; g.fillRect(x,y,w,h); }
  fill(0,0,256,256,'#e8e1d7');
  for(const y of [5,105]) {
    const h=y===5?96:38;
    for(let i=0;i<6;i++) {
      const x=5+i*41;
      fill(x,y,41,h,['#f1ebde','#ece6dc','#eee8dd','#ede9e1','#f3efe7','#efe8dc'][i]);
      fill(x-.6,y,1.35,h,'#998e80');
      fill(x+1,y,.91,h,'#fffdf5');
      for(let j=0;j<20;j++) {
        const k=x+1+rnd()*36;
        fill(k,y+1,rnd()*2+.5,(h-2)*rnd(),j%2?'#6954400a':'#fff7f320');
      }
      for(let j=0;j<65;j++)
        fill(x+1+37*rnd(),y+h*.04+(h-7)*rnd(),.6+1.8*rnd(),.4+3*rnd(),j%4?'#6458460f':'#ffffef38');
      const k=x+1+6*rnd();
      if(i===3||i===5)for(let j=0;j<10;j++)
        fill(k+j*.68,y+h-2,1,-h*(.05+rnd()**2*.21),'#675a4622');
      fill(x,y,41,1.5,'#7f71632f'); fill(x,y+h-1.5,41,1.6,'#91867b60');
    }
  }
  function ashlar(x,y,w,h,n,k,cols) {
    const dx=w/n,dy=h/k;
    for(let j=0;j<k;j++)for(let i=0;i<n;i++) {
      const u=x+i*dx,v=y+j*dy;
      fill(u,v,dx,dy,cols[Math.floor(rnd()*cols.length)]);
      fill(u-.6,v,1.1,dy,x===132&&y===220?'#3c312b36':'#3c312b76'); fill(u,v-.6,dx,1.1,x===132&&y===220?'#31291e32':'#31291e72');
      fill(u+1.1,v+.8,dx-2.2,1.1,x===132&&y===220?'#fff6e31f':'#fff6e359');
      for(let a=0;a<15;a++)fill(u+1+rnd()*(dx-3),v+1+rnd()*(dy-3),1.3,.9,a%2?'#443f370f':'#fff9f32a');
    }
  }
  ashlar(4,148,124,66,4,3,['#cccbc8','#ded9d2','#d4d3cf','#c4c0b8']);
  ashlar(132,148,120,29,4,2,['#986f60','#956e5f','#886153','#875e54']);
  ashlar(4,220,124,31,6,2,['#d4cfc9','#d9d6d2','#cdcbc7','#d4cfc6']);
  ashlar(132,220,120,31,3,3,['#97695f','#9a6b61','#95675e','#99695c']);
  fill(130,180,125,38,'#c2c4c6');
  for(let i=0;i<12;i++) {
    fill(132+i*10,181,4,35,'#9e9fa4');
    fill(136+i*10,181,2,35,'#ebece9');
    fill(132+i*10,181,1.5,35,'#73747e');
  }
  return true;
}

// Smoked glazing with two transoms, bronze doors, side louvers and opal lights.
function paintPhyongGate(g,lamps) {
  function fill(x,y,w,h,c) { g.fillStyle=c; g.fillRect(x,y,w,h); }
  fill(0,0,256,256,lamps?'#000':'#3a3338');
  const bays=['#535059','#4b474f','#45414a','#484550','#4e4c55','#4d4950'];
  for(let i=0;i<6;i++) {
    const x=5+i*36;
    if(!lamps) {
      fill(x,5,36,144,bays[i]);
      for(let j=0;j<25;j++)fill(x,5+j*5.66,36,5.8,'rgba(43,32,42,'+Math.abs(j-11)*.031+')');
      fill(x,5,36,9,'#271d24a8'); fill(x,14,36,3,'#42313a88');
      for(let j=0;j<17;j++) {
        const u=x+1+j*2,t=2.8*Math.sin((u+35)*.207)+2.3*Math.sin(u*.063);
        const h=121+t-Math.max(0,35-2.95*Math.abs(u-132))-Math.max(0,22-2.46*Math.abs(u-69));
        fill(u,h,2.14,148-h,'#13242d64');
      }
      fill(x+2,139,32,8,'#9485732b');
      fill(x+3,19,3,68,'#cfdfed12');fill(x+1,117,34,1,'#95704d2b');
      for(const y of [5,47,63,104,147]) {
        fill(x,y-1,36,2.3,'#6e6259'); fill(x,y-1,36,.6,'#9e8873');
      }
      fill(x-.8,5,1.8,144,'#64554d'); fill(x+1,5,.9,144,'#867464');
    } else {
      for(const y of [16,66,107]) {
        const lit=(i+(y===16?2:y===66?4:1))%6;
        const colors=['#463727','#371d13','#1d130d','#262123','#38291f','#493126'];
        fill(x+2,y,32,y===16?29:35,colors[lit]);
        if(lit===1||lit===4)fill(x+3,y+7,29,2.5,'#ffc88787');
        fill(x+2,y+7,32,8,'#dc9b4420');
      }
      fill(x+2,49,32,12,'#34211b');
    }
  }
  for(let i=0;i<4;i++) {
    const x=5+i*36;
    fill(x,157,36,55,lamps?'#201108':'#493f42');
    fill(x+2,159,32,50,lamps?'#694025':'#37333d');
    fill(x+3,160,30,7,lamps?'#ae7543':'#645752');
    fill(x+3,168,30,2,lamps?'#ffc77d':'#bca276');
    fill(x+7,174,19,26,lamps?'#1d1819a1':'#13192299');
    if(!lamps) {
      fill(x+1,157,2.4,55,'#958170');
      fill(x+3,203,30,6,'#69554a');
    }
  }
  for(let i=0;i<12;i++) {
    const u=158+i*4;
    fill(u,157,4,54,lamps?'#000':'#252428');
    if(!lamps)fill(u,157,1.2,54,'#795e52');
  }
  fill(222,156,29,32,lamps?'#ffd999':'#fff9e7');
  fill(222,191,29,22,lamps?'#ffe2b6':'#e9dbc9');
  if(lamps)return true;
  for(let j=0;j<13;j++){
    fill(225,5+j*11,26,10.5,'#d8d5cd');
    fill(225,5+j*11,26,1.3,'#928d85');
    for(let k=0;k<4;k++)fill(225+k*6.5,5+j*11,.8,11,'#bbb8af');
  }
  fill(3,220,249,33,'#c7c4bf');
  for(let i=0;i<6;i++) {
    const x=5+i*41;
    fill(x-.6,220,1,33,'#8d877f'); fill(x+1,220,.7,33,'#e2e2dc');
    for(let j=0;j<30;j++)fill(x+2+37*Math.abs(Math.sin(3.1*j+29*i)),221+(j%8)*4,.9,.9,j%3?'#aea7a0':'#e1d7cf');
  }
  fill(4,220,249,3,'#e7e3d7'); fill(4,223,249,1.5,'#8d867c');
  return true;
}
