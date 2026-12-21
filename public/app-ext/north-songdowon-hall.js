// The broad blue map and thin panes are drawn from simple shapes at
// load time. Day and night share the mullion and entrance positions.
export function paintHeritage(g,k,night){
  if(!k || k>11 || k===10)return false;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  };
  function polygon(c,p){
    g.beginPath();g.fillStyle=c;g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.closePath();g.fill();
  }
  function wash(colours){
    const a=g.createLinearGradient(0,0,0,256);
    colours.forEach((c,i)=>a.addColorStop(i/(colours.length-1),c));
    rect(0,0,256,256,a);
  }
  let seed=2353+k;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  if(night)rect(0,0,256,256,'#000');
  if(k===1){
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=i*32,y=j*32,b=rand();
      if(!night){
        rect(x,y,32,32,'#80b2c6');
        rect(x+2,y+1,28,30,'#d7e2de');
        rect(x+3,y+3,26,26,b<.5?'#36566e':'#294350');
        rect(x+3,y+17,26,12,b<.5?'#29424f':'#1b323e');
        if(b>.48)rect(x+4,y+4,7,24,'#628493');
      }else if(b>.76)rect(x+3,y+3,26,26,b>.9?'#8b7043':'#5d5137');
      for(const dx of [10,21])rect(x+dx,y+2,1.6,28,night?'#140d05':'#96aeb5');
      rect(x+2,y+10,28,1.4,night?'#140d05':'#9eb3b7');
    }
  }
  if(k===2){
    wash(night?['#070607','#1c1005','#2c1b08','#000000']:['#343b43','#4d5251','#303937','#1d282a']);
    for(let i=0;i<18;i++){
      const x=i*256/18,r=rand();
      rect(x+1,2,12.5,250,night?(r<.4?'#080503':'#241502'):(r<.3?'#27313550':'#987c5b33'));
      if(!night){
        const y=191-r*78;
        polygon('#18272795',[x,252,x+3,y+8,x+8,y-24,x+11,y,x+16,y+20,x+17,252]);
        rect(x+1,3,2,143,'#bf9a6c48');
      }else if(i%3===1){
        rect(x+2,68,11,3,'#e3b873');rect(x+2,152,11,3,'#956735');
      }
      rect(x,0,1.23,256,night?'#000':'#19252a');
    }
    for(const y of [30,83,166,216])rect(0,y,256,2.1,night?'#000':'#1d2328');
  }
  if((k===3 || k===5) && !night){
    rect(0,0,256,256,k===3?'#c6cbcc':'#bcb9b0');
    for(let j=0;j<32;j++)for(let i=0;i<16;i++){
      const b=rand(),c=k===3?(b<.4?'#f6f6f1':'#fffefc'):(b<.34?'#ebe9e2':b<.76?'#f4f3ee':'#fffcf9');
      rect(i*16,j*8,15.48,7.65,c);
    }
  }
  if(k===4){
    wash(night?['#392810','#766135','#211808']:['#354955','#536369','#233843']);
    for(const x of [4,129])rect(x,8,40,237,night?'#140b04':'#a6b7ba30');
    for(const x of [2,63,125,188,250])rect(x,0,3,256,night?'#000':'#839691');
    rect(0,58,256,5,night?'#000':'#99a6a5');
    rect(0,231,256,5,night?'#000':'#9caeae');
  }
  if(k===6 && !night){
    rect(0,0,256,256,'#e3e4df');
    const land='#458ab1';
    polygon(land,[5,45,20,30,33,34,49,21,68,29,74,39,59,55,63,67,72,61,77,76,61,86,54,102,49,111,46,102,36,110,39,123,50,132,43,135,31,119,24,96,23,70,10,55,4,59]);
    polygon(land,[49,126,62,126,74,139,83,142,91,157,84,172,81,188,70,201,65,218,66,234,60,232,57,204,59,182,50,165,47,145]);
    polygon(land,[73,19,86,12,103,19,99,42,88,61,82,43]);
    polygon(land,[102,84,111,76,112,63,122,64,122,47,134,30,142,47,150,43,155,31,175,24,182,30,200,21,217,33,241,30,249,44,233,52,225,78,220,60,210,64,204,76,208,90,202,87,192,110,189,120,194,134,184,129,178,117,173,109,166,117,162,136,155,107,148,100,151,114,143,121,136,101,132,91,125,86,122,77,117,84,115,76,107,90]);
    polygon(land,[108,97,122,91,133,102,142,128,149,130,142,147,139,166,133,174,131,190,123,193,117,168,115,141,105,140,99,125,100,109]);
    polygon(land,[203,176,215,164,225,168,228,158,238,188,234,208,218,216,213,200,201,205,198,188]);
    polygon(land,[177,139,184,141,189,157,196,165,184,161]);
    polygon(land,[190,153,197,139,203,138,200,154]);
    polygon(land,[210,151,219,152,228,162,216,161]);
    polygon(land,[246,200,249,205,241,225,238,224]);
    for(const [x,y,r]of [[106,67,2.6],[101,63,2],[64,119,2.1],[74,114,1.5],[119,34,1.4],[206,110,2],[208,103,1.7],[210,98,1.6],[199,126,1.7],[201,132,1.9],[198,166,2.2],[210,168,1.6],[234,218,1.9],[146,176,2.9],[166,141,1.6]])dot(x,y,r,land);
    // Fine grout follows the same aspect as the wall rather than the square cell.
    for(let i=0;i<256;i+=3)rect(i,0,.45,256,'#929fa24f');
    for(let j=0;j<256;j+=9)rect(0,j,256,.81,'#798f9940');
  }
  if(k===7 && !night){
    dot(128,128,128,'#995238');dot(128,128,117,'#efbe56');
    dot(128,128,108,'#b44133');dot(128,128,69,'#4598b5');
    polygon('#feead4',[42,145,87,121,123,127,150,86,212,79,159,119,145,151,127,168,89,141]);
    polygon('#f3bf50',[89,159,147,133,187,138,142,151,125,181]);
  }
  if(k===8 && !night){
    rect(0,0,256,256,'#647c83');
    for(let i=0;i<256;i+=9)rect(0,i,256,3,'#849b9e');
    rect(0,233,256,22,'#435860');
  }
  if(k===9 && !night){
    rect(0,0,256,256,'#eee9db');
    g.fillStyle='#a8362b';g.font='bold 23px sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    g.save();g.translate(128,130);g.scale(1,10.3);
    g.fillText('국제친선소년회관',0,0,249);g.restore();
  }
  if(k===11)rect(0,0,256,256,night?'#ffe6bc':'#f9efdc');
  return true;
}
