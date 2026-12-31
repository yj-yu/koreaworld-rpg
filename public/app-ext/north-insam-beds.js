// U runs across the road. The site broadens uphill and folds
// around the existing building on the east. Leave two clear aisles.
export const sides=[-1,1],aisle=-4.473;
export const rowZ=i=>i<9?-60.274+2.989*i:i<19?-30.091+2.963*(i-9):9.059+(i-19)*3.024;
export function* beds(){
  for(let i=0;i<36;i++){
    const v=rowZ(i);
    const edge=i<19?Math.min(31.63-.133*v,34.448):11.356-.107*v;
    const far=i===0||i===1?21.913:edge;
    yield {i,v,lo:-17.759,hi:aisle-1.648,west:true};
    yield {i,v,lo:aisle+1.651,hi:far,west:false};
  }
}

export const shade=(x,i)=>.016*Math.cos(1.38*x+.538*i)+.018*Math.sin(2.011*x-.132*i);
export const pole=(x,i)=>1.736+shade(x,i);
export const gap=(i,a,b)=>i===18&&a< -6&&b> -16.9;
export const stop=-10.223;
