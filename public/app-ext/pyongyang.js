// Original parametric landmarks. Only nearby districts request this renderer and the baked model streams.
// The UV cells match scripts/north/model-kit.mjs. Every window, surface pattern and sign is drawn locally.
import { cullBoxes } from '../props-ext/view-cull.js';
import { uploadTransforms } from '../npc/instance-uploads.js';

const { sin, cos, PI } = Math;
const size = 256;
function paint(THREE, lamps, regional, station, art, ink) {
  const canvas = document.createElement('canvas');
  // Small, purpose-drawn signs can opt into a 64 px cell. Their paint
  // commands and packed UVs still use the original sheet coordinates.
  const scale=ink?.compact===true ? .25 : 1;
  canvas.width = canvas.height = size*4*scale;
  const g = canvas.getContext('2d');
  if(scale!==1)g.scale(scale,scale);
  const fill = (x,y,w,h,c) => { g.fillStyle=c; g.fillRect(x,y,w,h); };
  const circle = (x,y,r,c) => {
    g.beginPath(); g.arc(x,y,r,0,2*PI); g.fillStyle=c; g.fill();
  };
  const line = (x,y,u,v,color,w=1) => {
    g.beginPath(); g.moveTo(x,y); g.lineTo(u,v);
    g.strokeStyle=color; g.lineWidth=w; g.stroke();
  };
  const label = (text,x,y,s,c) => {
    g.fillStyle=c; g.textAlign='center'; g.textBaseline='middle';
    g.font='bold '+s+'px sans-serif'; g.fillText(text,x,y);
  };
  let seed=42;
  const rnd = () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let cell=0;cell<16;cell++){
    g.save();
    g.translate(cell%4*size,Math.floor(cell/4)*size);
    g.beginPath(); g.rect(0,0,size,size); g.clip();
    fill(0,0,size,size,lamps?'#000':'#fff');
    if(ink?.(g,cell,lamps,art)) { g.restore(); continue; }
    if([1,2,3,4,5,6,12,13,14,15].includes(cell)) {
      for(let i=0;i<8;i++)for(let j=0;j<8;j++) {
        const x=i*32,y=j*32,r=rnd(),lit=r>.79;
        if (lamps) {
          if (cell===1 && r>.945) fill(x+1,y+1,29,29,'#7497ad');
          if ((cell===2||cell===12||cell===14) && lit) fill(x+6,y+6,20,17,r>.9?'#f2b863':'#cbd7c8');
          if (cell===13 && r>.63) fill(x+4,y+5,24,21,'#f39247');
          continue;
        }
        if(cell===1) {
          // Cool reflective curtain wall, spandrel band and thin aluminium joints.
          fill(x,y,32,32,r>.7?'#9dbed4':r>.42?'#9cb9d4':'#97b4cd');
          fill(x+1,y+2,29,24,'#fff1');
          fill(x,y+26,32,5,'#24344540');
          fill(x,y+31,32,1,'#293d4b88'); fill(x,y,1,32,'#2f415a7a');
          fill(x+1,y,1,32,'#f4f9ff6b');
        } else if(cell===2||cell===12||cell===13){
          const office=cell===2, frame=cell===13, margin=office?3:5, w=32-margin*2;
          fill(x,y,32,32,r>.56?'#faf8f2':'#fffcf6');
          fill(x,y+31,32,1,'#d5d1c8');
          fill(x+margin-1,y+4,w+2,office?24:21,'#6e7370');
          fill(x+margin,y+5,w,office?22:19,r<.2?'#4f5b64':r<.6?'#455764':'#5c6f79');
          fill(x+margin,y+5,w,4,'#0c141c44');
          fill(x+margin,y+8,w,2,'#c4d6e224');
          fill(x+15,y+5,1.6,office?22:19,'#aca497');
          fill(x+margin-2,y+(office?27:24),w+4,1.7,'#efe9dc');
          if(frame) for(let k=0;k<4;k++)fill(x+margin+k*6,y+5,.8,19,'#945d47');
        } else if(cell===3||cell===5) {
          const a=cell===3 && j%2?-16:0;
          for(const xx of [x+a,x+a+256]) {
            const paving=cell===5;
            const b=lightStone(paving ? .38+r*.23 : r);
            fill(xx,y,32,32,b);
            fill(xx,y,32,1.1,paving?'#85817c4c':'#85827b85');
            fill(xx,y,1.1,32,paving?'#8c8b873b':'#8c8b8770');
            fill(xx,y+1.1,32,1.2,paving?'#fff4':'#ffffffba');
          }
        } else if(cell===4) {
          fill(x,y,32,32,'#e9eceb'); fill(x,y+28,32,4,'#b3bcbc');
          fill(x,y,4,32,'#929d9d'); fill(x+4,y,4,32,'#fff'); fill(x+8,y,5,32,'#c8ccce');
        } else if(cell===6) {
          fill(x,y,32,32,r>.27?'#e6ebed':'#dce4e7'); fill(x,y,1.3,32,'#5b666a'); fill(x,y,32,1.4,'#7a8186');
          fill(x+1,y,1,32,'#f9faff');
        } else if(cell===14) {
          fill(x,y,32,32,'#c9deda');
          fill(x,y+6,32,20,r>.68?'#599188':r>.29?'#45857e':'#3a676a');
          fill(x,y+6,32,5,'#112c3558');
          for(let u=1;u<32;u+=10)fill(x+u,y+6,1.7,20,'#b3d9d1');
          fill(x,y,32,6,'#f8f9f2'); fill(x,y+25,32,4,'#fff');
          fill(x,y+29,32,3,'#c4d2cd'); fill(x,y+2,32,1,'#738e8c');
        } else if(cell===15) {
          fill(x,y,32,32,'#eeefed'); fill(x,y,1.7,32,'#888b84');
        }
      }
    } else if(cell===7) {
      if(!lamps) fill(0,0,size,size,'#c9beb0');
      for (let j=0;j<2;j++) {
        g.save(); g.translate(128,77+j*115); g.scale(1.77,1);
        label(j?'체':'주',0,0,91,lamps?'#d27922':'#daa244'); g.restore();
      }
    } else if(cell===8) {
      if(!lamps)fill(0,0,size,size,regional?'#f3f0eb':'#65241c');
      if(art) {
        g.save();
        if(lamps)g.globalAlpha=.45;
        g.drawImage(art,4,4,248,164);
        g.restore();
      }
      if(station) {
        g.save(); g.translate(128,213); g.scale(1.16,.78);
        label(station.split('').join(' '),0,0,78,regional?'#8d2825':'#ffdf99');
        g.restore();
      }
    } else if(cell===9 && regional) {
      // The two small stations had the same legible right-hand fascia in 2015.
      if(!lamps) {
        fill(0,0,256,256,'#f4f2ec');
        const letters='영광스러운조선로동당만세!';
        for(let i=0;i<letters.length;i++)label(letters[i],13+i*19,16,18,'#963d31');
        if(station)label(station.split('').join(' '),128,86,66,'#8e302c');
        line(32,136,224,136,'#375477',4);
        for(const s of [-1,1])for(const v of [-1,1])
          line(128+s*101,136,128+s*84,136+v*9,'#375477',3);
      }
    } else if(cell===9) {
      paintPyStation(g,lamps);
    } else if(cell===10 && regional) {
      // This city atlas has no tower flame. Use the cell for weathered
      // stonework and trailing ivy on the Kaesong gate, in local UV space.
      if (!lamps) {
        fill(0,0,256,256,'#777363');
        for(let j=0;j<13;j++)for(let i=-1;i<11;i++){
          const x=i*24+(j%2)*12,y=j*20;
          fill(x,y,23,19,['#aba89b','#aca799','#989787','#b4b09e'][rnd()*4|0]);
          fill(x,y,23,1,'#d6d2c5');
        }
        for(let i=0;i<120;i++) {
          let x=rnd()*259;
          const h=(.16+.84*rnd())*(66+Math.min(135,x*1.27)+37*sin(x*.15));
          for (let y=0;y<h;y+=2.9) {
            x+=rnd()*3.8-2;
            const r=1.12+2.3*rnd(),u=x+rnd()*8-4;
            circle(u,y+1.34,r*1.29,'#202d1e8f');
            circle(u,y,r,['#667143','#546239','#485232','#85854f','#72794d'][rnd()*5|0]);
          }
        }
      }
    } else if(cell===10){
      fill(0,0,size,size,lamps?'#ffea92':'#fff6df');
      for(let j=0;j<8;j++)fill(j*32,0,4,256,'#ffe7bf91');
      // The Unha balcony strips sample the gap above the flame swatch.
      fill(0,217,86,8,lamps?'#daeaff':'#f9ffff');
      fill(86,217,84,8,lamps?'#397cbc':'#e9f9ff');
      fill(170,217,86,8,lamps?'#ffac33':'#ffecb8');
      // Separate letter panels seen on the two roofs in 2018 and 2019,
      // followed by the two lower gallery fascia boards in the 2014 views.
      const panels=['조선민주주의','인민공화국만세!','영광스러운','조선로동당만세!','백두의혁명정신','선군혁명총진군'];
      for(let j=0;j<panels.length;j++){
        const y=j*36,w=250/panels[j].length;
        fill(0,y,256,36,lamps?'#121112':'#e9e6dd');
        for(let k=0;k<panels[j].length;k++){
          const x=3+k*w;
          if(j<4)fill(x,y+1,2,34,lamps?'#080404':'#968e86');
          label(panels[j][k],x+w*.5,y+20,30,lamps?'#ff2a18':j<4?'#a91e29':'#872421');
        }
      }
    } else if(cell===11) {
      paintArch(g,lamps);
    }
    g.restore();
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

// Cell 9 in the capital only. The four dials share one face, and the
// hour and minute hands are separate instanced meshes in stationClock.
function paintPyStation(g,lamps) {
  const {sin,cos,PI}=Math;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill();};
  const line=(c,w,...p)=>{
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const off='#080805',iron=lamps?off:'#283134';
  rect(0,0,256,256,lamps?'#000':'#9b9482');
  rect(1,1,154,154,lamps?'#342c20':'#657274');
  if(!lamps)for(const a of [-1,1])for(const b of [-1,1]){
    const x=78+a*64,y=78+b*64;
    for(const s of [-1,1])line('#d5d3c4',3,x-a*(s<0?0:20),y-b*(s<0?20:0),x+a*7,y+b*7,x-a*14,y-b*14);
    dot(x,y,5,'#ede8d4');dot(x,y,2.5,'#857e70');
  }
  dot(78,78,72,iron);dot(78,78,69,lamps?'#ffe09e':'#edeadd');
  dot(78,78,44,iron);dot(78,78,41.5,lamps?'#ffe3a0':'#e2e0d3');
  line(lamps?'#bc9c61':'#8c8a7e',.89,37,78,119,78);
  line(lamps?'#bc9c61':'#8c8a7e',.89,78,37,78,119);
  for(let i=0;i<60;i++){
    const t=i*PI/30;
    const xy=(x,y)=>[78+x*cos(t)-y*sin(t),78+x*sin(t)+y*cos(t)];
    if(i%5){line(iron,.82,...xy(0,-68),...xy(0,-65));continue;}
    dot(...xy(0,-40),2.23,lamps?'#ae6c19':'#b78d50');
    const text=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i/5];
    const widths=[...text].map(v=>v==='I'?4:9);
    let u=-widths.reduce((a,b)=>a+b)/2;
    for(const [j,v] of [...text].entries()){
      const x=u+widths[j]/2;
      if(v==='I')line(iron,1.92,...xy(x,-67),...xy(x,-44));
      if(v==='X')for(const s of [-1,1])line(iron,1.92,...xy(x+s*4,-67),...xy(x-s*4,-44));
      if(v==='V')line(iron,2,...xy(x-4,-67),...xy(x,-44),...xy(x+4,-67));
      u+=widths[j];
    }
  }
  dot(78,78,4,iron);
  if(!lamps){
    // White coffered reveal of the main arch.
    rect(155,0,101,89,'#e7e2d7');
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const x=171.5+j*23,y=13.5+i*21;
      const polygon=(r,dy,c)=>{
        g.beginPath();
        for(let k=0;k<6;k++){
          const a=k*PI/3+PI/6;
          const u=x+r*cos(a),v=y+dy+r*sin(a);
          if(k===0)g.moveTo(u,v);else g.lineTo(u,v);
        }
        g.fillStyle=c;g.closePath();g.fill();
      };
      polygon(10.7,1,'#fffdf3');polygon(9.7,0,'#a19e93');
      polygon(7.8,1,'#dddace');dot(x,y,4.32,'#aaa79b');dot(x,y+.8,3.32,'#fff9e8');
    }
    for(let i=0;i<3;i++)for(let j=0;j<4;j++){
      const x=171.5+j*23,y=24+i*21;
      for(const s of [-1,1])dot(x+s*9.3,y,2.15,'#a19e93');
    }
    rect(158,89,96,11,'#6f6351');
    for(let i=0;i<6;i++){
      const x=164+i*92/6;
      rect(x,89,9,11,'#a2957f');
      rect(x,89,6.9,11,'#e7dbbe');
      rect(x,97,6.9,2,'#ccbfa3');
    }
    // Stone capitals and the small wheel rosettes on the entablature.
    rect(157,99,98,57,'#756042');
    for(let i=0;i<8;i++){
      const x=165.75+i*11.5;
      dot(x,147,5,'#433724');dot(x-.8,146,4,'#b49c71');dot(x-1.7,145,1.8,'#debf8e');
    }
    for(const s of [-1,1]){
      for(let i=0;i<4;i++){
        const x=206+s*(4+10*i);
        line('#413322',5,x,142,x-s*6,135,x+s*2,119,x+s*3,109);
        line('#ddc395',3,x,142,x-s*3,134,x+s*4,119,x+s*5,110);
      }
      const curl=[];
      for(let i=0;i<24;i++){
        const a=.5*i,r=17.9-.69*i;
        curl.push(206+s*(26+r*cos(a)),121+r*.73*sin(a));
      }
      line('#4d3828',7,...curl);line('#c8aa78',4,...curl);
      line('#d5bb90',3,206,138,206+s*9,131,206+s*8,120,206+s*17,109,206+s*38,107);
    }
    dot(206,124,6,'#57432e');dot(206,124,4,'#d9b887');
    rect(160,102,92,3,'#dec8a2');rect(160,150,92,2,'#cfb992');
    rect(208,182,47,47,'#72604c');
    for(const s of [-1,1]){
      line('#d6bb87',1.76,231+s*17,220,231+s*14,214,231+s*19,202,231+s*14,192,231+s*16,189);
      dot(231+s*16,198,2.35,'#cfb583');
      dot(231+s*16,213,2.25,'#ba986a');
    }
    g.save();g.translate(231,205);g.scale(.54,1);g.translate(-231,-205);
    dot(231,205,19,'#d4bf9b');dot(231,205,16,'#685944');
    for(let j=0;j<8;j++){
      const a=j*PI/4;
      line('#d5be96',2.67,231,205,231+16*cos(a),205+16*sin(a));
      dot(231+11*cos(a),205+11*sin(a),2.56,'#e7ceb1');
    }
    dot(231,205,5,'#af986e');dot(231,205,2.4,'#e1cead');g.restore();
    rect(101,157,154,25,'#c1bdaf');
    for(let i=0;i<5;i++){
      const x=103+18.625*i;
      line('#837f75',3,x,178,x+15,178,x+15,163,x+4,163,x+4,173,x+10,173,x+10,168);
      line('#f5f3e9',2,x,177,x+14,177,x+14,162,x+3,162,x+3,172,x+9,172,x+9,167);
    }
  }
  if(lamps){
    rect(155,0,101,89,'#904c29');
    for(let j=0;j<4;j++)for(let k=0;k<4;k++)dot(171.5+k*23,13.5+j*21,6.41,'#4e281c');
    rect(157,99,98,57,'#4f371e');
    rect(101,157,99,25,'#815829');
  }
  for(const x of [3,54]){
    const dark=x===3;
    rect(x,159,45,93,lamps?off:'#726d61');
    rect(x+2,161,41,89,lamps?(dark?'#100f0d':'#d8a868'):dark?'#364244':'#4a5a60');
    if(!lamps)for(let j=0;j<7;j++)rect(x+2,161+j*4,41,4,'rgba(215,230,234,'+(.096-j*.012)+')');
    for(const u of [1,15,29,43])rect(x+u,159,1.79,93,lamps?off:'#c7beb0');
    for(const v of [0,16,54,90])rect(x,159+v,45,2.1,lamps?off:'#b2a89a');
  }
  rect(200,157,54,25,lamps?'#2a261e':'#f2eee8');
  g.font='bold 16px sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle=lamps?'#130907':'#903228';g.fillText('평 양',227,169.5);
  // The name itself is raised metal. Two unlettered patches supply the
  // red enamel of the strokes and the white lights under the capitals.
  rect(181,182,24,31,lamps?'#f95c18':'#a02620');
  rect(181,214,24,17,lamps?'#835128':'#ffffff');
  rect(181,233,24,20,lamps?'#ffebbf':'#eedcbb');
  if(!lamps){
    rect(208,229,47,25,'#d5c9b1');
    for(const x of [216,230.5,245]){
      dot(x,241,6.27,'#ad9b83');dot(x,240,5.1,'#f7eddc');
      dot(x,240,2.26,'#ccbe9e');
    }
  }
  // Photographs at night show a strong amber wash on the wall,
  // with pale capitals and much less light down the front of each shaft.
  const warm=['#ffca87','#ffc076','#ffb86a','#ffae5b','#f79a48','#ef9139',
    '#e98b33','#df822c','#d57925','#c96f21','#bb651e','#a85e21',
    '#9f551e','#974e1c','#8f471b','#873f18','#773619','#622f17'];
  const cool=['#bda685','#8f806a','#706352','#645546','#524438','#483b31',
    '#42352c','#3d332b','#382f28','#342c26','#322821','#2b241e',
    '#27211b','#211b17','#1e1815','#1b1613','#191511','#17140f'];
  for(let j=0;j<17;j++){
    const y=184+j*4,i=Math.round(j*17/16);
    rect(102,y,45,4,lamps?warm[i]:['#e1d7bf','#e5dac2','#e3d8c0'][j%3]);
    rect(150,y,29,4,lamps?cool[i]:['#ece5d8','#efe9de','#eae4d7'][j%3]);
    const joint=lamps?'rgba(58,37,14,.19)':'#b9afa3';
    for(const [x,w] of [[103,43],[151,26]]){
      rect(x,y,w,.52,joint);
      for(const u of j%2?[.5]:[.25,.75])rect(x+u*w,y,.83,4,joint);
    }
  }
}

