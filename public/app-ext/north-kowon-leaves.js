// A hand drawn spray of leaves softens the solid crowns. Individual
// stalks end in pointed leaves so a little sky shows at the edges.
export const spray=[430,79,78,52];
export function* foliage(g,rand){
  g.clearRect(426,75,86,61);
  function leaf(x,y,t,l,w,col){
    const dx=Math.cos(t)*l,dz=Math.sin(t)*l;
    g.fillStyle=col;g.beginPath();g.moveTo(x,y);
    g.lineTo(x+dx*.327+dz*w*.46,y+dz*.326-dx*w*.46);
    g.lineTo(x+dx*.697+dz*w*.42,y+dz*.693-dx*w*.42);
    g.lineTo(x+dx,y+dz);
    g.lineTo(x+dx*.682-dz*w*.46,y+dz*.68+dx*w*.46);
    g.lineTo(x+dx*.316-dz*w*.44,y+dz*.326+dx*w*.44);
    g.fill();
  }
  const cols=['#fdfcec','#edefdf','#d5d7c2','#bfbfb3','#f5f7de'];
  for(let j=-3;j<=3;j++){
    const t=-Math.PI*.5+j*.369+(rand()-.5)*.21,d=37+rand()*7;
    leaf(469,132,t,d,.047,'#b4a988');
    for(let i=0;i<16;i++){
      const r=.074+.054*i,u=469+r*d*Math.cos(t),v=132+r*d*Math.sin(t);
      leaf(u,v,t+(i%2?1:-1)*(.359+rand()),8+rand()*6,.27+rand()*.43,cols[i%5]);
    }
    if(j%3===0)yield;
  }
}
export function colours(mesh,first){
  const a=mesh.geometry.attributes.color,v=a.array;
  const start=first*3,summer=v.slice(start);
  let old='summer';
  return function change(k){
    const key=k==='autumn'||k==='spring'?k:'summer';
    if(key===old)return;
    old=key;
    if(key==='summer')v.set(summer,start);
    else{
      const gold=key==='autumn';
      for(let j=0;j<summer.length;j+=3){
        const m=start+j,q=summer[j+1];
        v[m]=gold?Math.min(232,q*2.674):summer[j]*1.33;
        v[m+1]=Math.min(230,q*(gold?1.132:1.253));
        v[m+2]=summer[j+2]*(gold?.664:1.14);
      }
    }
    a.clearUpdateRanges();a.addUpdateRange(start,summer.length);a.needsUpdate=true;
  };
}
