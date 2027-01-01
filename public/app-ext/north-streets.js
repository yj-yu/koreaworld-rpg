// Cells for glazed shop bays, stucco panels and weathered balcony fronts.
export function paintHeritage(g,cell,lamps) {
  if(cell>=11&&cell<=13)return paintNampho(g,cell,lamps);
  if(cell<7||cell>10)return false;
  const rect=(x,y,w,h,c)=>{
    g.fillStyle=lamps?'#000':c;
    g.fillRect(x,y,w,h);
  };
  const paper='#eaddce',ink='#49545c',grey='#b2b1ac',warm='#d2b496';
  rect(0,0,256,256,'#c4b4a5');
  function pane(x,y,w,h,c,seed,lit) {
    rect(x,y,w,h,c);
    if(lamps){
      if(!lit)return;
      const glow=g.createLinearGradient(0,y,0,y+h);
      glow.addColorStop(0,seed&1?'#f2d696':'#a8c2c5');
      glow.addColorStop(1,seed&1?'#774320':'#535d6b');
      g.fillStyle=glow;g.fillRect(x+2,y+2,w-4,h-4);
      return;
    }
    const sky=g.createLinearGradient(0,y,0,y+h);
    sky.addColorStop(0,seed%2?'#617783':'#586566');
    sky.addColorStop(.54,c);sky.addColorStop(1,'#252f39');
    g.fillStyle=sky;g.fillRect(x,y,w,h);
    rect(x,y,w,2,'#25323e');
    rect(x+1,y+1,2,h-1,'#2b3233');
    if(seed%7===2){
      rect(x+2,y+2,w*.38,h-2,'#998b81');
      rect(x+5,y+2,w*.1,h-2,'#c1aea2');
    }
    if(seed%5===3)rect(x+1,y,w-1,h*.64,'#96a4a4');
    rect(x+4,y+4,w-8,1,'#889498');
  }
  if(cell===7) {
    // Six frame styles, with a separate row of door leaves for the shops.
    for(let j=0;j<3;j++)for(let i=0;i<4;i++){
      const x=i*64,y=j*85,n=j*4+i;
      rect(x,y,64,85,n%3?grey:paper);
      rect(x+1,y+1,62,82,ink);
      rect(x+3,y+3,58,78,j===2?'#658690':'#ccc8bb');
      for(let a=0;a<2;a++){
        const k=n*2+a,q=x+6+a*28;
        pane(q,y+6,24,15,'#344656',k,false);
        pane(q,y+24,24,54,j===2?'#34566c':'#39474d',k,[1,4,13,14,17,18,21].includes(k));
      }
      if(j===2){
        rect(x+4,y+61,56,2,'#a4bdc4');
        if(i<2)rect(x+4,y+64,56,15,'#526d80');
        else for(const u of [27,35])rect(x+u,y+45,2,11,'#ece1bf');
      }
    }
  }
  if(cell===8&&!lamps){
    const panel=['#bc8271','#dbb3a5','#aa7b6d','#b07c71'];
    for(let i=0;i<4;i++) {
      const y=i*34;
      rect(0,y,256,34,paper);
      rect(2,y+3,252,28,'#ab9384');
      rect(4,y+4,248,26,panel[i]);
      for(let u=0;u<32;u++){
        rect(4+u*7.75,y+4,1,26,'#ffffff2c');
        rect(5+u*7.75,y+4,1,26,'#00000012');
      }
      rect(5,y+17,246,1,'#ae8072');
      rect(4,y+5,247,2,'#00000022');
    }
    // Open block screens visible between the corner balconies.
    rect(0,140,84,116,'#978679');
    for(let i=0;i<6;i++)for(let j=0;j<8;j++){
      const x=i*14,y=140+j*14;
      rect(x+1,y+1,13,13,'#baa38f');
      rect(x+3,y+3,8,9,'#524d46');
      rect(x+4,y+3,7,7,'#34393a');
      rect(x+5,y+11,6,1,'#cdba9f');
    }
    rect(86,139,170,117,'#aa7765');
    for(let j=0;j<18;j++)for(let i=0;i<14;i++){
      const x=86+12*i,y=140+6*j;
      rect(x+1,y+1,11,5,(5*i+7*j)%9===0?'#9d6c5e':'#bb8b79');
    }
    // A roundel and horizontal bands. Individual letters are unresolved.
    g.beginPath();g.arc(169,172,21,0,Math.PI*2);g.fillStyle='#994139';g.fill();
    g.beginPath();g.arc(169,172,16,0,Math.PI*2);g.fillStyle='#ad6550';g.fill();
    for(let i=0;i<6;i++)rect(113,199+i*8,[81,74,121,67,96,51][i],2,plain(i));
    function plain(i){return i%2?'#d9b6a2':'#d1a792';}
  }
  if(cell===9&&!lamps) {
    rect(0,0,256,256,grey);
    // White remnants on the two red parapets. No guessed names or slogans.
    for(let i=0;i<2;i++){
      const y=2+43*i;
      rect(0,y,256,40,'#8a352a');
      rect(1,y+2,254,35,i===0?'#b94537':'#aa3a2f');
      rect(2,y+3,252,1,'#e09775');
      for(let k=0;k<17;k++){
        const left=6+k*14.52;
        if((k+4*i)%9===3)continue;
        rect(left,y+9+(k*7)%5,11-k%4,4,'#e6d7bf');
        rect(left+(k*7)%6,y+11,3,10+k%4,paper);
        rect(left+8,y+10,3,15+k%5,'#f3e7d1');
        rect(left+1,y+24,8,2,'#d9bda1');
      }
    }
    // Four faded painted concrete bays. The vertical bleed starts under a drip edge.
    for(let i=0;i<4;i++){
      const x=64*i;
      rect(x,90,64,166,['#ebe2d7','#f1e6d3','#dfded6','#cacac3'][i]);
      rect(x,90,64,4,'#00000024');
      for(let k=0;k<13;k++){
        const u=1+(i*17+k*11)%58;
        rect(x+u,94,1+(i+k)%3,2+(i*23+k*9)%52,'#645f540f');
      }
      for(let j=1;j<4;j++)rect(x,90+41*j,64,1,'#00000010');
      rect(x,90,1,166,'#00000010');
    }
  }
  if(cell===10&&!lamps){
    rect(0,0,256,256,'#c8c0b1');
    for(let i=0;i<16;i++)for(let j=0;j<12;j++){
      rect(i*16,j*20,15,19,(i+7*j)%5?'#bda99d':'#b9a497');
      rect(i*16,j*20,15,1,'#dbcabe');
    }
    rect(0,242,256,14,warm);
  }
  return true;
}

