// w1475435530. The long three-storey block just past the side
// street. Its use is not inferred from the balcony panels.
export const row={x:42.3465,y:.46,z:2.568,angle:-3.586};
export const width=45.737,half=4.341,floor=3.042,bays=18;
export const slot=i=>width*((i+.5)/bays-.5);
export const inset=(j,i)=>j>0&&i%3===2;
export const backDoor=i=>i===2||i===8||i===14;
