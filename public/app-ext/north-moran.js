// Five Moran Hill pavilions and gateways. Coordinates match hillPatch in
// py-heritage.mjs. Keep the common masonry, paving and regional ivy slots.
export function paintHeritage(g,cell,lamps) {
  if(cell<7||cell===10||cell>15)return false;
  if(lamps)return true;
  const {PI,cos,sin}=Math;
  let seed=cell+197;
  const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const oval=(x,y,w,h,c,t=0)=>{
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,t,0,PI*2);g.fill();
  };
  const line=(x,y,u,v,c,w=1)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  const ink='#21282c',red='#9d3a2a',blue='#28625b',jade='#55957b',gold='#e2bb71',white='#eee2c1';
  const flower=(x,y,r,warm)=>{
    oval(x,y,r,r,ink);
    oval(x,y,r*.91,r*.91,warm?red:blue);
    for(let i=0;i<8;i++){
      const a=i*PI/4,u=x+cos(a)*r*.55,v=y+sin(a)*r*.55;
      oval(u,v,r*.348,r*.204,warm?gold:white,a);
      oval(u,v,r*.236,r*.111,warm?'#df6740':jade,a);
    }
    oval(x,y,r*.36,r*.36,ink);
    oval(x,y,r*.273,r*.273,warm?white:red);
    oval(x,y,r*.118,r*.118,gold);
  };
  if(cell===7) {
    // Actual order as viewed from outside. The third board is light
    // paper inside a dark timber frame, visible from beneath Pubyok.
    rect(0,0,256,256,ink);
    ['臺密乙','門星七','樓碧浮','臺勝最'].forEach((title,i)=>{
      const y=i*50,paper=i===0||i===2;
      rect(1,y,254,50,i===1?red:'#735137');
      rect(5,y+2,246,46,i===1?'#d59157':gold);
      rect(8,y+4,240,42,paper?'#eddfc4':'#1e1f1b');
      for(const x of [15,241]){
        line(x,y+10,x,y+40,paper?'#b69059':'#99653a',1.8);
        for(const j of [10,40])oval(x,y+j,3,2,paper?'#8b3829':gold);
      }
      g.save();
      g.fillStyle=paper?'#211915':'#f9edcf';
      g.font='bold 38px "Noto Serif CJK KR","Batang",serif';
      g.textAlign='center';g.textBaseline='middle';
      g.scale(1.62,1);
      for(let j=0;j<3;j++)g.fillText(title[j],(58+70*j)/1.62,y+25,40);
      g.restore();
    });
    for(let k=0;k<4;k++){
      const x=32+64*k;
      rect(x-31,201,62,55,k===0?red:k===2?'#794431':blue);
      rect(x-26,204,52,48,k===1?ink:gold);
      rect(x-24,206,48,44,k===3?red:blue);
      flower(x,228,20,k!==1);
    }
  }else if(cell===8||cell===9){
    // Moru end panels, interlocking nose bands and carved lotus leaves.
    // Cell 8 runs along principal ties. Cell 9 turns under their ends.
    for(let row=0;row<4;row++){
      const y=32+row*64;
      const warm=row===0||row===2,plain=row===3;
      const base=cell===8?['#63342c','#206455','#81382b','#295e56'][row]:
        ['#23483d','#1a4e47','#63302b','#264c41'][row];
      rect(0,y-32,256,64,ink);
      rect(0,y-29,256,58,base);
      for(let i=0;i<28;i++){
        const u=rand()*236;
        rect(u,y+rand()*51-26,rand()*23+3,1,i%2?'#f1cd9520':'#0d151622');
      }
      for(const s of [-1,1]){
        [gold,warm?red:'#96492e',ink,plain?jade:'#a4b999'].forEach((c,i)=>
          rect(0,y+s*(27-2*i)-1,256,2,c));
        const xf=x=>128+s*(128-x);
        if(!plain){
          line(xf(87),y,xf(112),y,ink,5);
          line(xf(88),y,xf(113),y,gold,1.5);
          for(const a of [-1,1]){
            oval(xf(102),y+8*a,9,3.1,gold,-a*s*.45);
            oval(xf(102),y+8*a,7,1.7,jade,-a*s*.45);
          }
        }
        const n=plain?37:64;
        const cols=plain?[jade,ink,gold,red,ink,blue]:[ink,gold,red,white,ink,jade,blue,gold,ink];
        for(let j=0;j<cols.length;j++){
          const width=n-3*j;
          rect(xf(0)-Math.max(s,0)*width,y-20,width,40,cols[j]);
          oval(xf(width),y,(plain?7:14)+j*.8,20,cols[j]);
        }
        if(!plain){
          for(const t of [-1,1]){
            oval(xf(20),y+t*8,16,6,gold,t*s*.32);
            oval(xf(20),y+t*8,14,4,blue,t*s*.32);
            oval(xf(22),y+t*9,7,2,jade,t*s*.32);
          }
          flower(xf(42),y,16,warm);
        }else flower(xf(19),y,12,false);
      }
      if(!plain&&cell===9)flower(128,y,16,row!==2);
      else if(!plain&&row!==2){
        line(114,y,142,y,ink,3);
        oval(128,y,8,5,gold);oval(128,y,6,3,red);
      }
    }
  }else if(cell===11) {
    // Uneven dressed blocks, including the light ledge at the joints.
    rect(0,0,256,256,'#625d51');
    const colors=['#a19c96','#c6caca','#cabfa9','#c8bdb2','#adafae','#d7ceb9','#c1bcb5'];
    for(let k=0;k<8;k++){
      const y=2+31.5*k;
      const joint=i=>2+i*42-21*(k%2)+2.7*sin(k*17+i*24);
      for(let i=0;i<7;i++){
        const x=joint(i),w=joint(i+1)-x;
        rect(x,y+2,w-1.7,29,colors[7*rand()|0]);
        rect(x,y+2,w-2,1.7,'#fbebca99');
        rect(x,y+4,1.7,25,'#f0dfc354');
        rect(x,y+28,w-2,2.5,'#302b235e');
        rect(x+w-3,y+3,1.5,26,'#403a333e');
        for(let l=0;l<37;l++){
          const u=x+rand()*(w-6)+2,v=y+rand()*27+3;
          oval(u,v,.8+2.1*rand(),.5+1.15*rand(),l%2?'#393d3d3a':'#efe9d43c',rand()*1.5-1);
        }
        if(rand()>.48){
          const a=x+7+rand()*(w-14),b=a+rand()*7-3;
          line(a,y+2,b,y+12,'#3d3e3b73',1.1);
          line(b,y+12,b-3,y+18,'#302e2d61',.91);
        }
        for(let l=0;l<6;l++){
          const u=x+rand()*(w-7),v=l%2?y+28:y+2;
          rect(u,v,2+4*rand(),.97+rand()*2.5,'#5249438e');
        }
      }
    }
  }else if(cell===12) {
    // Concave pans between rolled tiles. Each patch has four drip courses.
    rect(0,0,256,256,'#3f4348');
    for(let i=0;i<6;i++){
      const x=i*42;
      for(let k=0;k<5;k++){
        const y=k*52-7+(i%3)*3;
        rect(x+1,y,41,51,['#969794','#838585','#8e8e8b','#a2a098'][rand()*4|0]);
        rect(x+4,y,9,51,'#363d4552');
        rect(x+13,y,5,51,'#363d4529');
        rect(x+33,y,7,51,'#ebd8b835');
        rect(x+4,y+49,35,2,'#e0dfd378');
        rect(x+4,y+51,35,2,'#141b23ca');
        [ink,'#596167','#a5a59f','#cecabd','#828583','#495158'].forEach((c,j)=>
          rect(x-4+3*j,y,3.1,52,c));
        line(x-3,y+45,x+13,y+46,'#dee1d68c',1.5);
        line(x-3,y+47,x+13,y+48,ink,1.7);
      }
    }
  }else if(cell===13) {
    // Striped eave boards, a run of smaller flying rafter ends and the
    // white panels with dark rafters over Hyonmu's central bay.
    for(let row=0;row<4;row++){
      const y=64*row;
      rect(0,y,256,64,[blue,'#763229','#243d39',white][row]);
      for(let j=0;j<8;j++){
        const x=16+32*j;
        if(row<2){
          rect(x-13,y+2,26,60,ink);
          rect(x-12,y+5,24,56,blue);
          for(const a of [-1,1])rect(x+9*a-1,y+5,2,53,jade);
          rect(x-11,y+32,22,5,red);rect(x-11,y+31,22,2,gold);
          flower(x,y+17,11,row===0);
          flower(x,y+49,10,row!==0);
        }else{
          rect(x-8,y,18,64,ink);rect(x-8,y,13,64,blue);
          rect(x-5,y,4,64,jade);rect(x+4,y,3,64,'#294641');
          if(row===2)rect(x-17,y,5,64,'#926b45');
        }
      }
    }
  }else if(cell===14) {
    // Longitudinal end grain, and the gable's boarded red infill.
    for(let i=0;i<2;i++){
      const y=i*128;
      rect(0,y,256,128,i?'#a74430':'#a43828');
      for(let k=0;k<14;k++){
        const x=k*19;
        if(i){
          rect(x,y,2,128,'#642d22');rect(x+2,y,2,128,'#c56441');
        }
        for(let j=0;j<12;j++){
          const u=x+rand()*16,v=y+rand()*108;
          rect(u,v,rand()*2+.35,rand()*18+1,j%2?'#1f191625':'#e3a27228');
        }
      }
    }
  }else if(cell===15) {
    // Dressed stone flags and the cobbles below the scarps.
    rect(0,0,256,256,'#73695b');
    for(let j=0;j<4;j++)for(let i=-1;i<6;i++){
      const x=(i-(j%2)*.5)*52,y=j*32;
      rect(x,y,51,31,['#d3cab9','#cdc6b4','#c9bcac','#d6c9b6'][rand()*4|0]);
      rect(x,y,51,1.5,'#e5deca');
      for(let k=0;k<18;k++)rect(x+rand()*49,y+rand()*29,rand()*4,.7,'#74634b33');
    }
    for(let j=0;j<8;j++)for(let i=0;i<14;i++){
      const x=(i-.5*(j%2))*20,y=130+j*16;
      rect(x,y,18,15,['#ada292','#b2a28a','#998e7d','#b3a591'][rand()*4|0]);
      rect(x,y,18,2,'#e0d6c0');rect(x+1,y+13,17,2,'#59442e4e');
    }
  }
  return true;
}
