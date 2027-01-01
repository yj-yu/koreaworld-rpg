// This is the gravel on the slope. Walkers still follow the terrain.
// Split the trail across its width to follow changes in the bank.
const colours=[0xab967a,0xb2a086,0xae9d80,0xb1a282,0xb3a289];
export function path(m,w,read){
  const at=(u,v,h)=>[u,read(u,v)+h,v];
  const mid=w+3.35;
  const bow=x=>4.756+.19*Math.sin((x-mid)*.226);
  function course(a,b,width,point){
    const n=Math.ceil((b-a)/.766);
    const spread=x=>width+.076*Math.sin(x*1.41)+.036*Math.cos(x*7);
    for(let i=0;i<n;i++){
      const l=a+i*(b-a)/n,r=a+(i+1)*(b-a)/n;
      const ptr=(x,t)=>at(...point(x,t*spread(x)),.04);
      const panel=(L,R,col)=>m.face([ptr(l,R),ptr(r,R),ptr(r,L),ptr(l,L)],col,true);
      const k=(i*3+Math.floor(i/5))%5;
      panel(-1,-.78,k%2?0x978d68:0x9a9173);
      panel(-.78,0,colours[k]);
      panel(0,.78,colours[(k+3)%5]);
      panel(.78,1,i%3?0x96886a:0x9b916e);
      if(i%3===1||i===n-1)continue;
      const x=l+(i*7%11)*.047,d=(i%2?.65:-.78)*width;
      const rock=(u,v)=>at(...point(x+u,d+v),.07);
      m.face([rock(.04,.048),rock(.167,.053),rock(.215,-.039),
        rock(.028,-.068)],i%2?0x938b75:0xccc1a7,true);
    }
  }
  course(-29,62,.754,(x,d)=>[x,bow(x)+d*(.922+.061*Math.sin(x*.842))]);
  const spur=(v,d)=>[mid-d,v];
  course(-18,4.18,.764,spur);
  course(5.33,13.45,.764,spur);
}