function paintArch(g,lamps) {
  const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const disc=(c,x,y,r)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const line=(c,w,p)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);
    for(let k=2;k<p.length;k+=2)g.lineTo(p[k],p[k+1]);
    g.stroke();
  };
  const rim=(c,x,y,w,h,t=1)=>line(c,t,[x,y,x+w,y,x+w,y+h,x,y+h,x,y]);
  g.lineJoin='round';g.lineCap='round';
  const gray='#e3e1d9',marble='#faf9f0',silver='#a9a69d',ink='#635e55';
  rect(lamps?'#000000':gray,0,0,256,256);
  // Only the photographed dates are lettered. A warm cast shadow gives the
  // polished figures a little depth under the overhanging cornice.
  g.font='bold 42px sans-serif';g.textAlign='center';g.textBaseline='middle';
  for(const [i,label] of ['1925','1945'].entries()){
    const y=29+54*i;
    for(const [x,z,c] of [[2,2.6,'#604329'],[1,1.6,'#886334'],[-1,-1.45,'#fbe7b9'],[0,0,'#c18c44']]){
      if(lamps&&(x||z))continue;
      g.fillStyle=lamps?'#744620':c;g.fillText(label,65+x,y+z);
    }
  }
  if(lamps){
    rect('#ffd683',194,51,54,14);
    rect('#fff2cd',198,53,46,11);
    return;
  }
  const carve=(p,w=1.2)=>{
    line(marble,w+.77,p.map((n,i)=>i%2?n+1.19:n+.74));
    line(ink,w,p);
  };
  const flower=(x,y,r,n,step,tone)=>{
    for(let i=0;i<n;i++){
      const a=step+i*2*Math.PI/n;
      const p=(u,v)=>[x+r*(u*Math.cos(a)-v*Math.sin(a)),y+r*(u*Math.sin(a)+v*Math.cos(a))];
      const pts=[p(.041,0),p(.47,-.269),p(.811,-.33),p(.989,-.172),p(.917,.008),p(1,.133),
        p(.863,.341),p(.52,.316),p(.09,.081)];
      carve(pts.flat(),r*.068);
      line(tone,r*.253,[...p(.158,.012),...p(.766,.016)]);
      line(marble,r*.066,[...p(.236,.083),...p(.798,.159)]);
      line('#9f9d91',r*.06,[...p(.297,-.084),...p(.729,-.186)]);
      disc('#79776b',...p(.24,.021),r*.064);
    }
    disc(ink,x,y,r*.192);disc('#e5d9bb',x-.26,y-.72,r*.128);
  };
  // A single raised azalea on every numbered plaque of the large arches.
  rect('#928e82',130,2,56,56);rim(marble,134,6,48,48,2.1);
  rim('#696459',136,8,44,44,1.45);rect('#b1b0a3',137,9,42,42);
  for(const a of [-1,1])for(const b of [-1,1]){
    const x=158+16.9*a,y=30+16.9*b;
    disc('#777466',x,y,3.76);disc('#cbc8b9',x-.6,y-.68,2.66);
  }
  flower(158,30,20,5,-1.57,'#d4d2c6');
  rect('#ada99c',189,2,40,40);rim(marble,192,5,34,34,1.66);
  rim(ink,194,7,30,30,1.27);flower(209,22,13.06,6,0,'#e2dfd2');
  rect('#c3bfb2',232,2,22,40);
  for(const x of [236,250])line(ink,1.27,[x,4,x,24,243,35]);
  for(const x of [239,247])line(marble,1.3,[x,5,x,21]);
  disc(ink,243,28,6.84);disc(marble,243,28,5.75);disc('#bbb8a8',243.42,28.52,4.19);
  rect('#61584a',189,45,65,26);rect('#ffecd1',193,50,56,16);rect('#fff9e7',197,52,48,12);
  // Relief within an upper circular panel, drawn as an unnamed horn player.
  rect('#433a33',130,61,56,60);rim('#8d806d',133,64,50,54,1.4);
  disc('#2b2724',158,91,23.7);disc('#766554',158,91,22.3);disc('#514537',158,91,20.79);
  for(const x of [137,179])for(const y of [69,113])disc('#a18c6f',x,y,2);
  line('#2e2b28',15,[158,98,160,109]);line('#7c6853',13,[157,97,160,109]);
  disc('#2f2925',157,87.4,6.67);disc('#94816a',156.7,88,5.34);
  line('#352c25',3.29,[151.35,84,158,82,163,85]);
  line('#c0a17a',1.17,[150,84.6,156,83,161,83.75]);
  line('#ac9275',3.15,[154,98,147,94.6,148,86.9]);
  line('#aa9275',3.32,[161,96,171.8,102.17,165,107.8]);
  for(let i=0;i<3;i++)line('#55493b',1.29,[155,96+i*2.58,163,101.4+i*2.43]);
  line('#dab684',1.62,[153.37,88.39,142.47,83.93,139.78,81.27]);
  line('#b09070',2.73,[141.78,81.1,139.24,85.18]);
  // Scrolls over the arch and the flower above the side opening.
  const curl=(x,y,r,a,s)=>{
    const p=[];
    for(let i=0;i<=23;i++){
      const f=a+i*s*.386,u=r*(1-i/26);
      p.push(x+u*Math.cos(f),y+u*Math.sin(f));
    }
    carve(p,1.41);
  };
  carve([195,83,217,84,234,79,247,81,246,102,248,117,244,132],1.31);
  carve([197,84,215,91,222,99,232,103,239,114,245,132],1.83);
  curl(215,86,8.52,-.44,1);curl(241,110,7,1.42,-1);
  flower(233,93,13.25,5,-1.03,'#cbc8bc');
  flower(58,180.21,19.9,5,-1.571,'#dad8cf');
  for(const s of [-1,1]){
    const U=x=>58+x*s;
    carve([U(1),201,U(15),205,U(28),199,U(31),186,U(21),169,U(22),162],1.56);
    carve([U(31),188,U(41),182,U(43),177,U(36),194,U(49),199,U(42),201,U(30),195],1.32);
    curl(U(16),195,7,0,s);curl(U(36),197,6.12,.31,-s);
  }
  // The horizontal ridge relief on both side elevations.
  const ranges=[
    [6,139,24,130,31,131,41,126,52,124,61,118,67,121,71,120,82,126,86,124,98,131,104,129,124,138],
    [6,144,28,135,37,134,56,126,61,118,66,125,80,129,88,133,96,134,114,143],
    [20,140,28,136,36,137,46,133,41,138,52,136,73,133,61,129,65,126],
    [53,140,74,136,85,140,78,134,98,138,112,143],[30,145,54,144,61,142,82,145]
  ];
  for(const p of ranges)carve(p,1.29);
  rect('#826d55',117,156,34,57);rim('#322c25',120,159,28,51,2.62);
  for(const x of [123,136]){
    rect('#463a2e',x,161,10,46);rim('#93816c',x+1,163,8,42,1.17);
    for(const y of [166,185])rim('#bca184',x+2.5,y,5,15,.91);
  }
  rect('#bbb9b0',189,143,65,65);
  for(const [n,c] of [[1,ink],[3,marble],[5,ink],[8,marble]])rim(c,191+n,145+n,61-2*n,61-2*n,1.3);
  flower(221.5,175.5,19,6,0,'#e3e0d5');
  for(let i=0;i<3;i++){
    const x=[4,72,141][i],w=i===2?60:61;
    rect(['#e3e2dc','#deddd7','#dad9d4'][i],x-2,217,w+4,37);
    rect('#99948b',x,219,w,.9);rect('#aaa598',x,219,1,33);
    rect('#f4f1ea',x+1,220,w-1,.78);rect('#f2efe9',x+1,220,.78,32);
    for(let j=0;j<86;j++){
      const u=x+3+Math.abs(Math.sin(23.74*j+i))*54;
      const v=221+Math.abs(Math.sin(16.53*j+4*i))*28;
      rect(j%2?'#f1efe4':'#c7c4b8',u,v,.56+j%4*.263,.71);
    }
  }
  rect('#bbb6ab',207,213,47,41);rim(ink,210,216,41,35,1.23);
  flower(230,233,15.37,4,.785,'#e1ddd0');
  rect('#787367',132,124,51,28);
  for(let i=0;i<4;i++){
    const x=136+11.93*i;
    line(marble,5.39,[x,129,x,148]);line('#aba696',1.85,[x+1,133,x+1,145]);
  }
}

