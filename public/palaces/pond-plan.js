// Ponds of the palaces and the royal shrine. One plan for the soil (scripts/paint-palace-grounds.mjs), the stone (ponds.js) and the feet
// (src/landmarks/palace-grounds.js). Outlines, islands and stone bridges: Overture Maps 2026-12-16, OpenStreetMap contributors (ODbL).
// Estimates: all heights, the round corners, the sizes of rails and stones, the trees.
// Frame of a pond: x, z of its middle or pavilion, turned by `turn`, u to the east and v to the south. `line` holds corners [u, v, radius].
const box=(a,b,c,d,r=0)=>[[a,c,r],[b,c,r],[b,d,r],[a,d,r]];
const disc=(u,v,r,n=28)=>Array.from({length:n},(_,i)=>[u+r*Math.cos(i*2*Math.PI/n),v+r*Math.sin(i*2*Math.PI/n),0]);
// Corners given as x, z of the world
const abs=(x,z,r,...l)=>l.map(([a,b])=>[a-x,b-z,r]);
export const PONDS=[
  {id:'gyeonghoeru',land:'palace-gyeongbokgung',x:-179.45,z:-1470.1,turn:-.034,bank:41.1,water:39.5,line:[[-96.7,-54,0],[28,-51,0],[28,60.5,0],[-96.7,58,0]],
    islands:[{line:box(-20.5,18.5,-21.5,28.5),top:41.1,rail:[-13.7,5.3,24.3]},{line:box(-60.7,-53.7,-15.3,-1.7),top:40.35,pines:6},{line:box(-60.7,-53.7,10.5,24),top:40.35,pines:6}],
    bridges:[[-13.7,3.2],[5.3,3.2],[24.3,4.2]].map(([v,w])=>({a:[18.4,v],b:[28.5,v],w,rise:.12,stone:1}))},
  {id:'hyangwonjeong',land:'palace-gyeongbokgung',x:-84,z:-1761,turn:0,bank:50.8,water:49.7,line:[[-38.7,-37.5,3],[14.3,-29.5,0],[23,-26.1,0],[28.3,-20.3,0],[33.2,-10.8,0],[43.4,33.2,4],[-31,46.3,5],[-36.6,39.6,3]],
    islands:[{line:disc(.4,.6,13.7),top:51}],
    bridges:[{a:[4.65,-11.5],b:[10.3,-31.4],w:1.65,rise:1.4}]}, // Chwihyanggyo, back on the north side since 2021: 1.65 m wide, white
  // Secret Garden. The front columns of both pavilions stand in the water
  {id:'buyongji',land:'palace-huwon',x:1313.7,z:-1685,turn:0,bank:46.2,water:45.1,own:1,line:abs(1313.7,-1685,0,[1300.9,-1665.5],[1338.2,-1681.1],[1325.2,-1705.2],[1289,-1691.2]),
    islands:[{line:disc(0,0,5.5,24),top:46.35,moss:1,pines:1}],bridges:[]},
  {id:'aeryeonji',land:'palace-huwon',x:1327.8,z:-1809,turn:0,bank:46.4,water:45.4,own:1,line:box(-16.2,16.1,-14.4,12.6),islands:[],bridges:[]},
  {id:'geummamun',land:'palace-huwon',x:1285.7,z:-1809.8,turn:0,bank:46.4,water:45.4,own:1,line:box(-6.9,6.8,-8.2,8.3),islands:[],bridges:[]},
  // Gwallamji winds through a valley. Its bank reaches under the fan pavilion, whose front posts stand in the water (estimate). Its two tips are up
  // to 4 m shorter than on the map, or the soil, which has a point every 10 m, would cut into Pyeomusa and the garden wall
  {id:'gwallamji',land:'palace-huwon',x:1341.6,z:-1912,turn:0,bank:50.5,water:49.8,own:1,bent:1,grass:1335,line:abs(1341.6,-1912,0,[1353.6,-1894],[1355.4,-1897.2],[1358.2,-1900.4],[1360.4,-1904],[1360.4,-1906.5],[1359.1,-1909.1],[1355.8,-1911.4],[1351.7,-1913.1],[1348.2,-1916.3],
      [1344.9,-1921.9],[1342.7,-1924.3],[1341.6,-1928.5],[1340.9,-1932.2],[1338.6,-1932.6],[1337.2,-1933.7],[1336.5,-1935.2],[1334.2,-1935.3],[1330.3,-1934.5],[1327.6,-1934.4],[1325.8,-1932.6],[1325.2,-1930],[1325.6,-1928],[1326.8,-1926.7],
      [1329.6,-1926.5],[1331,-1926],[1332.1,-1925],[1332.9,-1923.1],[1333.5,-1916.8],[1334.4,-1914.7],[1336.1,-1912.4],[1339.1,-1910.7],[1341.3,-1908.8],[1343,-1906.8],[1345.4,-1902.8],[1347.1,-1900.4],[1348.5,-1897.6],[1348,-1893.7],[1349.5,-1890.7],[1352,-1890.7]),
    islands:[],bridges:[]},
  // Deoksugung, behind the wall along Sejong-daero: field stones, and a wooded island
  {id:'deoksu',land:'palace-deoksugung',x:-130,z:86,turn:0,bank:40.2,water:39.6,own:1,bent:1,rocks:1,grass:-999,line:abs(-130,86,0,[-125.5,70.8],[-129,68.6],[-131.7,67],[-136.2,66.2],[-138.9,68.3],[-142.6,72.6],[-144.9,77.5],[-146.2,84],[-146.7,87.7],[-145.1,92.1],[-142.7,94.8],[-139.5,97.5],
      [-134.7,99.9],[-130.3,102.1],[-125.3,104.3],[-120.5,104.8],[-117.4,104.8],[-114.2,100.5],[-113.4,94],[-113.3,90.8],[-113.3,87.8],[-115.4,83.2],[-118.3,79.4],[-122.8,74]),
    islands:[{line:abs(-130,86,0,[-131.2,80.2],[-130.1,79.5],[-128.3,79.7],[-126.6,80.3],[-125.9,82.5],[-126.5,85.3],[-127.1,87.3],[-126.7,89.1],[-126.6,91.1],[-127.6,92.2],[-128.8,91.8],[-131,90.4],[-132.4,88.8],[-133.4,86.8],[-133.5,84.2],[-132.7,81.1]),top:40.35,moss:1,pines:2}],bridges:[]},
  // Changgyeonggung: a bank of low field stones
  {id:'chundangji',land:'palace-changgyeonggung',x:1489,z:-1704,turn:0,bank:30,water:29.4,rocks:1,line:abs(1489,-1704,0,[1461.7,-1685.9],[1471.5,-1672.2],[1479.3,-1654.3],[1488,-1643.6],[1497.9,-1644.9],[1510.3,-1649.3],[1530.2,-1664],
      [1543,-1676.3],[1534.7,-1686.3],[1522.6,-1699.2],[1522.2,-1705.5],[1519.7,-1711.9],[1513.6,-1715.6],[1508.1,-1725.8],[1506.2,-1739.5],[1494.7,-1748.9],[1479.1,-1748.1],[1464.5,-1742.9],[1458.7,-1757.8],[1439.7,-1772.6],
      [1427.2,-1780.9],[1419.4,-1780.2],[1412.7,-1775.1],[1406.5,-1769.3],[1406.9,-1763.9],[1412.5,-1751],[1423.6,-1746.6],[1439.1,-1750.9],[1447,-1751],[1459.2,-1741.4],[1455.9,-1705.4],[1456.6,-1696]),
    islands:[{line:abs(1489,-1704,0,[1481.1,-1713.3],[1484,-1717.1],[1488.4,-1718.2],[1491.2,-1716.9],[1498.3,-1712.2],[1502.2,-1703.1],[1498.9,-1694.4],[1493.6,-1691.9],[1488.9,-1690.3],[1484.4,-1692.1],[1480.1,-1696.3],[1479.5,-1701.8],[1480.3,-1705.7],[1479.3,-1709.6]),
      top:30.1,moss:1,pines:7}],bridges:[]},
  // Jongmyo: two square ponds near the gate, each with a round island
  {id:'jongmyo-south',land:'palace-jongmyo',x:1431.9,z:-641,turn:0,bank:24.6,water:23.7,own:1,line:abs(1431.9,-641,0,[1425.2,-628.9],[1445.6,-639.2],[1438.5,-653.1],[1418.1,-642.8]),islands:[{line:disc(.8,-.4,4.6,24),top:24.7,moss:1,pines:1}],bridges:[]},
  {id:'jongmyo-north',land:'palace-jongmyo',x:1457.7,z:-699.1,turn:0,bank:25.7,water:24.8,own:1,line:abs(1457.7,-699.1,0,[1449.2,-687.2],[1471.5,-694],[1466.2,-711],[1443.9,-704.2]),islands:[{line:disc(0,-.4,5,24),top:25.8,moss:1,pines:1}],bridges:[]},
];
export const world=(p,[u,v])=>{const c=Math.cos(p.turn),s=Math.sin(p.turn);return [p.x+u*c+v*s,p.z-u*s+v*c];};
export function inside(pts,x,z){
  let r=false;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[c,d]=pts[j];if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)r=!r;}
  return r;
}
// A line with its corners rounded, in the frame of the pond, same turning sense as given
export function round(line){
  const out=[];
  line.forEach(([u,v,r],i)=>{
    if(!r)return out.push([u,v]);
    const [a,b]=line.at(i-1),[c,d]=line[(i+1)%line.length],p=Math.hypot(a-u,b-v),q=Math.hypot(c-u,d-v);
    const e=[(a-u)/p,(b-v)/p],f=[(c-u)/q,(d-v)/q],n=Math.max(3,Math.ceil(r*1.571/2.2));
    for(let k=0;k<=n;k++){const t=k/n*Math.PI/2,s=1-Math.sin(t),w=1-Math.cos(t);out.push([u+(e[0]*s+f[0]*w)*r,v+(e[1]*s+f[1]*w)*r]);}
  });
  return out;
}
// The soil lies on points STEP apart. Every point in the pond, islands as well, is water: [x, z, height]. The cells between water and land are covered by a strip of
// level earth, `rim` is the outer edge of these cells. Their dry points, `dry`, lie at the height of the bank.
export const STEP=10;
// What the bank carries: earth (34), or grass (2) east of `grass`. As in src/chunk-format.js
export const cover=(p,x)=>x>p.grass?2:34;
const SINK=2.8; // metres under water at the points beside land. The others lie .3 m under it, which sets the level of the water (extractSeoulLakes in src/streamer.js). It passes over ponds of less than 24 points: those have water of their own (`own`)
export function soil(p){
  // Long sides in steps of at most 9 m, which the strip of earth needs
  const pts=round(p.line).map(q=>world(p,q)).flatMap(([a,b],i,l)=>{const [c,d]=l[(i+1)%l.length],n=Math.ceil(Math.hypot(c-a,d-b)/9);return Array.from({length:n},(_,k)=>[a+(c-a)*k/n,b+(d-b)*k/n]);}),wet=new Set(),cells=new Set(),key=(i,j)=>i+','+j,X=pts.map(q=>q[0]),Z=pts.map(q=>q[1]);
  for(let i=Math.ceil(Math.min(...X)/STEP);i*STEP<=Math.max(...X);i++)for(let j=Math.ceil(Math.min(...Z)/STEP);j*STEP<=Math.max(...Z);j++)if(inside(pts,i*STEP,j*STEP))wet.add(key(i,j));
  // All along the bank the soil has to lie under water, whichever way a cell is cut in two. Where it does not, the nearest dry point gets wet as well.
  const under=(i,j)=>wet.has(key(i,j))?p.water-p.bank-SINK:0;
  for(let more=true;more;){
    more=false;
    pts.forEach(([a,b],n)=>{
      const [c,d]=pts[(n+1)%pts.length],m=Math.ceil(Math.hypot(c-a,d-b)/.5);
      for(let k=0;k<m;k++){
        const x=(a+(c-a)*k/m)/STEP,z=(b+(d-b)*k/m)/STEP,i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,h=[under(i,j),under(i+1,j),under(i,j+1),under(i+1,j+1)];
        const one=u+v<1?h[0]+(h[1]-h[0])*u+(h[2]-h[0])*v:h[3]+(h[2]-h[3])*(1-u)+(h[1]-h[3])*(1-v),two=u>v?h[0]+(h[1]-h[0])*u+(h[3]-h[1])*v:h[0]+(h[2]-h[0])*v+(h[3]-h[2])*u;
        if(Math.max(one,two)<p.water-p.bank-.2)continue;
        const near=([q,s])=>(q-x)**2+(s-z)**2,dry=[[i,j],[i+1,j],[i,j+1],[i+1,j+1]].filter(q=>!wet.has(key(...q))).sort((q,s)=>near(q)-near(s))[0];
        wet.add(key(...dry));more=true;
      }
    });
  }
  for(const k of wet){const [i,j]=k.split(',').map(Number);for(const a of [-1,0])for(const b of [-1,0])cells.add(key(i+a,j+b));}
  const dry=new Set();for(const k of cells){const [i,j]=k.split(',').map(Number);for(const a of [0,1])for(const b of [0,1])if(!wet.has(key(i+a,j+b)))dry.add(key(i+a,j+b));}
  const next=new Map(),edge=(a,b)=>next.set(key(...a),b);
  for(const k of cells){
    const [i,j]=k.split(',').map(Number);
    if(!cells.has(key(i,j-1)))edge([i,j],[i+1,j]);
    if(!cells.has(key(i+1,j)))edge([i+1,j],[i+1,j+1]);
    if(!cells.has(key(i,j+1)))edge([i+1,j+1],[i,j+1]);
    if(!cells.has(key(i-1,j)))edge([i,j+1],[i,j]);
  }
  const first=[...next.keys()][0],rim=[];
  for(let k=first;rim.length<=next.size;){const q=next.get(k);rim.push([q[0]*STEP,q[1]*STEP]);k=key(...q);if(k===first)break;}
  const shore=(i,j)=>[-1,0,1].some(a=>[-1,0,1].some(b=>!wet.has(key(i+a,j+b))));
  return {pts,rim,dry:[...dry].map(k=>k.split(',').map(v=>v*STEP)),wet:[...wet].map(k=>{const [i,j]=k.split(',').map(Number);return [i*STEP,j*STEP,p.water-(shore(i,j)?SINK:.3)];})};
}
// Height of the deck of a bridge at a share t of its length
export const deck=(p,b,t)=>{
  const from=p.islands[0].top,to=p.bank;
  return from+(to-from)*t+b.rise*4*t*(1-t)+(b.stone?.06:.12);
};
// What can be walked on, seen from the anchor of the palace model at x, y, z: rows for `plat` of a landmark
export function floors(land,x,y,z){
  const out=[];
  for(const p of PONDS)if(p.land===land){
    const at=q=>{const [a,b]=world(p,q);return [a-x,b-z];},{pts,rim}=soil(p),flat=(line,h)=>({pts:line,slope:[h-y,0,0]});
    // Earth between bank and soil: the rim and back along the edge of the pond
    const hole=pts.map(([a,b])=>[a-x,b-z]),out1=rim.map(([a,b])=>[a-x,b-z]);
    out.push(flat([...out1,out1[0],...[hole[0],...hole.slice().reverse()],out1[0]],p.bank+.03));
    for(const i of p.islands)out.push(flat(round(i.line).map(at),i.top));
    for(const b of p.bridges){
      const n=b.stone?2:12,[ax,az]=at(b.a),[bx,bz]=at(b.b),l=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/l,dz=(bz-az)/l,w=b.w/2,put=(t,k)=>[ax+dx*l*t-dz*w*k,az+dz*l*t+dx*w*k];
      for(let i=0;i<n;i++){
        const h=deck(p,b,i/n),g=(deck(p,b,(i+1)/n)-h)/(l/n),[sx,sz]=[ax+dx*l*i/n,az+dz*l*i/n];
        out.push({pts:[put(i/n,-1),put((i+1)/n,-1),put((i+1)/n,1),put(i/n,1)],slope:[h-y,g*dz,-sz,g*dx,-sx]});
      }
    }
  }
  return out;
}
