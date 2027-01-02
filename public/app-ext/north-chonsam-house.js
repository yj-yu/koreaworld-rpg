import {cream,blue,white,cornice as e,rise,windows,door} from './north-chonsam-rows.js';

const stone=0x897f75,glass=0x3f5863;
const tile=[0x77726a,0x655d56,0x857e70,0x7e776e,0x676463];

function roof(m,s,col){
  const y=e+rise;
  const a=7.78,r=5.984;
  const high=x=>[x,y,-.773];
  const front=x=>[x,e,3.582],back=x=>[x,e,-5.108];
  m.face([back(a),back(-a),high(-r),high(r)],col);
  m.face([front(-a),front(a),high(r),high(-r)],col);
  for(const i of [-1,1]){
    m.face(i>0?[front(a),back(a),high(r)]:[back(-a),front(-a),high(-r)],col);
    m.block(i*(a-.043),e-.14,-.763,.097,.142,8.72,blue);
  }
  m.block(0,e-.14,-5.07,15.55,.142,.099,blue);
  m.block(-s*4.836,e-.14,3.54,5.878,.142,.127,blue);
  m.block(0,y-.04,-.773,2*r+.124,.208,.26,white);

  // A second, shorter ridge runs out from the long roof. The
  // gable faces the lane, above a shallow skirt of grey tile.
  const mid=s*2.785,l=mid-4.824,b=mid+4.824;
  const top=[mid,y+.037,4.21],start=[mid,y+.037,-.685];
  const foot=x=>[x,e,5.106];
  for(const [i,x]of [[-1,l],[1,b]]){
    const points=[foot(x),[x,e,1.68],start,top];
    m.face(i>0?points:points.reverse(),col);
  }
  const g1=[mid-1.952,e+1.037,4.567],g2=[mid+1.952,e+1.037,4.567];
  m.face([foot(l),foot(b),g2,g1],col);
  m.face([g1,g2,top],cream);
  m.block(mid,e-.126,5.067,9.69,.136,.104,blue);
  m.block(mid,y-.005,1.784,.238,.189,5.166,white);
  m.block(-s*3.953,e+.24,-2.41,.518,1.659,.51,stone);
}

export function house(m,s,i){
  const wall=[cream,white,0xa9d1cd,cream,0xefe3d6,0xe5dcc0,0xdcc8ac][i];
  m.block(0,-1.38,-.775,14.24,e+1.366,7.37,wall);
  m.block(s*2.785,-1.38,3.685,8.67,e+1.366,1.55,wall);
  m.block(0,-1.5,-.775,14.321,1.618,7.476,stone);
  m.block(s*2.785,-1.5,3.685,8.764,1.619,1.672,stone);
  for(const [x,z]of windows(s))m.pane(x,.776,z+.028,1.427,1.584,glass);
  m.block(door(s),-.059,2.96,1.386,2.229,.117,i%2?blue:0x805a3d);
  for(let j=-2;j<=2;j++)m.pane(j*2.86,.887,-4.492,1.437,1.318,glass,-1);
  m.hit(0,-.775,14.321,7.476,e+rise+.155);
  for(const side of [-1,1]){
    m.pane(side*7.157,.85,-1.366,1.323,1.316,glass,0,-side);
  }
  m.hit(s*2.785,3.685,8.764,1.672,e+rise+.155);
  roof(m,s,tile[i%tile.length]);
}