function lightStone(r) { const v=224+Math.round(r*29); return 'rgb('+v+','+v+','+(v-2)+')'; }

export function decoder(T,buf) {
  const dv=new DataView(buf), length=dv.getUint32(0,true), base=4+length;
  const directory=new Map(JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,length))).map(p=>[p.key,p]));
  const linear=Array.from({length:256},(_,i)=>new T.Color(i*0x010101).r);
  function geo([offset,count],shine,detail) {
    const data=detail||dv;
    const g=new T.BufferGeometry(), pos=new Float32Array(count*3), col=new Float32Array(count*3), uv=new Float32Array(count*2);
    for(let i=0,k=(detail?0:base)+offset;i<count;i++,k+=13){
      for(let j=0;j<3;j++){
        pos[3*i+j]=data.getInt16(k+j*2,true)*.02;
        col[3*i+j]=linear[data.getUint8(k+6+j)];
      }
      uv[2*i]=data.getUint16(k+9,true)/65535;
      uv[2*i+1]=data.getUint16(k+11,true)/65535;
    }
    g.setAttribute('position',new T.BufferAttribute(pos,3));
    g.setAttribute('color',new T.BufferAttribute(col,3));
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    g.computeVertexNormals();
    if(shine!=null){
      // The last faces have a burnished finish, with the two texture words
      // holding a normal in octahedral coordinates instead of an atlas cell.
      const n=g.getAttribute('normal'), v=new T.Vector3();
      for(let i=shine;i<count;i++){
        const x=2*uv[2*i]-1,y=2*uv[2*i+1]-1,z=1-Math.abs(x)-Math.abs(y);
        const t=Math.max(0,-z);
        v.set(x+(x<0?t:-t),y+(y<0?t:-t),z).normalize();
        n.setXYZ(i,v.x,v.y,v.z);
      }
      if(shine)g.addGroup(0,shine,0);
      g.addGroup(shine,count-shine,1);
    }
    g.computeBoundingSphere();
    // Nobody else holds these arrays: once the card and the disk have the numbers they are emptied (src/spent.js giveUp)
    for(const a of Object.values(g.attributes))if('_a' in a)a._own=a._a;
    return g;
  }
  return { directory, geo };
}

