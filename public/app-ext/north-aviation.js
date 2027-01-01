// Original public terminal textures, drawn only when this district loads.
// Use the same window divisions for daytime reflections and night lighting.
export function paintHeritage(g,cell,lamps){
  if(!cell)return false;
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const grad=(x,y,u,v,colors)=>{
    const a=g.createLinearGradient(x,y,u,v);
    colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));
    return a;
  };
  if(cell===1||cell===2){
    const tall=cell===1,h=tall?32:126,y0=tall?0:2;
    if(lamps){
      if(tall)fill(3,3,250,250,'#223c4b');
      for(let j=0;j<(tall?8:2);j++)for(let i=0;i<6;i++){
        if(tall&&(i+j*3)%5<3)continue;
        const x=3+i*42,y=y0+j*h;
        fill(x+2,y+2,38,h-4,tall?'#446772':'#82775e');
        fill(x+3,y+5,31,4,tall?'#7f9ead':'#f8d890');
      }
      return true;
    }
    if(tall){
      fill(0,0,256,256,grad(0,0,0,256,['#1e3d54','#327795','#448aa2','#2c667e','#243844']));
      for(const x of [44,215]){
        fill(x-13,0,21,256,grad(x-13,0,x+8,0,['#244f68','#608ca1','#b0cfd2','#477c92','#195367']));
        for(let j=21;j<247;j+=47)fill(x-13,j,21,1.4,'#204358');
      }
    }else{
      fill(0,0,256,256,grad(0,0,0,256,['#232f36','#48626d','#526266','#1d2e36']));
      for(let i=1;i<6;i++)fill(i*43-8,0,3,256,'#aec1bc5e');
    }
    for(let j=0;j<(tall?8:2);j++)for(let i=0;i<6;i++){
      const x=2+42*i,y=y0+j*h;
      fill(x,y,41,h-1,(i+j*3)%4===1?'#c4f6ff12':'#0419220c');
      fill(x,y,1.4,h,'#19323f');
      fill(x+1.4,y,1.25,h,'#c5e5ea78');
      fill(x,y,42,tall?1.3:2.3,'#122935');
      if((i*7+j)%3===0)fill(x+6,y+8,26,1.9,'#f7fffc4a');
    }
    return true;
  }
  if(cell===4){
    fill(0,0,256,256,lamps?'#374849':grad(0,0,0,256,['#142937','#1e465d','#406273','#132a32']));
    if(lamps)fill(3,18,249,12,'#b8baa0');
    for(let i=0;i<12;i++)fill(2+i*21,7,1.1,243,lamps?'#0f1624':'#91bbc749');
    return true;
  }
  if(cell>=5 && cell<=7){
    fill(0,0,256,256,lamps?'#896223':'#f0c342');
    g.font='bold 179px sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#1b2227';g.fillText('0'+(cell-4),128,141,214);
    return true;
  }
  if(cell===8||cell===9){
    const blue=lamps?'#9eab9f':'#e9eee9';
    fill(0,0,256,256,lamps?'#142127':'#1a3746');
    g.textAlign='center';g.textBaseline='middle';
    // The door fascia spans 4.36 m by .795 m on a square atlas tile.
    // Work in proportion to the final sign so the letters stay upright.
    g.save();
    g.scale(1,4.36/.795);
    const arriving=cell===8;
    g.fillStyle=blue;
    g.font='bold 27px sans-serif';
    g.fillText(arriving?'도착':'출발',76,22,56);
    fill(111,9,1,24,lamps?'#617477':'#709096');
    g.font='bold 18px sans-serif';
    g.fillStyle=blue;
    g.fillText(arriving?'ARRIVALS':'DEPARTURES',182,22,124);
    // A painted aircraft pictogram, sloping down on the arrivals level.
    g.translate(25,21);g.rotate(arriving?.45:-.45);
    g.beginPath();
    g.moveTo(15,0);
    for(const [x,y] of [[12,-2],[4,-2],[-3,-12],[-6,-12],[-2,-2],[-10,-2],[-13,-6],[-15,-6],
      [-14,0],[-15,6],[-13,6],[-10,2],[-2,2],[-6,12],[-3,12],[4,2],[12,2]])g.lineTo(x,y);
    g.fill();
    g.restore();
    fill(15,223,226,12,lamps?'#a3772b':'#e5b246');
    return true;
  }
  if(cell===10||cell===11||cell===12){
    if(lamps)return true;
    const fin=cell===12;
    const top=fin?57:2,height=fin?72:252;
    fill(0,0,256,256,'#f1f0e9');
    fill(0,top,256,height,'#22344b');
    fill(0,top+height*.12,256,height*.76,'#f2e6d7');
    fill(0,top+height*.19,256,height*.62,'#b82c31');
    if(fin){
      const disc=(x,y,r,c)=>{
        g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();
      };
      g.save();g.translate(126,top+height/2);g.scale(1.43,1);
      disc(0,0,19,'#f5eddf');
      g.beginPath();
      for(let i=0;i<10;i++){
        const r=i%2?6.6:17;
        g.lineTo(r*Math.sin(i*Math.PI/5),-r*Math.cos(i*Math.PI/5));
      }
      g.fillStyle='#ba3332';g.fill();g.restore();
    }else{
      const door=cell===11;
      if(door)fill(88,0,80,256,'#e8e9e2');
      for(let i=0;i<5;i++){
        if(door&&(i===1||i===3))continue;
        const x=128+(i-2)*50.8;
        g.beginPath();g.roundRect(x-11,73,22,96,[10,10,10,10]);
        g.fillStyle='#b5c3c8';g.fill();
        g.beginPath();g.roundRect(x-9,79,18,85,[8,8,8,8]);
        g.fillStyle=grad(x,89,x,160,['#1a2938','#4b687b']);g.fill();
      }
    }
    return true;
  }
  if(cell===13){
    paintHeritage(g,1,lamps);
    // A white flying-horse line drawing on the apron glazing.
    g.save();
    g.strokeStyle=lamps?'#94bfd4':'#ecf4f8';
    g.lineWidth=3.8;g.lineCap='round';g.lineJoin='round';
    const stroke=points=>{
      g.beginPath();
      for(const [x,y] of points)g.lineTo(x,y);
      g.stroke();
    };
    stroke([[149,116],[168,82],[184,75],[190,62],[191,78],[207,95],
      [205,104],[190,100],[183,96],[180,114],[186,129],[179,144]]);
    stroke([[183,78],[164,79],[142,105],[151,86],[136,94]]);
    stroke([[170,132],[208,122],[237,146],[231,151],[205,134],[177,150],
      [155,146],[121,161],[99,159],[84,178],[50,181],[28,199],[35,187],[47,173],[76,166],[78,148]]);
    stroke([[75,154],[78,130],[88,122],[117,117],[130,124]]);
    stroke([[82,127],[65,117],[39,126],[18,117],[26,133],[53,138],[67,131],[74,136]]);
    stroke([[129,129],[95,112],[43,60],[96,71],[135,100],[145,125]]);
    for(let k=0;k<4;k++)stroke([[68+11*k,75],[116+6*k,108],[126+5*k,119]]);
    stroke([[147,150],[185,155],[202,176],[195,176],[178,163],[150,161]]);
    stroke([[99,160],[86,190],[54,200],[53,195],[79,184],[86,173]]);
    g.restore();
    return true;
  }
  if(cell===14){
    fill(0,0,256,256,lamps?'#080c0d':'#445762');
    g.fillStyle=lamps?'#e8dfbe':'#faf9ee';
    g.font='bold 156px sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillText('TERMINAL 2',128,137,238);
    return true;
  }
  if(cell===15){
    fill(0,0,256,256,lamps?'#e3b268':'#ffffff');
    return true;
  }
  if(!lamps && cell===3){
    fill(0,0,256,256,grad(0,0,0,256,['#bbc6d0','#dee3e4','#b4bfc9']));
    for(let i=0;i<7;i++)fill(i*42.25+1,0,1.85,256,'#626e73');
    fill(0,251,256,3,'#4d5c65');
  }
  return true;
}
