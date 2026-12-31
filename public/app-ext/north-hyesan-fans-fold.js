const {acos,cos}=Math;
export const ribs=17;
const half=1.213,sector=2*half/(ribs-1);

// A vertex shared by two pleats rides the rib at that crease.
// Label it with the rib number until the rigid-part weld finishes.
export function* leaf(k,add){
  for(let i=0;i<ribs;i++)add('rib'+i);
  const pt=(i,r)=>[i,r,0];
  for(let i=0;i<ribs-1;i++){
    const rose=i%2;
    const strips=[
      [.075,.129,rose?0x84502e:0xbf8052],
      [.129,.203,0xfff8df],[.203,.235,0xffedf3],
      [.235,.269,rose?0xf3cee1:0xffd6ed],[.269,.303,rose?0xed87cc:0xff92d5],
      [.303,.349,rose?0xe03dae:0xf248c2],[.349,.386,rose?0xc42c96:0xdb2d9a],
      [.386,.419,rose?0xd62d95:0xe539b5],[.419,.432,rose?0xf56eb5:0xff92c9]
    ];
    for(const [a,b,col]of strips){
      k.face(pt(i,a),pt(i,b),pt(i+1,b),pt(i+1,a),col,null,.841);
    }
    if(i===7)yield;
  }
}

// Keep the distance between neighbouring tips constant. As the angle
// in the plane narrows, alternate ribs must fold out of that plane.
export const angle=i=>i*sector-half;
export function articulate(T,q){
  const joints=Array.from({length:ribs},(_,j)=>q['rib'+j]);
  const tilt=new T.Quaternion(),arc=new T.Quaternion();
  const x=new T.Vector3(1,0,0),z=new T.Vector3(0,0,1);
  const undo=joints.map((_,i)=>new T.Quaternion().setFromAxisAngle(z,-angle(i)));
  const face=cos(sector*.5)*cos(.015);
  return (hand,open)=>{
    const depth=acos(face/cos(sector*open*.5));
    for(let i=0;i<ribs;i++){
      const joint=joints[i];
      joint.position.copy(hand.position);
      arc.setFromAxisAngle(z,(i*sector-half)*open);
      tilt.setFromAxisAngle(x,i%2?depth:-depth);
      joint.quaternion.copy(hand.quaternion).multiply(arc).multiply(tilt).multiply(undo[i]);
    }
  };
}