// The walking camera already indexes ordinary buildings. Keep optional
// scenery in a separate list per loaded district. Swapping the list on
// arrival or eviction invalidates a stationary camera without changing
// the southern landmarks' own wall list.
function registerWalls(coll,shapes){
  const cells=new Map();
  for(const b of shapes){
    for(let i=Math.floor(b.x0/64);i<=Math.floor(b.x1/64);i++)
      for(let j=Math.floor(b.z0/64);j<=Math.floor(b.z1/64);j++){
        const key=i*65536+j;
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(b);
      }
  }
  coll.siteWalls=[...(coll.siteWalls||[]),cells];
  return ()=>{
    const rest=coll.siteWalls.filter(t=>t!==cells);
    if(rest.length)coll.siteWalls=rest;
    else delete coll.siteWalls;
  };
}

function collisions(p,rects) {
  const c=cos(p.r),s=sin(p.r);
  return rects.map(([top,low,...ring])=>{
    // The far north is over 500 km from the origin. Rounding each corner to
    // a float there can displace opposite sides of a stair by a few cm.
    const pts=new Float64Array(ring.length);
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for(let i=0;i<ring.length;i+=2){
      const x=pts[i]=p.x+c*ring[i]-s*ring[i+1],z=pts[i+1]=p.z+c*ring[i+1]+s*ring[i];
      x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);
    }
    return { pts,x0,z0,x1,z1,top:top+p.y,low:low==null?undefined:low+p.y,name:p.name,_landmark:true };
  });
}

