const items=[['방한 장갑',6900,'gloves'],['손난로 핫팩',1500,'hot'],['투명 우산',5500,'umbrella']];
export function goods(c){
  const st=c.g.st;
  c.goods=()=>items.map(([n,p])=>[n,p,null]);
  c.equip=name=>{
    const row=items.find(a=>a[0]===name);
    if(!row)return;
    (st.winterKit??={})[row[2]]=c.time+(row[2]==='hot'?240:900);
    c.g.toast?.(name+' 사용 중');
  };
  return {dispose(){delete st.winterKit;}};
}
