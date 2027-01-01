// Six colour swatches in the existing atlas. The shrubs and the
// lawn stay in place when frost kills back the flower spikes.
export const lawn=[347,15,0,0],leaf=[363,15,0,0],tips=[379,15,0,0];
export const petals=[[347,41,0,0],[363,41,0,0],[379,41,0,0]];
const colours={
  spring:['#91a655','#558043','#aeba64','#f599ab','#fff2d7','#d9587f'],
  summer:['#768f42','#396b40','#879638','#db4835','#edb241','#f4daca'],
  autumn:['#96904f','#43653d','#c8a339','#c83f38','#f5cc5b','#c97d46'],
  bare:['#b3a887','#475a44','#91834f','#897558','#827052','#967553']
};
export function palette(canvas,key){
  const c=colours[key]||colours.summer,g=canvas.getContext('2d');
  const cells=[lawn,leaf,tips,...petals];
  for(let i=0;i<cells.length;i++){
    const [x,y]=cells[i];
    g.fillStyle=c[i];g.fillRect(x-7,y-11,14,22);
  }
}
export function seasons(mesh,y,lat,last){
  const {geometry:g,material:{map}}=mesh;
  g.setDrawRange(0,g.index.count);
  let old='summer';
  return read=>{
    const phase=typeof read==='function'?read(Date.now(),lat,y)?.k:read?.k;
    const frost=globalThis.__game?.weather?.mode==='snow';
    const k=frost?'bare':phase||'summer';
    if(k===old)return;
    old=k;
    g.setDrawRange(0,k==='bare'?last:g.index.count);
    palette(map.image,k);
    map.needsUpdate=true;
  };
}
