export const boards=[[5,4,198,44],[211,4,147,44],[365,4,68,44],[441,4,67,44]];
// The white lettering sits on adjoining red and blue panels.
// The store and noodle house have older plaques with raised letters.
export function* titles({g,rect}){
  const names=['고원상점','국수집','리발','한증'];
  for(const [i,[x,y,w,h]]of boards.entries()){
    rect(['#462d28','#54322a','#92372f','#244d72'][i],x-1,y-1,w+2,h+2);
    if(i<2){
      rect('#927047',x+.3,y+.3,w-.6,h-.6);
      rect('#4a3029',x+1.4,y+1.4,w-2.8,h-2.8);
      for(const a of [5,w-5])for(const b of [5,h-5]){
        rect('#ecd48f',x+a,y+b,1.6,1.6);
      }
    }
    g.save();
    g.font=i<2?'bold 35px serif':'bold 34px sans-serif';
    g.textBaseline='middle';g.textAlign='center';
    const letters=Array.from(names[i]),span=(w-(i<2?13:4))/letters.length;
    for(const [j,l]of letters.entries()){
      const u=x+w*.5+(j-(letters.length-1)*.5)*span,v=y+h*.5+.36;
      g.fillStyle='#281e1a';g.fillText(l,u+1.6,v+2.4,span-1);
      g.fillStyle=i===1?'#b99357':i?'#f2e8d7':'#e2bf79';
      g.fillText(l,u,v,span-1);
    }
    g.restore();yield;
  }
}
