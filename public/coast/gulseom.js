// Gulseom, the high rock just north of Oryukdo light. Coordinates are east
// and south of the station in metres. OSM way 475833894 (© OpenStreetMap
// contributors, ODbL), with four long edges split. Heights below the
// published 68 m summit and the vegetation boundary are photo estimates.

// Coast x,z and the corresponding dry shoulder x,z,height, clockwise.
const coast = [
  [56.9,-132.7,50,-125,14], [61,-126.4,50,-121,19],
  [57.6,-113,48,-107,44], [64.7,-105,55,-101,39],
  [69.6,-106.8,55,-100,38], [75.5,-101,59,-98,32],
  [72,-96.4,57,-97,35], [69.4,-95.8,55,-96,37],
  [68.2,-93.7,53,-95,38], [64.2,-91.8,51,-93,45],
  [60.6,-84.4,49,-80,44], [67.5,-86.7,52,-80,37],
  [72.3,-79.6,57,-78,25], [62.5,-70,53,-77,29],
  [54.8,-68.6,49,-76,31], [49.4,-71.4,43,-79,48],
  [38.8,-64.3,33,-69,47], [28.2,-57.2,25,-65,44],
  [21.1,-55.5,15,-62,48], [17.9,-48.9,12,-54,37],
  [14.5,-40.3,7,-45,28], [9.5,-32.6,4,-40,17],
  [6.5,-31.3,0,-38,14], [2.8,-32.3,-2,-40,21],
  [0.4,-28.8,-4,-37,17], [-12.2,-29.9,-8,-38,20],
  [-12,-33.3,-8,-41,26], [-18.4,-36.3,-17,-45,27],
  [-27.7,-37.4,-24,-44,14], [-29.7,-40.2,-26,-47,17],
  [-33.7,-39.6,-29,-46,13], [-36.9,-40.7,-32,-47,16],
  [-37.9,-43.3,-33,-50,17], [-43,-44.2,-38,-51,15],
  [-46.1,-48.7,-40,-55,13], [-50.1,-49.1,-45,-56,8],
  [-54.1,-58.9,-46,-59,9], [-45.2,-73.9,-38,-70,20],
  [-37.9,-79.5,-31,-76,22], [-37.6,-88.1,-30,-92,24],
  [-49.2,-92.7,-41,-98,21], [-51.6,-99.1,-44,-101,17],
  [-51,-109.2,-44,-104,19], [-41.3,-112.2,-38,-106,23],
  [-30.1,-120.3,-26,-113,27], [-19,-128.5,-18,-119,31],
  [-13,-127,-11,-119,37], [-5.3,-135.7,-3,-124,33],
  [6.4,-132.5,9,-124,39], [18.1,-129.3,18,-120,43],
  [31.1,-131.9,28,-119,45], [44.2,-134.5,41,-126,25],
];

// Called only while painting the local terrain. A positive 10 m sample
// must leave room for an adjacent cell to slope down before the tide line.
export function gulGround(x,z) {
  if (x < -55 || x > 76 || z < -136 || z > -28) return null;
  let inside=false, d=Infinity, a=coast.at(-1);
  for (const b of coast) {
    const dx=b[0]-a[0], dz=b[1]-a[1], u=x-a[0], v=z-a[1];
    if ((a[1]>z)!==(b[1]>z) && u<dx*v/dz) inside=!inside;
    // Radius of the largest axis-aligned square clear of this edge.
    const w=Math.abs(dx), h=Math.abs(dz);
    d=Math.min(d,Math.max(Math.abs(u-dx*.5)-w*.5, Math.abs(v-dz*.5)-h*.5,
      Math.abs(dx*v-dz*u)/(w+h)));
    a=b;
  }
  if (!inside) return null;
  const along=(x-34)*.86-(z+98)*.5, across=(x-34)*.5+(z+98)*.86;
  const ridge=64-Math.max(-.62*along,1.34*along)-.44*Math.abs(across);
  const cleft=16+1.2*Math.abs(x+25)+.45*Math.abs(z+88);
  return Math.max(0,Math.min((d-10.25)*5.25,ridge,cleft));
}

