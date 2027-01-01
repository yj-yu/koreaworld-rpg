export function coat(c){
  const weights=new WeakMap(),m=new c.T.Matrix4(),q=new c.T.Vector3();
  const joints=['Head','UpperArm.L','UpperArm.R'];
  let player,rig;
  c.shake=()=>weights.delete(c.g.st);
  function paint(a,body,origin,dt){
    const p=a.pos||a,y=a._gy??p.y;
    const shield=a.soloCanopy||a.sharedCanopy||a.st?.winterShade||c.sheltered?.(p.x,y,p.z)||a.winterKit?.umbrella>c.time;
    const k=Math.max(0,Math.min(1,(weights.get(a)||0)+dt*(shield||!c.fall?-.16:c.fall*.085)));
    weights.set(a,k);
    if(k<.06)return;
    for(let i=0;i<3;i++){
      if(body){
        if(!body.joint(joints[i],m))continue;
        q.setFromMatrixPosition(m).add(origin);
      }else{
        if(!rig[i])continue;
        rig[i].getWorldPosition(q);
      }
      const scale=a._size||1;
      for(let j=-1;j<=1;j++)c.fx.add(q.x+j*.028*scale,q.y+scale*((i?.085:.196)-.008*j*j),q.z+.016*Math.sin(j*4+i),
        .039*k,.012*k,.044*k,0xe2e7eb);
    }
  }
  return {update(dt){
    const a=c.g.st,o=c.g.getPerson?.();
    if(o!==player){player=o;rig=joints.map(n=>o?.getObjectByName?.(n.replace('.','')));}
    if(o&&a.mode==='walk'&&!a.metro)paint(a,null,null,dt);
    let budget=c.g.env?.quality==='low'?2:5;
    c.walkers?.((n,b,r)=>{
      if(budget>0&&b?.own&&b.joint&&r&&!n.inside&&Math.hypot(n.x-c.p.x,n.z-c.p.z)<9){
        budget--;paint(n,b,r,dt);
      }
    });
  }};
}
