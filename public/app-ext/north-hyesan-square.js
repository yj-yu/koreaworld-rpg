// Original wall patterns, shop interiors and a small landscape for the
// cultural hall. The second pass paints only lights visible after dark.
export function paintHeritage(g,cell,lamps){
  if(!cell||cell>15)return false;
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function tint(x,y,w,h,a,b){
    const t=g.createLinearGradient(0,y,0,y+h);
    t.addColorStop(0,a);t.addColorStop(1,b);
    rect(x,y,w,h,t);
  }
  function title(text,y,size,width,ink){
    g.textAlign='center';g.textBaseline='middle';g.font='900 '+size+'px sans-serif';
    g.fillStyle=ink;g.fillText(text,128,y,width);
  }
  rect(0,0,256,256,'#000');
  if(cell<3){
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=i*32,y=j*32,k=(3*i*i+j*7+i*j*5)%17;
      const u=cell===1?7:4,w=32-2*u;
      if(!lamps){
        rect(x,y,32,32,'#faf9f5');rect(x+u-1,y+5,w+3,22,'#94908b');
        rect(x+u-1,y+4,w+2,22,'#fffefb');
        rect(x+u-2,y+26,w+4,1,'#c4c0b3');
      }
      if(lamps&&k>=5)continue;
      const bar=lamps?'#140b06':'#f3f1e8';
      tint(x+u,y+5,w,20,lamps?'#b78941':'#708b9b',lamps?'#f5d382':'#26343c');
      rect(x+u,y+6,w,k*.57,lamps?'#60371d':'#adbdc5');
      if(k===7)rect(x+u+1,y+5,w/3,19,'#35404a');
      rect(x+15,y+5,2,20,bar);
      rect(x+u,y+10,w,1,bar);
      if(cell===2)rect(x+22,y+5,1,20,bar);
    }
  }else if(cell===3||cell===5){
    if(lamps)return true;
    rect(0,0,256,256,'#f6f3eb');
    for(let i=0;i<2100;i++){
      const a=17*i%257,b=(13*i*i)%263;
      rect(a,b,3,2,i%2?'#5b54451c':'#fff8f34a');
    }
    const h=cell===5?8:32;
    for(let j=0;j<256;j+=h){
      rect(0,j,256,1,h===8?'#b3a994':'#c2bdb339');
      rect(0,j+1,256,1,'#fffef5');
      for(let i=0;i<256;i+=32)rect(i+(j/h%2)*16,j,1,h,h===8?'#c7b8a7':'#b3b3ae45');
    }
  }else if(cell===4||cell===13||cell===15){
    if(lamps&&cell===15)return true;
    tint(0,0,256,256,lamps?'#715122':cell===13?'#a5d4e8':'#7d98a3',
      lamps?'#d3aa64':cell===13?'#54819c':'#1e2c34');
    if(!lamps){
      rect(0,148,256,108,'#141e343e');
      for(let j=0;j<14;j++)rect(18*j,177+Math.cos(j*2)*28,18,118,'#0e21432e');
      rect(46,0,66,237,'#ebf3ed24');
      rect(124,0,17,229,'#daeaf32a');
    }
    const rim=lamps?'#0b0903':cell===13?'#698e9c':'#faf5e9';
    if(cell===13){
      for(let i=0;i<=256;i+=64)rect(0,i-1,256,3,rim);
      for(let i=0;i<=256;i+=85)rect(i-2,0,5,256,rim);
    }else{
      for(const x of [0,123,246])rect(x,0,10,256,rim);
      for(const y of [0,51,246])rect(0,y,256,10,rim);
    }
  }else if(cell===6){
    tint(0,0,256,256,lamps?'#351b0f':'#413031',lamps?'#926132':'#7a6253');
    rect(4,6,248,15,lamps?'#ffdc89':'#f6eed7');
    for(const y of [76,136,196]){
      for(let i=0;i<12;i++){
        const h=14+(7*i+y)%17;
        rect(4+i*21,y-h,18,h,['#e5b97b','#99aba4','#c9755a','#9c805c'][(i+y/4)%4]);
      }
      rect(0,y,256,6,'#cead72');
    }
  }else if(cell===7)rect(0,0,256,256,lamps?'#ffd689':'#fff1ce');
  else if(cell===8){
    if(!lamps)tint(0,0,256,256,'#a83325','#811c17');
    title('광장백화점',131,161,229,lamps?'#efab54':'#ffefc9');
  }else if(cell===9){
    if(!lamps)tint(0,0,256,256,'#faf4e7','#cbbea3');
    title('혜산시문화회관',131,165,233,lamps?'#bc743b':'#a13226');
  }else if(cell===10){
    if(!lamps)rect(0,0,256,256,'#fcf9ee');
    title('량강도과학기술도서관',132,152,232,lamps?'#985421':'#99642b');
  }else if(cell===11){
    if(!lamps)rect(0,0,256,256,'#f4f0e3');
    title('과학기술도서관',130,137,230,lamps?'#73150a':'#b13821');
  }else if(cell===12){
    // Pale peaks, a bend in the river and two banks of spruce.
    if(lamps)return true;
    tint(0,0,256,256,'#659fb2','#fff0b4');
    for(let i=0;i<256;i++){
      const h=81-1.8*Math.sin(i*1.72)-17*Math.cos(i*.062)-9*Math.cos(i*.154);
      rect(i,h,1,197,'#f5efd9');
      rect(i,h+12+4*Math.cos(i*.35),1,199,'#416679');
      rect(i,122-14*Math.cos(i*.081),1,153,'#477a70');
      rect(i,155-16*Math.cos(i*.054),1,134,'#a3ad7c');
    }
    for(let i=0;i<99;i++){
      const x=131-42*Math.sin(i*.073)-.38*i;
      rect(x-i*.536,i+157,2+i*1.07,1,i%6?'#80bcc4':'#c0d9be');
    }
    for(const x of [9,24,39,187,206,221,242]){
      for(let y=0;y<99;y++){
        const w=y/7+Math.sin(y*.24)*2;
        rect(x-w,y+119+14*Math.cos(x),w*2,1,'#183f43');
      }
    }
    for(let i=0;i<256;i+=5){
      rect(i,0,1,256,'#25282728');rect(0,i,256,1,'#e2e7d856');
    }
  }else if(cell===14){
    if(lamps)return true;
    tint(0,0,256,256,'#f8f5e7','#abae98');
    for(let i=0;i<16;i++){
      rect(i*16,0,3,256,'#776d5f66');rect(i*16+3,0,2,256,'#fce8bb65');
    }
  }
  return true;
}