// Contact rings, steps and landable tiers belong to the original model
// directory. They can be used without creating a scene or loading detail.
export function landmarkContacts(p,spec,registerTread,r=p.angle*PI/180) {
  const boxes=collisions({...p,r},spec.colliders);
  for(const index of spec.treads || [])registerTread?.(boxes[index]);
  for(const [index,rise] of spec.inclines || [])registerTread?.(boxes[index],rise);
  for(const index of spec.lofts || [])boxes[index].walkableRoof=true;
  return boxes;
}

// Distant buildings are drawn from the same measured footprints as the streamer's near meshes.
// A 500 m block disappears from this draw as soon as its full chunk is committed.
export function createDistantBlocks(T,scene,group,material,blocks) {
  const geometry=new T.BoxGeometry(1,1,1);
  const uv=geometry.attributes.uv, norm=geometry.attributes.normal;
  const colors=new Float32Array(norm.count*3).fill(1);
  for(let i=0;i<uv.count;i++){
    if(Math.abs(norm.getY(i))>.5){
      uv.setXY(i,.1,.9);
      colors.fill(.57,i*3,i*3+3);
    } else uv.setXY(i,.502+uv.getX(i)*.246,.752+uv.getY(i)*.246);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  const districts=Object.entries(blocks).map(([key,rows])=>{
    const [x,z]=key.split(',').map(v=>Number(v)*500+250);
    return { key, rows, x,z, level:0 };
  });
  const mesh=new T.InstancedMesh(geometry,material,districts.reduce((s,p)=>s+p.rows.length,0));
  const obj=new T.Object3D(), tint=new T.Color();
  const shades=[0xe3d6bb,0xd9e6d9,0xe7cebc,0xc5d3d7,0xe6ddbf,0xd5d2c7,0xcad0c9];
  mesh.name='Pyongyang distant blocks';
  mesh.frustumCulled=false; mesh.count=0;
  group.add(mesh);
  let lastX=-Infinity,lastZ=-Infinity,lastKeys='';
  let view;
  function update({x,z},loaded){
    mesh.visible=group.visible;
    if(!mesh.visible)return;
    const keys=Array.from(loaded.keys()).join('|');
    if(Math.hypot(x-lastX,z-lastZ)<170&&keys===lastKeys)return;
    lastX=x;lastZ=z;lastKeys=keys;
    // Loading a chunk outside the skyline does not change the visible building list.
    let changed=false;
    for(const p of districts){
      const ds=(x-p.x)**2+(z-p.z)**2;
      const level=ds>4600**2||loaded.has(p.key) ? 0 : ds>3000**2 ? 1 : 2;
      if(level!==p.level){p.level=level;changed=true;}
    }
    if(!changed)return;
    let i=0;
    for(const p of districts){
      if(!p.level)continue;
      for(const [bx,bz,y,w,d,h,r] of p.rows){
        if (p.level===1&&h<32) continue;
        obj.position.set(bx,y+h/2-3,bz);
        obj.rotation.y=-r*PI/180;
        obj.scale.set(w,h+6,d);
        obj.updateMatrix();
        mesh.setMatrixAt(i,obj.matrix);
        mesh.setColorAt(i++,tint.setHex(shades[Math.abs(bx*13+bz*19)%shades.length]));
      }
    }
    mesh.count=i;
    if(i){
      uploadTransforms(mesh,i);
      // setColorAt creates the colour buffer lazily. Capture both attributes together.
      view ??= cullBoxes(scene,mesh);
    }
    view?.changed();
  }
  return { update, dispose(){view?.dispose();} };
}

// Four faces on Pyongyang Station and two above the Kaeson entrance.
// Each clock face starts on local +X. Rotate [depth, height, offset]
// about the building's vertical axis. The hands sit just above the glass.
const clockFaces={
  station:{name:'Station clock',height:33,radii:[1.56,2.26],step:.065,
    faces:[0,1,2,3].map(f=>[-f*PI/2,8.03])},
  study:{name:'Study Hall clocks',height:21.88,radii:[1.03,1.49],step:.06,
    faces:[[0,84.76,-54],[0,84.76,54]],color:0x202b35},
  kaesonMetro:{name:'Kaeson clock',height:13.61,radii:[.65,.91],scale:.47,
    faces:[[-PI/2,13.525],[-1.5*PI,12.885]]},
  // One face to the left of the entrance on the hexagonal upper storey.
  hwanggumbolMetro:{name:'Hwanggumbol clock',height:7.91,radii:[.65,.91],scale:.47,
    faces:[[-5*PI/6,14.38]]},
  chongjinStation:{name:'Chongjin clock',height:10.81,radii:[.85,1.23],scale:.55,
    faces:[[-PI/2,10.52]],color:0x23292b},
};

// Only the hands move. Every dial follows the minute shown on the HUD.
function buildingClock(T,group,site) {
  const {name,height,radii,faces,step=.055,scale=1,color=0x282823}=clockFaces[site.key];
  const hall=site.key==='study',reach=Math.min(site.horizon||860,860);
  const metal=new T.MeshBasicMaterial({color});
  const hands=new T.InstancedMesh(new T.BoxGeometry(1,1,1),metal,faces.length*2);
  const o=new T.Object3D(), up=new T.Vector3(0,1,0);
  hands.position.set(site.x,site.y,site.z); hands.rotation.y=-site.r;
  hands.name=name;
  group.add(hands);
  let last=-1;
  return (pos,hour)=>{
    hands.visible=Math.hypot(pos.x-site.x,pos.z-site.z)<reach;
    const minute=Math.floor(hour*60);
    if(!hands.visible || minute===last)return;
    last=minute;
    for(let f=0;f<faces.length;f++)for(let k=0;k<2;k++) {
      const [rot,depth,z=0]=faces[f];
      const angle=minute*2*PI/(k?60:720);
      const radius=radii[k];
      o.position.set(depth+k*step,height+cos(angle)*radius/2,z-sin(angle)*radius/2).applyAxisAngle(up,rot);
      o.rotation.set(-angle,rot,0,'YXZ');
      o.scale.set(site.key==='station'?.085:.05,radius,hall?(k ? .085:.13):(k ? .116 : .19)*scale);
      o.updateMatrix(); hands.setMatrixAt(f*2+k,o.matrix);
    }
    hands.instanceMatrix.needsUpdate=true;
    hands.computeBoundingSphere();
  };
}

// Neighbouring heritage packs share one pair of atlases. Evicting the last
// one releases both textures and any reflective finish.
export function highlightedFinish(palette,key) {
  return (key==='tv'||key==='chongjinTheatre')?palette.gallery():palette.cast(key==='chollima'||key==='samjiShore');
}
export const windowLight=hour=>Math.max(.09,Math.min(1,Math.abs(hour-12)-5.65))*.95;
export const reflectedLight=hour=>.035+.31*Math.max(0,cos((hour-12)*PI/13));
const glassLevel=light=>.046+.58*light;
const patinaLevel=light=>.71*light;
export function districtLight(hour) {
  const metal=reflectedLight(hour);
  return [windowLight(hour),metal,patinaLevel(metal),glassLevel(metal)];
}
export function finishes(T,regional,station,art,ink) {
  const stone=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:paint(T,false,regional,station,art,ink),
    emissive:0xfff7e7,emissiveMap:paint(T,true,regional,station,art,ink),emissiveIntensity:0});
  let metal,patina,glazing;
  return { stone, users:0,
    gallery() {
      // The same continuous normals span neighbouring panes. The
      // highlights move across the curve as the camera circles the tower.
      glazing ||= new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
        metalness:.24,roughness:.23,emissive:0x6987a3,emissiveIntensity:.31});
      return [stone,glazing];
    },
    cast(weathered) {
      if(weathered){
        patina ||= new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.36,roughness:.5,emissive:0x466663});
        return [stone,patina];
      }
      metal ||= new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.29,roughness:.42,emissive:0x80452a,emissiveIntensity:.32});
      return [stone,metal];
    },
    reflect(hour){
      if(!metal&&!patina&&!glazing)return;
      const light=reflectedLight(hour);
      if(glazing)glazing.emissiveIntensity=glassLevel(light);
      if(metal)metal.emissiveIntensity=light;
      if(patina)patina.emissiveIntensity=patinaLevel(light);
    },
    close(){
      stone.map.dispose();
      stone.emissiveMap.dispose();
      stone.dispose();
      metal?.dispose();
      patina?.dispose();
      glazing?.dispose();
    },
  };
}

