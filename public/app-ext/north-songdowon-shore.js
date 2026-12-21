// In the Wonsan shore pack each window repeat is one room.
// A separate light pass reuses the same curtain heights and mullions.
export function paintHeritage(g,cell,lamps){
  if(!cell||cell>15)return false;
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function shade(x,y,w,h,a,b){
    const s=g.createLinearGradient(0,y,0,y+h);
    s.addColorStop(0,a);s.addColorStop(1,b);
    rect(x,y,w,h,s);
  }
  let k=35193+cell;
  const rand=()=>((k=(Math.imul(k,1664525)+1013904223)>>>0)/4294967296);
  function label(value,ink,size=152,w=229){
    g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
    g.font='900 '+size+'px sans-serif';g.fillText(value,128,132,w);
  }
  rect(0,0,256,256,'#000');
  if(cell===1||cell===2||cell===13){
    const wide=cell!==2,resort=cell===1;
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=i*32,y=j*32,w=wide?23:14,b=x+(wide?4:9);
      const open=rand()<.32,lit=rand()<.262,curtain=Math.floor(rand()*9);
      if(!lamps){
        rect(x,y,32,32,'#f8faf6');
        rect(b-1,y+5,w+3,21,'#9e9f99');
        rect(b-1,y+4,w+2,21,'#fffef1');
        rect(b-2,y+24,w+5,1,'#c3bfb9');
      }
      if(lamps&&!lit)continue;
      const bar=lamps?'#140c09':'#e9f1ec';
      shade(b,y+5,w,18,lamps?'#996835':wide?'#94b4ca':'#6996a6',lamps?'#ffd990':'#263948');
      rect(b,y+5,w,curtain,lamps?'#41311c':'#b6cfc9');
      if(open)rect(b+1,y+6,5,16,lamps?'#794119':'#284052');
      rect(b,y+10,w,1,bar);
      for(const u of wide?[11,20]:[15])rect(x+u,y+5,2,18,bar);
      if(resort){
        rect(x,y+18,32,2,lamps?'#0e0b00':'#ffffff');
        rect(x,y+21,32,8,lamps?'#070703':'#a7bfd0');
        rect(x+1,y+18,1,6,bar);rect(x+24,y+18,1,6,bar);
        rect(x,y+29,32,3,lamps?'#050200':'#e0eced');
      }
    }
  }else if(cell===3||cell===5){
    if(lamps)return true;
    rect(0,0,256,256,'#f8f5ef');
    const h=cell===3?32:8;
    for(let i=0;i<2700;i++)rect(256*rand(),256*rand(),1+rand()*4,1,rand()<.4?'#69534519':'#ffffff67');
    for(let j=0;j<256;j+=h){
      rect(0,j,256,1,cell===3?'#cfc8be4b':'#b6b9bc');
      rect(0,j+1,256,1,'#ffffff');
      for(let i=0;i<256;i+=32)rect(i+(j/h%2)*16,j,1,h,'#acb4b449');
    }
  }else if(cell===4){
    shade(0,0,256,256,lamps?'#653918':'#789298',lamps?'#f4c383':'#242e34');
    if(!lamps){
      rect(0,131,256,48,'#4257675b');
      for(let j=0;j<15;j++)rect(j*18,149+rand()*36,17,93,'#1a252555');
      rect(28,0,45,256,'#cfe7ee28');
    }
    const c=lamps?'#130d05':'#e8e5da';
    for(const x of [0,124,247])rect(x,0,9,256,c);
    for(const y of [0,47,247])rect(0,y,256,9,c);
  }else if(cell===6||cell===14){
    if(lamps)return true;
    const d=cell===6?8:16;
    shade(0,0,256,256,'#f0dccb','#f9f3e9');
    for(let i=0;i<256;i+=d){
      rect(i,0,d-1,256,rand()>.51?'#fffffc50':'#78665420');
      rect(i,0,1,256,'#644b304f');
      rect(i+1,0,1,256,'#fffefc69');
    }
    if(cell===14)for(let j=0;j<8;j++){
      rect(0,j*32,256,2,'#443c3995');
      rect(0,j*32+2,256,1,'#fff9df7a');
    }
  }else if(cell===7)rect(0,0,256,256,lamps?'#fde3bd':'#fff5dc');
  else if(cell>=8&&cell<=11){
    const names=['송도원려관','동명호텔','송도원각','송도원청년야외극장'];
    const bg=['#4e3428','#ebebdf','#1b514d','#e8e6d9'];
    const ink=['#f5ca81','#983322','#f2d297','#b72920'];
    if(!lamps){
      rect(0,0,256,256,bg[cell-8]);
      if(cell===8||cell===10){
        for(const y of [11,238])rect(6,y,244,7,'#98724c');
        for(const x of [5,248])rect(x,9,3,238,'#98724c');
      }
    }
    label(names[cell-8],lamps?(cell===9||cell===11?'#8a200f':'#b67729'):ink[cell-8]);
  }else if(cell===12){
    if(lamps)return true;
    // Rows of the far stands above, a dark window below.
    rect(0,0,256,129,'#ecece6');
    for(let j=0;j<8;j++){
      const y=j*16;
      rect(0,y,256,2,'#9b9992');
      for(let i=0;i<16;i++){
        const x=i*16;
        rect(x+1,y+3,14,12,'#afaeaa');
        shade(x+2,y+3,12,10,'#faf3ec','#c6beba');
      }
    }
    shade(0,129,256,127,'#789298','#242e34');
    rect(0,193,256,23,'#4257675b');
    for(let j=0;j<15;j++)rect(j*18,201+rand()*16,17,54,'#1a252555');
    rect(28,129,45,127,'#cfe7ee28');
    for(const x of [0,124,247])rect(x,129,9,127,'#e9e8db');
    for(const y of [129,152,251])rect(0,y,256,5,'#e9e8db');
  }else if(cell===15){
    // A hand-painted school of fish for the restaurant alcove.
    if(lamps)return true;
    shade(0,0,256,256,'#73bcc0','#1e535e');
    for(let j=0;j<5;j++){
      const x=41+42*j,y=[171,119,87,152,119][j],c=j%2?'#eed9ae':'#d0e1d7';
      for(let r=0;r<45;r++){
        const d=9*Math.sin(3.14159*r/45);
        rect(x-22+r,y-d,1,2*d,c);
      }
      for(let r=0;r<13;r++)rect(x-32+r,y-10+r*.72,1,20-r*1.44,c);
      rect(x+11,y-4,4,4,'#273b43');
    }
    for(let j=0;j<6;j++)for(let i=0;i<257;i++){
      const h=18+9*j+3.7*Math.cos(i*.093+j*.64);
      rect(i,h,1,2,'#b2e0d8');rect(i,256-h*.68,1,2,'#599da5');
    }
  }
  return true;
}
