// The folded skirt widens towards the floor. Keep the two
// embroidered borders in the same folds as the main cloth.
const {PI,sin,cos}=Math;
const folds=36,pink=0xe3a3b7,rose=0xb96783;
export function dress(k){
  const layers=[[.093,.351,.284,rose],[.129,.357,.289,0xf2d5d6],
    [.145,.36,.288,0xda899b],[.198,.351,.278,pink],[.47,.316,.242,pink],
    [.929,.214,.151,pink],[1.101,.193,.14,0xe6b3c1]];
  const point=(i,j)=>{
    const [y,w,d]=layers[j],a=2*PI*(i%folds)/folds;
    const q=1-.074*(i%2)+.036*cos(3*a);
    return [w*q*cos(a),y+.006*cos(4*a),d*q*sin(a)];
  };
  for(let i=0;i<folds;i++)for(let j=0;j<layers.length-1;j++)
    k.face(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),
      i%2&&j>2?0xefa7b9:layers[j][3],null,.942);
}
