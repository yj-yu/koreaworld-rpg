// A small atlas for the two numbered wards. Use the same coordinates for
// windows and their night mask so that dark rooms stay dark after sunset.
export function paintHeritage(g,cell,lamps){
  if(!cell)return false;
  function fill(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function wash(x,y,w,h,a,b){
    const grad=g.createLinearGradient(0,y,0,y+h);
    grad.addColorStop(0,a);grad.addColorStop(1,b);
    fill(x,y,w,h,grad);
  }
  function cross(x,y,w,c){
    fill(x-w/2,y-w/6,w,w/3,c);
    fill(x-w/6,y-w/2,w/3,w,c);
  }
  let seed=cell*3769;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  if(cell===1||cell===2||cell===6){
    const ward=cell===1,glazed=cell===6;
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=i*32,y=j*32,d=ward?7:glazed?1:5,h=ward?17:glazed?30:21;
      const open=rnd()<.58,kind=rnd(),blind=Math.floor(rnd()*h*.5);
      if(lamps){
        if(open){
          fill(x+1,y+d,30,h,kind>.21?'#b8986d':'#737f87');
          fill(x+2,y+d+1,28,h*.2,'#ffebb0');
          fill(x+1,y+d,blind+1,h,'#4f4536');
          fill(x+15,y+d,2,h,'#100e0d');
        }
      }else{
        fill(x,y,32,32,glazed?'#657688':'#dcdedb');
        fill(x+1,y+1,31,31,glazed?'#425260':ward?'#f4f5f2':'#e7e9e7');
        fill(x,y+d-1,32,h+2,ward?'#273238':'#879098');
        wash(x+1,y+d,30,h,kind>.61?'#536575':'#6b8292',glazed?'#283641':'#202831');
        if(!glazed){
          fill(x+1,y+d,blind+1,h,kind<.27?'#81948f':'#9ca39c');
          fill(x+24,y+d,7,blind,'#afafa8');
        }
        fill(x+15,y+d,1.4,h,'#3f4549');
        fill(x+1,y+d+4,30,1,'#222d36');
        fill(x,y+d+h+1,32,1.5,'#a6a8a5');
      }
    }
  }else if(cell===3||cell===5){
    if(lamps)return true;
    fill(0,0,256,256,cell===3?'#afb5b8':'#858787');
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      fill(i*16+.41,j*16+.5,15.45,15.35,cell===3?
        (rnd()<.2?'#edeeea':'#f6f7f5'):(rnd()<.34?'#c7c4bd':'#d9d8d1'));
    }
  }else if(cell===4||cell===12){
    if(!lamps){
      wash(0,0,256,256,cell===4?'#849cab':'#90b4bc','#2e4147');
      for(let i=0;i<12;i++){
        const v=rnd()*80+133;
        fill(i*22,v,20,256-v,'rgba(17,40,52,.41)');
      }
    }
    for(let i=0;i<4;i++){
      const x=i*64;
      if(lamps){
        if(cell===4||i!==1){
          fill(x+2,4,60,248,cell===4?'#997f5d':'#736752');
          fill(x+4,31,57,6,'#dfd0ad');
        }
      }
      const frame=lamps?'#000':'#404950';
      fill(x,0,3,256,frame);
      fill(x,0,64,4,frame);
      fill(x,69,64,3,frame);
      fill(x,236,64,3,frame);
    }
  }else if(cell===7){
    fill(0,0,256,256,lamps?'#ffe4a3':'#fffbea');
  }else if(cell===8||cell===9){
    fill(0,0,256,256,lamps?'#195133':'#307244');
    g.textAlign='center';g.textBaseline='middle';
    g.font='bold 228px sans-serif';g.fillStyle=lamps?'#fffdd7':'#fff';
    g.fillText(cell===8?'1':'2',128,133);
  }else if(cell===10||cell===14){
    if(!lamps)fill(0,0,256,256,cell===10?'#353d40':'#e8e8e4');
    cross(128,128,173,lamps?(cell===10?'#ffffe9':'#ff3639'):'#b42932');
  }else if(cell===11){
    // The entrance faces the east drive. Lettering is a reconstruction.
    fill(0,0,256,256,lamps?'#11281b':'#24563e');
    g.textBaseline='middle';g.textAlign='center';
    g.font='900 94px "Noto Serif KR",serif';
    const label='평양종합병원';
    for(let i=0;i<label.length;i++){
      g.save();g.translate(30+i*39,119);g.scale(.36,1.54);
      if(!lamps){g.fillStyle='#715434';g.fillText(label[i],-4,4);}
      g.fillStyle=lamps?'#ffd06b':'#fbe2a1';g.fillText(label[i],0,0);
      g.restore();
    }
  }else if(cell===13){
    if(!lamps){
      fill(0,0,256,256,'#555a5a');
      g.beginPath();g.arc(128,128,99,0,2*Math.PI);
      g.strokeStyle='#f4d26f';g.lineWidth=5;g.stroke();
      cross(128,128,128,'#fff');
      fill(106,104,44,48,'#fff');
      for(const x of [113,134])fill(x,110,9,35,'#b93135');
      fill(115,124,22,8,'#b93135');
    }
    for(let j=0;j<12;j++){
      const t=j*Math.PI/6;
      fill(126+108*Math.cos(t),126+108*Math.sin(t),4,4,lamps?'#ffbd77':'#d2c588');
    }
  }else if(cell===15){
    if(lamps){
      const grad=g.createLinearGradient(0,0,0,256);
      grad.addColorStop(0,'#bbb08a');grad.addColorStop(.33,'#847863');
      grad.addColorStop(.78,'#d5c99b');grad.addColorStop(1,'#fff1d6');
      fill(0,0,256,256,grad);
    }
    else fill(0,0,256,256,'#f3f3f1');
  }
  return true;
}
