// Keep the tint separate from the opaque stiles. A closed leaf should
// reveal the illuminated entrance even when reflections are disabled.
export function glassDoors(T,boxes,root,bays,z) {
  const glass=new T.MeshStandardMaterial({color:0x8dcbdc,roughness:.16,metalness:.16,
    transparent:true,opacity:.19,depthWrite:false});
  const steel=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.28});
  const leaves=[];
  for(const x of bays) for(const sign of [-1,1]) {
    const trim=0xbac9d1;
    const frame=new T.Mesh(boxes([
      [.054,2.94,.084,-sign*.717,1.47,0,trim],[.042,2.94,.068,sign*.733,1.47,0,trim],
      [1.5,.107,.085,0,.054,0,trim],[1.5,.07,.085,0,2.905,0,trim],
      [1.5,.075,.052,0,1.16,0,0xdde9e6],[1.5,.026,.052,0,1.09,0,0x4899af],
      [.038,.43,.043,-sign*.585,1.15,-.079,0x475867]
    ]),steel);
    frame.name='rail-sliding-door';
    frame.add(new T.Mesh(new T.BoxGeometry(1.45,2.84,.027).translate(0,1.49,0),glass));
    frame.position.set(x+sign*.76,0,z);
    root.add(frame);
    leaves.push({frame,x,sign});
  }
  return (u,v)=>{
    for(const {frame,x,sign} of leaves) {
      // The approach starts at walking distance and clears a running
      // character before they reach the threshold.
      const d=Math.hypot(Math.max(0,Math.abs(u-x)-1.36),v-z);
      const t=Math.min(1,Math.max(0,(5.6-d)/3.8));
      frame.position.x=x+sign*(.76+1.51*t*t*(3-2*t));
    }
  };
}
