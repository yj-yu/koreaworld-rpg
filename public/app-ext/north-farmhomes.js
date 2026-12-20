// New swatches for Chongsan-ri. A square of overlapping scalloped
// roof tiles repeats along each pitch. The mesh supplies the mapped hue.
function tiles(g,rnd){
  g.fillStyle='#635e55';g.fillRect(0,0,256,256);
  for(let j=-1;j<10;j++)for(let i=-1;i<9;i++){
    const x=32*i+16*(j&1),y=j*25.6;
    const stone=g.createLinearGradient(x,y,x,y+32);
    const light=77+17*rnd();
    for(const [t,k]of [[0,light-36],[.20,light-22],[.75,light],[1,light-11]])
      stone.addColorStop(t,'hsl(42 7% '+k+'%)');
    g.fillStyle=stone;g.strokeStyle='#787466';g.lineWidth=1.45;
    g.beginPath();g.moveTo(x,y-1);g.lineTo(x+32,y-1);g.lineTo(x+32,y+24);
    g.quadraticCurveTo(x+16,y+38,x,y+24);g.closePath();g.fill();g.stroke();
    g.beginPath();g.moveTo(x+2,y+21);g.quadraticCurveTo(x+16,y+34,x+30,y+21);
    g.strokeStyle='#eeeeea';g.stroke();
  }
}

