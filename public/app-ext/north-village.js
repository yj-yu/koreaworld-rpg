// Original painted surfaces for the hall in Chongsan-ri. The two movie
// boards use new farm and mountain scenes in the colours of the photograph.
function pastoral(g,red){
  function shape(c,pts){
    g.fillStyle=c; g.beginPath();
    for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    g.closePath(); g.fill();
  }
  function disc(c,x,y,a,b,angle=0){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,angle,0,Math.PI*2);g.fill();
  }
  const sky=g.createLinearGradient(0,0,0,256);
  sky.addColorStop(0,red?'#931628':'#1160a1');
  sky.addColorStop(.84,red?'#ef9268':'#a6dae2');
  g.fillStyle=sky;g.fillRect(0,0,256,256);
  disc('#ffefd3',red?72:183,73,28,44);
  shape(red?'#823437':'#164d7d',[0,105,37,70,76,127,128,40,180,108,231,72,256,87,256,256,0,256]);
  shape('#fff5d9',[88,111,128,40,161,84,127,64,120,78,113,71]);
  shape(red?'#ae5d47':'#466c85',[0,119,46,142,92,129,130,99,163,137,226,106,256,125,256,256,0,256]);
  shape(red?'#f3e7bc':'#bacdb4',[0,174,67,149,123,178,256,151,256,224,0,256]);
  if(red){
    shape('#bf973e',[0,178,173,184,256,159,256,256,0,256]);
    for(let i=0;i<7;i++)shape('#543229',[0,208+i*8,165,183+i*3,256,165+i*2,256,168+i*4,165,186+i*3,0,212+i*8]);
    for(const x of [166,225]){
      const lean=x===166?-.45:.34;
      g.save();g.translate(x,273);g.rotate(lean);
      g.fillStyle='#fdee95';g.fillRect(-1,-155,3,170);
      for(let i=0;i<7;i++)for(const s of [-1,1]){
        disc('#ffdb57',s*7,-105-i*11,4.9,10,-s*.66);
      }
      g.restore();
    }
  }else{
    shape('#457093',[0,198,77,177,157,184,256,167,256,256,0,256]);
    for(let i=0;i<9;i++){
      const x=28+112*(.5+.5*Math.cos(i*2.34));
      g.fillStyle='#d4ede9';g.fillRect(x,192+i*7,32,2);
    }
    for(const x of [24,54,78,237]){
      const y=137+44*Math.sin(x);
      shape('#133d4b',[x-25,256,x,y,x+18,256]);
    }
  }
}

export function paintHeritage(g,cell,lamps){
  if(!cell||cell>15)return false;
  if(lamps)return true;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  if(cell===1){
    // Eight columns of cylindrical ridge tiles with staggered lips.
    rect(0,0,256,256,'#16191e');
    for(let i=0;i<8;i++){
      const x=32*i;
      const stone=g.createLinearGradient(x,0,x+32,0);
      for(const [u,c] of [[0,'#2c333b'],[.19,'#525965'],[.29,'#858895'],
        [.40,'#454855'],[.55,'#16181c'],[1,'#34373f']])stone.addColorStop(u,c);
      rect(x,0,32,256,stone);
      for(let j=0;j<16;j++){
        rect(x,j*16+9,17,2,'rgba(12,18,22,.71)');
        rect(x,j*16+7,16,1,'#7f8288');
        rect(x+16,j*16,16,2,'rgba(19,24,28,.75)');
      }
    }
  }else if(cell===10){
    for(let i=0;i<3;i++){
      const x=i*86;
      rect(x,0,86,256,'#252735');rect(x+8,0,39,243,'#414452');
      rect(x+18,0,13,243,'#707681');rect(x+8,117,42,13,'#1b202c');
      rect(x+8,236,42,12,'#151b26');
    }
  }else if(cell===2){
    const glass=g.createLinearGradient(0,0,0,256);
    glass.addColorStop(0,'#172129');glass.addColorStop(.61,'#455564');glass.addColorStop(1,'#17272f');
    rect(0,0,256,256,'#a09c90');
    rect(8,6,240,243,glass);
    rect(9,55,236,6,'#c2c4bd');rect(109,58,6,193,'#b4b4ab');
    rect(8,6,240,9,'#18242d');rect(12,63,230,4,'#1c2a30');
    g.fillStyle='rgba(220,236,235,.15)';g.beginPath();
    g.moveTo(8,46);g.lineTo(104,15);g.lineTo(128,15);g.lineTo(15,54);g.fill();
  }else if(cell===3){
    rect(0,0,256,256,'#1b1716');
    for(const x of [5,131]){
      rect(x,6,120,244,'#47271e');
      for(const y of [15,134]){
        rect(x+10,y,100,105,'#653628');rect(x+12,y+3,96,100,'#2d1716');
        rect(x+16,y+6,88,93,'#41201d');
      }
    }
  }else if(cell===4){
    // A village label between two barley sprays, in place of political text.
    rect(0,0,256,256,'#eeebe1');rect(0,3,256,8,'#d0c9bb');
    g.save();g.scale(1,10.9);g.translate(128,11.64);
    g.fillStyle='#971b20';g.textAlign='center';g.textBaseline='middle';
    g.font='bold 19px "Noto Serif CJK KR",serif';g.fillText('청산리',0,1);
    for(const s of [-1,1]){
      g.save();g.scale(s,1);g.fillRect(36,0,79,.65);
      for(let i=0;i<11;i++)for(const t of [-1,1]){
        g.beginPath();g.ellipse(40+7*i,3.2*t,4.2,1.44,.61*t,0,Math.PI*2);g.fill();
      }
      g.restore();
    }
    g.restore();
  }else if(cell===5||cell===6)pastoral(g,cell===5);
  else if(cell<10){
    const lawn=cell===9;
    rect(0,0,256,256,lawn?'#e7f4db':'#faf8f0');
    let seed=39;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    for(let i=0;i<(lawn?1730:518);i++){
      rect(256*rnd(),256*rnd(),lawn?3:1,lawn?5:2,'rgba(42,46,31,.11)');
    }
    if(!lawn){
      rect(0,0,3,256,'#d4cfc7');rect(0,0,256,3,'#cecabf');
      rect(0,cell===7?252:228,256,cell===7?4:28,'#e0dfd9');
    }
  }
  return true;
}
