// Furnish one slice of a floor. Dimensions in metres are estimates. The
// front at z=0 stays open. Bake the pieces together once per layout, then
// instance the whole room so even the chair wheels share the same draw.
export const WIDTHS = [2.15, 3.7, 5.2];

export function officeGeometry(T, kind) {
  const w = WIDTHS[kind], h = 3.25, p = [], rgb = [], indices = [];
  const wood = [.64,.42,.24], oak = [.85,.69,.47], steel = [.19,.23,.27], black = [.057,.068,.082];
  const cloth = kind === 2 ? [.16,.29,.32] : [.115,.15,.22], white = [.83,.85,.84];
  const cube = new T.BoxGeometry(), { position, normal } = cube.attributes;
  // Light from the window and overhead panels. Keep floors and undersides
  // dark, with a little reflected light even at the back of the room.
  function vertex(x,y,z,c,k) {
    p.push(x / w,y / h,z);
    const light = k * (.68 + .32 * Math.min(1,y/.33)) * (1 + z*.079);
    rgb.push(c[0]*light,c[1]*light,c[2]*light);
  }
  function box(x,y,z,a,b,d,c,yaw=0) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw), start = p.length/3;
    for (let i=0; i<position.count; i++) {
      const u = position.getX(i)*a, v = position.getZ(i)*d;
      const sun = normal.getZ(i)*cs - normal.getX(i)*sn;
      vertex(x+cs*u+sn*v,y+b*position.getY(i),z+cs*v-sn*u,c,.66+.29*normal.getY(i)+.22*sun);
    }
    for (const i of cube.index.array) indices.push(start+i);
  }
  // Rounded rims, chair columns and planters.
  function drum(x,y,z,r,top,height,c) {
    for (let j=0; j<8; j++) {
      const i=p.length/3;
      for (const t of [j,j+1]) {
        const u=Math.sin(t*Math.PI/4), v=Math.cos(t*Math.PI/4);
        vertex(x+r*u,y,z+r*v,c,.63+.23*v);
        vertex(x+top*u,y+height,z+top*v,c,.7+.23*v);
      }
      vertex(x,y+height,z,c,1);
      indices.push(i,i+2,i+1,i+1,i+2,i+3,i+1,i+3,i+4);
    }
  }
  function desk(x,z,width,depth) {
    box(x,.74,z,width,.057,depth,kind===2?wood:oak);
    box(x,.675,z,width-.085,.08,depth-.105,steel);
    for(const end of [-1,1]) {
      const leg=x+end*(width/2-.085);
      box(leg,.34,z,.073,.65,.13,steel);
      box(leg,.034,z,.067,.055,depth-.05,black);
    }
  }
  // A curved upholstered back, narrower at the shoulders.
  function backrest(x,z,dir) {
    const start=p.length/3;
    for(let i=-3;i<=3;i++){
      const u=i/3, edge=u*u;
      const base=z+dir*(.26-.058*edge);
      vertex(x+u*.22,.58,base,cloth,.51);
      vertex(x+u*.233,.85,base+.026*dir,cloth,.86);
      vertex(x+u*.20,1.069-.054*edge,base+.055*dir,cloth,1.24);
      if(i<3) for(let j=0;j<2;j++){
        const k=start+(i+3)*3+j;
        indices.push(k,k+1,k+3,k+3,k+1,k+4);
      }
    }
  }
  function chair(x,z,dir) {
    drum(x,.06,z,.047,.038,.36,steel);
    for(let i=0;i<5;i++) {
      const a=i*Math.PI*.4, sx=Math.sin(a), sz=Math.cos(a);
      box(x+sx*.14,.086,z+sz*.14,.041,.037,.28,steel,a);
      box(x+sx*.265,.038,z+sz*.265,.054,.076,.068,black,a);
    }
    box(x,.456,z,.45,.092,.45,cloth);
    box(x,.67,z+dir*.22,.065,.49,.05,black);
    backrest(x,z,dir);
    for(const s of [-.239,.239]){
      box(x+s,.535,z,.023,.23,.045,steel);
      box(x+s,.654,z,.055,.033,.232,black);
    }
  }
  function screen(x,z,angle) {
    box(x,.781,z,.24,.022,.167,black);
    box(x,.922,z,.044,.31,.05,steel);
    box(x,1.117,z,.601,.358,.05,black,angle);
    box(x+.026*Math.sin(angle),1.117,z+.026*Math.cos(angle),.573,.326,.004,[.25,.45,.59],angle);
    box(x,.786,z+.32,.394,.031,.145,steel);
    box(x+.268,.785,z+.316,.061,.033,.089,black);
  }
  function plant(x,z) {
    drum(x,.005,z,.136,.19,.365,white);
    drum(x,.34,z,.2,.2,.033,steel);
    for(let j=0;j<17;j++) {
      const i=p.length/3, a=j*2.4, u=Math.sin(a), v=Math.cos(a);
      const r=.31-j*.012, y=.76+j*.038;
      const leaf=j%2?[.17,.37,.14]:[.12,.26,.12];
      vertex(x,.37,z,leaf,.53);
      vertex(x+u*r*.65-v*.058,y-.08,z+v*r*.65+u*.058,leaf,.71);
      vertex(x+u*r*.59,y,z+v*r*.59,leaf,1.25);
      vertex(x+u*r*.65+v*.058,y-.08,z+v*r*.65-u*.058,leaf,.91);
      vertex(x+u*r,y-.07,z+v*r,leaf,1.15);
      indices.push(i,i+1,i+2,i,i+2,i+3,i+1,i+4,i+2,i+2,i+4,i+3);
    }
  }
  // Partitions butt against the glass. The same box forms the room
  // envelope for rays that miss every piece of furniture.
  const plaster = kind===0?[.7,.78,.84]:[.87,.835,.77];
  box(0,h/2,-4.04,w,h,.08,plaster);
  box(0,-.04,-2,w,.08,4,[.31,.33,.35]);
  box(0,h+.04,-2,w,.08,4,[1.57,1.58,1.51]);
  for(const s of [-1,1]){
    box(s*(w/2+.04),h/2,-2,.08,h,4,plaster);
    box(s*(w/2-.012),.06,-2,.024,.12,4,steel);
    for(const z of [-1.13,-2.92]){
      box(s*w*.235,h-.028,z,w*.31,.056,.28,white);
      box(s*w*.235,h-.061,z,w*.30,.012,.248,[5.8,5.75,5.33]);
    }
  }
  for(let i=1;i<6;i++)box(0,h-.005,-i*.64,w,.01,.012,[.92,.96,.96]);
  if(kind===2) {
    desk(0,-1.71,2.8,.96);
    for(const s of [-1,1])for(const x of [-.93,0,.93])chair(x,-1.71+s*.752,s);
    box(.19,1.56,-3.95,1.84,1.04,.08,black);
    box(.19,1.56,-3.90,1.78,.975,.02,[.13,.23,.31]);
    // Table microphones and a recessed cable channel.
    box(0,.772,-1.71,1.8,.01,.116,steel);
    for(const x of [-.91,.91]) drum(x,.774,-1.71,.072,.058,.036,black);
    plant(-1.93,-.84);
  } else {
    for(const x of kind===0?[.19]:[-.86,.86]){
      desk(x,-1.48,1.59,.76);
      screen(x-.19,-1.62,.11);
      if(kind===1) screen(x+.43,-1.59,-.22);
      chair(x-.06,-.835,1);
      box(x+.536,.326,-1.49,.399,.65,.59,white);
      for(let i=0;i<3;i++)box(x+.536,.165+i*.19,-1.186,.162,.025,.025,steel);
    }
    const x=w/2-.63;
    box(x,1.03,-3.745,1.19,2.06,.45,wood);
    for(let j=0;j<4;j++){
      box(x,.867+j*.323,-3.511,1.103,.277,.022,steel);
      for(let i=0;i<4;i++)box(x+.084*i-.42+j*.13,.86+j*.323,-3.45,.071,.251,.145,[oak,white,cloth][(i+j)%3]);
    }
    plant(-w/2+.339,kind===0?-2.64:-.451);
  }
  cube.dispose();
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(indices);
  return g;
}