// Add only triangles. Reuse the station's material, position and lifetime.
export function gulRock({face},X,Z) {
  const point=(x,z,y)=>[X+x,y,Z+z];
  const {sin,cos}=Math;
  const grain=(i,j)=>sin(i*17.41+j*9.2)*cos(i*5.73-j*16.23);
  const wet=[0x393c39,0x464740,0x515249,0x3f433f];
  const ledge=[0x766c59,0x867d68,0x88816d,0x696457];
  const rock=[0x958e7c,0xc5bba7,0x90816f,0xada38d];
  const dry=[0xc5b99f,0xc9bda6,0x9b957d,0xd4c8ad];
  const pale=[0xe2d7c1,0xede4d1,0xd7cbb2,0xdccfb7];
  const grass=[0x898348,0x6b7136,0x948c51,0x757a4b];
  const lichen=[0x9b906c,0x8c875f,0x9f996c,0x988f71];
  function chip(a,b,c,i,j) {
    const x=(a[0]+b[0]+c[0])/3-X, z=(a[2]+b[2]+c[2])/3-Z;
    const y=(a[1]+b[1]+c[1])/3;
    const q=grain(i,j), cleft=x < -14 && Math.abs(z+84)<6;
    const green=j>=7 && y>18 && x<18+9*q && (z < -92 || (z < -53+7*q && x > -18));
    let row=rock;
    if ((j===2 && q<.7) || cleft) row=ledge;
    else if (green) row=q<.18 ? grass : lichen;
    else if (x>19 && y>43+q*8) row=pale;
    else if (j===5) row=ledge;
    else if (y>25+q*9) row=dry;
    face(a,b,c,c,row[Math.floor(13+q*9+i)%4]);
  }
  // A narrow wave-cut shelf below the fractured faces. Keep the slopes
  // irregular across each bed, including the incised western cleft.
  const ribs=coast.map(([x,z,u,v,h],i)=>{
    const p=(t,y)=>point(x+(u-x)*t,z+(v-z)*t,y);
    const a=grain(i,2), b=grain(i,4), c=grain(i,6);
    const rim=p(.14+.05*b,3.22+1.22*a);
    // A second ledge crosses the two tall, broad faces.
    const seam=(i>=14&&i<=20)||i>=46 ? p(.23+.03*c,4.4+.11*h+c) : rim;
    return [
      p(0,-1.8), p(0,1.57+1.02*a), rim, seam,
      p(.34+.07*b,2.7+.36*h+a),
      p(.52+.08*c,3.23+.39*h+a), p(.7+.11*a,1.8+.69*h+b), p(1,h),
    ];
  });
  for (let i=0;i<ribs.length;i++) {
    const a=ribs[i], b=ribs[(i+1)%ribs.length];
    face(a[0],a[1],b[1],b[0],wet[i%4]);
    for (let j=2;j<a.length;j++) {
      if (a[j-1]!==a[j]) chip(a[j-1],a[j],b[j],i,j);
      if (b[j-1]!==b[j]) chip(a[j-1],b[j],b[j-1],i+51,j);
    }
  }
  // The two western spurs and their saddle rise into a pale eastern crest.
  // The first 52 indices in this triangulation reuse the cliff shoulders.
  const ridge=[
    [-36,-60,22], [-25,-56,27], [-18,-63,33], [-16,-50,30],
    [-3,-49,36], [-26,-71,31], [-15,-76,35], [-16,-86,29],
    [-25,-88,18], [-36,-101,26], [-25,-100,29], [-18,-109,33],
    [-11,-97,37], [-5,-115,41], [-2,-87,42], [-5,-64,44],
    [1,-73,45], [7,-56,45], [11,-68,54], [20,-77,58],
    [15,-87,55], [10,-97,57], [5,-106,48], [15,-114,50],
    [23,-99,58], [34,-108,64], [27,-86,63], [32,-78,58],
    [38,-87,64], [44,-95,59], [45,-111,52], [37,-117,48],
    [34,-99,68], [40,-102,63], [23,-110,57.5], [44,-116,42],
    [42,-87,56], [8,-83,51], [-3,-96,43], [-4,-106,44],
    [3,-98,48], [44,-121,30], [-25,-82,20], [13,-81,55],
    [-6,-81,39], [3,-116,45], [-9,-55,37], [35,-121,38],
    [7,-91,52], [-22,-94,28], [-11,-105,35], [-12,-59,39],
    [43,-111,53], [18,-69,52], [48,-100,52], [3,-61,47],
    [-14,-67,37], [-9,-84,35], [10,-116,46], [17,-106,57],
    [-1,-55,42], [-11,-90,34], [29,-112,59], [3,-50,39],
    [31,-95,65], [-5,-73,39], [-30,-63,28], [40,-82,54],
    [22,-91,58], [34,-79,59], [11,-105,56], [39,-112,54],
    [45,-100,54], [33,-115,53],
  ];
  const crown=ribs.map(a=>a.at(-1)).concat(ridge.map(p=>point(...p)));
  // Each fan lists a centre followed by adjoining points around it.
  const fans=[
    [55,26,27,29,53,54,103,98,56,26], [73,92,74,122,111,76,120,72,100,92], [52,53,32,33,34,36,37,118,53],
    [57,37,38,94,58,108,54,118,37], [62,101,39,61,44,63,102,64,101], [67,68,107,112,98,103,108,117,68],
    [71,16,17,105,95,72,78,79,16], [77,84,76,86,114,125,123,85,84], [80,121,78,116,84,81,88,119,121],
    [91,90,64,102,65,97,74,92,90], [106,2,3,4,8,9,81,124,2], [115,20,21,23,56,112,69,19,20],
    [59,60,101,113,109,58,94,60], [66,89,96,109,113,90,100,89], [87,93,1,82,104,123,83,93],
    [110,48,49,75,122,74,97,48], [15,16,121,119,88,10,14], [18,19,69,107,70,105,17],
    [50,51,99,125,114,86,49], [68,117,96,89,95,70,107], [85,123,104,2,124,81,84],
    [46,47,65,102,63,45], [61,39,40,41,43,44], [93,83,99,51,0,1],
    [4,5,6,7,8], [11,12,13,14,10], [26,56,23,24,25],
    [32,53,29,30,31], [39,101,60,94,38], [58,109,96,117,108],
    [75,49,86,111,122], [116,78,120,76,84], [2,104,82,1],
    [9,10,88,81], [47,48,97,65], [64,90,113,101],
    [72,95,89,100], [79,78,121,16], [83,123,125,99],
    [21,22,23], [27,28,29], [34,35,36],
    [41,42,43], [44,45,63], [53,118,54],
    [54,108,103], [56,98,112], [69,112,107],
    [70,95,105], [72,120,78], [76,111,86],
    [90,92,100],
  ];
  for (const fan of fans) {
    for (let i=2;i<fan.length;i++) {
      const a=fan[0], b=fan[i-1], c=fan[i];
      chip(crown[a],crown[c],crown[b],a+b+c,8);
    }
  }
}
