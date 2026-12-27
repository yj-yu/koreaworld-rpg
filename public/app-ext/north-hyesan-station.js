// Platform w425968859, in the same frame as the passenger hall.
// One cross section has local X, top above the hall datum, then the
// two edge coordinates on Z. Keep the 2 cm grid used by model-kit.
export const island=[
  [-58,-0.36,-40.18,-33.5],
  [-54,-0.28,-40.3,-33.14],
  [-47,-0.3,-40.54,-32.52],
  [-35.64,-0.12,-40.9,-31.48],
  [-33.28,-0.08,-40.9,-31.26],
  [-25.78,0.06,-40.86,-30.78],
  [-22,0.16,-40.86,-30.78],
  [-18,0.28,-40.84,-30.76],
  [-13,0.4,-40.82,-30.76],
  [-8,0.52,-40.82,-30.74],
  [-3.6,0.58,-40.8,-30.74],
  [0,0.56,-40.78,-30.74],
  [5.7,0.46,-40.76,-30.72],
  [12,0.34,-40.74,-30.7],
  [16,0.26,-40.74,-30.7],
  [19.2,0.2,-40.72,-30.7],
  [25,0.1,-40.7,-30.68],
  [32,0,-40.68,-30.68],
  [39,-0.08,-40.66,-30.66],
  [47,-0.16,-40.64,-30.64],
  [54,-0.24,-40.6,-30.64],
  [62,-0.3,-40.58,-30.62],
  [72,-0.34,-40.56,-30.6],
  [78,-0.38,-40.54,-30.58],
  [82,-0.5,-40.52,-30.58],
];

export function islandLevel(x){
  for(let j=1;j<island.length;j++){
    const [u,y]=island[j-1],[v,t]=island[j];
    if(u<=x&&x<=v)return y+(t-y)*(x-u)/(v-u);
  }
}

