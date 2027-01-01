// Shadows in the jambs, the brass handles and fabric behind the glass
// disappear along with the other close details of a building.
const drapes=[0xabb1a7,0xada699,0x98a19d,0xb7acab,0xb9b79d];
export function inside(m,point,line,a,rise,n,shop,door){
  const card=(l,b,r,t,v,col)=>{
    m.face([point(l,b,v),point(r,b,v),point(r,t,v),point(l,t,v)],col,true);
  };
  const shade=0x68685e,lead=0x807c71;
  for(const s of [-1,1]){
    const x=(a+.061)*s;
    const edge=(t,v)=>point(x,t,v);
    m.face([edge(0,.16),edge(rise,.16),edge(rise,.038),edge(0,.038)],
      s<0?shade:0x989181,true);
    card(x-.028,0,x+.028,rise,.165,shop?0xefe8d9:0xbdb9ab);
  }
  card(-a,rise-.61,a,rise-.556,.112,shade);
  if(door)return;
  const k=n%5,hem=shop?.433:.027,w=rise-.59;
  if(n%7!==0){
    const s=n%3?-1:1;
    const p=(u,v)=>point(s*(a-u),v,.113);
    const fold=n%4===1?.219:.134;
    const curtain=[p(0,hem),p(fold,hem+.013),p(fold+.097,w),p(0,w)];
    m.face(s===-1?curtain:curtain.reverse(),drapes[k],true);
    for(const d of [.029,.097])
      line((a-d)*s-.014,hem,.028,w-hem,.128,0x8f928b,true);
  }
  if(shop&&n%4===1){
    for(let i=0;i<5;i++)card(.061,w-.08*i-.055,a-.049,w-.08*i,.136,0xc0b6a1);
  }
  if(n%3===1)card(-a+.03,rise-.443,-.055,rise-.062,.112,0x809297);
  if(!shop)return;
  const p=(i,d)=>point(a*i/4,rise+.155*(1-i*i/16)+d,.175);
  for(let i=-4;i<4;i++){
    m.face([p(i,0),p(i+1,0),p(i+1,.088),p(i,.088)],0xe9e3d4,true);
    m.face([p(i,0),point(a*i/4,rise+.155*(1-i*i/16),.104),
      point(a*(i+1)/4,rise+.155*(1-(i+1)*(i+1)/16),.104),p(i+1,0)],lead,true);
  }
}
