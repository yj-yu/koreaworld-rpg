// Bespoke finish for the riverside skating complex. Keep glass dark during
// the day and draw only selected panes in the second, emissive pass.
export function paintHeritage(g,cell,lamps){
  if(!cell)return false;
  let seed=873+cell;
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function wash(y,h,a,b){
    const grad=g.createLinearGradient(0,y,0,y+h);
    grad.addColorStop(0,a);grad.addColorStop(1,b);box(0,y,256,h,grad);
  }
  function disk(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
  function line(x,y,u,v,w,c){
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  if(cell===1||cell===2){
    if(!lamps){
      wash(0,256,cell===1?'#6e8797':'#6591aa',cell===1?'#223139':'#2d5665');
      for(let i=0;i<24;i++){
        const x=rnd()*256,y=154+rnd()*74;
        box(x,y,16,256-y,'rgba(11,21,21,.29)');
        disk(x+4,y,3+rnd()*16,'rgba(19,35,27,.26)');
      }
      for(let i=-69;i<270;i+=91)line(i,218,i+128,0,19,'rgba(209,227,241,.079)');
    }
    for(let i=0;i<4;i++){
      const x=i*64;
      if(lamps&&rnd()>(cell===1?.47:.2)){
        box(x+2,5,62,248,cell===1?'#80583b':'#49637a');
        box(x+5,33,46,7,'#f2d4a4');
      }
      const c=lamps?'#000':cell===1?'#172029':'#99abb2';
      box(x,0,2.25,256,c);
      for(let j=0;j<3;j++)box(x,85.33*j,64,2,c);
    }
  }else if(cell===3||cell===5||cell===12){
    if(lamps)return true;
    const base=cell===3?201:cell===5?164:224;
    for(let i=0;i<64;i++){
      const x=i%8*32,y=Math.floor(i/8)*32;
      const v=base+Math.round(rnd()*12);
      box(x,y,32,32,'#909190');
      box(x+1,y+1,31,31,'rgb('+v+','+(v+2)+','+(v+(cell===5?-4:6))+')');
    }
    for(let i=0;i<2048;i++)box(rnd()*256,rnd()*256,1,1,'rgba(62,77,89,.09)');
  }else if(cell===4){
    if(lamps)box(7,9,242,168,'#5e4934');
    else{
      wash(0,256,'#597484','#19313f');
      for(const x of [0,128,254])box(x,0,3,256,'#18242a');
      for(const y of [0,74,236])box(0,y,256,2,'#13191d');
    }
  }else if(cell===6){
    if(lamps)return true;
    // Standing seams with a short return at each sheet end.
    box(0,0,256,256,'#d3d4d1');
    for(let i=0;i<16;i++){
      box(i*16,0,1.5,256,'#a5abad');
      box(i*16+2,0,1,256,'#f6f6f5');
      box(i*16,66+i%2*92,16,1,'#bbc0c1');
    }
  }else if(cell===7){
    box(0,0,256,256,lamps?'#fff9da':'#fffbed');
  }else if(cell===8){
    if(lamps){
      wash(0,256,'#475c67','#32383f');
    }else{
      box(0,0,256,256,'#c3d2d7');
      for(let i=0;i<350;i++){
        const x=rnd()*256,y=rnd()*256;
        g.strokeStyle=i%3?'rgba(255,254,245,.37)':'rgba(56,109,126,.09)';
        g.lineWidth=.48+rnd();
        g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+rnd()*48,y-41,x-19,y-92);g.stroke();
      }
      for(let i=0;i<8;i++)box(i*32+2,0,12,256,'rgba(247,255,255,.067)');
    }
  }else if(cell===13){
    if(lamps)return true;
    // A green wave bordered in white and yellow returns on the ramp sides.
    box(0,0,256,256,'#23775f');
    for(const [w,c]of [[64,'#f6f8e4'],[35,'#f4cd49']]){
      g.beginPath();g.strokeStyle=c;g.lineWidth=w;
      for(let i=0;i<=256;i++)g.lineTo(i,135+48*Math.cos(i*Math.PI/64));
      g.stroke();
    }
  }else if(cell===9||cell===10||cell===11){
    const text=cell===9?'류경원':cell===10?'인민야외빙상장':'평양스케이트파크';
    if(!lamps)wash(0,256,'#273946','#172430');
    g.textAlign='center';g.textBaseline='middle';
    g.font='900 101px "Noto Serif KR",serif';
    for(let i=0;i<text.length;i++){
      g.save();g.translate(128+(i+.5-text.length/2)*237/text.length,119);
      g.scale(2.08/text.length,1.49);
      if(!lamps){g.fillStyle='#785033';g.fillText(text[i],-5,5);}
      g.fillStyle=lamps?'#e6ac5b':'#ffcf74';g.fillText(text[i],0,0);g.restore();
    }
  }
  return true;
}