// The station hall, the four-storey blocks and stonework on the planted median.
// The two façades share the city's muted blue-green joinery, with warmer
// paint inside the recessed balconies. Pixel bounds are in nampho-centre.mjs.
function paintNampho(g,cell,lamps) {
  if(cell<11||cell>13)return false;
  const ink=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const disk=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();};
  const stroke=(x,y,u,v,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const beige='#f2eee3',dark='#3a4546',rail='#9caaab';
  let seed=cell*2147;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const patina=(x,y,w,h,n)=>{
    for(let k=0;k<n;k++)ink(x+rnd()*(w-2),y+rnd()*(h-3),.4+rnd()*1.35,.3+rnd()*2.6,rnd()<.67?'#390f040d':'#fffef521');
  };
  function glazing(x,y,w,h,cols,split,n,light=false,door=false) {
    const frame=n%5===4?'#d8d6c9':n%5===0?'#a7bbb7':beige;
    if(!lamps){
      ink(x-2,y-2,w+4,h+5,'#756e65');
      ink(x-1,y-1,w+3,h+3,frame);
      ink(x,y,w,h,dark);
    }
    for(let i=0;i<cols;i++) {
      const l=x+w*i/cols+1,b=w/cols-2;
      const shaded=(n+i)%6===1,curtain=!door&&(n+2*i)%7===2;
      if(lamps){
        if(light) {
          const warm=(n+3)%5>0;
          ink(l,y+2,b,split-3,warm?'#987349':'#638088');
          ink(l,y+split+1,b,h-split-3,warm?'#d5a666':'#96b1bc');
          ink(l,y+h*.72,b,h*.28-2,'#100d0e45');
          if(curtain)ink(l,y+split+1,b*.48,h-split-3,'#15182188');
        }
        continue;
      }
      ink(l,y+1,b,h-2,shaded?'#475457':'#53636b');
      ink(l,y+2,b,h*.44,shaded?'#5d6566':'#758795');
      ink(l,y+h*.53,b,h*.47-1,'#202c3290');
      ink(l,y+2,1,h-4,'#e3eced7a');
      if(curtain){
        ink(l,y+split,b*.48,h-split-1,'#b6afa2');
        ink(l+1,y+split,b*.13,h-split-1,'#ddd7c6');
      }
      if(i>0)ink(l-1.8,y,1.6,h,frame);
    }
    if(lamps)return;
    ink(x,y+split-1,w,2,frame);
    ink(x,y,w,1.4,'#1e2627');
    ink(x-2,y+h+1,w+5,1.6,beige);
    if(door){
      ink(x+1,y+h-12,w-2,11,'#52696a');
      ink(x+2,y+h-11,w-4,1.5,rail);
      ink(x+w/2-4,y+h*.56,1.8,h*.14,beige);
      ink(x+w/2+2,y+h*.56,1.8,h*.14,beige);
    }
  }
  if(cell===11){
    if(!lamps){
      ink(0,0,256,256,'#dcd7cc');
      ink(2,2,173,62,'#f3edda');
      ink(4,4,169,2,'#fffbef');
      ink(4,60,169,2,'#b5a98e');
    }
    // Draw the three syllables as strokes so the name also works offline.
    const letters=(dx,dy,c,w)=>{
      const line=(x,y,u,v)=>stroke(x+dx,y+dy,u+dx,v+dy,w,c);
      line(17,12,17,33);line(15,31,35,31);
      line(45,11,45,35);line(45,22,55,22);
      line(19,39,48,39);line(21,40,21,54);
      line(46,40,46,54);line(19,53,48,53);
      line(69,15,106,15);line(69,32,106,32);
      line(77,15,77,32);line(98,15,98,32);
      line(87,36,87,51);line(66,51,109,51);
      g.beginPath();g.arc(128+dx,23+dy,9,0,2*Math.PI);
      g.strokeStyle=c;g.lineWidth=w;g.stroke();
      line(155,11,155,36);line(143,18,155,18);
      line(143,29,155,29);line(122,40,158,40);
      line(155,40,155,55);
    };
    if(!lamps)letters(1.6,1.8,'#934f37',6);
    letters(0,0,lamps?'#8d281b':'#c73324',5);
    if(!lamps)disk(216,38,34,'#504a42');
    disk(216,38,30,lamps?'#b39b75':'#f6edd2');
    for(let i=0;i<60;i++){
      const a=i*Math.PI/30,x=Math.cos(a),y=Math.sin(a),r=i%5===0?20:25;
      stroke(216+r*x,38+r*y,216+28*x,38+28*y,i%5===0?2.8:1,lamps?'#17110e':'#43392d');
    }
    stroke(216,38,204,31,3.7,'#211d1b');
    stroke(216,38,235,27,2.6,'#272527');
    disk(216,38,3.1,'#a34330');
    glazing(9,80,72,104,2,25,7,true,true);
    glazing(93,80,48,104,3,25,4,true);
    glazing(152,80,43,72,3,18,7,false);
    glazing(206,80,41,72,3,18,2,true);
    glazing(151,162,96,22,6,16,5,true);
    if(!lamps) {
      ink(2,191,119,63,'#ada18e');
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){
        const x=2+i*29.7,y=191+j*21;
        ink(x,y,28.6,20,['#f6eee2','#e7dece','#ede6d9'][(i+j)%3]);
        ink(x+1,y+1,26,1,'#fffdf1');
      }
      patina(4,193,115,57,290);
      ink(122,192,89,61,'#3f5051');
      for(let i=195;i<252;i+=4){
        ink(125,i,83,2.9,'#809392');ink(125,i,83,1,'#acb4af');
      }
      ink(124,194,85,6,'#25363b66');
      ink(163,242,7,3,'#313e41');
      ink(213,192,41,33,'#f5edd2');
      ink(213,225,41,29,'#768b87');
      for(let i=229;i<250;i+=4)ink(216,i,34,1.4,'#344240');
    }else ink(213,192,41,33,'#ffe2a5');
  }else if(cell===12){
    if(!lamps){
      ink(0,0,256,256,'#eee9de');
      patina(0,0,256,256,1920);
    }
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const x=4+62*i,y=4+62*j,n=i*5+j*3;
      if(!lamps){
        ink(x,y,1,62,'#80766729');
        ink(x,y+61,62,1,'#6c584124');
        for(let k=0;k<6;k++)ink(x+4+((n*9+k*7)%51),y+3,1,2+(n*3+k)%16,'#542c1112');
      }
      if(j<2){
        glazing(x+15,y+9,32,38,3,10,n,[1,4,7].includes(j*4+i));
        if(!lamps){
          ink(x+11,y+49,40,1.5,'#a29c90');
          ink(x+10,y+47,42,2,'#fefae7');
          if(n%4===1)ink(x+16,y+51,6,3,'#a990804b');
        }
      }else if(j===2){
        if(!lamps){
          ink(x,y,62,62,'#7e5c52');
          ink(x,y,62,15,'#604840');
          ink(x+2,y+14,58,45,'#aa8377');
        }
        glazing(x+8,y+9,32,34,2,11,n,i===2);
        glazing(x+43,y+9,13,49,1,11,n,i===2);
      }else if(i===3){
        glazing(x+14,y+10,34,34,3,10,n,false);
        if(!lamps)ink(x,y+55,62,7,'#7b827f');
      }else{
        if(!lamps){
          ink(x,y,62,62,'#c6d2ca');
          ink(x,y,62,6,'#7d6f64');
          ink(x,y+55,62,7,'#556664');
        }
        glazing(x+6,y+6,50,i===1?53:44,i===1?2:4,11,n,i!==2,i===1);
        if(!lamps&&i===0){
          for(let k=0;k<4;k++){
            ink(x+8+k*12,y+35,8,13,'#d9d0a864');
            ink(x+8+k*12,y+35,7,3,'#ac6452');
          }
          ink(x+5,y+43,52,2,'#795044');
        }
      }
    }
  }else if(!lamps){
    ink(0,0,256,256,'#888478');
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=4+i*15.5,y=4+j*15.5;
      ink(x,y,15,14.9,['#d5d1c5','#d7d2c6','#c6bdae','#d5ccbb','#d3cbb8'][(i*7+j*11+i*j)%5]);
      ink(x+.5,y+.3,14,1,'#f8f5e790');
      ink(x+.5,y+.4,1,14,'#f5f1ec78');
    }
    patina(4,4,124,124,1200);
    ink(130,2,124,128,'#bec4c2');
    for(let x=133;x<253;x+=10){
      ink(x,3,2,127,'#808b8d');
      ink(x+2,3,2,127,'#e4e4df');
      ink(x+4,3,4,127,'#a8b4b5');
    }
    for(let y=5;y<128;y+=30)ink(132,y,120,1.4,'#718281');
    patina(132,4,118,122,610);
    for(let j=0;j<3;j++)for(let i=0;i<4;i++){
      const x=3+i*31.5,y=132+j*20;
      ink(x,y,30,18.5,(i+j)%3?'#e3ded0':'#f1e8d8');
      ink(x+1,y+1,28,1.5,'#fbf7e9');
      ink(x+1,y+16,28,2,'#8c7c6335');
    }
    patina(3,132,124,60,420);
    ink(130,131,125,61,'#64777e');
    for(let x=132;x<251;x+=10){
      ink(x,133,4,56,'#b7b6aa');ink(x+4,133,1,56,'#dcd6ba');
    }
    ink(3,194,251,59,'#d3cbbc');
    patina(3,194,251,59,980);
    for(let i=0;i<16;i++){
      const x=3+i*15.5;
      ink(x,194,1.6,59,'#5a524924');
      ink(x+2,195,1,56,'#fffaee66');
      ink(x+1,195,12,4,'#463e3833');
      ink(x+1,247,12,3,'#fff4d939');
    }
  }
  return true;
}
