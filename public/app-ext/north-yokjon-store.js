// Paint a single optical bay per cell. The day layer shows reflections
// and shelves. Only the lamps and lit interiors need an emissive pass.
export function paintHeritage(g,cell,lamps){
  if(!cell||cell>15)return false;
  let seed=2188+cell;
  const pick=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function shade(x,y,w,h,...colors){
    const fill=g.createLinearGradient(x,y,x,y+h);
    colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));
    rect(x,y,w,h,fill);
  }
  function ring(x,y,r,c){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  }
  function word(text,y,w,h,c){
    g.font='900 '+h+'px sans-serif';
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;
    g.fillText(text,128,y,w);
  }
  function seam(x,y,w,h,c){
    rect(x,y,w,3,c);rect(x,y+h-3,w,3,c);
    rect(x,y,3,h,c);rect(x+w-3,y,3,h,c);
  }
  rect(0,0,256,256,'#000');
  if(cell===1||cell===2){
    // Repeated four-light window with tilting vent lights below.
    const glow=lamps&&cell===2;
    if(lamps&&!glow)return true;
    shade(0,0,256,256,...(glow?['#ffedb9','#a79173','#6a5844']:['#172f3a','#44798a','#41717b','#1b3949']));
    for(let i=0;i<4;i++){
      const x=i*64;
      if(!lamps){
        rect(x+5,8,53,179,pick()>.24?'#22374556':'#9fc7d187');
        rect(x+9,14,4,166,'#b8dbe535');
      }
      rect(x+11,26,41,6,glow?'#fffee6':'#b7dbd383');
      if(cell===2&&i<3){
        shade(x,7,65,182,...(glow?['#ffdaa4','#d0aa7f']:['#7899a8','#c4dbd8']));
        for(let j=0;j<8;j++)rect(x+j*8+1,8,2,182,'#3c4e5029');
      }
      rect(x,0,4,256,glow?'#35291d':'#a8b3b3');
      rect(x+3,0,2,256,'#263b49');
    }
    rect(0,188,256,9,glow?'#35291d':'#929fa5');
    rect(0,195,256,3,'#243848');
    seam(0,0,256,256,glow?'#231c18':'#6b8188');
  }else if(cell===3||cell===5){
    if(lamps)return true;
    const w=cell===3?8:32,h=cell===3?16:32;
    rect(0,0,256,256,cell===3?'#969c9d':'#a9a599');
    for(let y=0;y<256;y+=h)for(let x=0;x<256;x+=w){
      const k=(pick()*4)|0;
      rect(x+1,y+1,w-1,h-1,(cell===3?
        ['#dadcd9','#e2e4e2','#e9e9e3','#e5e8e4']:
        ['#dedacc','#eeeada','#e6e4d9','#e1dfd8'])[k]);
      rect(x+1,y+1,w-1,1,'#ffffff72');
    }
  }else if(cell===4||cell===6){
    shade(0,0,256,256,...(lamps?['#8d957d','#6d562c','#302315']:['#354a56','#567682','#1b2732']));
    rect(31,15,192,6,lamps?'#fffbd5':'#c8d7c8');
    const ink=cell===4?['#d9321c','#b73929','#478b27','#f2af20','#3e5892']:
      ['#efd177','#8ba279','#b85539','#d99c1d','#993c33'];
    for(let j=0;j<4;j++){
      const y=233-(cell===6?43:37)*j;
      if(cell===6&&j===3)continue;
      for(let i=0;i<13;i++){
        const x=i*19+5,a=ink[(j+((i+j)/4|0))%5];
        const h=24+pick()*8;
        if(cell===6){
          const d=(i<5||i>9)?36:32;
          const bottle=lamps?'#846343':['#c77b28','#398448','#476aa4','#853436'][i>>2];
          rect(x+2,y-d+8,14,d-9,bottle);
          rect(x+4,y-d+6,10,3,bottle);
          rect(x+6,y-d,6,8,bottle);
          rect(x+5,y-d-1,8,4,lamps?'#905b31':'#e1ce99');
          rect(x+2,y-17,14,12,lamps?'#ad9671':'#eee1bc');
          rect(x+4,y-14,10,4,bottle);
          rect(x+4,y-d+10,2,d-12,'#feffe149');
          continue;
        }
        rect(x,y-h,17,h,lamps?'#c69250':a);
        rect(x+2,y-h+3,13,4,lamps?'#dfc48a':'#f9e89d');
        ring(x+9,y-9,6,lamps?'#a37c49':'#e4d4ad');
        rect(x+9,y-9,5,4,lamps?'#513928':'#a64e34');
      }
      rect(0,y,256,6,lamps?'#563219':'#b5ae96');
      rect(0,y+5,256,3,lamps?'#7c592f':'#0f1d29');
    }
    if(!lamps){
      rect(0,0,256,256,'#abc6da1e');
      for(let i=0;i<4;i++){
        const x=i*72;
        rect(x,46-i*6,52,66,'#c7c7ba33');
        for(let j=0;j<3;j++)rect(x+5+j*17,58-i*6,10,7,'#24435369');
      }
    }
    if(lamps){
      for(let j=0;j<3;j++)rect(4,233-j*38,248,3,'#d7b474');
    }else{
      g.fillStyle='#d0e4ec21';g.beginPath();
      g.moveTo(246,0);g.lineTo(142,0);g.lineTo(26,256);
      g.lineTo(102,256);g.fill();
    }
    rect(0,56,256,5,lamps?'#1c1a10':'#c1c5c6');
    rect(125,0,6,256,lamps?'#1c1a10':'#c1c5c6');
    seam(0,0,256,256,lamps?'#1c1a10':'#78888b');
  }else if(cell===7){
    rect(0,0,256,256,lamps?'#fff7c0':'#fffceb');
  }else if(cell>=8&&cell<=12){
    const index=cell-8;
    const [name,ground,light]=[
      ['평양역전백화점','#e8e7de','#b3272a'],
      ['전국신발전시회','#862636','#fbedbf'],
      ['신의주신발공장','#372749','#ffffed'],
      ['원산구두공장','#c23240','#fff8e4'],
      ['개성고려인삼화장품','#eeeae1','#3d4b83']
    ][index];
    rect(0,0,256,256,lamps?'#080605':ground);
    seam(2,5,252,246,lamps?'#917449':'#ddbf81');
    word(name,129,231,index===4?113:129,lamps?(index===0?'#fa6c48':'#eadabc'):light);
  }else if(cell===13){
    if(lamps)return true;
    rect(0,0,256,256,'#d6d4cb');
    ring(116,128,101,'#666861');
    for(let r=8;r<96;r+=9){
      ring(116,128,100-r,'#999b94');
      ring(116,128,96-r,'#474d4b');
    }
    for(let i=0;i<4;i++)rect(206,22+i*9,32,4,'#918f86');
  }else if(cell===14){
    shade(0,0,256,256,...(lamps?['#bd662a','#bb9d6a','#402923']:['#bf3345','#f5ce3f','#9bb543','#6d9134']));
    for(const [x,y,r] of [[124,123,41],[62,178,23],[182,172,29]]){
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        ring(x+Math.cos(a)*r,y+Math.sin(a)*r,r*.58,lamps?'#f2ae6a':'#fff3c6');
      }
      ring(x,y,r*.68,lamps?'#854a1e':'#f2901a');
    }
    seam(2,2,252,252,lamps?'#875734':'#fffcee');
  }else{
    if(lamps)return true;
    rect(0,0,256,256,'#899296');
    for(let j=0;j<25;j++)shade(0,10*j,256,10,'#536167','#9ea6a7','#747c7e');
    seam(0,0,256,256,'#495353');
  }
  return true;
}