// Water takes its own section of the existing stone atlas. Only the near
// model has a moving stream. Its fog, daylight and shadows still come from
// the same Lambert shader, with no extra mesh, pass or texture.
function waterfall(stone,[left,bottom,width,height,crest]) {
  const water=stone.clone(),time={value:0};
  const area={value:new Float32Array([left,bottom,width,height])};
  water.customProgramCacheKey=()=>'north-falls';
  water.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{kpTime:time,kpPatch:area,kpCrest:{value:crest}});
    // Mark whole triangles in the vertex shader. Each rock face uses UVs
    // outside the jet's patch, including neighbouring cells of the atlas.
    shader.vertexShader=`
      uniform vec4 kpPatch;
      uniform float kpCrest;
      varying vec3 kpDrop;
    `+shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec2 edge = abs(uv-kpPatch.xy-.5*kpPatch.zw)-.5*kpPatch.zw;
      float falling = step(max(edge.x,edge.y), .00002);
      // Approximate time since the lip under gravity, with some initial
      // speed. Ribbons stretch over the long, steep parts of the channel.
      float flight = sqrt(.09 + .204*max(0.,kpCrest-position.y));
      kpDrop = vec3(flight, position.x*.59 + position.z*.21, falling);
    `);
    shader.fragmentShader=`
      uniform float kpTime;
      uniform vec4 kpPatch;
      varying vec3 kpDrop;
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(kpDrop.z>.9999) {
        vec2 st = (vMapUv-kpPatch.xy)/kpPatch.zw;
        float t = (kpTime-kpDrop.x)*6.2831853;
        float bend = sin(t*.71+kpDrop.y*2.15);
        float mainFlow = t*1.19+kpDrop.y*.41+.42*bend;
        // Fold the sample inside the painted strip to avoid sampling
        // an adjacent sign. Blend back some stationary spray.
        vec2 stream = vec2(clamp(st.x+.043*bend,.02,.98),.5+.469*sin(mainFlow));
        vec4 jet = texture2D(map,kpPatch.xy+kpPatch.zw*stream);
        float froth = .078*sin(mainFlow*2.)+.05*sin(t*2.61-kpDrop.y*.86);
        diffuseColor.rgb = mix(diffuseColor.rgb,diffuse*jet.rgb,.58)*(1.+froth);
      }
    `);
  };
  water.onBeforeRender=()=>{
    time.value=performance.now()*.001%100;
    water.emissiveIntensity=stone.emissiveIntensity;
  };
  return water;
}

// A single colour range carries exposed banks. Use the same 150 m
// transition and 85 percent maximum as the surrounding terrain. Only
// the marked vertices change, leaving stone, wood and evergreens alone.
function turfWeather(geometry,start,end,altitude,season,lat,lon,reeds) {
  const {color,position,normal}=geometry.attributes;
  const first=start*3,last=end*3,original=color.array.slice(first,last);
  // The frontier ranges are straw-coloured in the source mesh. Tint
  // their leaves in the growing season while keeping the high panicles
  // paler. Leave burial mounds and other grass ranges in their own palette.
  if(reeds && (season.k==='spring'||season.k==='summer')){
    const spring=season.k==='spring';
    for(let j=0;j<original.length;j+=3){
      const head=Math.max(0,Math.min(1,(position.array[first+j+1]-.66)*1.61));
      original[j]*=(spring?.63:.39)+head*.42;
      original[j+1]*=spring?1.14:1.03;
      original[j+2]*=spring?.71:.53+head*.3;
    }
  }
  const dry=season.k==='bare'?.75:season.k==='autumn'?.35*season.a:0;
  const tint=season.k==='bare'?[1.25,1.05,.68]:[1.35,1,.55];
  const snow=[.84,.89,.96];
  const smooth=a=>a<0?0:a>1?1:a*a*(3-2*a);
  let due=0,previousLine,previousCover;
  return ()=>{
    const now=performance.now();
    if(now<due)return;
    due=now+5000;
    const weather=globalThis.__game?.weather;
    const line=weather?.snowLine?.(Date.now(),lat,lon)??9999;
    const cover=Math.round(Math.min(1,Math.max(0,weather?.snowCover||0,weather?.snow||0))*32)/32;
    if(line===previousLine&&cover===previousCover)return;
    previousLine=line;previousCover=cover;
    for(let i=first,j=0;i<last;i+=3,j+=3) {
      const slope=smooth((Math.abs(normal.array[i+1])-.45)/.43);
      const amount=slope*Math.max(cover,.85*smooth((altitude+position.array[i+1]-line)/150));
      const grey=.42*(original[j]+original[j+1])+.16*original[j+2];
      for(let k=0;k<3;k++){
        const grass=original[j+k]*(1-dry)+grey*tint[k]*dry;
        color.array[i+k]=grass*(1-amount)+snow[k]*amount;
      }
    }
    color.clearUpdateRanges();
    color.addUpdateRange(first,last-first);
    color.needsUpdate=true;
  };
}

export function createPyongyang({ scene, sites, collider, blocks, models, detail, name = '평양', art, station, registerTread, shared, ink, animate, fountains, postWind, scenery }) {
  const T=globalThis.__game.THREE, group=new T.Group();
  group.name=name;
  const { directory, geo }=decoder(T,models);
  const palette=shared?.palette || finishes(T,!blocks,station,art,ink);
  if(shared)shared.palette=palette;
  palette.users++;
  const material=palette.stone;
  const shapes=[];
  const horizon=sites.reduce((r,p)=>Math.max(r,p.horizon||0),shared?4300:15500);
  const objects=sites.map(p=>{
    const spec=directory.get(p.key);
    const r=p.angle*PI/180;
    const boxes=landmarkContacts(p,spec,registerTread,r);
    shapes.push(...boxes);
    return { ...p, spec, r };
  });
  const reduced=objects.some(p=>p.spec.flow||p.spec.motion) && globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  collider.addExtra(shapes);
  const releaseWalls=registerWalls(collider,shapes);
  const clocks=objects.filter(p=>clockFaces[p.key])
    .map(p=>buildingClock(T,group,p));
  const spray=fountains?.(T,group,sites[0]);
  const effects=scenery?.(T,group,sites);
  const skyline=blocks ? createDistantBlocks(T,scene,group,material,blocks) : null;
  group.visible=false;
  scene.add(group);
  return {
    dispose() {
      scene.remove(group);
      skyline?.dispose();
      releaseWalls();
      collider.removeExtra?.(shapes);
      // As in update(): geo() made each of these shapes for its mesh alone
      for(const p of objects)if(p.mesh)globalThis.__koopRest?.discard?.(p.mesh.geometry);
      group.traverse(item=>{
        item.geometry?.dispose();
        item.customDepthMaterial?.dispose();
        if(item.material && item.material!==material && !Array.isArray(item.material))item.material.dispose();
        if(item.isInstancedMesh)item.dispose();
      });
      if(!--palette.users) {
        palette.close();
        if(shared)shared.palette=null;
      }
    },
    update(pos, loaded, treeSeason, seasonTint, skyHour) {
      group.visible=sites.some(p=>(pos.x-p.x)**2+(pos.z-p.z)**2<horizon**2);
      skyline?.update(pos,loaded);
      if(!group.visible)return;
      const hour=globalThis.__game.clockH?.() ?? 12;
      for(const showTime of clocks)showTime(pos,hour);
      const light=skyHour??hour;
      palette.reflect(light);
      material.emissiveIntensity=windowLight(light);
      for (const p of objects) {
        const d=Math.hypot(pos.x-p.x,pos.z-p.z);
        const fine=p.spec.detail;
        const data=fine && detail?.get(fine.hash)?.data;
        const ready=!fine || data?.byteLength===fine.count*13;
        const level=ready && d<(p.near||870)?'near':d<(p.horizon||(p.h>=130?7500:4200))?'far':null;
        const flowing=p.spec.flow && level==='near' && !reduced?.matches;
        const leaves=level && p.spec.leaves?.[level==='near'?1:0];
        const turf=level && p.spec.turf?.[level==='near'?1:0];
        const day=(leaves || turf) && treeSeason?Math.floor((Date.now()+32400000)/86400000):0;
        const moving=p.spec.motion && animate && level==='near' && !reduced?.matches;
        if(level===p.level && flowing===p.flowing && day===p.day && moving===p.moving){
          p.tick?.();
          p.turfWeather?.();
          continue;
        }
        p.moving=moving;p.tick=null;p.turfWeather=null;
        p.level=level;p.flowing=flowing;p.day=day;
        if(p.mesh) {
          group.remove(p.mesh);
          // geo() made this shape for this mesh alone: its numbers leave memory now instead of waiting for the browser's clean up
          globalThis.__koopRest?.discard?.(p.mesh.geometry);
          p.mesh.geometry.dispose();
          for(const part of p.mesh.children)part.geometry?.dispose();
          p.mesh.customDepthMaterial?.dispose();
          if((p.spec.flow || postWind) && p.mesh.material!==material && !Array.isArray(p.mesh.material))
            p.mesh.material.dispose();
          p.mesh=null;
        }
        if(!level)continue;
        const high=level==='near' && fine;
        const shine=high?fine.shine:p.spec[level+'Shine'];
        let finish=shine==null?material:highlightedFinish(palette,p.key);
        if(flowing)finish=waterfall(material,p.spec.flow);
        const range=high?[0,fine.count]:p.spec[level];
        const mesh=p.mesh=new T.Mesh(geo(range,shine,high?data:null),finish);
        if(postWind && turf && level==='near')postWind(mesh,turf,leaves);
        if(moving){
          p.tick=animate(T,mesh,p.spec.motion);
          p.tick();
        }
        const s=(leaves || turf) && treeSeason?.(Date.now(),p.lat,p.y);
        if(turf && s) {
          p.turfWeather=turfWeather(mesh.geometry,turf,leaves||range[1],p.y,s,p.lat,p.lon,!!postWind);
          p.turfWeather();
        }
        if(leaves && s){
          const g=mesh.geometry;
          if(s.k==='bare')g.setDrawRange(0,leaves);
          else if(s.k!=='summer' && seasonTint){
            const [r,v,b]=seasonTint(s),c=g.attributes.color.array;
            for(let i=leaves*3;i<c.length;i+=3){c[i]*=r;c[i+1]*=v;c[i+2]*=b;}
          }
        }
        mesh.position.set(p.x,p.y,p.z);mesh.rotation.y=-p.r;
        mesh.name=p.name;mesh.receiveShadow=true;mesh.castShadow=level==='near';
        group.add(mesh);
      }
      spray?.(pos,light,objects[0]?.level,treeSeason);
      effects?.(pos,undefined,treeSeason,light);
    },
  };
}
