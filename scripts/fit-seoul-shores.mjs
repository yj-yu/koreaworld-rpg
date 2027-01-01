// Fit only the bank and grade touched by the listed streets. These
// elevations are estimates from the adjacent 10 m DEM, not survey Z.
// Keep tile halos identical. Rebuild bank-heights and check deck profiles
// after a new terrain release.
// Geometry references are OpenStreetMap ways, ODbL. See data credits.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {decodeTerrainTile,encodeTerrainTile,decodeTerrainOverview,encodeTerrainOverview} from '../src/chunk-format.js';
const {min,max,abs,hypot,round,floor}=Math;
const write=process.argv.includes('--write');
assert.ok(write!==process.argv.includes('--check'),'Use --write or --check');
const root=new URL('../public/chunks/',import.meta.url);
const areas=[
  [5680,-6150,5710,-6100],
  [-14170,-2270,-14070,-2190], [-5050,2540,-4980,2600],
  [8520,2680,8850,3020], [12180,4810,12480,5490],
  [8510,6870,9210,7190], [11320,-5520,11490,-5360],
  [4940,-1010,4980,-830], [4700,2440,4990,2660], [-11160,-190,-10930,-10],
];
// Dream Forest, Wolyeongji. The pavilion approach climbed 13 m in
// under 5 m. Interpolate from the dry landings (38.9 m at z=-6160,
// 38 m at z=-6090). Leave relief outside the footpath and pavilion.
// The line is an estimate from the packaged paths in chunk 11,-13.
const lakeWalk=[[5670,-6160],[5685,-6149],[5692,-6127],[5697,-6110],[5710,-6090]];
const rim=new Set([
  '5680,-6150','5690,-6150','5690,-6140','5700,-6140','5690,-6130',
  '5700,-6120','5700,-6110','5710,-6110','5700,-6100'
]);
function walkGrade(x,z) {
  let distance=Infinity;
  for(let i=1;i<lakeWalk.length;i++) {
    const [a,b]=lakeWalk[i-1],dx=lakeWalk[i][0]-a,dz=lakeWalk[i][1]-b;
    const t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    distance=min(distance,hypot(x-a-t*dx,z-b-t*dz));
  }
  return 38.9-.9*(z+6160)/70+.18*max(0,distance-6);
}