// References 47897361, 26289155 and 47897354 show curtains, bright
// thin frames and clothes hung inside the enclosed upper balconies.
function sash(g,style,rnd,lamps){
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const open=style===4||style===6, narrow=style===7;
  if(lamps){
    if(style===3||style===7){
      for(let i=0;i<(narrow?2:4);i++){
        const s=narrow?125:62;
        if(i===2)continue;
        rect(8+i*s,11,s-11,46,'#3b2a18');
        rect(8+i*s,64,s-11,181,i?'#503721':'#644127');
      }
    }
    return;
  }
  rect(0,0,256,256,'#d4cdc3');
  const glass=g.createLinearGradient(0,0,0,256);
  glass.addColorStop(0,'#26373e');glass.addColorStop(.46,open?'#3d4642':'#597180');
  glass.addColorStop(.89,'#405158');glass.addColorStop(1,'#263132');
  rect(6,9,244,239,glass);
  rect(9,10,239,8,'#202a31');
  if(open){
    rect(10,65,101,176,'#222825');rect(32,72,11,158,'#5a6358');
    rect(16,222,99,18,'#373f3a');
  }
  if(style!==6){
    const width=narrow?58:42+17*rnd();
    for(const x of [13,243-width]){
      if(x<100&&open)continue;
      for(let j=0;j<14;j++){
        const y=33+3*rnd();
        g.globalAlpha=.41+.18*Math.cos(j*2.2);
        rect(x+j*width/14,y,width/14+.5,199+4*rnd(),style===5?'#cead92':'#e0d8c4');
      }
    }
    g.globalAlpha=1;
  }
  if(style===4||style===6){
    rect(15,79,225,2,'#323734');
    for(let j=0;j<5;j++){
      const x=17+45*j,y=81,h=37+rnd()*42;
      const col=['#9ba19c','#8e6056','#2c4149','#c6b692','#605655'][j];
      if(j===1||j===4){
        rect(x,y,33,h,col);rect(x+5,y,3,h,'rgba(33,33,33,.19)');
      }else{
        rect(x+8,y,24,h,col);rect(x,y+4,39,18,col);
        rect(x+14,y,10,4,'#364341');
      }
      rect(x+6,y-3,2,9,'#b9b0a0');
    }
  }else if(!narrow){
    for(let i=0;i<3;i++){
      const x=51+39*i;
      rect(x,221,19,18,i===1?'#855044':'#664139');
      for(let j=-2;j<=2;j++){
        g.fillStyle=j%2?'#516442':'#67784c';g.beginPath();
        g.ellipse(x+10+4*j,213+2*Math.abs(j),4,10,j*.57,0,Math.PI*2);g.fill();
      }
    }
  }
  g.fillStyle='rgba(182,212,228,.11)';
  g.beginPath();g.moveTo(9,11);g.lineTo(119,11);g.lineTo(248,148);g.lineTo(248,221);g.closePath();g.fill();
  const bar=(x,y,w,h)=>{rect(x-2,y,w+4,h,'#394047');rect(x,y,w,h,'#dbd8cf');};
  if(narrow)bar(123,61,9,186);
  else for(const x of [65,126,187])bar(x-2,x===126?8:61,4,240);
  rect(5,57,246,9,'#303c42');rect(6,56,245,6,'#e2e0d8');
  rect(5,246,246,4,'#8e9593');
}
export function paintHeritage(g,cell,lamps){
  if(cell<1||cell>15)return false;
  let seed=cell*997+35;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  if(cell>=3&&cell<=7)sash(g,cell,rnd,lamps);
  else if(lamps)return true;
  else if(cell===1)tiles(g,rnd);
  else if(cell===2){
    g.fillStyle='#fbf9f2';g.fillRect(0,0,256,256);
    for(let j=0;j<1100;j++){
      g.fillStyle=j%2?'rgba(89,78,64,.058)':'rgba(87,87,75,.072)';
      g.fillRect(256*rnd(),256*rnd(),rnd()*4,rnd()*6);
    }
  }else if(cell===8){
    g.fillStyle='#364946';g.fillRect(0,0,256,256);
    for(const x of [9,130]){
      g.fillStyle='#76ada2';g.fillRect(x,8,116,248);
      for(let i=0;i<2;i++){
        g.fillStyle='#456c64';g.fillRect(x+10,17+117*i,96,101);
        g.fillStyle=i?'#669586':'#263937';g.fillRect(x+15,20+117*i,86,95);
      }
      g.fillStyle='#609585';g.fillRect(x+59,17,6,99);g.fillRect(x+13,58,90,4);
    }
  }else if(cell>=9&&cell<=12){
    // Ground colours come from the vertices, which can then turn
    // white under snow without retaining the summer soil colour.
    const path=cell===10,bed=cell===11;
    g.fillStyle='#f8f8f6';g.fillRect(0,0,256,256);
    for(let j=0;j<1628;j++){
      const x=256*rnd(),y=256*rnd();
      g.fillStyle=j%3===0?'rgba(241,216,178,.25)':'rgba(68,47,32,.126)';
      g.fillRect(x,y,.71+4*rnd(),1+6*rnd());
      if(path||bed)continue;
      g.fillStyle=j%2?'#b7beb0':'#d0d4cc';
      g.beginPath();g.moveTo(x,y);g.lineTo(x+1+rnd()*3,y-9*rnd());g.lineTo(x+3,y);g.fill();
    }
    if(path)for(const edge of [0,1]){
      const gradient=g.createLinearGradient(0,edge*256,0,edge?190:66);
      gradient.addColorStop(0,'rgba(183,186,171,.87)');
      gradient.addColorStop(1,'rgba(183,186,171,0)');
      g.fillStyle=gradient;g.fillRect(0,0,256,256);
    }
  }else if(cell===13){
    g.fillStyle='#ecebe1';g.fillRect(0,0,256,256);
    g.fillStyle='#80b49f';g.fillRect(0,0,256,61);
    for(let i=0;i<4;i++){
      const x=64*i;
      for(const [y,c]of [[62,'#719f8d'],[54,'#afd3b8'],[46,'#82b59e']]){
        g.beginPath();g.moveTo(x,0);g.lineTo(x,y-30);
        g.quadraticCurveTo(x+32,y+29,x+64,y-30);g.lineTo(x+64,0);
        g.fillStyle=c;g.fill();
      }
    }
    for(const x of [2,64,128,192,254])for(const [r,c]of [[7,'#72a88c'],[4,'#b7d6bb']]){
      g.fillStyle=c;g.beginPath();g.ellipse(x,47,r,r*2.21,0,0,Math.PI*2);g.fill();
    }
    g.fillStyle='#719f8d';g.fillRect(0,242,256,14);
  }
  return true;
}
