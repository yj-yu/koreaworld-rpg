// Only the Wonsan waterfront uses this finish. Both cells replace tiles
// in its existing colour atlas and keep the light map dark.
export function paintHeritage(g,cell,lamps){
  if(cell!==3 && cell!==5)return false;
  if(lamps)return true;
  let seed=cell*9419;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,w,c)=>{
    g.lineWidth=w;g.strokeStyle=c;
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  if(cell===3){
    // Granite dressed in broad courses, with darker irregular mortar.
    rect(0,0,256,256,'#968f85');
    for(let j=0;j<8;j++){
      const offset=j%2?-16:0;
      for(let i=-1;i<9;i++){
        const x=32*i+offset,y=j*32,shade=192+Math.floor(rnd()*53);
        rect(x+.45,y+.58,31.5,31.1,'rgb('+shade+','+(shade-2)+','+(shade-5)+')');
        rect(x+1,y+.7,30.2,.88,'#ffffff88');
        rect(x+1,y+30.6,30,.92,'#554b4144');
        for(let k=0;k<7;k++)rect(x+rnd()*32,y+rnd()*32,.7+rnd()*4,.7+rnd()*1.6,'#51453322');
      }
    }
  }else{
    // Sun-dried aggregate, footprints of repairs and hairline branching
    // cracks. The tile covers several metres and repeats along the walk.
    rect(0,0,256,256,'#e9e6df');
    for(let k=0;k<140;k++){
      const x=rnd()*256,y=rnd()*256;
      g.fillStyle=k%3?'#3d362909':'#fff2';
      g.beginPath();
      for(let i=0;i<9;i++){
        const a=2*Math.PI*i/9,r=4+13*rnd();
        g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.6);
      }
      g.fill();
    }
    for(let k=0;k<5400;k++){
      const s=.27+rnd()*1.55;
      rect(256*rnd(),256*rnd(),s,s*.77,k%4===0?'#44392d40':k%3?'#3d38231b':'#fffeefa5');
    }
    for(let i=0;i<6;i++){
      let x=70+116*rnd(),y=41+163*rnd();
      const a=6.28*rnd();
      for(let j=0;j<9;j++){
        const q=a+1.65*(rnd()-.5),u=x+Math.cos(q)*4.8,v=y+Math.sin(q)*4.8;
        line(x,y,u,v,.73-j*.057,'#62544377');
        if(j===4)line(x,y,x+Math.sin(q)*7,y-Math.cos(q)*7,.41,'#66554266');
        x=u;y=v;
      }
    }
  }
  return true;
}