// Original signs and wall patches. Cells 1, 2, 3 and 5 repeat in 8 x 8 bays.
// The same seed chooses occupied rooms for the day and the emission pass.
export function paintHeritage(g,cell,lamps){
  if(!cell)return false;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function shade(x,y,w,h,a,b){
    const t=g.createLinearGradient(0,y,0,y+h);
    t.addColorStop(0,a);t.addColorStop(1,b);rect(x,y,w,h,t);
  }
  function type(text,x,y,size,w,c){
    g.textAlign='center';g.textBaseline='middle';
    g.font='900 '+size+'px sans-serif';g.fillStyle=c;
    g.fillText(text,x,y,w);
  }
  let seed=85961+cell;
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  rect(0,0,256,256,'#000');
  if(cell===1||cell===2){
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=32*i,y=32*j,lit=r()<.34,curtain=r(),open=r();
      if(lamps&&!lit)continue;
      if(!lamps){
        rect(x,y,32,32,'#f2f2ec');
        rect(x+6,y+5,20,21,'#888e88');
        rect(x+6,y+4,20,21,'#fffdf3');
        rect(x+5,y+25,22,1,'#d3d2c3');
      }
      shade(x+8,y+6,16,17,lamps?'#93653e':cell===1?'#476071':'#364554',lamps?'#ffda8b':'#263337');
      if(curtain<.5)rect(x+8,y+6,16,5,lamps?'#865539':'#b3c8c8');
      if(open<.45)rect(x+8,y+6,4,17,lamps?'#674328':'#8298a3');
      rect(x+15,y+6,2,17,lamps?'#080604':'#efefeb');
      rect(x+8,y+11,16,1,lamps?'#080604':'#e4ebea');
    }
  }else if(cell===3||cell===5){
    if(lamps)return true;
    rect(0,0,256,256,cell===3?'#f7f8f1':'#edebe0');
    for(let i=0;i<2700;i++){
      const x=r()*256,y=r()*256;
      rect(x,y,1+r()*3,1+r()*1.7,r()<.54?'#45433613':'#ffffff66');
    }
    if(cell===5)for(let j=0;j<16;j++){
      rect(0,j*16,256,1,'#a6a39e');
      for(let i=0;i<8;i++)rect(32*i+16*(j%2),j*16,1,16,'#c7c4bd');
    }
  }else if(cell===4||cell===6){
    if(!lamps)shade(0,0,256,256,'#6b8a9c','#24323c');
    else if(cell===4)shade(0,0,256,256,'#89512b','#cda165');
    if(!lamps){
      rect(0,131,256,92,'#101c284c');
      rect(0,58,256,3,'#cfd7e048');
      for(let i=0;i<11;i++)rect(244-i*25,90+r()*40,12,123,'#0b182112');
    }
    for(const x of [0,124,248])rect(x,0,8,256,lamps?'#100a05':'#dfe3d9');
    for(const y of [0,58,248])rect(0,y,256,8,lamps?'#100a05':'#e9eddf');
  }else if(cell===7)rect(0,0,256,256,lamps?'#f7ca78':'#fff0bf');
  else if(cell===8||cell===9){
    if(!lamps)shade(0,0,256,256,cell===8?'#edece6':'#376b93',cell===8?'#e0ded4':'#1b4974');
    const label=cell===8?'혜 산 청 년 역':'혜산청년';
    if(!lamps)type(label,130,134,171,231,'#1b293450');
    type(label,128,127,171,231,lamps?(cell===8?'#ef3619':'#aea797'):(cell===8?'#c3271d':'#fffcf2'));
  }else if(cell===10){
    if(!lamps)rect(0,0,256,256,'#175053');
    type('짐보관소',128,128,178,224,lamps?'#d3a566':'#fbf0ce');
  }else if(cell===11){
    if(!lamps)rect(0,0,256,256,'#204760');
    type('표파는곳',128,128,168,228,lamps?'#d3a566':'#fff4e4');
  }else if(cell===12){
    if(lamps)return true;
    shade(0,0,256,256,'#fff7e6','#d9d4c9');
    for(let i=0;i<8;i++){
      rect(i*32,0,3,256,'#9560514a');rect(i*32+3,0,2,256,'#ffffff87');
    }
  }else if(cell===13||cell===14){
    // Narrow seams and patches of exposed aggregate. The two cuts of
    // the stone tile are also flipped along the length of the platform.
    if(lamps)return true;
    rect(0,0,256,256,cell===13?'#eceae3':'#e9e7e2');
    for(let i=0;i<280;i++){
      const x=r()*268-7,y=r()*260-2;
      rect(x,y,3+29*r(),1+6*r(),r()<.5?'#635f5011':'#fffdfb36');
    }
    for(let i=0;i<3650;i++){
      const x=r()*256,y=r()*256;
      rect(x,y,.5+r()*2,.5+r()*1.5,r()<.6?'#443d2f24':'#fffdfca8');
    }
    for(const k of [2,252]){
      rect(k,0,2,256,'#796f6688');rect(0,k,256,2,'#6f675e83');
      rect(k+(k===2?2:-1),0,1,256,'#fffefa');
    }
    for(let i=0;i<76;i++){
      const x=i%2?r()*4:249+r()*3,y=r()*250;
      rect(x,y,1+r()*3,1+r()*8,'#867e6d6b');
    }
    if(cell===14){
      let u=4,v=143;
      for(let i=0;i<42;i++){
        const du=1+4*r(),dv=r()*7-5;
        for(let j=0;j<6;j++)rect(u+j*du/6,v+j*dv/6,1,1,'#564e405c');
        u+=du;v+=dv;
      }
      rect(146,168,77,53,'#8881711e');
      rect(148,166,75,28,'#fffdea2d');
      // The last quarter of cell 14 supplies grain for the station benches.
      rect(0,184,256,3,'#777265');
      rect(0,191,256,65,'#eaded0');
      for(let i=0;i<245;i++){
        const x=r()*304-54,y=193+r()*63;
        rect(x,y,6+r()*94,.3+r()*1.3,i%4?'#83573733':'#ffffffad');
      }
      for(const k of [203,228,245]){
        const u=30+r()*183;
        for(let j=-3;j<=3;j++){
          const w=1+17/(Math.abs(j)+1);
          rect(u-w,k+j,w*2,1,j?'#65462b50':'#533717b0');
        }
      }
    }
  }else if(cell===15){
    // A speckled coping and a pale band that wears through in places.
    if(lamps)return true;
    shade(0,0,256,256,'#aeaba4','#e2dfd7');
    rect(0,38,256,63,'#faf7e3');
    for(let i=0;i<1830;i++){
      const x=r()*256,y=r()*256;
      rect(x,y,.5+r()*5,.6+r()*3,r()<.53?'#59523c34':'#ffffff70');
    }
    for(let i=0;i<122;i++)rect(r()*256,i%2?37+r()*12:87+r()*14,1+r()*11,1+r()*8,'#78766355');
    for(const x of [0,126,252]){
      rect(x,0,4,256,'#5f5c5388');rect(x+4,0,1,256,'#fffdeb');
    }
  }else return false;
  return true;
}
