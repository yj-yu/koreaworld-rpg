// Light paving, clipped shrubs and flower ribbons along the seaward
// walk in Chongjin. The lamps are the only emissive part of the garden.
export function paintHeritage(g,k,night){
  function rect(x,y,w,h,colour){g.fillStyle=colour;g.fillRect(x,y,w,h);}
  if(night){
    if(k===7)rect(0,0,256,256,'#ffcc86');
    return true;
  }
  if(k===0||k>5||k===3)return true;
  let seed=461+k;
  const sample=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
  if(k===2){
    const w=32,h=16;
    rect(0,0,256,256,'#a8aba9');
    const tones=['#f2f3f6','#f9fafc','#edeef0','#eff1f5'];
    for(let y=0;y<256;y+=h)for(let x=y%32?-w*.5:0;x<256;x+=w){
      rect(x+.9,y+1,w-1.1,h-1.1,tones[Math.floor(sample()*4)]);
      rect(x+1,y+1,w-1,.9,'#ffffff');
    }
  }else{
    rect(0,0,256,256,k===5?'#447436':'#cbcdc2');
    const tones=k===5?['#fff4e1','#ffeecd','#ffc7b6','#ec9889']:['#878f83','#e8e6c8','#a4ae9a','#fcfef3'];
    for(let j=0;j<(k===5?360:746);j++){
      const x=sample()*255,y=sample()*255,r=3+sample()*7;
      const c=tones[Math.floor(sample()*4)];
      if(k===5){
        rect(x,y,r*.8,r*3,c);
        rect(x-r*.218,y+r*.668,r*1.241,1.48*r,c);
        rect(x+r*.207,y+r*.994,r*.414,r,'#fff3a2');
      }else rect(x,y,r,k===1?r*.43:r,c);
    }
  }
  return true;
}
paintHeritage.compact=true;