// The wet samples between these pairs rise several metres above both
// banks. Use the neighbouring channel on either side for the grade.
// Only the listed cells were checked against paths, decks and buildings.
const reaches=[
  // Near Peace Park
  [-7580,320,-7540,350, [[-7570,320],[-7570,330],[-7560,330],[-7550,330],[-7560,340],[-7550,340]]],
  // Near Dongjak-daero and Banpo Park
  [450,4970,470,4990, [[460,4970],[470,4970],[460,4980],[470,4980],[480,4980]]],
  [1100,7460,1120,7450, [[1110,7450],[1110,7460]]],
  // Three short reaches near Mabang-ro
  [5740,9760,5750,9740, [[5740,9750],[5750,9750]]],
  [5620,9930,5630,9910, [[5620,9920],[5630,9920]]],
  [5760,9730,5780,9700, [[5770,9710],[5780,9710],[5760,9720],[5770,9720]]],
];
const levels=new Map();
for(const [x,z,X,Z,points] of reaches) {
  const name='height_'+floor(x/1000)+'_'+floor(z/1000)+'.bin';
  const {heights:H,cover:C,n,x0,z0,cell}=decodeTerrainTile(fs.readFileSync(new URL(name,root)),1);
  const at=(u,v)=>(u-x0)/cell+n*(v-z0)/cell;
  const a=at(x,z),b=at(X,Z),dx=X-x,dz=Z-z;
  assert.ok(C[a]===3 && C[b]===3 && abs(H[b]-H[a])<=1.25,'Check stream ends '+name);
  for(const [u,v] of points) {
    const q=at(u,v);
    assert.equal(C[q],3,'Check water mask at '+u+','+v);
    const t=max(0,min(1,((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz)));
    levels.set(u+','+v,H[a]+(H[b]-H[a])*t);
    areas.push([u,v,u,v]);
  }
}

const samples=new Map(),changes=[];
const {terrain}=JSON.parse(fs.readFileSync(new URL('manifest.json',root)));
for(const id of terrain.tiles) {
  const [a,b]=id.split(',').map(Number);
  if(!areas.some(([x,z,X,Z])=>a*1000-20<=X && b*1000-20<=Z && a*1000+1020>=x && b*1000+1020>=z))continue;
  const name='height_'+a+'_'+b+'.bin',file=new URL(name,root),old=fs.readFileSync(file);
  const tile=decodeTerrainTile(Uint8Array.from(old).buffer);
  assert.ok(old.equals(Buffer.from(encodeTerrainTile(tile))));
  const {heights:H,cover:C,n,x0,z0,cell}=tile;
  for(let k=0;k<C.length;k++) {
    const x=x0+(k%n)*cell,z=z0+floor(k/n)*cell;
    let h=H[k],c=C[k];
    if(!areas.some(([u,v,U,V])=>x>=u && z>=v && x<=U && z<=V)) continue;

    // Jamsil, detention basin 418182329. In ordinary conditions it
    // contains outdoor pitches (Songpa sports facilities, key 5400).
    // The Tancheon floodplain south of the levee is left alone.
    if(x>=8580 && x<=9180 && z>=6910 && z<min(7170,7045+.267*(x-8580))) {
      if(c===3)c=2;
      const v=z-6915-.27*(x-8680);
      // Grade the recessed recreation ground without lowering its berm.
      if(x>=8640 && x<=9150 && v>=18 && v<=120 && z>=6915+1.49*(8680-x)) {
        const level=10.5+.004*max(0,x-8840);
        const room=.17*max(0,38-v,v-98,8660-x,x-9110);
        h=max(level-room,min(h,level+room));
      }
    }
    if(x>=8560 && x<=9210 && z>=6890 && z<=7180 && c!==3) {
      // Approach from the west and Dogok-ro 62-gil at the east end.
      // Clamp only near the edge of the roadway.
      function fit(X,Z,U,V,from,to,radius) {
        const dx=U-X,dz=V-Z;
        const t=max(0,min(1,((x-X)*dx+(z-Z)*dz)/(dx*dx+dz*dz)));
        const dist=hypot(x-X-t*dx,z-Z-t*dz);
        const y=from+t*(to-from),relief=.24*max(0,dist-8);
        if(dist<=radius)h=max(y-relief,min(h,y+relief));
      }
      fit(9158,7030,9177,7097,15.7,15.1,32);
      fit(9177,7097,9189,7146,15.1,16.4,32);
    }

    // Dogok-ro curves away from the west bank of the detention basin.
    // The measured alignments share the east junction. The lower return
    // lane (OSM 1384102034) passes under both bridge directions.
    if(x>=8510 && x<=8700 && z>=6870 && z<=7030 && c!==3) {
      const s=(8656-x)*.775+(z-6927)*.632;
      const t=(x-8656)*.632+(z-6927)*.775;
      const along=s<46 ? 15.25+.036*s : max(12.9,16.906-.109*(s-46));
      const base=along+.082*max(0,-t-14);
      const d=hypot(max(0,-s-26,s-113),max(0,-t-26,t-12-.13*max(0,s)));
      if(d<30)h=max(base-.12*d,min(base+.12*d,h));
      // Dogok-ro 61-gil joins the bend just above the lower passage.
      // Smooth the descent across the full width of both arms.
      const turn=hypot(max(0,8530-x,x-8556),max(0,6940-z,z-6978));
      if(turn<22) {
        const y=14.64-.05*(x-8548)-.07*(z-6974);
        h=max(y-.089*turn,min(h,y+.089*turn));
      }
    }

    // Sinnae-yeok-ro 3-gil. The area is an infiltration basin, way
    // 1068776871, without a permanent lake against the carriageway.
    if(x>=11340 && x<=11470 && z>=-5500 && z<=-5380 && c===3)c=2;

    // The road alongside Jeongneungcheon crosses a depression at the
    // rasterised stream edge. Retain the channel and both viaducts.
    if(z>=-1000 && z<=-840 && c!==3) {
      if(x===4960)h=15.4;
      if(x===4950)h=max(15.6,min(16.1,h));
    }

    // The two lobes of the Seoul Forest pond are a single water body
    // (668917855). Anchor both to the low eastern surface, and merge the
    // north and west bank into the grade of path 1302873947.
    if(x>=4710 && x<=4980 && z>=2450 && z<=2650) {
      const d=hypot(max(0,4790-x,x-4850),max(0,2530-z,z-2590));
      if(c===3 && x>=4790 && x<=4850 && z>=2530 && z<=2590)h=15;
      if(c!==3 && d<76)h=max(h,15.4-.085*max(0,d-14));
    }

    // The DEM contains steep pits next to the waterfront stages at
    // Ilgam and Mongchon. Hold each lake at its median raster elevation
    // and ease the paths to the adjacent banks, across tile boundaries.
    if(x>=8550 && x<=8780 && z>=2690 && z<=3010 && c===3)h=15;
    if(x>=12240 && x<=12470 && z>=4820 && z<=5480 && c===3)h=13.6;
    if(c!==3) {
      // Ilgam Lake, way 367251131.
      const d=hypot(max(0,8750-x,x-8790),max(0,2780-z,z-2830));
      if(d<=55)h=max(16-.11*d,min(h,16.4+.22*d));
      // Mongchon Lake, the ring on the west bank (239950161) and
      // the promenade leading to the south (239950160).
      const r=hypot(max(0,12260-x,x-12290),max(0,5190-z,z-5240));
      if(r<=56)h=max(14.4-.12*r,min(h,14.8+.19*r));
    }

    // Guam Park pond 469283399 is separate from the Han channel.
    // Keep the short pedestrian crossing 839215353 level across the
    // narrow north-western inlet, with the plaza on the dry bank.
    if(x>=-11160 && x<=-10930 && z>=-190 && z<=-10) {
      const pond=x>=-11100 && x<=-10990 && z>=-140 && z<=-50;
      if(x===-11080 && z===-130 || x===-11090 && z===-140)c=3;
      if(c===3 && pond)h=9.7;
      else if(c!==3) {
        const a=max(0,-11100-x,x+11000),b=max(0,-140-z,z+60);
        const d=hypot(a,b);
        if(d<=48)h=max(10.2-.13*max(0,d-12),min(10.4+.20*max(0,d-10),h));
      }
    }

    // The paired north-bank cycle and pedestrian paths (306332028
    // and 306332027) run between two elevated expressway decks. Reject
    // isolated deck elevations in the DEM at the approach.
    if(x>=-5050 && x<=-4980 && z>=2540 && z<=2600 && c!==3) {
      const d=hypot(max(0,-5030-x,x+5000),max(0,2560-z,z-2580));
      const y=11.85+.036*(x+5000);
      h=max(y-.20*d,min(h,y+.22*d));
    }

    // Gangseo wetland, way 835220338. Keep the channel cells intact.
    // Set the banks from the dry ends of the pedestrian crossing.
    if(x>=-14170 && x<=-14070 && z>=-2270 && z<=-2190 && c!==3) {
      const d=hypot(max(0,-14140-x,x+14110),max(0,-2250-z,z+2220));
      const y=8.3-.012*(x+14120);
      if(d<24)h=max(y-.16*d,min(y+.22*d,h));
    }

    if(rim.has(x+','+z)) {
      assert.notEqual(c,3,'Check Wolyeongji shoreline');
      const grade=walkGrade(x,z);
      if(h>grade+4)h=grade;
    }
    const level=levels.get(x+','+z);
    if(level!==undefined && h>level+4) {
      assert.equal(c,3,'Check shared water mask at '+x+','+z);
      h=level;
    }
    const key=x+','+z,y=round(h*10)/10;
    if(samples.has(key))assert.deepEqual([c,y],samples.get(key),'Seam '+key);
    samples.set(key,[c,y]);
    H[k]=y;C[k]=c;
  }
  const data=Buffer.from(encodeTerrainTile(tile));
  if(!old.equals(data))changes.push([file,data]);
}
// The last dry corner is also a vertex of the 100 m overview.
// Synchronise only the copy that carries the original false peak.
const viewFile=new URL('terrain_overview.bin',root),viewBytes=fs.readFileSync(viewFile);
const view=decodeTerrainOverview(viewBytes);
const q=(5700-view.x0)/view.cell+(-6100-view.z0)/view.cell*view.nx;
const [,height]=samples.get('5700,-6100');
if(abs(view.heights[q]-height)>.01) {
  assert.ok(abs(view.heights[q]-49.1)<.01,'Recheck Wolyeongji overview');
  view.heights[q]=height;
  changes.push([viewFile,Buffer.from(encodeTerrainOverview(view))]);
}
if(write)for(const [file,data] of changes)fs.writeFileSync(file,data);
else assert.ok(!changes.length,'Rebuild the road approaches along the shoreline');
console.log('Bank approaches',samples.size,'terrain samples,',changes.length,'changed tiles');
