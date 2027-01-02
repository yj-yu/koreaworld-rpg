// Check each booth, poster case, post box, map, crossing and bicycle lot in the packed world. Keep the nearest lane
// walkable and make sure moving away releases both render and contact data.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { BackSide } from 'three';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { placeCivic } from '../src/civic-props.js';
import { streetSampler } from '../scripts/north/street-sampler.mjs';
import { createScenery as posters } from '../public/app-ext/north-posters.js';
import { createScenery as parking } from '../public/app-ext/north-cycle-parking.js';
import { createScenery as roadside } from '../public/app-ext/north-nampho-workbench.js';
import { createScenery as refreshments } from '../public/app-ext/north-nampho-stand.js';
import { createScenery as foodRow } from '../public/app-ext/north-sariwon-street.js';
import { createScenery as hotelGuide } from '../public/app-ext/north-hotel-guide.js';
import { kaesongExit } from '../public/app-ext/north-world.js';
import { createScenery as exitBoards } from '../public/app-ext/north-kaesong-gantry.js';
import { createScenery as guide } from '../public/app-ext/north-koryo-map.js';
import { createScenery as mail } from '../public/app-ext/north-postboxes.js';
import { createScenery as furrows } from '../public/app-ext/north-furrows.js';
import { N, seaMap } from '../public/nature/sea.js';
import { createScenery as waterfront } from '../public/app-ext/north-chongjin-lake.js';
import { site as sinhung } from '../public/app-ext/north-sinhung-form.js';
import { harvestYard } from '../public/app-ext/north-world.js';
import { createScenery as dryingYard } from '../public/app-ext/north-kaesong-harvest.js';
import { countrySchool } from '../public/app-ext/north-world.js';
import { createScenery as schoolGates } from '../public/app-ext/north-schoolyard-gates.js';
import { createScenery as restaurant } from '../public/app-ext/north-sinhung-street.js';
import { jangsusan } from '../public/app-ext/north-world.js';
import { createScenery as hotelCourt } from '../public/app-ext/north-jangsusan-yard.js';
import { kilju } from '../public/app-ext/north-world.js';
import { createScenery as streamBridge } from '../public/app-ext/north-kilju.js';
import { paddyLane } from '../public/app-ext/north-world.js';
import { createScenery as oxCart } from '../public/app-ext/north-gaepung-lane.js';
import { fuelCourts } from '../public/app-ext/north-world.js';
import { createScenery as loadCourt } from '../public/app-ext/north-fuel-court.js';
import { fishSoup } from '../public/app-ext/north-world.js';
import { createScenery as loadBroth } from '../public/app-ext/north-hamhung-turn.js';
import { jadeRow } from '../public/app-ext/north-world.js';
import { createScenery as rajinShops } from '../public/app-ext/north-rajin-front.js';
import { hoeryongTurn } from '../public/app-ext/north-world.js';
import { createScenery as turnScene } from '../public/app-ext/north-hoeryong-walk-street.js';
import { foodStreet } from '../public/app-ext/north-world.js';
import { createScenery as noodleHouse } from '../public/app-ext/north-hoeryong-row.js';
import { pasture } from '../public/app-ext/north-world.js';
import { createScenery as sheepFarm } from '../public/app-ext/north-sepho-pasture.js';
import { namphoLane } from '../public/app-ext/north-world.js';
import { createScenery as namphoPupils } from '../public/app-ext/north-nampho-gate.js';
import { unjongPitch } from '../public/app-ext/north-world.js';
import { tasting } from '../public/app-ext/north-unjong-table.js';
import { pukan } from '../public/app-ext/north-world.js';
import { createScenery as tileLane } from '../public/app-ext/north-pukan-lane.js';
import { ragwon } from '../public/app-ext/north-world.js';
import { createScenery as fishingBay } from '../public/app-ext/north-ragwon-bay.js';
import { pujon } from '../public/app-ext/north-world.js';
import { createScenery as highlands } from '../public/app-ext/north-pujon-farm.js';
import { hyoksin } from '../public/app-ext/north-world.js';
import { createScenery as morning } from '../public/app-ext/north-hyoksin-apron.js';
import { sokhyon } from '../public/app-ext/north-world.js';
import { createScenery as sokhyonStand } from '../public/app-ext/north-sokhyon-stand.js';
import { jangja } from '../public/app-ext/north-world.js';
import { createScenery as landing } from '../public/app-ext/north-jangja-quay.js';
import { onjong } from '../public/app-ext/north-world.js';
import { createScenery as yangdokRow } from '../public/app-ext/north-onjong-lane.js';
import { plots as onjongPlots,wing as onjongWing } from '../public/app-ext/north-onjong-plots.js';
import { tungam } from '../public/app-ext/north-world.js';
import { createScenery as teaHill } from '../public/app-ext/north-tungam-hill.js';
import { routes as teaPaths } from '../public/app-ext/north-tungam-trail.js';
import { insam } from '../public/app-ext/north-world.js';
import { createScenery as insamPlot } from '../public/app-ext/north-insam-plot.js';
import { ways as insamWays } from '../public/app-ext/north-insam-footway.js';
import { kumgol } from '../public/app-ext/north-world.js';
import { createScenery as kumgolSlope } from '../public/app-ext/north-kumgol-slope.js';
import { lots as kumgolLots, rise as kumgolRise } from '../public/app-ext/north-kumgol-blocks.js';
import { flight as kumgolSteps } from '../public/app-ext/north-kumgol-stairs.js';
import { chilbo } from '../public/app-ext/north-world.js';
import { createScenery as chilboVillage } from '../public/app-ext/north-chilbo-village.js';
import { home as chilboHome } from '../public/app-ext/north-chilbo-houses.js';
import { court as chilboCourt } from '../public/app-ext/north-chilbo-wall.js';
import { createScenery as chilboPlay } from '../public/app-ext/north-chilbo-play.js';
import { X as courtX,Z as courtZ,H as courtH } from '../public/app-ext/north-chilbo-clay.js';
import { taechon } from '../public/app-ext/north-world.js';
import { createScenery as taechonView } from '../public/app-ext/north-taechon-street.js';
import { row as taechonRows } from '../public/app-ext/north-taechon-row.js';
import { kowon } from '../public/app-ext/north-world.js';
import { createScenery as kowonShops } from '../public/app-ext/north-kowon-fronts.js';
import { lot as kowonLot } from '../public/app-ext/north-kowon-row.js';
import { portals as kowonDoors } from '../public/app-ext/north-kowon-landing.js';
import { createScenery as kowonCourt } from '../public/app-ext/north-kowon-activity.js';
import { unhung } from '../public/app-ext/north-world.js';
import { createScenery as unhungView } from '../public/app-ext/north-unhung-nursery.js';
import { createScenery as unhungStock } from '../public/app-ext/north-unhung-stock.js';
import { myongsasimni } from '../public/app-ext/north-world.js';
import { createScenery as myongsasimniView } from '../public/app-ext/north-myongsasimni-concourse.js';
import { songgok } from '../public/app-ext/north-world.js';
import { createScenery as songgokView } from '../public/app-ext/north-songgok-orchard.js';
import { createScenery as chongjinView } from '../public/app-ext/north-chongjin-forecourt.js';
import { sabong } from '../public/app-ext/north-world.js';
import { createScenery as sabongView } from '../public/app-ext/north-sabong-stop.js';
import { munak } from '../public/app-ext/north-world.js';
import { createScenery as munakView } from '../public/app-ext/north-munak-lane.js';
import { hwangju } from '../public/app-ext/north-world.js';
import { createScenery as apiaryView } from '../public/app-ext/north-hwangju-apiary.js';
import { tongchon } from '../public/app-ext/north-world.js';
import { createScenery as tongchonView } from '../public/app-ext/north-tongchon-lane.js';
import { openings as raksanGates } from '../public/app-ext/north-raksan-lines.js';
import { raksan } from '../public/app-ext/north-world.js';
import { createScenery as raksanView } from '../public/app-ext/north-raksan-lane.js';
import { pochon } from '../public/app-ext/north-world.js';
import { createScenery as pochonView } from '../public/app-ext/north-pochon-yard.js';
import { songo } from '../public/app-ext/north-world.js';
import { createScenery as songoView } from '../public/app-ext/north-songo-yard.js';
import { createScenery as kujuYard } from '../public/app-ext/north-kuju-yard.js';
import { jongju } from '../public/app-ext/north-world.js';
import { createScenery as jongjuView } from '../public/app-ext/north-jongju-yard.js';
import { restaurantRow } from '../public/app-ext/north-world.js';
import { createScenery as restaurantView } from '../public/app-ext/north-changgwang-yard.js';
import { phungdok } from '../public/app-ext/north-world.js';
import { createScenery as phungdokView } from '../public/app-ext/north-phungdok-yard.js';
import { homes as phungdokLots } from '../public/app-ext/north-phungdok-plans.js';
import { gates as phungdokGates } from '../public/app-ext/north-phungdok-walls.js';
import { pegae } from '../public/app-ext/north-world.js';
import { lodges } from '../public/app-ext/north-pegae-parcels.js';
import { createScenery as summitView } from '../public/app-ext/north-pegae-crest.js';
import { createScenery as descentView } from '../public/app-ext/north-pegae-descent.js';
import { createScenery as pegaeView } from '../public/app-ext/north-pegae-yard.js';
import { sasum } from '../public/app-ext/north-world.js';
import { createScenery as sasumView } from '../public/app-ext/north-sasum-lane.js';
import { changsonggak } from '../public/app-ext/north-world.js';
import { createScenery as courtView } from '../public/app-ext/north-changsonggak-lane.js';
import { kumyaLane } from '../public/app-ext/north-world.js';
import { createScenery as kumyaCart } from '../public/app-ext/north-kumya-lane.js';
import { locate as kumyaAt,lap as kumyaLap } from '../public/app-ext/north-kumya-loop.js';
import { sunchonLane } from '../public/app-ext/north-world.js';
import { createScenery as ryonphoView } from '../public/app-ext/north-sunchon-lane.js';
import { rajinHall } from '../public/app-ext/north-world.js';
import { createScenery as martView } from '../public/app-ext/north-mart-room.js';
import { rows as chonsamRows } from '../public/app-ext/north-chonsam-rows.js';
import { chonsamLane } from '../public/app-ext/north-world.js';
import { createScenery as chonsamView } from '../public/app-ext/north-chonsam-lane.js';
import { kangbukLane } from '../public/app-ext/north-world.js';
import { createScenery as kangbukTrim } from '../public/app-ext/north-kangbuk-court.js';
import { createScenery as riverside } from '../public/app-ext/north-kimchaek-river.js';
import { squareDesk } from '../public/app-ext/north-world.js';
import { createScenery as phoneDesk } from '../public/app-ext/north-square-telephones.js';
import { createScenery as tiledHomes } from '../public/app-ext/north-kimchaek-lane.js';
import { createScenery as beach } from '../public/app-ext/north-beach.js';
import { roadDepth } from '../src/surface-highlights.js';
import { harrowSite } from '../public/app-ext/north-world.js';
import { createScenery as harrowScene } from '../public/app-ext/north-paddy-road.js';
import { ricePaths } from '../public/app-ext/north-world.js';
import { createScenery as loadRice } from '../public/app-ext/north-rice-fields.js';
import { samjigang } from '../public/app-ext/north-world.js';
import { createScenery as paddy } from '../public/app-ext/north-samjigang.js';
import { createScenery as rice } from '../public/app-ext/north-migok.js';
import { createScenery as apples } from '../public/app-ext/north-kosan.js';
import { createScenery as picking } from '../public/app-ext/north-apple-picker.js';
import { createScenery as beds, plots } from '../public/app-ext/north-kitchen-gardens.js';
import { eojeok } from '../public/app-ext/north-world.js';
import { createScenery as riverFlats } from '../public/app-ext/north-eojeok.js';
import { sindo } from '../public/app-ext/north-world.js';
import { createScenery as marsh } from '../public/app-ext/north-sindo.js';
import { createScenery as yard } from '../public/app-ext/north-yard.js';
import { createScenery as hut } from '../public/app-ext/north-chimchon.js';
import { createCrossings } from '../public/props-ext/level-crossings.js';
import { chongsanStore } from '../public/app-ext/north-world.js';
import { musuStore, hadanQuay, wihwaFarm } from '../public/app-ext/north-world.js';
import { musanCentre } from '../public/app-ext/north-world.js';
import { createScenery as musanShops } from '../public/app-ext/north-musan-centre.js';
import { musanMarket } from '../public/app-ext/north-world.js';
import { createScenery as musanStalls } from '../public/app-ext/north-musan-stalls.js';
import { createScenery as musuFuel } from '../public/app-ext/north-musu-fuel.js';
import { createScenery as queueAtMusu } from '../public/app-ext/north-musu.js';
import { createScenery as riverShops } from '../public/app-ext/north-hadan.js';
import { createScenery as greenhouses } from '../public/app-ext/north-wihwa.js';
import { createScenery as avenue } from '../public/app-ext/north-chongbong.js';
import { taechong } from '../public/app-ext/north-world.js';
import { createScenery as chongsan } from '../public/app-ext/north-chongsan.js';
import { store, sheds, blueDoors, whiteDoors } from '../public/app-ext/north-chongsan-line.js';
import { createScenery as unpha } from '../public/app-ext/north-taechong.js';
import { hwado } from '../public/app-ext/north-world.js';
import { createScenery as saltPans } from '../public/app-ext/north-hwado.js';
import { hotel as huichon } from '../public/app-ext/north-huichon-form.js';
import { createScenery as hotelWalk } from '../public/app-ext/north-huichon-street.js';
import { namyang } from '../public/app-ext/north-world.js';
import { createScenery as threshing } from '../public/app-ext/north-namyang.js';
import { createScenery as wallSet, courtyards } from '../public/app-ext/north-songhak-walls.js';
import { createScenery as gardenWalls, plots as gardens, lanes, rows } from '../public/app-ext/north-ryonpho-gardens.js';
import { createScenery as fanSquare } from '../public/app-ext/north-hyesan-fans-square.js';
import { angle as fanAngle } from '../public/app-ext/north-hyesan-fans-fold.js';
import { createScenery as stationCarts } from '../public/app-ext/north-hyesan-handcarts.js';
import { practicePark } from '../public/app-ext/north-world.js';
import { createScenery as practiceScene } from '../public/app-ext/north-onsong-park.js';
import { createScenery as majonBeach } from '../public/app-ext/north-majon-beach.js';
import { createScenery as farmPort } from '../public/app-ext/north-sinpho.js';
import { createScenery as boatPier } from '../public/app-ext/north-bipa-pier.js';
import { createScenery as villageYards } from '../public/app-ext/north-rajin-yards.js';
import { tanchonStation } from '../public/app-ext/north-world.js';
import { createScenery as atTanchon } from '../public/app-ext/north-tanchon-platform.js';
import { createScenery as fishing } from '../public/app-ext/north-rajin-landing.js';
import { coachYard } from '../public/app-ext/north-world.js';
import { createScenery as loadYard } from '../public/app-ext/north-pyongsong-turn.js';
import { wellCourts } from '../public/app-ext/north-world.js';
import { createScenery as wellScene } from '../public/app-ext/north-well-courts.js';
import { jongphyong as fieldLane } from '../public/app-ext/north-world.js';
import { createScenery as fieldView } from '../public/app-ext/north-jongphyong-turn.js';
import { unbong as unbongYard } from '../public/app-ext/north-world.js';
import { createScenery as unbongView } from '../public/app-ext/north-unbong-court.js';
import { taehongdan } from '../public/app-ext/north-world.js';
import { createScenery as potatoes } from '../public/app-ext/north-taehongdan.js';
import { createScenery as rimhanCourts } from '../public/app-ext/north-rimhan-courts.js';
import { landmarkContacts } from '../public/app-ext/pyongyang.js';
import { jangdokBank } from '../public/app-ext/north-world.js';
import { createScenery as shoalScene } from '../public/app-ext/north-foreshore-pools.js';
import { createScenery as posang } from '../public/app-ext/north-posang.js';
import { manpoCargo } from '../public/app-ext/north-world.js';
import { createScenery as cargoView } from '../public/app-ext/north-manpo-yard.js';
import { createScenery as manpo } from '../public/app-ext/north-manpo.js';
import { haeanPlay } from '../public/app-ext/north-world.js';
import { createScenery as parkScene } from '../public/app-ext/north-haean-play.js';
import { createScenery as haean } from '../public/app-ext/north-haean.js';
import { hotelSteps, taebong } from '../public/app-ext/north-world.js';
import { createScenery as squareAtHotel } from '../public/app-ext/north-haeju-square.js';
import { createScenery as stepsAtHotel } from '../public/app-ext/north-haeju-steps.js';
import { createScenery as readingWalk } from '../public/app-ext/north-reading-walk.js';
import { createScenery as pavilion } from '../public/app-ext/north-taebong.js';
import { rimhanLane } from '../public/app-ext/north-world.js';
import { posangField, manpoHomes, haeanGate, rajinLanding, shoreYards, majon, bipaPier, phungo, ryonphoGardens, chongbongWalk, jungphyongGreen, chimchon, stockyard, kitchenGardens, kosan, migok, washingStones, tiledLane, chongjinBeach, chongjinLake, kioskSites, posterSites, cycleLots, postBoxes, museumPlan, songhak } from '../public/app-ext/north-world.js';
import { sinanju } from '../public/app-ext/north-world.js';
import { createScenery as stationSquare } from '../public/app-ext/north-sinanju-square.js';
import { createScenery } from '../public/app-ext/north-kiosks.js';

const read=path=>readFileSync(new URL('../public/'+path,import.meta.url));
const manifest=JSON.parse(read('chunks/manifest.json'));
const savedFetch=globalThis.fetch,savedDoc=globalThis.document;
function measure(scene,painted=true,activeOnly=false,park=false){
  let tris=0,bytes=0,released=0;
  const material=scene.isMesh?scene.material:scene.children[0].material;
  if(painted){
    const {width,height}=material.map.image;
    bytes+=Math.ceil(width*height*4*4/3);
    material.map.addEventListener('dispose',()=>released++);
  }else assert.equal(material.map,null);
  material.addEventListener('dispose',()=>released++);
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    if(mesh.isInstancedMesh){
      bytes+=mesh.instanceMatrix.array.byteLength+mesh.instanceColor.array.byteLength;
      mesh.addEventListener('dispose',()=>released++);
    }
    assert.equal(mesh.material,material);
    const geo=mesh.geometry;
    geo.addEventListener('dispose',()=>released++);
    tris+=geo.index.count/3*(mesh.isInstancedMesh?mesh.count:1);
    for(const buf of [geo.index,...Object.values(geo.attributes)])bytes+=buf.array.byteLength;
    const {position,normal,uv,color}=geo.attributes;
    if(park){
      assert.equal(material.flatShading,true);
      assert.equal(normal,undefined);
      if(mesh.isSkinnedMesh){
        // Keep the local coordinates of the hands and fish when binding.
        assert.ok(position.array instanceof Float32Array);
        assert.ok(color.array instanceof Uint16Array);
        assert.equal(geo.attributes.skinWeight.count,position.count);
      }else{
        assert.ok(position.normalized&&position.array instanceof Int16Array);
        assert.ok(color.array instanceof Uint8Array);
      }
      if(painted)assert.ok(uv.array instanceof Uint16Array);
      else assert.equal(uv,undefined);
      assert.ok(mesh.scale.toArray().every(v=>Number.isFinite(v)&&v>=1));
    }
    const attrs=park?(painted?[uv,color]:[color]):[normal,uv,color];
    for(const a of attrs){
      assert.equal(a.count,position.count);
      assert.ok(a.normalized);
    }
    assert.ok(position.array.every(Number.isFinite));
    const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3();
    const end=activeOnly?geo.drawRange.count:geo.index.count;
    if(activeOnly)assert.ok(end>0&&end<=geo.index.count&&end%3===0);
    for(let i=0;i<end;i+=3){
      const j=geo.index.getX(i);
      a.fromBufferAttribute(position,j);
      b.fromBufferAttribute(position,geo.index.getX(i+1)).sub(a);
      d.fromBufferAttribute(position,geo.index.getX(i+2)).sub(a);
      if(park)assert.ok(b.cross(d).lengthSq()>0);
      else assert.ok(b.cross(d).normalize().dot(a.fromBufferAttribute(normal,j))>.98);
    }
  });
  return {tris,bytes,getReleased:()=>released};
}

// Each of these displays has one mesh and no shared attributes. A
// second release must not page its arrays back in to throw them away.
function releaseOwned(view,geometry){
  const original=globalThis.__koopRest,events=[];
  geometry.addEventListener('dispose',()=>events.push('dispose'));
  try{
    globalThis.__koopRest={discard(g){
      assert.equal(g,geometry);
      events.push('discard');
    }};
    view.dispose();view.dispose();
    assert.deepEqual(events,['discard','dispose']);
  }finally{
    if(original===undefined)delete globalThis.__koopRest;
    else globalThis.__koopRest=original;
  }
}

let most=0,largest=0;
try{
  globalThis.fetch=async path=>{
    try{return new Response(path instanceof URL?readFileSync(path):read(path));}
    catch{return new Response(null,{status:404});}
  };
  const world=createKoreaStreamer({manifest,assetUrl:s=>s,scene:null});
  await world.readyP;
  assert.equal(world.north,null);
  await world.enableNorth();
  const points=[...kioskSites,...posterSites,...cycleLots,...postBoxes,...museumPlan,chimchon,stockyard,kitchenGardens,kosan].map(p=>[p.x,p.z]);
  points.push([haeanPlay.x,haeanPlay.z]);
  for(const u of [-355,-195,0,197,283]){
    const {x,z,angle}=chongjinBeach,a=angle*Math.PI/180;
    points.push([x+Math.cos(a)*u,z+Math.sin(a)*u]);
  }
  points.push([harvestYard.x,harvestYard.z],[harvestYard.x-72,harvestYard.z+49],[harvestYard.x+46,harvestYard.z+75]);
  points.push([countrySchool.x,countrySchool.z],[countrySchool.x-72,countrySchool.z+49],[countrySchool.x+46,countrySchool.z+75]);
  points.push([sinhung.x,sinhung.z],[sinhung.x+60,sinhung.z+55]);
  for(const d of [-80,0,80])points.push([kaesongExit.x+d,kaesongExit.z]);
  points.push([jangsusan.x,jangsusan.z]);
  points.push([eojeok.x,eojeok.z],[eojeok.x-142,eojeok.z+157]);
  points.push([coachYard.x,coachYard.z],[coachYard.x-51,coachYard.z-52],
    [coachYard.x+58,coachYard.z+60]);
  points.push([fieldLane.x,fieldLane.z],[fieldLane.x-51,fieldLane.z-52],
    [fieldLane.x+58,fieldLane.z+60]);
  points.push([unbongYard.x,unbongYard.z],[unbongYard.x-51,unbongYard.z-52],
    [unbongYard.x+58,unbongYard.z+60]);
  points.push([sindo.x,sindo.z],[sindo.x-28,sindo.z-71]);
  points.push([kilju.x,kilju.z],[kilju.x-64,kilju.z+66]);
  points.push([paddyLane.x,paddyLane.z]);
  for(const {x,z} of fuelCourts)points.push([x,z],[x-55,z-63],[x+62,z+54]);
  points.push([fishSoup.x,fishSoup.z],[fishSoup.x-51,fishSoup.z-52],
    [fishSoup.x+58,fishSoup.z+60]);
  points.push([jadeRow.x,jadeRow.z]);
  points.push([hoeryongTurn.x,hoeryongTurn.z]);
  points.push([foodStreet.x,foodStreet.z],[foodStreet.x-89,foodStreet.z+165]);
  points.push([pasture.x,pasture.z],[pasture.x-92,pasture.z-159]);
  points.push([namphoLane.x,namphoLane.z]);
  points.push([pukan.x,pukan.z],[pukan.x+34,pukan.z-12]);
  points.push([ragwon.x,ragwon.z],[ragwon.x-60,ragwon.z+355],[ragwon.x+225,ragwon.z+182]);
  points.push([pujon.x,pujon.z],[pujon.x-90,pujon.z-20],[pujon.x+80,pujon.z+60]);
  points.push([hyoksin.x,hyoksin.z],[hyoksin.x-90,hyoksin.z-20],[hyoksin.x+80,hyoksin.z+60]);
  points.push([sokhyon.x,sokhyon.z],[sokhyon.x-72,sokhyon.z+49],[sokhyon.x+46,sokhyon.z+75]);
  points.push([jangja.x,jangja.z],[jangja.x-90,jangja.z-20],[jangja.x+80,jangja.z+60]);
  points.push([onjong.x,onjong.z],[onjong.x-90,onjong.z-20],[onjong.x+80,onjong.z+60]);
  points.push([tungam.x,tungam.z],[tungam.x-90,tungam.z-20],[tungam.x+80,tungam.z+60]);
  points.push([insam.x,insam.z],[insam.x-90,insam.z-20],[insam.x+80,insam.z+60]);
  points.push([kumgol.x,kumgol.z],[kumgol.x-70,kumgol.z-180],[kumgol.x+178,kumgol.z+60]);
  points.push([chilbo.x,chilbo.z],[chilbo.x-71,chilbo.z+171],[chilbo.x+86,chilbo.z-155]);
  points.push([taechon.x,taechon.z],[taechon.x-53,taechon.z-93],[taechon.x+55,taechon.z+96]);
  points.push([kowon.x,kowon.z],[kowon.x-99,kowon.z-25],[kowon.x+126,kowon.z-16]);
  points.push([unhung.x,unhung.z],[unhung.x-154,unhung.z-132],[unhung.x+304,unhung.z+111],[unhung.x+83,unhung.z-166]);
  points.push([myongsasimni.x,myongsasimni.z],[myongsasimni.x-87,myongsasimni.z-176],[myongsasimni.x+107,myongsasimni.z+186]);
  points.push([songgok.x,songgok.z],[songgok.x-119,songgok.z-179],[songgok.x+44,songgok.z+16]);
  const stationYard=world.north.sites.find(p=>p.key==='chongjinStation');
  for(const dz of [-166,0,166])points.push([stationYard.x,stationYard.z+dz]);
  points.push([sabong.x,sabong.z],[sabong.x-119,sabong.z-179],[sabong.x+44,sabong.z+16]);
  points.push([munak.x,munak.z],[munak.x-38,munak.z-59],[munak.x+47,munak.z+64]);
  points.push([hwangju.x,hwangju.z]);
  points.push([tongchon.x,tongchon.z],[tongchon.x-38,tongchon.z-59],[tongchon.x+62,tongchon.z+55]);
  points.push([raksan.x,raksan.z],[raksan.x-38,raksan.z-59],[raksan.x+47,raksan.z+64]);
  points.push([pochon.x,pochon.z]);
  points.push([songo.x,songo.z],[songo.x-81,songo.z-99],[songo.x+81,songo.z+91]);
  points.push([jongju.x,jongju.z],[jongju.x-81,jongju.z-99],[jongju.x+81,jongju.z+91]);
  points.push([restaurantRow.x,restaurantRow.z],[restaurantRow.x-32,restaurantRow.z-161],[restaurantRow.x+35,restaurantRow.z+166]);
  points.push([phungdok.x,phungdok.z],[phungdok.x-98,phungdok.z-111],[phungdok.x+72,phungdok.z+92]);
  points.push([pegae.x,pegae.z],[pegae.x+62,pegae.z-29],[pegae.x-799,pegae.z-76]);
  points.push([sasum.x,sasum.z],[sasum.x-39,sasum.z-57],[sasum.x+63,sasum.z+59]);
  points.push([changsonggak.x,changsonggak.z],[changsonggak.x-38,changsonggak.z-73],[changsonggak.x+47,changsonggak.z+39]);
  points.push([kumyaLane.x,kumyaLane.z],[kumyaLane.x-93,kumyaLane.z-73],[kumyaLane.x+47,kumyaLane.z+39]);
  points.push([squareDesk.x,squareDesk.z]);
  points.push([sunchonLane.x,sunchonLane.z],[sunchonLane.x-46,sunchonLane.z-139],[sunchonLane.x+47,sunchonLane.z+39]);
  points.push([rajinHall.x,rajinHall.z],[rajinHall.x-60,rajinHall.z-48],[rajinHall.x+67,rajinHall.z+21]);
  points.push([chonsamLane.x,chonsamLane.z],[chonsamLane.x-46,chonsamLane.z-139],[chonsamLane.x+47,chonsamLane.z+39]);
  points.push([washingStones.x,washingStones.z],[tiledLane.x,tiledLane.z]);
  const unjongHall=world.north.sites.find(p=>p.key==='unjong');
  points.push([unjongHall.x,unjongHall.z]);
  const stationCourt=world.north.sites.find(p=>p.key==='namphoStation');
  const stationWalk=world.north.sites.find(p=>p.key==='namphoStreet');
  points.push([stationCourt.x,stationCourt.z],[stationWalk.x,stationWalk.z]);
  points.push([musanCentre.x,musanCentre.z],[musanCentre.x+62,musanCentre.z+65]);
  points.push([musanMarket.x,musanMarket.z]);
  points.push([249320,-467668],[249450,-467440],[249515,-467497]);
  points.push([-112124,-52713],[-112068,-52696]);
  points.push([-112530,-52789],[-112518,-52849]);
  points.push([293284,-518945],[293288,-518914]);
  for(const u of [-140,111])for(const v of [-84,94])points.push([taechong.x+u,taechong.z+v]);
  points.push([hwado.x,hwado.z],[hwado.x+210,hwado.z+72]);
  points.push([huichon.x,huichon.z],[huichon.x-19,huichon.z+33]);
  points.push([namyang.x,namyang.z]);
  points.push([rimhanLane.x,rimhanLane.z],[rimhanLane.x+60,rimhanLane.z]);
  points.push([jangdokBank.x,jangdokBank.z],[jangdokBank.x-35,jangdokBank.z-12]);
  points.push([posangField.x,posangField.z]);
  points.push([-69108,-393166],[-69131,-393255]);
  points.push([tanchonStation.x,tanchonStation.z]);
  points.push([294032,-514039],[293998,-514072]);
  for(const p of wellCourts)points.push([p.x,p.z]);
  points.push([taehongdan.x,taehongdan.z]);
  points.push([practicePark.x,practicePark.z],[practicePark.x+7,practicePark.z-41]);
  points.push([majon.x,majon.z]);
  points.push([phungo.x,phungo.z],[phungo.x-153,phungo.z+145]);
  points.push([sinanju.x,sinanju.z]);
  points.push([301450,-525369],[301534,-525358]);
  points.push([chongsanStore.x,chongsanStore.z],[chongsanStore.x-48,chongsanStore.z+74]);
  points.push([musuStore.x,musuStore.z],[hadanQuay.x,hadanQuay.z],[hadanQuay.x,hadanQuay.z+110]);
  for(const dx of [-382,244])for(const dz of [-338,338])points.push([wihwaFarm.x+dx,wihwaFarm.z+dz]);
  points.push([118445,-469603],[118450,-469737],[118556,-469692]);
  points.push([223360,-535100],[223400,-534920],[223297,-534798]);
  points.push([48766,-248006],[48842,-247970]);
  points.push([232738,-443418],[232750,-443520]);
  points.push([234292.11, -442374.66],[48218.16, -247048.16]);
  points.push([harrowSite.x,harrowSite.z],[harrowSite.x-26,harrowSite.z-36]);
  for(const {x,z} of ricePaths)points.push([x,z],[x-52,z-61],[x+109,z-41],[x+105,z+59],[x-48,z+62]);
  points.push([samjigang.x,samjigang.z],[samjigang.x+48,samjigang.z-92]);
  points.push([migok.x,migok.z],[migok.x-176,migok.z]);
  const artsTheatre=world.north.sites.find(p=>p.key==='ryanggangTheatre');
  points.push([artsTheatre.x,artsTheatre.z],[artsTheatre.x+46,artsTheatre.z-54]);
  points.push([chimchon.x,chimchon.z+120]);
  const {collider,surfaceAt,heightAt,coverAt,trees,roadsOfChunk}=await streetSampler(world,manifest,points);
  const context={
    beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},fillRect(){},clearRect(){},
    fillText(){},strokeText(){},
    closePath(){},scale(){},ellipse(){},rect(){},clip(){},
    rotate(){},quadraticCurveTo(){},bezierCurveTo(){},transform(){},
    save(){},restore(){},translate(){},createLinearGradient(){return {addColorStop(){}};},
  };
  globalThis.document={createElement(){return {getContext(){return context;}};}};
  const scene=new T.Scene(),base=collider.extra.length;
  // Combined budget includes the wall (north-homes) and the entire
  // local batch of concrete shelters (verify-stops).
  const sharedHaeju=127000+16000;
  assert.ok(Math.hypot(taebong.x-hotelSteps.x,taebong.z-hotelSteps.z)>2*(180+22));
  // Read the papers and cross the sloping square to the front steps.
  {
    const {x,z,y,angle}=hotelSteps,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const opts={T,scene,collider,sites:[hotelSteps],terrain:world.north.terrain};
    const square=squareAtHotel(opts);
    assert.equal(square.surface.floor(...pt(0,54)),undefined);
    await square.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene,true,false,true);
    const {material,geometry}=scene.children[0];
    const pixels=material.emissiveMap.image.data;
    assert.ok(pixels.includes(255)&&pixels.includes(0));
    assert.ok(tris<=20000&&bytes+pixels.byteLength<=2000000);
    let out=0;
    material.emissiveMap.addEventListener('dispose',()=>out++);
    assert.equal(collider.extra.length-base,27);
    square.watch((now,lat,h)=>{
      assert.equal(lat,38.042);
      assert.equal(h,hotelSteps.y);
      return {k:'bare'};
    },20);
    assert.ok(geometry.drawRange.count<geometry.index.count&&material.emissiveIntensity>0);
    square.watch(()=>({k:'summer'}),12);
    assert.equal(geometry.drawRange.count,geometry.index.count);
    assert.equal(material.emissiveIntensity,0);
    for(const [u,v] of [[28.733,11.448],[26.672,12.431],[30.892,12.057],
      [-17.762,35.63],[-22.07,16.149],[10,9.068],[23.231,10.621]]){
      const [x,z]=pt(u,v);
      assert.ok(collider.push({x,z},.38,square.surface.floor(x,z)+.53));
    }
    const entry=stepsAtHotel(opts);
    await entry.ready;
    assert.equal(scene.children.length,2);
    const steps=measure(scene.children[1],false,false,true);
    assert.ok(bytes+pixels.byteLength+steps.bytes+sharedHaeju<=2000000);
    let samples=0;
    function walk(u,v,w,d){
      const n=Math.ceil(Math.hypot(w-u,d-v)/.144);
      let last;
      for(let i=0;i<=n;i++){
        const [x,z]=pt(u+(w-u)*i/n,v+(d-v)*i/n);
        const level=surfaceAt(x,z),h=square.surface.floor(x,z);
        assert.ok(h>level+.012&&h<level+.16);
        const y=Math.max(h,entry.surface.floor(x,z)??level);
        if(i)assert.ok(Math.abs(y-last)<.169);
        assert.ok(!collider.push({x,z},.38,y+.53));
        assert.notEqual(coverAt(x,z),3);
        samples++;last=y;
      }
    }
    for(const k of [-1,0,1]){
      walk(-33,14+k*.819,33,14+k*.819);
      walk(-34,59+k*.823,34,59+k*.823);
      walk(0,65,23*k,22.6);
      const u=-2.143+k*3.907;
      walk(u,67,u,8.286);
      assert.ok(square.surface.floor(...pt(u,8.41))<y+.546);
    }
    assert.equal(square.surface.floor(...pt(0,68)),undefined);
    entry.dispose();square.dispose();square.dispose();
    assert.equal(getReleased(),3);
    assert.equal(out,1);
    assert.equal(square.surface.floor(...pt(0,54)),undefined);
    const late=squareAtHotel(opts);late.dispose();await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Haeju square,',samples,'samples,',tris,'triangles,',bytes+pixels.byteLength,'bytes');
  }
  // Cross the square and go up the stairs to each of the three doors.
  {
    const pin=world.north.places.find(p=>p.name==='해주려관');
    assert.equal(pin?.en,'Haeju Hotel');
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.9999);
    const {x,z,y,angle}=hotelSteps,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const front=[...collider.byChunk.values()].flat().find(p=>Math.hypot((p.x0+p.x1)/2-x,(p.z0+p.z1)/2-z)<.4);
    assert.equal(front?.win,175);
    assert.ok(Math.abs(front.top-18-y)<.009);
    const make=()=>stepsAtHotel({T,scene,collider,sites:[hotelSteps],terrain:world.north.terrain});
    const entry=make();
    await entry.ready;
    const {tris,bytes,getReleased}=measure(scene,false,false,true);
    assert.equal(scene.children.length,1);
    assert.equal(collider.extra.length-base,2);
    assert.ok(tris<=17000&&bytes<=300000);
    const near=trees.filter(p=>Math.hypot(x-p[0],z-p[1])<84);
    let steps=0;
    function walk(u,v,w,d){
      const n=Math.ceil(Math.hypot(w-u,d-v)/.158);
      let last;
      for(let i=0;i<=n;i++){
        const [x,z]=pt(u+(w-u)*i/n,v+(d-v)*i/n);
        const h=entry.surface.floor(x,z)??surfaceAt(x,z);
        if(i)assert.ok(Math.abs(h-last)<.181);
        assert.ok(!collider.push({x,z},.38,h+.53));
        assert.notEqual(coverAt(x,z),3);
        assert.ok(near.every(([p,q])=>Math.hypot(p-x,q-z)>.86));
        steps++;last=h;
      }
    }
    for(const k of [-1,0,1]){
      walk(-32,21+k,32,21+k);
      walk(-32,41+k,32,41+k);
      walk(-7.312,8.873+k*.29,3.162,8.873+k*.29);
      const u=-2.143+k*3.907;
      for(const d of [-.37,0,.37])walk(u+d,69,u+d,8.243);
      assert.ok(Math.abs(entry.surface.floor(...pt(u,8.416))-y-.546)<.001);
    }
    assert.equal(entry.surface.floor(...pt(0,13)),undefined);
    entry.dispose();entry.dispose();
    assert.equal(entry.surface.floor(...pt(0,8.416)),undefined);
    assert.equal(getReleased(),2);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Haeju steps,',steps,'samples,',tris,'triangles,',bytes,'bytes');
  }
  // Books and seats stay clear of the walking line through Taebong.
  {
    const make=(terrain=world.north.terrain)=>readingWalk({T,scene,collider,sites:[taebong],terrain});
    const display=make();
    await display.ready;
    const {tris,bytes,getReleased}=measure(scene,true,false,true);
    assert.equal(scene.children.length,1);
    assert.equal(collider.extra.length-base,13);
    assert.ok(tris<=20000&&bytes<=2000000);
    const item=scene.children[0],g=item.geometry;
    assert.ok(item.material.alphaTest>0);
    const rgb=g.attributes.color.array,first=rgb.slice();
    display.watch((now,lat,y)=>{
      assert.equal(lat,38.0423);
      assert.equal(y,taebong.y);
      return {k:'autumn'};
    });
    assert.notDeepEqual(rgb,first);
    display.watch(()=>({k:'bare'}));
    const cut=g.drawRange.count;
    assert.ok(cut>0&&cut<g.index.count);
    assert.deepEqual(rgb.subarray(0,3*g.index.array[cut]),first.subarray(0,3*g.index.array[cut]));
    display.watch(()=>({k:'summer'}));
    assert.deepEqual(rgb,first);
    assert.equal(g.drawRange.count,g.index.count);
    const {x,z,angle}=taebong,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pt=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const near=trees.filter(([u,v])=>Math.hypot(u-x,v-z)<56);
    const hall=pavilion({T,scene,collider,sites:[taebong]});
    await hall.ready;
    assert.equal(scene.children.length,2);
    const other=measure(scene.children[1],true,false,true);
    const combined=bytes+other.bytes;
    assert.ok(combined+sharedHaeju<=2000000,'Park and reading walk '+combined);
    let steps=0;
    function walk(u,v,w,d){
      const n=Math.ceil(Math.hypot(w-u,d-v)/.134);
      let last;
      for(let j=0;j<=n;j++){
        const [x,z]=pt(u+(w-u)*j/n,v+(d-v)*j/n);
        const y=hall.surface.floor(x,z)??surfaceAt(x,z);
        if(j>0)assert.ok(Math.abs(y-last)<.157);
        assert.ok(!collider.push({x,z},.38,y+.57));
        assert.notEqual(coverAt(x,z),3);
        assert.ok(near.every(([p,q])=>Math.hypot(p-x,q-z)>.86));
        last=y;steps++;
      }
    }
    for(const k of [-1,1]){
      for(const i of [-1.13,-.36,0,.36,1.13])walk(i,k*32,i,k*3.165);
      walk(k*3.1,-11.7,k*3.1,2.665);
    }
    for(const i of [-.47,0,.47]){
      walk(.15,9.183+i,2.589,9.183+i);
      walk(-2.193,12.872+i,2.34,12.872+i);
    }
    for(const [u,v]of [[3.61,9.183],[-3.08,12.872],[4.191,9.171],[-4.56,8.49]]){
      const [x,z]=pt(u,v);
      assert.ok(collider.push({x,z},.38,surfaceAt(x,z)+.55));
    }
    hall.dispose();
    assert.equal(other.getReleased(),3);
    display.dispose();display.dispose();
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Haeju book rack,',steps,'steps,',tris,'triangles,',bytes,'bytes');
  }
  // The park outline w1024098223 crossed six inferred houses. Walk
  // from the path towards Puyong to the stele and along both side bays.
  {
    const pin=world.north.places.find(p=>p.name==='해주 태봉각');
    assert.equal(pin?.en,'Taebong Pavilion, Haeju');
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.9999);
    const make=()=>pavilion({T,scene,collider,sites:[taebong]});
    const display=make();
    await display.ready;
    const {x,z,y,angle}=taebong,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pt=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const near=trees.filter(([u,v])=>Math.hypot(u-x,v-z)<64);
    const {tris,bytes,getReleased}=measure(scene,true,false,true);
    assert.equal(scene.children.length,1);
    assert.equal(collider.extra.length-base,13);
    assert.ok(tris<=20000&&bytes<=2000000);
    assert.equal(display.surface.floor(...pt(0,4.32)),y);
    assert.equal(display.surface.floor(...pt(0,4.87)),undefined);
    let steps=0;
    function walk(u,v,w,d){
      const n=Math.ceil(Math.hypot(u-w,v-d)/.139);
      let last;
      for(let i=0;i<=n;i++){
        const [x,z]=pt(u+(w-u)*i/n,v+(d-v)*i/n);
        const h=display.surface.floor(x,z)??surfaceAt(x,z);
        if(i>0)assert.ok(Math.abs(last-h)<.182);
        assert.notEqual(coverAt(x,z),3);
        assert.ok(!collider.push({x,z},.38,h+.57),'Taebong '+[x,z]);
        assert.ok(near.every(([p,q])=>Math.hypot(x-p,z-q)>.86));
        last=h;steps++;
      }
    }
    for(const f of [-.34,0,.34]){
      walk(f,-60,f,-2.18);walk(f,14.92,f,2.18);
      for(const k of [-1,1]){
        walk(k*3.1+f,-13,k*3.1+f,2.665);
        walk(k*5.968+f,-36,k*5.968+f,10);
        walk(-7.9,k*5.39+f,7.9,k*5.39+f);
      }
    }
    for(const [u,v]of [[0,1.31],[-4.575,0],[1.593,2.095],[3.9,3.398],[2.59,3.728]]){
      const [a,b]=pt(u,v);
      assert.ok(collider.push({x:a,z:b},.38,y+.54));
    }
    display.dispose();display.dispose();
    assert.equal(display.surface.floor(...pt(0,4.32)),undefined);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    assert.equal(getReleased(),3);
    const late=make();late.dispose();await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Taebong Pavilion,',steps,'steps,',tris,'triangles,',bytes,'bytes');
  }
  // Both sides of w1283011338, including the two pairs uphill from the
  // junction. Test the packed worker, the spawn and each front path.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='라진 어촌길');
    assert.equal(pin?.en,'Rajin Fishing Village Lane');
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    const houses=[
      [294315.59,-514196.25,-43.575,8.77,-0.051,-0.999],
      [294327.2,-514220.55,-41.653,-10.039,0.047,0.999],
      [294355.7,-514213.25,-12.9,-13.889,0.047,0.999],
      [294342,-514185.09,-14.757,9.169,-0.047,-0.999],
      [294372.91,-514172.66,18.098,9.25,-0.05,-0.999],
      [294397.25,-514163.45,44.986,8.654,-0.045,-0.999],
      [294386.3,-514200.59,20.303,-13.547,0.047,0.999],
      [294411.89,-514192.64,47.547,-15.807,0.047,0.999],
      [294450.5,-514172.5,90.994,-11.508,0.045,0.999],
      [294436.61,-514141.41,89.845,14.34,-0.047,-0.999],
      [294479.34,-514168.09,118.62,-18.176,0.05,0.999],
      [294465.25,-514134.75,118.176,9.886,-0.047,-0.999],
    ];
    const c=.9275104074,s=.3737973303;
    const point=(u,v)=>[294359+c*u-s*v,-514192+s*u+c*v];
    const rows=[...collider.byChunk.values()].flat();
    const clear=(x,z)=>{
      assert.notEqual(coverAt(x,z),3);
      const h=surfaceAt(x,z);
      assert.ok(!collider.push({x,z},.38,h+.62));
      return h;
    };
    const make=()=>villageYards({T,scene,collider,sites:[shoreYards],terrain:n.terrain});
    const media=globalThis.matchMedia,still={matches:false};
    let display;
    try{
      globalThis.matchMedia=()=>still;
      display=make();
      await display.ready;
    }finally{
      if(media===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=media;
    }
    const {tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,2);
    const wall=scene.getObjectByName('KP Rajin yards').geometry;
    const cloth=scene.getObjectByName('KP Rajin lines');
    const bends=cloth.geometry.morphAttributes.position;
    assert.ok(cloth.geometry.morphTargetsRelative);
    assert.equal(bends.length,2);
    let morphBytes=0;
    for(const a of bends){
      assert.equal(a.count,cloth.geometry.attributes.position.count);
      assert.ok(a.array.every(Number.isFinite));
      // Include the padded GPU texture as well as the two CPU arrays.
      morphBytes+=a.array.byteLength+Math.ceil(a.count/2048)*2048*16;
    }
    assert.ok(tris<=20000&&bytes+morphBytes<1600000);
    // Top vertices remain pinned to the pegs. Test an independent
    // bend at the bottom, a distant camera and reduced motion.
    for(const a of bends){
      for(const j of [2,3,14,15])assert.deepEqual([a.getY(j),Math.abs(a.getZ(j))],[0,0]);
      assert.ok(Math.abs(a.getZ(24))>.001);
    }
    const weights=cloth.morphTargetInfluences;
    const watch=(k,ms)=>display.watch(shoreYards,()=>({k}),ms);
    const prior=globalThis.__game,weather={mode:'clear'};
    let hour=11;
    try{
      globalThis.__game={weather,clockH:()=>hour};
      const count=wall.index.count;
      watch('spring',1000);
      const {start,count:green}=wall.drawRange;
      const end=start+green;
      assert.equal(start,1746*3);
      assert.equal(count-end,1366*3);
      // Fit the dry goods to the ridges emitted by the actual tile.
      // Allow for the softened eaves and rounding in world coordinates.
      const four=[1,2,6,7].map(i=>{
        const [x,z]=houses[i];
        const hit=rows.find(h=>Math.hypot((h.x0+h.x1)/2-x,(h.z0+h.z1)/2-z)<.14);
        const [a,b,c,d,rise,run]=hit.ridge;
        const len=Math.hypot(c-a,d-b);
        return [(a+c)/2,(b+d)/2,(c-a)/len,(d-b)/len,rise,run,hit.top];
      });
      const pos=wall.attributes.position;
      function slopeCheck(from,to){
        const seen=new Set();
        for(let j=from;j<to;j+=3){
          const n=wall.index.getX(j);
          const x=pos.getX(n)+shoreYards.x,z=pos.getZ(n)+shoreYards.z;
          const i=four.findIndex(([u,v])=>Math.hypot(x-u,z-v)<7);
          assert.ok(i>=0);
          const [u,v,c,s,rise,run,top]=four[i];
          const t=((z-v)*c-(x-u)*s)/run;
          assert.ok(t>.065&&t<1.04);
          assert.ok(Math.abs(pos.getY(n)-(top-rise*t))<.24);
          seen.add(i);
        }
        return [...seen];
      }
      assert.deepEqual(slopeCheck(0,start),[0,3]);
      assert.deepEqual(slopeCheck(end,count),[0,1,2,3]);
      const colour=wall.attributes.color.array;
      const last=wall.index.getX(end)*3;
      const leaf=()=>colour.slice(last-3,last);
      const crop=colour.slice(last),catchColour=colour.slice(0,wall.index.getX(start)*3);
      const range=(a,b)=>assert.deepEqual(wall.drawRange,{start:a,count:b-a});
      watch('summer',1200);
      assert.ok(weights.every(w=>Math.abs(w)>.01&&Math.abs(w)<=1));
      range(0,end);
      const summer=leaf(),a=weights.slice();
      watch('autumn',2300);
      assert.notDeepEqual(weights,a);
      assert.notDeepEqual(leaf(),summer);
      range(start,count);
      watch('bare',3300);
      range(start,end-3600);
      display.watch({x:px+500,z:pz},null,100);
      assert.deepEqual(weights,[0,0]);
      still.matches=true;
      watch('summer',1300);
      assert.deepEqual(weights,[0,0]);
      range(0,end);
      assert.deepEqual(leaf(),summer);
      for(const k of ['summer','autumn']){
        const season=()=>({k});
        for(const h of [7.99,8,16.99,17]){
          hour=h;
          for(const mode of ['rain','clear','snow','haze']){
            weather.mode=mode;
            display.watch(shoreYards,season,2000);
            const sunny=mode==='clear'&&hour>=8&&hour<17;
            range(k==='summer'&&sunny?0:start,k==='autumn'&&sunny?count:end);
          }
        }
      }
      assert.deepEqual(crop,colour.slice(last));
      assert.deepEqual(catchColour,colour.slice(0,wall.index.getX(start)*3));
    }finally{
      if(prior===undefined)delete globalThis.__game;
      else globalThis.__game=prior;
    }
    assert.equal(collider.extra.length-base,95);
    for(const [u,v] of [[-49.05,5.189],[-44.2,-5.871],[-45.48,-6.69],[-39.31,-7.633]]){
      const [x,z]=point(u,v);
      assert.ok(collider.push({x,z},.38,surfaceAt(x,z)+.4));
    }
    clear(px,pz);
    let steps=0;
    function walk(path,n){
      let previous;
      for(let i=0;i<=n;i++){
        const h=clear(...path(i/n));
        if(i>0)assert.ok(Math.abs(h-previous)<.26);
        previous=h;steps++;
      }
    }
    for(const v of [-3.5,0,3.5])walk(t=>point(-49+t*172,v),1130);
    for(const [x,z,u,v,nx,nz] of houses){
      const hit=rows.find(h=>Math.hypot((h.x0+h.x1)/2-x,(h.z0+h.z1)/2-z)<.14);
      assert.equal(hit?.win,13);
      assert.ok(hit.ridge?.[4]>1.45);
      assert.equal(hit.pts.length,16);
      for(const off of [-.394,0,.394])walk(t=>{
        const d=.553+t*(-v/nz-.553);
        return point(u+nx*d+nz*off,v+nz*d-nx*off);
      },99);
    }
    display.dispose();display.dispose();
    assert.equal(getReleased(),4);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Rajin yards,',houses.length,'homes,',steps,'steps,',tris,'triangles,',bytes+morphBytes,'bytes');
  }

  for(const site of wellCourts){
    const {kind,x,y,z,angle}=site;
    const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    collider.warm(2000,x,z);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const o=wellScene({T,scene,sites:[site],collider});
    assert.equal(scene.children.length,1);
    assert.equal(scene.children[0].name,'KP well '+kind);
    assert.equal(collider.extra.length,base+3);
    const m=measure(scene);
    assert.ok(m.tris>2500&&m.tris<7200&&m.bytes<2000000);
    assert.equal(o.surface.floor(...at(0,3)),undefined);
    let n=0;
    for(let i=-20;i<=18;i++)for(let j=-19;j<=25;j++){
      const p=at(i*.1,j*.1),h=o.surface.floor(...p);
      if(h==null)continue;
      n++;
      const gap=h-surfaceAt(...p);
      assert.ok(gap>=-.002&&gap<.27);
      assert.ok(!Number.isFinite(collider.roadAt(...p)));
    }
    assert.ok(n>430);
    if(kind==='path'){
      let prev;
      for(let j=-3;j<5;j++){
        const h=o.surface.floor(...at(.79,j*.3+.15));
        if(prev)assert.ok(prev-h>.13&&prev-h<.18);
        prev=h;
      }
    }
    for(const b of collider.extra.slice(base)){
      const p={x:(b.x0+b.x1)*.5,z:(b.z0+b.z1)*.5};
      const ground=o.surface.floor(p.x,p.z);
      assert.ok(Number.isFinite(ground));
      assert.ok(collider.push(p,.34,ground+.5));
    }
    const entry=kind==='lane'?1.13:kind==='path'?1.31:1.35;
    const [u,v]=at(0,entry);
    assert.ok(!collider.push({x:u,z:v},.32,o.surface.floor(u,v)+.5));
    o.dispose();o.dispose();
    assert.equal(o.surface.floor(x,z),undefined);
    assert.equal(m.getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.ok(!collider.push({x,z},.34,y+.5));
    console.log('[PASS] Well',kind,m.tris,m.bytes,n);
  }
  // Taehongdan. Keep the cart lane open through a change of season.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='대홍단 감자밭');
    assert.equal(pin?.en,'Potato Fields, Taehongdan');
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    const {x,z,angle}=taehongdan,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const pos={x:px,z:pz},axle=at(0,-1.2),bed=at(-4.32,2.3),picker=at(2.18,3.89);
    const solid=p=>!!collider.push({...p},.389,surfaceAt(p.x,p.z)+.61);
    const make=()=>potatoes({T,scene,collider,terrain:n.terrain,sites:[taehongdan]});
    const early=make();early.dispose();await early.ready;
    assert.equal(scene.children.length,0);
    const farm=make();await farm.ready;
    const [field,hand]=scene.children,{tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,2);
    assert.ok(tris<20000&&bytes+4096<2000000);
    const fall=()=>({k:'autumn'}),bloom=()=>({k:'summer'});
    const warm=collider.extra.length,range=field.geometry.drawRange;
    farm.watch(bloom,12,axle,0);
    const dirt=range.start;
    assert.ok(!solid(axle)&&!hand.visible);
    farm.watch(bloom,12,pos,25);
    assert.ok(solid(axle)&&!solid(bed)&&!hand.visible);
    assert.ok(range.start>0&&range.start<dirt);
    assert.equal(range.start+range.count,field.geometry.index.count);
    farm.watch(fall,12,bed,50);
    assert.ok(!solid(bed)&&!hand.visible);
    farm.watch(fall,12,picker,75);
    assert.ok(solid(bed)&&!solid(picker)&&!hand.visible);
    farm.watch(fall,12,pos,100);
    assert.ok(hand.visible&&solid(picker)&&!solid(pos));
    assert.equal(range.start,0);
    assert.ok(range.count<field.geometry.index.count);
    const tuber=hand.skeleton.bones.find(b=>b.name==='tuber'),rim=tuber.position.clone();
    farm.watch(fall,12,pos,3175);
    assert.ok(rim.y-tuber.position.y>.32&&rim.distanceTo(tuber.position)>.43);
    for(const [u,v,p,q]of [[4.8,-10,-.498,-3.403],[-2.15,-8,-2.15,6.676],
      [3.64,-8,3.27,18],[-7.31,-6,-7.02,15.2],[-3.01,6.842,3.111,6.736]]){
      for(let i=0;i<=180;i++)assert.ok(!solid(at(u+(p-u)*i/180,v+(q-v)*i/180)));
    }
    farm.watch(fall,19,pos,4200);
    assert.ok(!hand.visible&&!solid(picker)&&solid(bed));
    farm.watch(()=>({k:'bare'}),13,pos,5600);
    assert.equal(range.start,dirt);
    assert.ok(!solid(axle)&&!solid(bed));
    assert.equal(collider.extra.length,warm);
    farm.watch(fall,11,pos,6000);
    farm.dispose();farm.dispose();
    assert.equal(getReleased(),4);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Taehongdan, tyre paths, seasons and potato picking',tris,bytes);

    // The near view shares the truck's material. Keep the machine out
    // while a person is on its wheels, and retain the walk underneath.
    const before=globalThis.__game,media=globalThis.matchMedia,work=globalThis.__koopWork;
    const weather={mode:'clear'},still={matches:false},jobs=[];
    const liftName='KP Taehongdan elevator';
    let view;
    try{
      globalThis.__game={weather};
      globalThis.matchMedia=()=>still;
      view=make();await view.ready;
      const lift=()=>scene.getObjectByName(liftName);
      const near=(time,eye=pos)=>view.watch(fall,12,eye,time);
      near(0,bed);
      assert.ok(!lift());
      near(100,at(0,81));
      assert.ok(!lift());
      globalThis.__koopWork={run(job){jobs.push(job);return Promise.resolve();}};
      near(150);near(151);
      assert.equal(jobs.length,1);
      const old=jobs.shift();
      for(let i=0;i<6;i++)assert.ok(!old.next().done);
      view.watch(bloom,12,pos,170);
      assert.ok(old.next().done&&!lift());
      near(200);
      const next=jobs.shift();
      while(!next.next().done){ /* finish the approach */ }
      const art=lift(),batch=measure(scene),added=batch.bytes-bytes;
      assert.ok(art?.isSkinnedMesh&&art.parent===scene.children[0]);
      assert.equal(art.material,art.parent.material);
      assert.ok(batch.tris-tris<9500&&added<880000);
      const bones=art.skeleton.bones,drum=bones.find(p=>p.name==='drive');
      const slat=bones.find(p=>p.name==='slat0'),start=slat.position.clone();
      const pieces=bones.filter(p=>p.name.startsWith('crop'));
      assert.ok(pieces.length>=60&&bones.length<180);
      const spin=drum.rotation.z;
      view.frame(232,pos);
      assert.ok(Math.abs(spin-drum.rotation.z)>.24&&slat.position.x>start.x+.03);
      const v=new T.Vector3(),g=art.geometry,center=art.boundingSphere.center;
      let gap=Infinity,under=0,drop=false;
      for(let time=240;time<6000;time+=123){
        view.frame(time,pos);
        for(const crop of pieces){
          const q=v.copy(crop.position).applyMatrix4(art.matrix);
          if(q.x<-4.1&&q.y<2.45&&q.y>1.6)drop=true;
        }
        for(let i=0;i<g.attributes.position.count;i++){
          if(time>240&&!g.attributes.skinIndex.getX(i))continue;
          art.getVertexPosition(i,v);
          assert.ok(v.distanceTo(center)<art.boundingSphere.radius);
          v.applyMatrix4(art.matrix);
          if(Math.abs(v.x+2.15)>.389)continue;
          const p=at(v.x,v.z);
          gap=Math.min(gap,v.y+taehongdan.y-surfaceAt(p.x,p.z));under++;
        }
      }
      assert.ok(drop&&under>1000&&gap>2.3);
      for(const wet of ['snow','rain','storm','clear']){
        weather.mode=wet;still.matches=wet==='clear';
        near(7000);
        const angle=drum.rotation.z;
        view.frame(7180,pos);near(7200);
        assert.equal(drum.rotation.z,angle);
      }
      still.matches=false;
      near(7300);
      assert.notEqual(drum.rotation.z,0);
      near(7500,at(0,87));assert.ok(lift());
      near(7600,at(0,98));assert.ok(!lift());
      assert.equal(batch.getReleased(),1);
      near(7900);
      const pending=jobs.shift();
      assert.ok(!pending.next().done);
      view.dispose();view.dispose();
      assert.ok(pending.next().done&&!lift());
      assert.equal(batch.getReleased(),5);
      assert.equal(collider.extra.length,base);
      console.log('[PASS] Taehongdan elevator',batch.tris-tris,'triangles',added,'bytes',under,'overhead samples');
    }finally{
      view?.dispose();
      if(before===undefined)delete globalThis.__game;else globalThis.__game=before;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
      if(work===undefined)delete globalThis.__koopWork;else globalThis.__koopWork=work;
    }
  }

  // Rimhan-ri. Enter both halves of each paired court from the same lane.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='개성 림한리 살림집');
    assert.equal(pin?.en,'Rimhan-ri Homes, Kaesong');
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    const {x,z,angle}=rimhanLane,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    assert.ok(Math.hypot(x-pin.x,z-pin.z)<.01);
    assert.ok(Math.cos(Math.atan2(x-px,pz-z)+yaw)>.95);
    for(const tx of [-61,-60]){
      assert.ok(n.walls(tx,-54).endsWith('/north-rimhan.js'));
      assert.notEqual(n.walls(tx,-53),n.walls(tx,-54));
    }
    const make=(terrain=n.terrain)=>rimhanCourts({T,scene,collider,terrain,sites:[rimhanLane]});
    const display=make();
    await display.ready;
    const mesh=scene.getObjectByName('KP Rimhan courts'),g=mesh.geometry;
    const {tris,bytes,getReleased}=measure(scene);
    const leaf=g.attributes.color;
    const season=k=>display.watch(()=>({k}));
    season('summer');
    const first=leaf.updateRanges.at(-1);
    assert.ok(first.start>0&&first.start+first.count===leaf.array.length);
    assert.ok(tris<=9400&&bytes+first.count*2<865000);
    const original=leaf.array.slice();
    season('autumn');
    assert.deepEqual(leaf.array.subarray(0,first.start),original.subarray(0,first.start));
    assert.notDeepEqual(leaf.array.subarray(first.start),original.subarray(first.start));
    season('bare');
    assert.ok(g.drawRange.count>0&&g.drawRange.count<g.index.count);
    season('summer');
    assert.deepEqual(leaf.array,original);
    assert.equal(g.drawRange.count,g.index.count);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const walk=(u,v,a,b)=>{
      const steps=Math.ceil(Math.hypot(u-a,v-b)/.16);
      let last;
      for(let i=0;i<=steps;i++){
        const [x,z]=at(u+(a-u)*i/steps,v+(b-v)*i/steps);
        const h=surfaceAt(x,z);
        assert.ok(Number.isFinite(h)&&(!i||Math.abs(h-last)<.068));
        assert.ok(!collider.push({x,z},.33,h+.43));
        last=h;
      }
    };
    walk(-90,16.2,67,16.2);
    walk(68,16.2,68,41);
    walk(66,39.6,6,39.6);
    for(const d of [-1,1]){
      for(const u of [-25.7,0,25.7,51.4])walk(u+1.145*d,16.4,u+1.523*d,7.99);
      for(const a of [-74.1,-49.91,23.205,52.402]){
        const u=a+(a>0?8.528:7.482)*d;
        walk(u,a>0?39.4:16.16,u,a>0?28.64:4.89);
      }
    }
    // Approach each door from the outside. Even the upper terraces use
    // the front edge of the packed building for the run of the stair.
    const flights=[];
    for(const key of ['-61,-54','-60,-54']){
      for(const b of collider.byChunk.get(key)||[]){
        if(b.k!==2||b.pts?.length!==8)continue;
        const p=b.pts,w=Math.hypot(p[2]-p[0],p[3]-p[1]);
        const type=[12.5,17.5,18.8].findIndex(v=>Math.abs(v-w)<.154);
        if(type<0||Math.hypot((b.x0+b.x1)/2-x,(b.z0+b.z1)/2-z)>204)continue;
        assert.equal(b.win,[22,10,8][type]);
        const c=(p[2]-p[0])/w,s=(p[3]-p[1])/w;
        for(const d of [-1,1]){
          const u=d*[1.523,7.482,8.528][type];
          const a=(p[0]+p[2])/2+c*u,l=(p[1]+p[3])/2+s*u;
          const height=v=>display.surface.floor(a-s*v,l+c*v);
          let last=height(.134),test=1;
          assert.ok(Number.isFinite(last));
          for(;test<6;test++){
            const t=height((test+.5)*.268);
            if(t==null)break;
            assert.ok(t<last&&t>last-.236);
            last=t;
          }
          assert.ok(test<=5);
          flights.push([key,height]);
        }
      }
    }
    assert.equal(flights.length,52);
    // A fresh chunk will supply new footprints. The old ground must
    // be clear in the meantime, even on the other side of a cell edge.
    const key='-61,-54',prior=collider.byChunk.get(key);
    try{
      collider.byChunk.delete(key);
      for(const [home,height] of flights)assert.equal(height(.134)==null,home===key);
    }finally{collider.byChunk.set(key,prior);}
    for(const [,height] of flights)assert.ok(Number.isFinite(height(.134)));
    const post=at(7.15,12.35);
    const blocks=()=>!!collider.push({x:post[0],z:post[1]},.33,surfaceAt(...post)+.51);
    assert.ok(blocks());
    releaseOwned(display,g);
    assert.equal(getReleased(),3);
    assert.ok(!blocks());
    for(const [,height]of flights)assert.equal(height(.134),undefined);
    const late=make();
    late.dispose();
    await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Rimhan lane, 16 gates and 52 flights',tris,'triangles',bytes+first.count*2,'bytes');
  }

  // Walk off the sea wall toward the stranded boat. The wet part
  // follows the bank triangles and the neighbouring open water stays open.
  {
    const {x,z,angle}=jangdokBank,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pt=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const prior=globalThis.__game,media=globalThis.matchMedia,still={matches:false};
    const sky={mode:'clear',feelsC:17};
    let hour=13;
    try{
      globalThis.__game={clockH:()=>hour,weather:sky};
      globalThis.matchMedia=()=>still;
      const view=shoalScene({T,scene,sites:[jangdokBank],collider});
      const tread=(u,v)=>{
        const p=pt(u,v);
        return view.surface.floor(p.x,p.z);
      };
      const hit=(u,v)=>!!collider.push(pt(u,v),.27,(tread(u,v)??0)+.28);
      const at=pt(0,-7);
      collider.warm(2714,x,z);
      assert.equal(scene.children.length,1);
      const [boat]=scene.children;
      assert.equal(boat.name,'KP Jangdok shoal');
      assert.equal(collider.extra.length,base+21);
      assert.equal(tread(0,7),undefined);
      assert.ok(Math.abs(tread(-1,-2.1)-.478)<.002);
      assert.ok(tread(0,.41)<tread(0,.06)&&tread(0,.41)>.06);
      assert.ok(hit(-1,-1.38)&&hit(3.07,1.13));
      view.frame(1,pt(0,-120));
      assert.equal(boat.children.length,0);
      view.frame(2,pt(1.29,-3.2));
      assert.equal(boat.children.length,0);
      view.frame(10,at);
      assert.equal(collider.extra.length,base+23);
      const [pair]=boat.children;
      assert.ok(pair.visible&&pair.isSkinnedMesh&&hit(1.29,-3.2)&&hit(1.87,1.52));
      const img=boat.material.map.image;
      let bytes=img.width*img.height*4*7/3,tri=0;
      for(const {geometry:g} of [boat,pair]){
        tri+=g.index.count/3;
        for(const attr of [g.index,...Object.values(g.attributes)]){
          assert.ok(attr.array.every(Number.isFinite));
          bytes+=attr.array.byteLength*2;
        }
      }
      pair.skeleton.computeBoneTexture();
      bytes+=2*pair.skeleton.boneTexture.image.data.byteLength;
      assert.ok(bytes<1900000&&tri<12500);
      const pose=ms=>{
        view.frame(ms,at);
        pair.skeleton.update();
        return pair.skeleton.boneMatrices.slice();
      };
      // Activate the same pier treads and kerbs that load with the
      // lighthouse. At the lip the higher of the two floors wins.
      const island=world.north.sites.find(p=>p.key==='jangdok');
      const buf=inflateRawSync(read('north/wonsan.bin'));
      const dir=JSON.parse(buf.subarray(4,4+buf.readUInt32LE(0)));
      const wall=landmarkContacts(island,dir.find(a=>a.key==='jangdok'),
        (q,rise)=>world.north.registerTread(q,island,rise));
      collider.addExtra(wall);
      try{
        const foot=(u,v)=>{
          const p=pt(u,v);
          const y=Math.max(world.north.deck(p.x,p.z)??0,tread(u,v)??0);
          assert.ok(!collider.push(p,.35,y+.5));
          return y;
        };
        for(const u of [6.32,6.75,7.18]){
          let previous=foot(u,-14.23);
          assert.ok(Math.abs(previous-3.2)<.02);
          for(let v=-14.22;v<=-4.4;v+=.034){
            const current=foot(u,v);
            assert.ok(Math.abs(current-previous)<.18);
            previous=current;
          }
          assert.ok(previous<.82);
        }
        for(let u=-6;u<10;u+=.065)foot(u,-14.26);
      }finally{
        collider.removeExtra(wall);
        world.north.releaseTreads(island);
      }
      const before=pose(412);
      assert.ok(before.every(Number.isFinite));
      assert.notDeepEqual(before,pose(901));
      still.matches=true;
      assert.deepEqual(pose(1055),pose(3488));
      for(let u=-6;u<6;u+=.073)assert.ok(!hit(u,-4.45));
      for(let v=-6;v<-.28;v+=.05)assert.ok(!hit(-4.51,v)&&!hit(3.62,v));
      function check(ms,on){
        view.frame(ms,at);
        assert.equal(pair.visible,on);
        assert.equal(collider.extra.length,base+(on?23:21));
        assert.equal(hit(1.29,-3.2),on);
        assert.ok(hit(-1,-1.38));
      }
      for(const mode of ['rain','snow','storm']){
        sky.mode=mode;check(3600,false);
        sky.mode='clear';check(3850,true);
      }
      sky.feelsC=2;check(4100,false);
      sky.feelsC=16;check(4330,true);
      hour=21;check(4750,false);
      hour=9;check(5120,true);
      view.dispose();view.dispose();view.frame(5488,at);
      assert.equal(collider.extra.length,base);
      assert.equal(scene.children.length,0);
      assert.ok(!hit(-1,-1.38));
      console.log('[PASS] Jangdok shoal, sand, weather and mending',tri,Math.ceil(bytes));
    }finally{
      if(media===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=media;
      if(prior===undefined)delete globalThis.__game;
      else globalThis.__game=prior;
    }
  }

  // Stop on the existing farm track. Only the figures and the ox
  // have an opening hour. The cart and its lowered shafts stay put.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='만포 포상 농로');
    assert.equal(pin?.en,'Posang Farm Track, Manpo');
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    const {x,z,angle}=posangField,a=angle*Math.PI/180;
    const at=(u,v)=>({x:x+Math.cos(a)*u-Math.sin(a)*v,z:z+Math.sin(a)*u+Math.cos(a)*v});
    const make=(terrain=n.terrain)=>posang({T,scene,collider,terrain,sites:[posangField]});
    const display=make();
    await display.ready;
    const [field,crew]=scene.children,{tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,2);
    assert.ok(tris>16000&&tris<=20000&&bytes+4096<=2e6);
    const stopped=({x,z})=>!!collider.push({x,z},.38,surfaceAt(x,z)+.41);
    const pos={x:px,z:pz},driver=at(-1.11,-.82),ox=at(-2.27,.69);
    assert.ok(Number.isFinite(collider.roadAt(px,pz,heightAt(px,pz)+1,heightAt(px,pz))));
    // Check each furrow triangle against the terrain and road surfaces.
    const {index,attributes:{position,uv}}=field.geometry;
    const point=i=>new T.Vector3().fromBufferAttribute(position,index.getX(i));
    const soil=i=>{
      const u=uv.getX(i)*512,v=(1-uv.getY(i))*128;
      return u>135.9&&u<302.1&&v>98.9&&v<124.1;
    };
    let area=0;
    for(let i=0;i<index.count;i+=3){
      if(!soil(index.getX(i)))continue;
      const p=point(i),q=point(i+1),r=point(i+2);
      const d=(q.z-p.z)*(r.x-p.x)-(r.z-p.z)*(q.x-p.x);
      assert.ok(d>0);
      area+=d*.5;
      p.add(q).add(r).multiplyScalar(1/3);
      const {x,z}=at(p.x,p.z),h=heightAt(x,z);
      assert.equal(coverAt(x,z),11);
      assert.ok(Math.abs(p.y+posangField.y-h-.027)<.002);
      assert.ok(!Number.isFinite(collider.roadAt(x,z,h+.7,h)));
    }
    assert.ok(area>6900&&area<7000);
    // A returning walker should be able to step clear before the autumn stacks appear.
    const dry=()=>({k:'autumn'}),stack=at(-9.63,.819);
    display.watch(dry,12,stack,0);
    assert.ok(!stopped(stack));
    const summerCount=field.geometry.drawRange.count;
    display.watch(dry,12,pos,0);
    assert.ok(stopped(stack)&&field.geometry.drawRange.count>summerCount);
    assert.ok(crew.visible&&stopped(driver)&&stopped(ox)&&stopped(at(.02,-.064)));
    const rest=collider.extra.length;
    const skeleton=crew.skeleton;
    const sample=()=>{
      skeleton.update();
      assert.ok(skeleton.boneMatrices.every(Number.isFinite));
      return skeleton.boneMatrices.slice();
    };
    const before=sample();
    display.watch(dry,12,pos,3300);
    assert.notDeepEqual(sample(),before);
    display.watch(dry,12,at(61,0),3300);
    assert.deepEqual(sample(),before);
    for(let i=-16;i<=16;i++)for(const d of [-.73,0,.73]){
      const p=at(i*.48,7.94+d);
      assert.ok(!stopped(p));
    }
    // The path to the tailboard passes through an opening in the greens.
    for(let j=0;j<56;j++)assert.ok(!stopped(at(-.821,7.927-j*.118)));
    display.watch(dry,22,pos);
    assert.ok(stopped(stack));
    assert.ok(!crew.visible&&!stopped(driver)&&!stopped(ox));
    assert.ok(stopped(at(.02,-.064))&&stopped(at(1.54,-1.625)));
    display.watch(dry,12,driver);
    assert.ok(!crew.visible);
    display.watch(dry,12,pos);
    assert.equal(collider.extra.length,rest);
    const geo=field.geometry,autumn=geo.attributes.color.array.slice();
    const map=field.material.map,pixels=map.image.data.slice();
    const gaps=data=>{
      let n=0;
      for(let i=3;i<data.length;i+=4)if(!data[i])n++;
      return n;
    };
    const bare=()=>({k:'bare'});
    display.watch(bare,12,pos);
    assert.ok(gaps(map.image.data)>gaps(pixels));
    const version=map.version;
    display.watch(bare,12,pos);
    assert.equal(map.version,version);
    assert.ok(!stopped(stack));
    const winter=geo.drawRange.count;
    display.watch(()=>({k:'spring'}),12,pos);
    assert.deepEqual(map.image.data,pixels);
    assert.ok(geo.drawRange.count>winter&&geo.drawRange.count<geo.index.count);
    display.watch(()=>({k:'summer'}),12,pos);
    assert.ok(!stopped(stack));
    assert.equal(geo.drawRange.count,summerCount);
    assert.notDeepEqual(geo.attributes.color.array,autumn);
    display.watch(dry,12,pos);
    assert.deepEqual(geo.attributes.color.array,autumn);
    assert.equal(geo.drawRange.count,geo.index.count);
    display.dispose();display.dispose();
    assert.equal(getReleased(),4);
    const late=make(()=>Promise.resolve(null));
    late.dispose();
    await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Posang field, farm road, crew, ox and cart',tris,'triangles',bytes,'bytes');
  }

  // Above Boldung Island. The pin looks uphill. The line of mint roofs
  // follows the road, oblique to both the steps and the upper terrace.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='만포 강변마을');
    assert.equal(pin?.en,'Manpo Riverside Village');
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    const {x,z,y,angle}=manpoHomes;
    const a=angle*Math.PI/180,b=(angle-17.55)*Math.PI/180;
    const upper=(u,v)=>[x+Math.cos(a)*u-Math.sin(a)*v,z+Math.sin(a)*u+Math.cos(a)*v];
    const [ox,oz]=upper(0,96);
    const lower=(u,v)=>[ox+Math.cos(b)*u-Math.sin(b)*v,oz+Math.sin(b)*u+Math.cos(b)*v];
    const make=(terrain=n.terrain)=>manpo({T,scene,collider,terrain,sites:[manpoHomes]});
    const display=make();
    await display.ready;
    const {geometry}=scene.children[0],{tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,1);
    assert.ok(tris>17000&&tris<=20000&&bytes<=2e6);
    const {floor}=display.surface,count=collider.extra.length;
    const walk=([x,z])=>{
      const h=floor(x,z)??surfaceAt(x,z);
      assert.ok(Number.isFinite(h)&&coverAt(x,z)!==3);
      assert.ok(!collider.push({x,z},.43,h+.42));
      return h;
    };
    assert.ok(Math.abs(walk([px,pz])-y)<.4);
    for(const point of [upper(-34,0),upper(-2,0),upper(30,0),lower(-56,-22),lower(26,-22)]){
      const [x,z]=point,h=heightAt(x,z);
      assert.ok(floor(x,z)>h+2);
      assert.ok(collider.push({x,z},.37,h+.64));
    }
    for(const [i,u]of [-66,-46,-26,-6,16,36,56,76].entries()){
      const entry=u-.537*(i%3===2?-1:1);
      assert.ok(floor(...lower(u,-26))>heightAt(...lower(u,-26))+5);
      for(const d of [-.53,0,.53]){
        // Follow the actual road deck onto each run of flags. A gap
        // down to soil used to leave a step at the kerb.
        let prev=walk(lower(entry+d,-10.28));
        for(let j=1;j<=36;j++){
          const p=lower(entry+d,-10.28-j*.07);
          const h=walk(p);
          assert.ok(h>heightAt(...p)+.022);
          assert.ok(Math.abs(h-prev)<.104);
          prev=h;
        }
        for(let j=1;j<=87;j++){
          const h=walk(lower(entry+d,-12.8-j*.102));
          assert.ok(Math.abs(h-prev)<.23);
          prev=h;
        }
        // Stand on the top tread. Next step brings the player into
        // contact with the closed door.
        assert.ok(Math.abs(prev-heightAt(...lower(u,-26))-.431)<.02);
        const [x,z]=lower(entry+d,-21.776);
        assert.ok(collider.push({x,z},.43,prev+.42));
      }
      for(const d of [-3.77,3.77]){
        const [x,z]=lower(entry+d,-16.03);
        assert.ok(collider.push({x,z},.36,heightAt(x,z)+.56));
      }
    }
    for(const d of [-1.46,0,1.46]){
      let prev=walk(upper(34.69+d,21));
      for(let j=1;j<=334;j++){
        const h=walk(upper(34.69+d,21+j*.1));
        assert.ok(Math.abs(h-prev)<.245);
        prev=h;
      }
      for(let j=0;j<=90;j++)walk(lower(46+d,-31.59+j*.21));
    }
    const {treeSeason}=await import('../src/season.js');
    const summer=geometry.drawRange.count,color=geometry.attributes.color.array.slice();
    display.watch(treeSeason,Date.UTC(2027,9,18));
    assert.equal(geometry.drawRange.count,tris*3);
    assert.ok(summer<tris*3);
    display.watch(treeSeason,Date.UTC(2028,0,18));
    assert.ok(geometry.drawRange.count<summer);
    display.watch(treeSeason,Date.UTC(2028,6,18));
    assert.deepEqual(geometry.attributes.color.array,color);
    assert.equal(geometry.drawRange.count,summer);
    assert.equal(collider.extra.length,count);
    releaseOwned(display,geometry);
    assert.equal(getReleased(),3);
    assert.equal(floor(...upper(-34,0)),undefined);
    const late=make(()=>Promise.resolve(null));
    late.dispose();
    await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    // Both pavements remain open between the village and the truck.
    const makeCargo=(terrain=n.terrain)=>cargoView({T,scene,collider,terrain,sites:[manpoCargo]});
    const prior=globalThis.__game,media=globalThis.matchMedia,still={matches:false};
    const clear={mode:'clear'};
    let cargo;
    try{
      globalThis.__game={...prior,weather:clear};
      globalThis.matchMedia=()=>still;
      cargo=makeCargo();
      await cargo.ready;
      const body=scene.getObjectByName('KP Manpo cargo truck');
      const cloud=scene.getObjectByName('KP Manpo wisps');
      assert.ok(body.isMesh&&cloud.isPoints&&!cloud.visible);
      const report=measure(body,false,false,true);
      assert.ok(report.tris>17000&&report.tris<=21000);
      const smokeBytes=cloud.material.map.image.data.byteLength+
        Object.values(cloud.geometry.attributes).reduce((n,a)=>n+a.array.byteLength,0);
      assert.ok(report.bytes+smokeBytes<375000);
      let freed=0;
      for(const r of [cloud.geometry,cloud.material,cloud.material.map])r.addEventListener('dispose',()=>freed++);
      assert.equal(collider.extra.length,base+1);

      // Measure the lowest tread on all six tyres against the in-game tile.
      const wheels=[[2.17,-.939],[2.17,.939]];
      for(const side of [-1,1])for(const d of [.783,1.095])wheels.push([-1.98,side*d]);
      const gaps=wheels.map(()=>Infinity),p=new T.Vector3();
      const attr=body.geometry.attributes.position;
      for(let j=0;j<attr.count;j++){
        p.fromBufferAttribute(attr,j).multiply(body.scale);
        if(p.y>.084)continue;
        const i=wheels.findIndex(([u,v])=>Math.abs(u-p.x)<.28&&Math.abs(v-p.z)<.125);
        if(i<0)continue;
        p.applyQuaternion(body.quaternion).add(body.position);
        gaps[i]=Math.min(gaps[i],p.y-surfaceAt(p.x,p.z));
      }
      assert.ok(gaps.every(h=>Math.abs(h)<.006),gaps.join(' '));
      const {x:cx,z:cz}=manpoCargo;
      assert.ok(collider.push({x:cx,z:cz},.35,surfaceAt(cx,cz)+.52));
      for(let i=-21;i<=21;i++){
        const u=-48.5+i*.24;
        for(const v of [-8.6,8.6,11.62,15.72])walk(lower(u,v));
      }
      for(const u of [-53.1,-43.91])for(let v=10.4;v<=16;v+=.21)walk(lower(u,v));

      cargo.watch(null,12,manpoCargo);
      cargo.frame(312,manpoCargo);
      assert.ok(cloud.visible);
      const dots=cloud.geometry.attributes.position.array.slice();
      cargo.frame(993,manpoCargo);
      assert.notDeepEqual(cloud.geometry.attributes.position.array,dots);
      cargo.frame(1010,{x:cx+52,z:cz});
      assert.ok(!cloud.visible);
      still.matches=true;
      cargo.frame(1020,manpoCargo);
      assert.ok(!cloud.visible);
      still.matches=false;
      for(const [time,weather] of [[18,'clear'],[6,'clear'],[15,'storm'],[12,'rain'],[11,'snow']]){
        clear.mode=weather;
        cargo.watch(null,time,manpoCargo);
        assert.ok(!cloud.visible);
      }
      cargo.dispose();
      assert.equal(report.getReleased(),2);
      assert.equal(freed,3);
      console.log('[PASS] Manpo cargo lorry, six tyres, both pavements, wisps and release',
        report.tris,'triangles',report.bytes+smokeBytes,'bytes');
    }finally{
      cargo?.dispose();
      if(prior===undefined)delete globalThis.__game;else globalThis.__game=prior;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
    const delayed=makeCargo(()=>Promise.resolve(null));
    delayed.dispose();
    await delayed.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Manpo, hillside stairs and eight gates',tris,'triangles',bytes,'bytes');
  }
  // Keep the east and west clearings off both paths and the crossing.
  {
    const {x,z,angle}=haeanPlay,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(a,b)=>[x+c*a-s*b,z+s*a+c*b];
    collider.warm(1700,x,z);
    const view=parkScene({T,scene,collider,sites:[haeanPlay]});
    assert.equal(scene.children.length,1);
    const m=measure(scene);
    assert.ok(m.tris>15000&&m.tris<20000&&m.bytes<1920000);
    assert.equal(collider.extra.length,base+16);
    const pushes=(u,v)=>{
      const [a,b]=at(u,v),h=view.surface.floor(a,b)??surfaceAt(a,b);
      return !!collider.push({x:a,z:b},.29,h+.5);
    };
    for(const [u,v] of [[-21.18,-1.76],[-21.105,-.925],[-21.18,-3.43],[-22.56,2.32],
      [-21.39,-6.545],[17.21,2.46],[23.75,2.42],[11.988,2.14]]){
      assert.ok(pushes(u,v),'missing contact at '+[u,v]);
    }
    for(const [u,v] of [[0,0],[-5.63,0],[5.63,0],[0,1.41],[0,-1.41]]){
      const [a,b]=at(19.35+u,2.5+v);
      const rise=view.surface.floor(a,b)-surfaceAt(a,b);
      assert.ok(rise>0&&rise<.16);
    }
    assert.equal(view.surface.floor(...at(19.35,4.1)),undefined);
    for(let i=-17;i<=17;i++){
      for(const [u,v] of [[-14.4,i],[1.94,i],[i+19,-2.27]])assert.ok(!pushes(u,v));
    }
    view.dispose();view.dispose();
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.equal(m.getReleased(),3);
    assert.equal(view.surface.floor(...at(19.35,2.5)),undefined);
    console.log('[PASS] Haean Park swings, sculpture and three paths',m.tris,m.bytes);
  }
  // The old packed footprint crossed the whole of the covered footway.
  // Test a line through each bay and a crossing between the two rows.
  {
    const make=(terrain=world.north.terrain)=>haean({T,scene,collider,terrain,sites:[haeanGate]});
    const pin=world.north.places.find(p=>p.name==='라진 해안공원');
    assert.equal(pin?.en,'Haean Park, Rajin');
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    const {x,z,y,angle}=haeanGate,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const near=trees.filter(([a,b])=>Math.hypot(a-x,b-z)<56);
    const display=make();await display.ready;
    assert.equal(scene.children.length,1);
    assert.equal(collider.extra.length,base+26);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<20700&&bytes<1.67e6);
    const m=scene.children[0],rows=m.geometry,leaves=m.material.map;
    const planted=rows.drawRange.count;
    assert.equal(planted,rows.index.count);
    const summer=leaves.image.data.slice();
    display.watch(()=>({k:'autumn'}));
    assert.notDeepEqual(leaves.image.data,summer);
    display.watch(()=>({k:'bare'}));
    assert.equal(planted-rows.drawRange.count,2304);
    display.watch(()=>({k:'summer'}));
    assert.deepEqual(leaves.image.data,summer);
    assert.equal(rows.drawRange.count,planted);
    assert.equal(display.surface.floor(...pt(0,0)),undefined);
    for(const [u,v] of [[1.5,34.3],[1.54,53],[1.6,66.9],[1.37,79.2],[-11.94,47]]){
      const [x,z]=pt(u,v);
      assert.equal(display.surface.floor(x,z),undefined);
      assert.ok(collider.push({x,z},.38,surfaceAt(x,z)+.54));
    }
    let steps=0;
    function walk(l,t,r,b){
      const n=Math.ceil(Math.hypot(r-l,b-t)*10);
      let prev;
      for(let i=0;i<=n;i++){
        const [x,z]=pt(l+(r-l)*i/n,t+(b-t)*i/n),h=display.surface.floor(x,z)??surfaceAt(x,z);
        assert.notEqual(coverAt(x,z),3);
        assert.ok(!collider.push({x,z},.38,h+.56),'Covered path '+[x,z]);
        assert.ok(near.every(([a,b])=>Math.hypot(a-x,b-z)>.81));
        if(i>0)assert.ok(Math.abs(h-prev)<.13);
        prev=h;steps++;
      }
    }
    for(const u of [-4.81,-1.2,0,.73,1.2,4.81])walk(u,-26.4,u,16);
    for(const u of [7.6,9.71,11.68])for(const s of [-1,1])walk(s*u,-18,s*u,17);
    for(const v of [-1,0,1])walk(-18,v,18,v);
    for(const u of [-1.3,0,1.3])for(const right of [true,false]){
      const side=right?1:-1;
      const route=[[1.32,5],[1.57,21.05],[right?9.255:-4.529,24.87],[right?11.69:-7.07,29.11],
        [right?12.22:-7.65,44.5],[right?11.81:-8.18,92.25]];
      for(let j=1;j<route.length;j++){
        const [x,z]=route[j-1],[a,b]=route[j];
        walk(x+u,z,a+u,b);
      }
      const [x,z]=pt(2.12+side*9.87+u,47);
      assert.ok(display.surface.floor(x,z)>surfaceAt(x,z));
    }
    for(const a of [-1,1])for(const b of [-1,1])for(const [u,v] of [[6.335,2.224],[12.85,2.04]]){
      const [x,z]=pt(a*u,b*v);
      assert.ok(collider.push({x,z},.38,y+.69));
    }
    display.dispose();display.dispose();
    assert.equal(display.surface.floor(...pt(-7.77,47)),undefined);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    assert.equal(getReleased(),3);
    const late=make();late.dispose();await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Haean Park,',steps,'steps,',tris,'triangles,',bytes,'bytes');
  }
  // Tanchon. Approach through the gap in the fence, try the ramps
  // on both sides of the rails and continue to the street behind.
  {
    const {x,z,y,angle}=tanchonStation,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const n=world.north,place=n.places.find(p=>p.name==='단천청년역');
    assert.equal(place?.en,'Tanchon Chongnyon Station');
    const [px,pz,heading]=n.view(place.name,place.x,place.z);
    const [A,B]=at(-12.538,16.097);
    assert.ok(Math.hypot(A-px,B-pz)<.01);
    assert.ok(Math.cos(Math.atan2(place.x-px,pz-place.z)+heading)>.999);
    assert.ok(n.walls(340,-641).endsWith('/north-tanchon.js'));
    assert.notEqual(n.walls(339,-641),n.walls(340,-641));
    for(const [u,v,h] of [[0,0,14.286],[0,-12,10.247],[11,-6,8.241],[0,-16,3.883]])
      assert.ok(Math.abs(collider.roofAt(...at(u,v),Infinity)-y-h)<.021);
    const previous=globalThis.__game,stamps=[],savedType=context.fillText;
    const near={x:px,z:pz},weather={mode:'clear'};
    let hour=9.5;
    try{
      context.fillText=text=>stamps.push(text);
      globalThis.__game={clockH:()=>hour,weather};
      const make=()=>atTanchon({T,scene,collider,sites:[tanchonStation]});
      const view=make(),floor=view.surface.floor;
      await view.ready;
      const main=scene.getObjectByName('KP Tanchon platform');
      const man=scene.getObjectByName('KP Tanchon passenger');
      assert.ok(main&&man&&!man.visible&&stamps.includes('매표구'));
      assert.deepEqual(stamps.slice(0,12),['12','1','2','3','4','5','6','7','8','9','10','11']);
      const platform=measure(main,true,false,true),guest=measure(man,false);
      const tris=platform.tris+guest.tris,bytes=platform.bytes+guest.bytes;
      assert.ok(tris<17800&&bytes<1460000);
      // The gate lights follow the pinned sky. The hands and passenger
      // continue to follow the train time, even at a fixed sunset.
      const p=main.geometry.attributes.position,initial=p.array.slice();
      const fixed=collider.extra.length;
      view.watch(22,man.position,0);
      assert.ok(!man.visible&&main.material.emissiveIntensity>1);
      view.watch(22,near,120);
      assert.ok(man.visible&&collider.extra.length===fixed+1);
      const head=man.skeleton.bones.find(b=>b.name==='glance'),pose=head.rotation.x;
      // In the rest pose the hair should be above the chin. The
      // frame helper takes yaw in degrees but pitch in radians.
      const {position:vertex,skinIndex:bone,color}=man.geometry.attributes;
      let top=-Infinity,chin=Infinity;
      for(let i=0;i<vertex.count;i++){
        if(bone.getX(i)!==man.skeleton.bones.indexOf(head))continue;
        if(color.getX(i)<.13)top=Math.max(top,vertex.getY(i));
        else chin=Math.min(chin,vertex.getY(i));
      }
      assert.ok(top>1.37&&chin<1.12);
      hour=13.25;
      view.watch(22,near,5200);
      assert.notEqual(head.rotation.x,pose);
      assert.deepEqual(p.array.subarray(0,-24),initial.subarray(0,-24));
      const i=p.count-2;
      assert.ok(p.getX(i)*main.scale.x>.78&&Math.abs(p.getY(i)*main.scale.y-6.166)<.031);
      const version=p.version;
      view.watch(12,near,7120);
      assert.equal(p.version,version);
      assert.equal(main.material.emissiveIntensity,0);
      const walk=(a,b,c,d)=>{
        const steps=Math.ceil(Math.hypot(a-c,b-d)/.127);
        let last;
        for(let i=0;i<=steps;i++){
          const [x,z]=at(a+(c-a)*i/steps,b+(d-b)*i/steps);
          const h=Math.max(surfaceAt(x,z),floor(x,z)??-Infinity);
          assert.ok(!collider.push({x,z},.399,h+.59));
          if(i)assert.ok(Math.abs(h-last)<.172);
          assert.notEqual(coverAt(x,z),3);
          last=h;
        }
      };
      for(const span of [[-12.538,16.097,0,14.46],[-8.98,25.9,-8.98,1.64],
        [-8.98,2.36,0,2.36],[0,16.49,0,-20.11],[-39,14,31,14],
        [-39,24.87,31,24.87],[-36,2.92,31,2.92],[-32,8.75,27,8.75],
        [-2.67,-14.95,-2.67,-18.23],[-27.14,-14.08,-27.14,-18.11]])walk(...span);
      assert.ok(Math.abs(floor(...at(-8.98,19.84))-y-.429)<.001);
      assert.equal(floor(...at(1,19.84)),undefined);
      // The map pin is on the sloping side of the dropped kerb.
      assert.ok(Math.abs(floor(...at(-12.538,16.097))-y-.786854)<.001);
      assert.ok(Math.abs(floor(...at(-13.5,16.097))-y-.891)<.001);
      for(const [u,v] of [[-26.45,8.49],[-29.61,9.49],[-39.34,9.55]])
        assert.ok(!collider.push({x:at(u,v)[0],z:at(u,v)[1]},.3,y+1.035));
      weather.mode='rain';view.watch(12,near);
      assert.ok(!man.visible&&collider.extra.length===fixed);
      weather.mode='clear';hour=20;view.watch(12,near);
      assert.equal(man.visible,false);
      view.dispose();view.dispose();
      assert.equal(floor(x,z),undefined);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      assert.equal(platform.getReleased(),3);
      assert.equal(guest.getReleased(),2);
      console.log('[PASS] Tanchon station, both platforms, clock, passenger and cleanup',tris,'triangles',bytes,'bytes');
    }finally{
      if(previous===undefined)delete globalThis.__game;else globalThis.__game=previous;
      if(savedType===undefined)delete context.fillText;else context.fillText=savedType;
    }
  }
  // Rajin, from the surveyed dry street over the missing coast cells.
  // The skiff rolls at the mooring but the footway stays still.
  {
    const make=()=>fishing({T,scene,collider,sites:[rajinLanding]});
    const media=globalThis.matchMedia,steady={matches:false};
    let display;
    try{
      globalThis.matchMedia=()=>steady;
      display=make();
      await display.ready;
    }finally{
      if(media===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=media;
    }
    const pin=world.north.places.find(p=>p.name==='라진 바닷가 부두');
    assert.equal(pin?.en,'Rajin Waterfront Landing');
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    assert.equal(scene.children.length,2);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<14700&&bytes<1.25e6);
    const hull=scene.getObjectByName('KP Rajin skiff');
    const dock=scene.getObjectByName('KP Rajin waterfront');
    const fixed=dock.matrix.clone();
    display.watch(pin,1000);
    const afloat=hull.matrix.clone();
    display.watch(pin,3400);
    assert.ok(!afloat.equals(hull.matrix));
    assert.ok(fixed.equals(dock.matrix));
    steady.matches=true;
    display.watch(pin,1000);
    const quiet=hull.matrix.clone();
    display.watch(pin,3400);
    assert.ok(quiet.equals(hull.matrix));
    assert.equal(hull.position.y,0);
    assert.equal(display.surface.floor(pin.x,pin.z),undefined);
    const {x,z,angle}=rajinLanding,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const near=trees.filter(([a,b])=>Math.hypot(a-x,b-z)<110);
    for(const d of [-.88,0,.88]){
      let last;
      for(let i=0;i<=950;i++){
        const [a,b]=pt(-48+i*.1,d),floor=display.surface.floor(a,b);
        if(floor==null)assert.notEqual(coverAt(a,b),3);
        const y=floor??surfaceAt(a,b);
        assert.ok(!collider.push({x:a,z:b},.38,y+.56),'Wharf '+[a,b]);
        assert.ok(near.every(([x,z])=>Math.hypot(x-a,z-b)>.81));
        if(last!=null)assert.ok(Math.abs(last-y)<.19);
        last=y;
      }
    }
    for(const [u,v] of [[4.62,1.609],[25.74,-2.32],[47.39,0]]){
      const [x,z]=pt(u,v);
      assert.ok(collider.push({x,z},.38,display.surface.floor(x,z)+.17));
    }
    display.dispose();display.dispose();
    assert.equal(display.surface.floor(...pt(17,0)),undefined);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    assert.equal(getReleased(),4);
    const late=make();late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Rajin landing and skiff,',tris,'triangles,',bytes,'bytes');
  }
  // Follow the model street into the practice circle. The kart
  // must wait without adding a new copy of the solid each frame.
  {
    const {x,y,z,angle}=practicePark,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const pt=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const bump=(u,v)=>{
      const p=pt(u,v);
      return !!collider.push(p,.295,surfaceAt(p.x,p.z)+.47);
    };
    const config={T,scene,sites:[practicePark],collider,terrain:world.north.terrain};
    const early=practiceScene(config);
    early.dispose();await early.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const view=practiceScene(config);
    await view.ready;
    collider.warm(2714,x,z);
    const count=collider.extra.length;
    assert.equal(count,base+23);
    assert.ok(Math.abs(surfaceAt(x,z)-y)<.07);
    assert.equal(scene.children.length,2);
    const [road,kart]=scene.children;
    assert.equal(road.name,'KP practice streets');
    assert.equal(kart.name,'KP practice kart');
    const img=road.material.map.image;
    let bytes=img.width*img.height*4*7/3,tri=0;
    for(const {geometry:g} of [road,kart]){
      tri+=g.index.count/3;
      for(const a of [g.index,...Object.values(g.attributes)]){
        assert.ok(a.array.every(Number.isFinite));
        bytes+=2*a.array.byteLength;
      }
    }
    assert.ok(bytes<1950000&&tri<13000);
    for(const u of [.71,2.69,4.67])for(let v=-42;v<-6;v+=.24)assert.ok(!bump(u,v));
    for(const side of [-1,1])assert.ok(bump(2.69+side*3.91,-37.36));
    for(let a=0;a<6.28;a+=.055)assert.ok(!bump(2.69+3.6*Math.cos(a),-2.53+3.6*Math.sin(a)));
    assert.ok(bump(2.69,-2.53)&&bump(17.67,2.13)&&bump(22.21,2.13));
    const far=pt(0,-9);
    view.frame(0,far,11);
    assert.ok(kart.visible);
    const p=kart.position.clone();
    view.frame(108,far,11);
    assert.ok(p.distanceTo(kart.position)>.004);
    p.copy(kart.position);
    const near={x:p.x+.92,z:p.z+.37};
    for(let j=0;j<12;j++)view.frame(206+j*93,near,11);
    assert.equal(count+1,collider.extra.length);
    assert.ok(p.equals(kart.position));
    view.frame(1423,far,11);
    assert.equal(count,collider.extra.length);
    view.frame(1500,far,20);
    assert.ok(!kart.visible);
    view.frame(1575,near,11);
    assert.equal(count+1,collider.extra.length);
    view.dispose();view.dispose();
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    assert.ok(!bump(2.69,-2.53));
    console.log('[PASS] Onsong traffic park, footpaths and yielding',tri,Math.ceil(bytes));
  }
  // Majon. Walk in from the sand, cross the mapped lane and step
  // onto the entrance apron. Approach the lower terrace under its rim.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='함흥 마전해수욕장');
    assert.equal(pin?.en,'Majon Beach, Hamhung');
    const [px,pz,yaw,pitch]=n.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    // Frame the top of the tower from the sand on arrival.
    const top=majon.y+21.17-surfaceAt(px,pz)-.8;
    const distance=Math.hypot(pin.x-px,pin.z-pz)+7*Math.cos(pitch);
    assert.ok(pitch>-.3&&Math.atan2(top,distance)+pitch<.46);
    assert.notEqual(coverAt(px,pz),3);
    assert.ok(n.walls(124,-503).endsWith('/north-majon.js'));
    assert.notEqual(n.walls(123,-503),n.walls(124,-503));
    const {x,z,angle,y}=majon,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const roof=(u,v)=>collider.roofAt(...at(u,v),Infinity)-y;
    for(const [u,v,h]of [[0,-1,7.48],[-19,-7,17.24],[-8,-4,21.17],[21,-8,12.54]])
      assert.ok(Math.abs(roof(u,v)-h)<.01);
    assert.equal(roof(29,-1),-Infinity);
    const make=()=>majonBeach({T,scene,collider,sites:[majon],terrain:n.terrain});
    const display=make();
    assert.equal(display.surface.floor(...at(-2.7,17)),undefined);
    await display.ready;
    assert.equal(scene.children.length,1);
    const g=scene.children[0].geometry,{tris,bytes,getReleased}=measure(scene);
    display.watch(()=>({k:'summer'}));
    const colors=g.attributes.color,range=colors.updateRanges.at(-1);
    const first=colors.array.slice();
    assert.ok(range.start>0&&range.start+range.count===first.length);
    const ram=bytes+range.count*2;
    assert.ok(tris<=13900&&ram<1310000);
    display.watch(()=>({k:'autumn',a:.82}));
    assert.deepEqual(colors.array.subarray(0,range.start),first.subarray(0,range.start));
    assert.notDeepEqual(colors.array.subarray(range.start),first.subarray(range.start));
    display.watch(()=>({k:'bare'}));
    assert.ok(g.drawRange.count>0&&g.drawRange.count<g.index.count);
    display.watch(()=>({k:'summer'}));
    assert.equal(g.drawRange.count,g.index.count);
    assert.deepEqual(colors.array,first);
    const walk=(from,to,r=.38)=>{
      const steps=Math.ceil(Math.hypot(from[0]-to[0],from[1]-to[1])/.142);
      let h,risers=0;
      for(let j=0;j<=steps;j++){
        const x=from[0]+(to[0]-from[0])*j/steps,z=from[1]+(to[1]-from[1])*j/steps;
        const y=Math.max(surfaceAt(x,z),display.surface.floor(x,z)??-Infinity);
        assert.notEqual(coverAt(x,z),3);
        assert.ok(!collider.push({x,z},r,y+.5));
        if(j){
          assert.ok(Math.abs(y-h)<.226);
          if(y-h>.15)risers++;
        }
        h=y;
      }
      return risers;
    };
    walk([px,pz],at(-2.708,26));
    walk(at(-33,6.32),at(33,8.928),1.12);
    for(const u of [-4.431,-2.708,-1.021])assert.equal(walk(at(u,26),at(u,.731)),16);
    walk(at(20.71,1.65),at(20.71,-1.17));
    const [a,b]=at(-14.351,30.962);
    const post=()=>!!collider.push({x:a,z:b},.26,heightAt(a,b)+.57);
    assert.ok(post());
    releaseOwned(display,g);
    assert.equal(getReleased(),3);
    assert.ok(!post());
    assert.equal(display.surface.floor(...at(-2.7,17)),undefined);
    const late=make();late.dispose();await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Majon stairs, road and arcade',tris,'triangles',ram,'bytes');
  }
  // Sinpho. Walk each dogleg across both mitres, test the vehicle
  // access between the buildings, then check the moorings at sea.
  {
    const {x,z,angle}=phungo,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const pin=world.north.places.find(p=>p.name==='신포시 바다가양식사업소');
    assert.equal(pin?.en,'Sinpho City Offshore Farm');
    const [a,b,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.abs(Math.atan2(pin.x-a,b-pin.z)+yaw)<.001);
    const display=farmPort({T,scene,collider,sites:[phungo]});
    assert.equal(display.surface.floor(a,b),undefined);
    await display.ready;
    const {tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,1);
    const dock=scene.children[0],ships=dock.children[0];
    assert.equal(dock.children.length,1);
    assert.ok(ships.isInstancedMesh&&ships.count===20&&ships.boundingSphere.radius<72);
    assert.ok(bytes<2e6&&tris<64000);
    const deck=(u,v)=>display.surface.floor(...at(u,v));
    assert.equal(display.surface.floor(a,b),2.048);
    assert.ok(!collider.push({x:a,z:b},.38,2.68));
    let steps=0;
    const near=trees.filter(([u,v])=>Math.hypot(u-x,v-z)<236);
    function walk(path){
      let h;
      for(let i=1;i<path.length;i++){
        const [x,z]=path[i-1],[a,b]=path[i],n=Math.ceil(Math.hypot(x-a,z-b)/.079);
        for(let j=0;j<=n;j++){
          const [u,v]=at(x+(a-x)*j/n,z+(b-z)*j/n);
          const floor=display.surface.floor(u,v);
          if(floor==null){
            assert.ok(z<0&&coverAt(u,v)!==3);
          }
          const y=floor??surfaceAt(u,v);
          if(h!=null)assert.ok(Math.abs(y-h)<.18,'Sinpho height '+[u,v,y,h]);
          assert.ok(!collider.push({x:u,z:v},.38,y+.65),'Sinpho barrier '+[u,v]);
          assert.ok(near.every(([a,b])=>Math.hypot(u-a,v-b)>.763));
          h=y;steps++;
        }
      }
    }
    for(const d of [-.39,0,.39]){
      walk([[29+d,-55],[29+d,3],[3+d,3],[3+d,127.793],[-35,138.015]]);
      walk([[3,7+d],[76+d,7+d],[76+d,155.492],[-66,188.578]]);
    }
    for(const [u,v] of [[3,63],[4,117],[75,110],[-28,179.7],[-27,136.1]]){
      assert.equal(coverAt(...at(u,v)),3);
      assert.ok(deck(u,v)>2);
    }
    // Water used to turn back to soil under and beyond the face of
    // the quay. Check both collision cover and the terrain triangles.
    for(let u=7;u<=72;u+=1.5)for(let v=12.5;v<=44;v+=.8){
      const p=at(u,v);
      assert.equal(coverAt(...p),3);
      assert.ok(surfaceAt(...p)<=.01);
    }
    for(const [u,v] of [[16,60],[43,121],[-5,149],[96,142]]){
      assert.equal(deck(u,v),undefined);
      assert.equal(coverAt(...at(u,v)),3);
    }
    for(const [u,v] of [[.44,60],[79.18,75],[-37,138],[70,-34.58]]){
      const [x,z]=at(u,v);
      assert.ok(collider.push({x,z},.38,deck(u,v)+.52),'Sinpho wall '+[u,v]);
    }
    const buffer=ships.instanceMatrix;
    const checkWater=()=>{
      for(let i=0;i<ships.count;i++){
        const m=new T.Matrix4();
        ships.getMatrixAt(i,m);
        for(const x of [-4.7,0,4.1])for(const z of [-1.2,1.2]){
          const p=new T.Vector3(x,0,z).applyMatrix4(m);
          assert.ok(Math.abs(p.y)<.125);
          assert.equal(coverAt(...at(p.x,p.z)),3);
          assert.equal(deck(p.x,p.z),undefined);
        }
      }
    };
    const now=performance.now(),dockside={x:a,z:b};
    display.watch(dockside,now+101);checkWater();
    const still=buffer.array.slice();
    display.watch(dockside,now+714);checkWater();
    assert.notDeepEqual(buffer.array,still);
    display.watch({x:0,z:0},now+900);
    const rest=buffer.version;
    display.watch({x:0,z:0},now+1300);
    assert.equal(buffer.version,rest);
    // At night clear only the two workers, including collision,
    // even when the boat matrices have already stopped changing.
    const crew=(d)=>{
      const [x,z]=at(5.19,89.787+d);
      return !!collider.push({x,z},.137,2.663);
    };
    display.watch(dockside,now+1510,12);
    const all=collider.extra.length;
    assert.ok(crew(0)&&crew(.748)&&crew(-.748));
    display.watch(dockside,now+1570,21);
    assert.equal(collider.extra.length,all-2);
    assert.ok(crew(0)&&!crew(.748)&&!crew(-.748));
    assert.ok(dock.geometry.drawRange.count<dock.geometry.index.count);
    display.watch(dockside,now+1620,10);
    assert.equal(dock.geometry.drawRange.count,dock.geometry.index.count);
    assert.equal(collider.extra.length,all);
    display.dispose();display.dispose();
    assert.equal(getReleased(),5);
    assert.equal(deck(3,64),undefined);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Sinpho',steps,'steps',tris,'triangles',bytes,'bytes, both arms, 20 hulls and release');
  }
  // Follow the pin at Sinanju through the east steps to the platform.
  // Include the two outer shoulders of the walk beside the ticket ledges.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='신안주청년역');
    assert.equal(pin?.en,'Sinanju Chongnyon Station');
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    const {x,z,y,angle}=sinanju,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    assert.ok(Math.hypot(px-at(-13.573,34.4)[0],pz-at(-13.573,34.4)[1])<.05);
    assert.ok(n.walls(-243,-452).endsWith('/north-sinanju.js'));
    assert.notEqual(n.walls(-242,-452),n.walls(-243,-452));
    for(const [u,v,h]of [[0,-11,18.46],[20,-10,12.927],[50,-10,9.527],[-76,-12,8.907],[0,-49,9.409]]){
      assert.ok(Math.abs(collider.roofAt(...at(u,v),Infinity)-y-h)<.012);
    }
    const make=()=>stationSquare({T,scene,collider,sites:[sinanju],terrain:n.terrain});
    const early=make();early.dispose();await early.ready;
    assert.equal(scene.children.length,0);
    const display=make(),floor=display.surface.floor;
    assert.equal(floor(x,z),undefined);
    await display.ready;
    assert.equal(scene.children.length,2);
    const square=scene.getObjectByName('KP Sinanju square');
    const passenger=scene.getObjectByName('KP Sinanju traveller');
    const {tris,bytes,getReleased}=measure(square);
    const geo=passenger.geometry,uniform=geo.attributes.color,summer=uniform.array.slice();
    let disposed=0;
    for(const r of [geo,passenger.material])r.addEventListener('dispose',()=>disposed++);
    const winter=()=>({k:'bare'}),warm=()=>({k:'summer'});
    const fixed=collider.extra.length;
    display.watch(warm,13,passenger.position,100);
    assert.equal(passenger.visible,false);
    display.watch(warm,13,pin,300);
    assert.ok(passenger.visible);
    assert.equal(collider.extra.length,fixed+1);
    display.watch(winter,13,pin,500);
    assert.ok(summer.some((v,i)=>v!==uniform.array[i]));
    display.watch(warm,13,pin,700);
    assert.deepEqual(summer,uniform.array);
    display.watch(warm,13,{x:x+180,z},900);
    assert.equal(collider.extra.length,fixed);
    display.watch(warm,13,pin,1100);
    assert.ok(passenger.visible);
    const walk=(l,b,r,f)=>{
      const steps=Math.ceil(Math.hypot(r-l,f-b)/.119);
      let last;
      for(let j=0;j<=steps;j++){
        const u=l+(r-l)*j/steps,v=b+(f-b)*j/steps,[x,z]=at(u,v);
        const h=Math.max(surfaceAt(x,z),floor(x,z)??-Infinity);
        assert.notEqual(coverAt(x,z),3);
        assert.ok(!collider.push({x,z},.382,h+.51),'Sinanju '+u+','+v);
        if(j)assert.ok(Math.abs(last-h)<.171);
        last=h;
      }
    };
    walk(-13.573,34.4,0,8.2);
    for(const u of [-2.75,-1.26,0,.81,1.93,2.75])walk(u,34,u,-39);
    for(const p of [[-78,-29,74,-29],[-197,-52,56,-43.08],[-22,8,32,8],
                    [-2.61,-25.77,3.45,-25.77],[-80,-35.492,60,-34.52]])walk(...p);
    for(let i=0;i<6;i++)assert.ok(Math.abs(floor(...at(0,4.439+i*.396))-y-(6-i)*.17)<.001);
    for(const side of [-1,1]){
      for(const v of [-20.6,-15.344,-11.09,-6.836,-1.5]){
        const [x,z]=at(2.96*side,v);
        assert.ok(collider.push({x,z},.382,y+1.52));
      }
    }
    assert.ok(tris+geo.index.count/3<13770);
    assert.ok(bytes<1100000);
    display.dispose();display.dispose();
    assert.equal(floor(x,z),undefined);
    assert.equal(getReleased(),3);
    assert.equal(disposed,2);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Sinanju station, traveller and handcarts',tris+geo.index.count/3,'triangles');
  }
  // Cross the Bipa jetty, turn at the gangway, go up and back down
  // the companionway. Sample both shoulders as well as the centre.
  {
    const make=()=>boatPier({T,scene,collider,sites:[bipaPier]});
    const pin=world.north.places.find(p=>p.name==='비파 유람선 선착장');
    assert.equal(pin?.en,'Bipa Sightseeing Pier');
    const [x0,z0,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.abs(Math.atan2(pin.x-x0,z0-pin.z)+yaw)<.001);
    const display=make();
    await display.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<19500&&bytes<=1.5e6);
    const {x,z,angle}=bipaPier,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const deck=(u,v)=>display.surface.floor(...pt(u,v));
    const near=trees.filter(([a,b])=>Math.hypot(a-x,b-z)<140);
    let steps=0;
    function walk(way){
      let prev;
      for(let i=1;i<way.length;i++){
        const [u,v]=way[i-1],[a,b]=way[i];
        const n=Math.ceil(Math.hypot(u-a,v-b)/.064);
        for(let k=0;k<=n;k++){
          const [x,z]=pt(u+(a-u)*k/n,v+(b-v)*k/n);
          const y=display.surface.floor(x,z),h=y??surfaceAt(x,z);
          if(y==null)assert.notEqual(coverAt(x,z),3);
          assert.ok(!collider.push({x,z},.38,h+.65),'Bipa '+[x,z]);
          if(prev!=null)assert.ok(Math.abs(prev-h)<.195,'Bipa step '+[prev,h]);
          assert.ok(near.every(([a,b])=>Math.hypot(a-x,b-z)>.81));
          prev=h;steps++;
        }
      }
    }
    for(const d of [-.28,0,.28]){
      walk([[-18,d*2.3],[83.06,d*2.3]]);
      const way=[[-13.78,d],[69.25+d,d],[69.25+d,4.37+d],[57.64,4.37+d]];
      walk(way);
      walk(way.reverse());
      walk([[69.25+d,4.37+d],[73.981,4.37+d],[73.981,5.617]]);
    }
    assert.ok(deck(58,4.37)-deck(58,0)>2.3);
    for(const [u,v] of [[64,1.712],[63,7],[85,0],[10,-2]]){
      assert.equal(deck(u,v),undefined);
      assert.equal(coverAt(...pt(u,v)),3);
    }
    for(const [u,v] of [[34,.962],[83.513,0],[67.86,3.826],[60,6.12]]){
      const [x,z]=pt(u,v);
      assert.ok(collider.push({x,z},.38,deck(u,v)+.62),'Rail '+[u,v]);
    }
    display.dispose();display.dispose();
    assert.equal(deck(69,3),undefined);
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Bipa pier,',steps,'steps,',tris,'triangles,',bytes,'bytes');
  }
  // Two levels of detail on the same 79 farm lots. Check the three
  // existing footprints' block and follow every gate in the near worker.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='은파군 대청리 살림집');
    assert.equal(pin?.en,'Taechong-ri Houses, Unpha County');
    const {x,z,angle}=taechong,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.9999);
    const at=(i,j)=>[x+i*c-j*s,z+i*s+j*c];
    const hit=(x,z)=>collider.push({x,z},.35,surfaceAt(x,z)+.5);
    assert.equal(taechong.clear.length,79);
    assert.ok(hit(...at(-96.31,-70.07)));
    assert.ok(!hit(px,pz));
    const make=()=>unpha({scene,T,collider,terrain:n.terrain,sites:[taechong]});
    const early=make();
    early.dispose();await early.ready;
    assert.equal(scene.children.length,0);
    const view=make();await view.ready;
    const [far,near]=scene.children;
    assert.equal(scene.children.length,2);
    const cold=()=>({k:'bare'}),warm=()=>({k:'summer'});
    view.watch({x:px,z:pz},warm,19);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<=60000&&bytes<1700000);
    assert.equal(near.count,12);
    assert.ok(!hit(px,pz));
    for(const [u,v]of taechong.clear){
      assert.ok(hit(...at(u,v)));
      for(const t of [4.2,5.91,7.47,8.6])for(const r of [-2.74,-2.35,-1.96]){
        const [a,b]=at(u+r,v+t);
        assert.ok(!hit(a,b),'Farm gate '+[u,v,r,t]);
      }
      for(const i of [-6.9,6.9])for(const j of [-7.62,7.62]){
        const [a,b]=at(u+i,v+j),f=surfaceAt(a,b);
        assert.ok(Number.isFinite(f)&&coverAt(a,b)!==3);
        assert.ok(collider.roadAt(a,b,f+.42,f)<-1000);
      }
    }
    for(const [u,v]of [[-135,-74],[38,76],[400,103],[-24.12,2.94]]){
      const [a,b]=at(u,v);
      view.watch({x:a,z:b},cold,22);
      const lots=new Set();
      for(const mesh of [far,near]){
        const g=mesh.geometry;
        assert.ok(g.drawRange.count>0&&g.drawRange.count<g.index.count);
        assert.equal(mesh.visible,mesh.count>0);
        for(let i=0;i<mesh.count;i++)lots.add(g.attributes.kpLot.getX(i));
      }
      assert.equal(lots.size,79);
      assert.equal(far.count+near.count,79);
      assert.ok(near.count<=12);
      if(u===400)assert.equal(near.count,0);
    }
    view.watch({x:px,z:pz},warm,6);
    assert.equal(near.geometry.drawRange.count,near.geometry.index.count);
    view.dispose();view.dispose();
    assert.equal(getReleased(),6);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Taechong-ri',tris,'triangles',bytes,'bytes, gates, lanes, seasonal beds and cleanup');
  }
  // Salt pans at Hwado. Walk from the graded track into the open
  // store and out along both banks of the supply ditch.
  {
    const {x,z,y,angle}=hwado,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const n=world.north,place=n.places.find(p=>p.name==='광량만염전');
    assert.equal(place?.en,'Kwangnyang Bay Salt Pans');
    const [px,pz,heading]=n.view(place.name,place.x,place.z);
    const [a,b]=at(-.653,2.685);
    assert.ok(Math.hypot(a-px,b-pz)<.01);
    assert.ok(Math.cos(Math.atan2(place.x-px,pz-place.z)+heading)>.999);
    const previous=globalThis.__game,weather={mode:'clear'};
    const media=globalThis.matchMedia,pref={matches:false},near={x:px,z:pz};
    try{
      globalThis.__game={clockH:()=>12,weather};
      globalThis.matchMedia=()=>pref;
      const pans=saltPans({T,scene,collider,sites:[hwado]});
      await pans.ready;
      const field=scene.getObjectByName('KP Hwado salt pans');
      const hand=scene.getObjectByName('KP Hwado raker');
      const floor=pans.surface.floor,fixed=collider.extra.length;
      assert.ok(field&&hand&&!hand.visible&&fixed>base);
      assert.equal(field.material.shadowSide,BackSide, "Hwado salt pans cast shadows from the back face");
      const main=measure(field,true,false,true),worker=measure(hand,false);
      const tris=main.tris+worker.tris,bytes=main.bytes+worker.bytes;
      assert.ok(tris<=20000&&bytes<=2000000);
      const step=(ms,k='summer',hour=12,p=near)=>pans.watch({k},hour,p,ms);
      const hit=(u,v)=>{
        const [x,z]=at(u,v);
        return !!collider.push({x,z},.3,y+.544);
      };
      assert.ok(!hit(5.773,-10.108)&&!hit(-5.85,-68.31));
      assert.ok(hit(-10.49,-66.94)&&hit(-2.7,-73.43)&&hit(7.281,-12.773));
      assert.ok(hit(-.994,-10.78)&&hit(-108,-89));
      step(0,'summer',11,hand.position);
      assert.ok(!hand.visible);
      step(75);
      assert.ok(hand.visible&&hit(5.773,-10.108));
      const joint=id=>hand.skeleton.bones.find(b=>b.name===id);
      const grip=new T.Vector3();
      for(let ms=100;ms<4860;ms+=170){
        step(ms);
        const pole=joint('pole');
        assert.ok(joint('rake').position.equals(pole.position));
        for(const n of [-1,1]){
          const sleeve=joint('sleeve'+n),arm=joint('forearm'+n),p=joint('grip'+n);
          assert.ok(Math.abs(sleeve.position.distanceTo(arm.position)-.323)<.0001);
          assert.ok(Math.abs(arm.position.distanceTo(p.position)-.31)<.0001);
          grip.set(0,n===1?1.56:1.176,0).applyQuaternion(pole.quaternion).add(pole.position);
          assert.ok(p.position.distanceTo(grip)<.0001);
        }
      }
      const eye=new T.Object3D(),g=field.geometry,dry=g.drawRange.count;
      function draw(u){
        const [x,z]=at(u,1);
        eye.position.set(x,y+1.67,z);eye.updateMatrixWorld(true);
        field.onBeforeRender(null,scene,eye);
        return g.drawRange.count;
      }
      assert.ok(draw(0)===g.index.count&&dry<g.index.count);
      assert.ok(draw(94)===dry&&draw(0)>dry);
      pref.matches=true;
      step(5010);
      const still=joint('pole').position.clone();
      step(6290);
      assert.ok(still.equals(joint('pole').position));
      pref.matches=false;
      step(6470);
      assert.ok(!still.equals(joint('pole').position));
      for(const [u,v,h]of [[0,0,.133],[1.49,11,.165],[11,17,.037],[-5.85,-84,.104]])
        assert.ok(Math.abs(floor(...at(u,v))-y-h)<.001);
      assert.equal(floor(...at(209,0)),undefined);
      const walk=(a,b,c,d)=>{
        const steps=Math.ceil(Math.hypot(a-c,b-d)/.127);
        let last;
        for(let i=0;i<=steps;i++){
          const [x,z]=at(a+(c-a)*i/steps,b+(d-b)*i/steps);
          const h=Math.max(surfaceAt(x,z),floor(x,z)??-Infinity);
          assert.ok(!collider.push({x,z},.399,h+.59));
          if(i)assert.ok(Math.abs(h-last)<.172);
          assert.notEqual(coverAt(x,z),3);
          last=h;
        }
      };
      for(const span of [[210,0,-174,0],[1.61,1,1.61,-66.51],[1.61,-66.51,-5.85,-66.51],
        [-5.85,-66.51,-5.85,-103],[-1.6,0,-1.6,63.17],[-174,-19.79,167,-19.79]])
        walk(...span);
      weather.mode='rain';step(7130);
      assert.ok(!hand.visible&&!hit(5.773,-10.108)&&draw(0)>dry&&draw(0)<g.index.count);
      weather.mode='clear';step(7420,'bare');
      assert.ok(!hand.visible&&draw(0)===dry);
      step(8050,'summer',18.25);
      assert.ok(!hand.visible&&collider.extra.length===fixed);
      step(8810,'summer',8);
      assert.ok(hand.visible);
      pans.dispose();pans.dispose();
      assert.equal(floor(px,pz),undefined);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      assert.equal(main.getReleased(),3);
      assert.equal(worker.getReleased(),2);
      console.log('[PASS] Hwado, salt pans, open shed, grips, brine and winter',tris,'triangles',bytes,'bytes');
    }finally{
      if(previous===undefined)delete globalThis.__game;else globalThis.__game=previous;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Huichon. The side walks join the landing behind the plants.
  // Check the complete route up the steps and both sloping walks.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='희천려관');
    assert.equal(pin?.en,'Huichon Hotel');
    const {x,z,y,angle}=huichon,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.9999);
    assert.ok(n.walls(-130,-583).endsWith('/north-huichon.js'));
    assert.notEqual(n.walls(-131,-583),n.walls(-130,-583));
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const hit=(x,z,h=surfaceAt(x,z))=>collider.push({x,z},.37,h+.52);
    assert.ok(hit(...at(5.87,-1))&&hit(...at(22,-22)));
    assert.ok(!hit(...at(-9,-17)));
    const make=()=>hotelWalk({T,scene,collider});
    const first=make();first.dispose();await first.ready;
    assert.equal(scene.children.length,0);
    const view=make();await view.ready;
    assert.equal(scene.children.length,1);
    assert.ok(!hit(px,pz));
    assert.ok(hit(...at(12.27,5.61)));
    assert.ok(hit(...at(-2.74,7.89)));
    assert.ok(hit(...at(5.87,.41),y+1.414));
    assert.ok(!hit(...at(5.87,3.78),y+1.414));
    const g=scene.children[0].geometry;
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<10000&&bytes<1400000);
    view.watch(()=>({k:'summer'}));
    assert.equal(g.drawRange.count,g.index.count);
    view.watch(()=>({k:'bare'}));
    assert.ok(g.drawRange.count>0&&g.drawRange.count<g.index.count);
    let steps=0;
    function follow(point){
      let prev;
      for(let j=0;j<=390;j++){
        const [a,b]=at(...point(j/390));
        const h=view.surface.floor(a,b)??surfaceAt(a,b);
        assert.ok(!hit(a,b,h)&&Number.isFinite(h));
        assert.ok(prev==null||Math.abs(prev-h)<.16);
        prev=h;steps++;
      }
      return prev-y;
    }
    for(const d of [-.653,0,.653]){
      assert.ok(Math.abs(follow(t=>[5.87+d,26-t*24.58])-1.414)<.001);
    }
    for(const k of [-1,1]){
      for(const d of [-.109,0,.109]){
        const h=follow(t=>[5.87+17.8*k*(1-t),2.071+d]);
        assert.ok(Math.abs(h-1.414)<.001);
      }
      follow(t=>[5.87+17.17*k*(1-t),9.6]);
    }
    releaseOwned(view,g);
    assert.equal(view.surface.floor(...at(5.87,2)),undefined);
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Huichon Hotel',tris,'triangles',bytes,'bytes',steps,'steps, ramps and release');
  }
  // Namyang. Walk the two gaps through the brush, find the cross gables
  // in the worker tile and leave space for the autumn harvest.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='온성 남양농장');
    assert.equal(pin?.en,'Namyang Farm, Onsong');
    const {x,z,y}=namyang,[px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    assert.ok(n.walls(507,-1194).endsWith('/north-namyang-roofs.js'));
    assert.notEqual(n.walls(506,-1194),n.walls(507,-1194));
    const spawn=()=>threshing({scene,T,collider,terrain:n.terrain,sites:[namyang]});
    const early=spawn();early.dispose();await early.ready;
    assert.equal(scene.children.length,0);
    const farm=spawn();await farm.ready;
    const [pen,birds]=scene.children,{tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,2);
    assert.ok(tris<17000&&bytes+4096<1490000);
    const pos={x:px,z:pz},pile={x:x-41.92,z:z-6.51};
    const fall=()=>({k:'autumn'}),beds=()=>({k:'summer'});
    const warm=collider.extra.length;
    const range=pen.geometry.drawRange;
    farm.watch(beds,14,pos,0);
    const foliage=range.count;
    assert.ok(birds.visible);
    farm.watch(fall,14,pile,80);
    assert.equal(collider.extra.length,warm);
    farm.watch(fall,14,pos,200);
    assert.equal(collider.extra.length,warm+8);
    assert.equal(range.start,0);
    assert.equal(range.count,pen.geometry.index.count);
    assert.ok(collider.push({...pile},.38,y+.63));
    const clear=(u,v)=>!collider.push({x:x+u,z:z+v},.4,surfaceAt(x+u,z+v)+.51);
    assert.ok(clear(px-x,pz-z));
    for(const [a,b,c,d]of [[5.81,-38.8,5.37,-49.25],[-28.87,-17.354,-28.74,-38.23],
      [-27.274,-53.517,-27.721,-121.94],[-.41,-52.25,-.491,-119.218],[-48.3,-1.92,-42.39,.794]]){
      const steps=Math.ceil(Math.hypot(c-a,d-b)/.153);
      for(let j=0;j<=steps;j++)assert.ok(clear(a+(c-a)*j/steps,b+(d-b)*j/steps));
    }
    for(const [a,b,h]of [[11.753,-64.923,6.2],[-14.505,-82.423,6.376],[-40.895,-99.516,6.385]]){
      assert.ok(Math.abs(collider.roofAt(x+a,z+b,Infinity)-y-h)<.02);
      assert.ok(Math.abs(collider.roofAt(x+a-.103,z+b+4.8,Infinity)-y-h+1.24)<.025);
    }
    const bones=birds.skeleton.bones;
    assert.equal(bones.filter(p=>p.name.startsWith('bill')).length,9);
    const ankle=bones.find(b=>b.name==='left2'),start=ankle.position.clone();
    for(let j=1;j<=34;j++)farm.watch(fall,13,{x:x-43,z:z-2.75},200+69*j);
    assert.ok(ankle.position.distanceTo(start)>.52);
    for(let j=1;j<=44;j++)farm.watch(fall,13,pos,2666+77*j);
    assert.ok(ankle.position.distanceTo(start)<.001);
    farm.watch(()=>({k:'bare'}),21,pos,8000);
    assert.ok(!birds.visible&&range.count<pen.geometry.index.count);
    assert.equal(collider.extra.length,warm+8);
    farm.watch(beds,13,pos,9000);
    assert.equal(range.count,foliage);
    assert.equal(collider.extra.length,warm);
    assert.ok(clear(-41.92,-6.51));
    farm.dispose();farm.dispose();
    assert.equal(getReleased(),4);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
  }
  // Songhak-ri, through each gate to the veranda and back to the lane.
  {
    const lots=courtyards(songhak);
    assert.equal(lots.length,83);
    const make=()=>wallSet({T,scene,terrain:world.north.terrain,sites:[songhak],collider});
    const display=make();
    await display.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene,true,true);
    // Allow for the three medium-distance shells even if all of them
    // are present. The generic house details disappear at that distance.
    assert.ok(tris+8044<=20000&&bytes+845760<=2e6);
    const mesh=scene.children[0],g=mesh.geometry;
    assert.equal(mesh.name,'KP Songhak courtyards');
    assert.equal(mesh.material.alphaTest,.42);
    const summer=()=>({k:'summer'}),winter=()=>({k:'bare'});
    const far={x:songhak.x+236,z:songhak.z};
    await display.watch(far,winter);
    const outline=g.drawRange.count;
    assert.ok(outline>0);
    for(const i of [0,21,45,66,82]){
      const p=lots[i];
      await display.watch(p,summer);
      const crop=g.drawRange.count,n=g.index.version;
      assert.ok(crop>outline&&crop<=g.index.count);
      await display.watch(p,summer);
      assert.equal(g.index.version,n);
      await display.watch(p,winter);
      assert.ok(g.drawRange.count>outline&&g.drawRange.count<crop);
      await display.watch(p,summer);
      assert.equal(g.drawRange.count,crop);
      const a=g.attributes.position;
      const active=new T.Vector3();
      for(let j=0;j<crop;j++){
        active.fromBufferAttribute(a,g.index.getX(j));
        assert.ok(g.boundingSphere.containsPoint(active));
      }
    }
    assert.equal(collider.extra.length,base+332);
    const hit=([x,z],r=.43)=>collider.push({x,z},r,surfaceAt(x,z)+.45);
    for(const {at,gate,half,depth} of lots){
      for(const u of [-.59,0,.59]){
        for(let i=0;i<=17;i++)assert.ok(!hit(at(u,.72+i*.38)));
      }
      for(const s of [-1,1]){
        for(const k of [0,.25,.5,.75,1]){
          for(const p of [at(s*(gate+(half-gate)*k),depth),at(s*half,.21+(depth-.21)*k)]){
            const y=surfaceAt(...p);
            assert.ok(Number.isFinite(y));
            assert.ok(!Number.isFinite(collider.roadAt(...p,y+.7,y)));
            assert.ok(hit(p,.22));
          }
        }
      }
    }
    display.dispose();display.dispose();
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=make();late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Songhak-ri,',lots.length,'gates,',tris,'triangles,',bytes,'bytes');
  }
  // The civic centre at Musan. Both entrances lead to walkable
  // interiors. Test the three walking levels and both pairs of hands.
  {
    const {x,z,y,angle}=musanCentre,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const n=world.north,place=n.places.find(p=>p.name==='무산군 종합봉사소 (위치 추정)');
    assert.equal(place?.en,'Musan County Service Centre (approximate location)');
    const [px,pz,heading]=n.view(place.name,place.x,place.z);
    const [a,b]=at(6.025,25.12);
    assert.ok(Math.hypot(a-px,b-pz)<.01);
    assert.ok(Math.cos(Math.atan2(place.x-px,pz-place.z)+heading)>.999);
    const previous=globalThis.__game,weather={mode:'clear'},saved=context.fillText;
    const media=globalThis.matchMedia,pref={matches:false},near={x:px,z:pz};
    try{
      const labels=[];
      context.fillText=text=>labels.push(text);
      globalThis.__game={clockH:()=>11,weather};
      globalThis.matchMedia=()=>pref;
      const hall=musanShops({T,scene,collider,sites:[musanCentre],terrain:n.terrain});
      await hall.ready;
      const field=scene.getObjectByName('KP Musan Service Centre');
      const pair=scene.getObjectByName('KP Musan bear');
      const floor=hall.surface.floor,fixed=collider.extra.length;
      assert.ok(field&&pair&&!pair.visible&&fixed>base);
      for(const label of ['무산군','위생용품','영화관'])assert.ok(labels.includes(label));
      const main=measure(field,true,false,true),actors=measure(pair,false);
      const tris=main.tris+actors.tris,bytes=main.bytes+actors.bytes;
      assert.ok(tris<=35000&&bytes<=2000000);
      const step=(ms,k='summer',hour=12,p=near)=>hall.watch({k},hour,p,ms);
      const hit=(u,v)=>{
        const [x,z]=at(u,v);
        return !!collider.push({x,z},.399,y+.699);
      };
      for(const p of [[-31,-12.46],[-3.2,-2.06],[-5.24,4.84],[23.977,-6.04],[22.6,-21]])
        assert.ok(hit(...p));
      for(const [u,v,h] of [[0,0,.19],[6,25,.12],[22.6,-5,.265],[24,-5,.229]])
        assert.ok(Math.abs(floor(...at(u,v))-y-h)<.001);
      assert.equal(floor(...at(77,0)),undefined);
      step(0,'summer',11,pair.position);
      assert.ok(!pair.visible&&!hit(-7.47,6.74));
      step(200);
      assert.ok(pair.visible&&hit(-7.47,6.74));
      const joint=id=>pair.skeleton.bones.find(b=>b.name===id);
      const grip=new T.Vector3(),gift=joint('gift');
      for(let ms=380;ms<7240;ms+=181){
        step(ms);
        for(const key of ['adult','small'])for(const n of [-1,1]){
          const kid=key==='small';
          const arm=joint(key+'Arm'+n),elbow=joint(key+'Elbow'+n),hand=joint(key+'Hand'+n);
          assert.ok(Math.abs(arm.position.distanceTo(elbow.position)-(kid?.207:.321))<.0001);
          assert.ok(Math.abs(elbow.position.distanceTo(hand.position)-(kid?.196:.304))<.0001);
          grip.set(n*(kid?-.093:.103),kid?.017:-.047,kid?.072:-.029);
          grip.applyQuaternion(gift.quaternion).add(gift.position);
          assert.ok(hand.position.distanceTo(grip)<.0001);
        }
      }
      pref.matches=true;
      step(7510);
      const still=gift.position.clone();
      step(8160);
      assert.ok(still.equals(gift.position));
      pref.matches=false;
      step(8390);
      assert.ok(!still.equals(gift.position));
      const walk=(a,b,c,d)=>{
        const steps=Math.ceil(Math.hypot(a-c,b-d)/.127);
        let last;
        for(let i=0;i<=steps;i++){
          const [x,z]=at(a+(c-a)*i/steps,b+(d-b)*i/steps);
          const h=Math.max(surfaceAt(x,z),floor(x,z)??-Infinity);
          assert.ok(!collider.push({x,z},.399,h+.59));
          if(i)assert.ok(Math.abs(h-last)<.172);
          assert.notEqual(coverAt(x,z),3);
          last=h;
        }
      };
      for(const span of [[0,52,0,-8.1],[6,25,0,3.9],[0,-3.61,0,-16],[-33,-3.722,5.84,-3.722],
        [-32,-15.932,5.846,-15.932],[-31,-7.94,5.6,-7.94],[-9.207,4.13,-9.207,10.522],
        [22.6,45.2,22.6,-15.7],[37,10,-36,10],[15.153,-4.31,15.153,-15.4],
        [30.03,-4.31,30.03,-15.4]])walk(...span);
      for(let i=0;i<4;i++)walk(15,-7.415-i*1.816,30.11,-7.415-i*1.816);
      weather.mode='rain';step(8590);
      assert.ok(!pair.visible&&!hit(-7.47,6.74)&&collider.extra.length===fixed);
      const g=field.geometry,range=g.drawRange;
      weather.mode='clear';step(8770,'bare',17.5);
      assert.ok(!pair.visible&&range.count<g.index.count&&range.start===0);
      const winter=range.count;
      step(8920,'bare',12,{x:x+132,z});
      assert.ok(!pair.visible&&range.start>0&&range.count+range.start===winter);
      step(9310,'summer',9);
      assert.ok(pair.visible&&range.start===0&&range.count>=g.index.count);
      hall.dispose();hall.dispose();
      assert.equal(floor(px,pz),undefined);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      assert.equal(main.getReleased(),3);
      assert.equal(actors.getReleased(),2);
      console.log('[PASS] Musan, hands, shop, cinema, winter and cleanup',tris,'triangles',bytes,'bytes');
    }finally{
      if(saved===undefined)delete context.fillText;else context.fillText=saved;
      if(previous===undefined)delete globalThis.__game;else globalThis.__game=previous;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Musan. Come from the paving, pass both people in the grain
  // aisle, walk the two ends of the market and cross all seven bays.
  {
    const {x,z,y,angle}=musanMarket,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const n=world.north,place=n.places.find(p=>p.name==='무산시장');
    assert.equal(place?.en,'Musan Market');
    const [px,pz,heading]=n.view(place.name,place.x,place.z);
    const [A,B]=at(3.161,38.177);
    assert.ok(Math.hypot(A-px,B-pz)<.01);
    assert.ok(Math.cos(Math.atan2(place.x-px,pz-place.z)+heading)>.999);
    assert.ok(n.walls(396,-1035).endsWith('/north-musan-market.js'));
    assert.notEqual(n.walls(395,-1035),n.walls(396,-1035));
    for(let i=0;i<7;i++)
      assert.ok(Math.abs(collider.roofAt(...at(0,i*8.4-28.5),Infinity)-y-4.81)<.021);
    const previous=globalThis.__game,stamps=[],savedType=context.fillText;
    const near={x:px,z:pz},weather={mode:'clear'};
    let hour=9;
    try{
      context.fillText=text=>stamps.push(text);
      globalThis.__game={clockH:()=>hour,weather};
      const make=()=>musanStalls({T,scene,collider,sites:[musanMarket]});
      const view=make(),floor=view.surface.floor;
      await view.ready;
      const main=scene.getObjectByName('KP Musan stalls');
      const pair=scene.getObjectByName('KP Musan grain stall');
      assert.ok(main&&pair&&!pair.visible);
      for(const label of ['옷감','신발','일용품','수산물','식료품','남새','알곡'])
        assert.ok(stamps.includes(label));
      const yard=measure(main,true,false,true),people=measure(pair,false);
      const tris=yard.tris+people.tris,bytes=yard.bytes+people.bytes;
      assert.ok(tris<15000&&bytes<1270000);
      const fixed=collider.extra.length;
      assert.ok(fixed>base);
      const step=(p,t)=>view.watch('summer',1,p,t);
      step(pair.position,0);
      assert.ok(!pair.visible);
      step(near,210);
      assert.ok(pair.visible&&collider.extra.length>fixed);
      const joint=name=>pair.skeleton.bones.find(b=>b.name===name);
      const turn=joint('buyer').rotation.y;
      assert.equal(joint('scoop').rotation.z,0);
      step(near,4040);
      assert.ok(joint('scoop').rotation.z>1.7);
      assert.notEqual(joint('buyer').rotation.y,turn);
      const blocked=(u,v)=>{
        const [x,z]=at(u,v);
        return !!collider.push({x,z},.3,y+.69);
      };
      assert.ok(blocked(-5,21.9)&&blocked(2.494,21.329)&&blocked(-4.51,23.948));
      assert.ok(blocked(5.882,31.331));
      assert.ok(Math.abs(floor(...at(0,28))-y-.037)<.001);
      assert.ok(Math.abs(floor(...at(0,39.427))-y-.214)<.001);
      assert.equal(floor(...at(0,40)),undefined);
      assert.equal(floor(...at(0,1)),undefined);
      const walk=(a,b,c,d)=>{
        const steps=Math.ceil(Math.hypot(a-c,b-d)/.127);
        let last;
        for(let i=0;i<=steps;i++){
          const [x,z]=at(a+(c-a)*i/steps,b+(d-b)*i/steps);
          const h=Math.max(surfaceAt(x,z),floor(x,z)??-Infinity);
          assert.ok(!collider.push({x,z},.399,h+.59));
          if(i)assert.ok(Math.abs(h-last)<.172);
          assert.notEqual(coverAt(x,z),3);
          last=h;
        }
      };
      for(const span of [[3.161,38.177,0,26.83],[0,46,0,-49],
        [-13.681,25.791,-13.681,-33.89],[13.673,25.84,13.673,-33.741],
        [-31.91,25.84,-31.91,-33.82],[30.91,-33.994,30.91,26.524],
        [-46.81,-7.5,47.08,-7.5],[-36.19,34.48,32.79,34.48],
        [-34.69,-38.06,37.526,-38.06],[-38.79,29.87,-38.79,-37.19],[36.51,29.39,36.51,-38.4]])
        walk(...span);
      for(let i=0;i<8;i++)walk(-31.549,i*8.4-32.7,30.686,i*8.4-32.7);
      hour=17.5;step(near,4110);
      assert.ok(!pair.visible&&collider.extra.length===fixed);
      assert.ok(!blocked(2.494,21.329)&&!blocked(-4.51,23.948));
      hour=13;weather.mode='storm';step(near,4230);
      assert.ok(!pair.visible);
      weather.mode='clear';step(near,5310);
      assert.ok(pair.visible);
      step({x:x+121,z},5430);
      assert.ok(!pair.visible&&collider.extra.length===fixed);
      step(near,5600);
      view.dispose();view.dispose();
      assert.equal(floor(...at(0,30)),undefined);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      assert.equal(yard.getReleased(),3);
      assert.equal(people.getReleased(),2);
      console.log('[PASS] Musan, seven bays, handcart, the grain counter and cleanup',tris,'triangles',bytes,'bytes');
    }finally{
      if(previous===undefined)delete globalThis.__game;else globalThis.__game=previous;
      if(savedType===undefined)delete context.fillText;else context.fillText=savedType;
    }
  }
  // Ryonpho, from both sides of the lane through each pair of gates.
  {
    const create=(terrain=world.north.terrain)=>gardenWalls({T,scene,terrain,sites:[ryonphoGardens],collider});
    const display=create();
    await display.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    const {geometry:g}=scene.children[0];
    assert.ok(tris<19500&&bytes<1.45e6);
    display.watch(()=>({k:'bare'}));
    const cut=g.drawRange.count;
    assert.ok(cut>0&&cut<g.index.count);
    display.watch(()=>({k:'summer'}));
    assert.equal(g.drawRange.count,g.index.count);
    assert.equal(gardens.length,20);
    assert.equal(collider.extra.length,base+110);
    const {x,z,angle}=ryonphoGardens,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const hit=([x,z])=>collider.push({x,z},.377,surfaceAt(x,z)+.67);
    const near=trees.filter(([a,b])=>Math.hypot(x-a,z-b)<160);
    let steps=0,doors=0;
    function walk(path){
      let last;
      for(let j=1;j<path.length;j++){
        const [u,v]=path[j-1],[a,b]=path[j];
        const n=Math.max(1,Math.ceil(Math.hypot(u-a,v-b)/.127));
        for(let k=0;k<=n;k++){
          const p=pt(u+(a-u)*k/n,v+(b-v)*k/n),h=surfaceAt(...p);
          assert.ok(!hit(p),'Ryonpho lane '+p);
          assert.notEqual(coverAt(...p),3);
          assert.ok(near.every(([x,z])=>Math.hypot(p[0]-x,p[1]-z)>.77));
          if(last!=null)assert.ok(Math.abs(h-last)<.26,'Kerb '+p);
          last=h;steps++;
        }
      }
    }
    for(const [i,[a,e,rear,west,east,...feet]] of gardens.entries()){
      const [l,r]=lanes[i%lanes.length],[,,front]=rows[Math.floor(i/lanes.length)];
      doors+=feet.length;
      for(const [out,gate,u,side] of [[l-1.39,west,a,l],[r+1.39,east,e,r]]){
        assert.ok(hit(pt(side,gate-1.54))&&hit(pt(side,gate+1.54)));
        const start=[[out,gate],[u,gate]];
        for(const [x,v] of feet)walk([...start,[u,front],[x,front],[x,v]]);
        if(i!==16||side===r)walk([...start,[u,rear],[(a+e)/2,rear]]);
        for(const d of [-.48,.48])walk([[out,gate+d],[u,gate+d]]);
      }
    }
    assert.equal(doors,35);
    display.dispose();display.dispose();
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=create();
    late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Ryonpho, 40 gates,',steps,'steps,',tris,'triangles,',bytes,'bytes');
  }
  // Chongsan-ri. The shop and each door on either side of the court
  // have different bearings. Test from the foot of each stone stair.
  {
    const n=world.north,origin=chongsanStore;
    const pin=n.places.find(p=>p.name==='청산리 청산상점');
    assert.equal(pin?.en,'Chongsan Store, Chongsan-ri');
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z),pos={x:px,z:pz};
    assert.ok(Math.hypot(origin.x-pin.x,origin.z-pin.z)<.01);
    assert.ok(Math.cos(Math.atan2(origin.x-px,pz-origin.z)+yaw)>.8);
    assert.ok(n.walls(-261,-303).endsWith('/north-chongsan-homes.js'));
    assert.notEqual(n.walls(-261,-304),n.walls(-261,-303));
    const start=(terrain=n.terrain)=>chongsan({T,scene,terrain,collider,sites:[origin]});
    const view=start(),floor=view.surface.floor;
    const p=({x,z,angle})=>{
      const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
      return (u,v)=>[x+c*u-s*v,z+s*u+c*v];
    };
    const at=p(store),rear=p({x:-130043.152,z:-151109.547,angle:110.34605});
    const entry=at(0,.431);
    assert.equal(floor(...entry),undefined);
    await view.ready;
    const [town,figure]=scene.children,{tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,2);
    // Reserve space for the recessed window geometry in the worker
    // as well as the two short seasonal colour strips and a minimum
    // of 64 matrices for the bone texture.
    assert.ok(tris>13500&&tris+1040<=20000&&bytes+113000+13000+4096<2e6);
    const g=town.geometry,skin=figure.skeleton;
    const cold=()=>({k:'bare'}),summer=()=>({k:'summer'}),autumn=()=>({k:'autumn'});
    const stand=collider.extra.length;
    view.watch(cold,12,pos,0);
    const winter=g.drawRange.count;
    assert.ok(winter>0&&!figure.visible);
    const color=g.attributes.color;
    const frost=color.array.slice();
    const updated=color.updateRanges.reduce((n,r)=>n+2*r.count,0);
    assert.ok(updated>0&&updated<=13000);
    color.clearUpdateRanges();
    const leaf=()=>({k:'spring'});
    view.watch(leaf,12,pos,50);
    const bud=g.drawRange.count;
    const lawn=color.array.slice();
    assert.notDeepEqual(frost,lawn);
    assert.ok(winter<bud);
    view.watch(summer,12,pos,100);
    const green=g.drawRange.count;
    assert.ok(bud<green&&green<g.index.count);
    assert.deepEqual(lawn,color.array);
    view.watch(autumn,12,figure.position,200);
    assert.ok(g.drawRange.count===g.index.count&&!figure.visible);
    const version=color.version;
    assert.notDeepEqual(lawn,color.array);
    view.watch(autumn,12,pos,300);
    assert.equal(color.version,version);
    assert.ok(figure.visible&&collider.extra.length===stand+1);
    const bone=name=>skin.bones.find(b=>b.name===name);
    const rake=bone('rake'),tip=new T.Vector3();
    let forward=Infinity,back=-Infinity,high=-Infinity,down=Infinity;
    for(let j=0;j<96;j++){
      view.watch(autumn,12,pos,400+101*j);
      skin.update();
      assert.ok(skin.boneMatrices.every(Number.isFinite));
      for(const i of [0,1]){
        const up=bone('up'+i),arm=bone('low'+i),hand=bone('fist'+i);
        assert.ok(Math.abs(up.position.distanceTo(arm.position)-.327)<.0001);
        assert.ok(Math.abs(arm.position.distanceTo(hand.position)-.332)<.0001);
        const grip=tip.set(i?.013:-.013,i?1.321:1.09,.053).applyQuaternion(rake.quaternion).add(rake.position);
        assert.ok(hand.position.distanceTo(grip)<.001);
      }
      for(const dx of [-.228,0,.228]){
        tip.set(dx,-.0375,.003).applyQuaternion(rake.quaternion).add(rake.position);
        forward=Math.min(forward,tip.z);
        back=Math.max(back,tip.z);
        const clearance=figure.position.y+tip.y-heightAt(...at(17.58+tip.z,6.216-tip.x))-.071;
        down=Math.min(down,clearance);
        high=Math.max(high,clearance);
      }
    }
    assert.ok(back-forward>.5&&down>-.005&&down<.01&&high>.122&&high<.157);
    const walk=(...points)=>{
      let h;
      for(let i=1;i<points.length;i++){
        const [a,b]=points[i-1],[u,v]=points[i],steps=Math.ceil(Math.hypot(u-a,v-b)*16);
        for(let j=0;j<=steps;j++){
          const x=a+(u-a)*j/steps,z=b+(v-b)*j/steps;
          const y=floor(x,z)??surfaceAt(x,z,h??Infinity,.33);
          assert.ok(h===undefined||Math.abs(y-h)<.24);
          assert.ok(!collider.push({x,z},.38,(h??y)+.5));
          h=y;
        }
      }
      return h-origin.y;
    };
    walk(at(0,5),at(14.85,5),at(15.366,-14.947),at(38.819,-15.676),at(42.53,-14.73),at(42.97,-6.51));
    walk(at(-12.84,10),at(57.41,10));
    for(const [line,xs,w,cap]of [[p(sheds),blueDoors,22.014,.657],[rear,whiteDoors,16.965,.467],[at,[0],0,.547]]){
      for(const x of xs){
        const a=line(x-w/2,2.788),b=line(x-w/2,.431);
        assert.ok(Math.abs(walk(a,b)-cap)<.001);
        walk(b,a);
      }
    }
    view.watch(autumn,20,pos,10550);
    assert.ok(!figure.visible&&collider.extra.length===stand&&g.drawRange.count===green);
    view.watch(cold,12,pos,11000);
    assert.deepEqual(frost,color.array);
    view.watch(leaf,12,pos,11100);
    assert.deepEqual(lawn,color.array);
    view.watch(autumn,12,pos,11111);
    assert.ok(figure.visible);
    view.dispose();view.dispose();
    assert.equal(floor(...entry),undefined);
    assert.equal(getReleased(),4);
    const late=start(()=>Promise.resolve(null));
    late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Chongsan Store and drying court',tris,'triangles',bytes,'bytes, doors, rake and cleanup');
  }
  // The back of the Musu block, reached by the alley at its east end.
  {
    const {x,y,z,angle}=musuStore,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>({x:x+c*(15.1-u)+s*(12.88+v),z:z+s*(15.1-u)-c*(12.88+v)});
    const old=globalThis.__game,work=globalThis.__koopWork;
    const options={T,scene,sites:[musuStore],collider};
    const mode={mode:'clear'},here=at(-1,3.55),jobs=[];
    try{
      globalThis.__game={weather:mode};
      globalThis.__koopWork={run(job){jobs.push(job);}};
      const pending=musuFuel(options);
      const start=jobs.shift();
      for(let i=0;i<15;i++)assert.equal(start.next().done,false);
      pending.dispose();await pending.ready;
      assert.equal(start.next().done,true);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      globalThis.__koopWork=undefined;
      const yard=musuFuel(options);
      await yard.ready;
      const [shed]=scene.children,[row]=shed.children;
      const read=(season,hour,pos=here)=>yard.watch(()=>({k:season}),hour,pos);
      read('autumn',8);
      assert.equal(shed.name,'KP Musu fuel yard');
      assert.ok(row.isInstancedMesh&&row.count===61);
      const {tris,bytes,getReleased}=measure(scene);
      // measure includes the mip chain. Only level zero also lives on the CPU.
      const full=2*bytes-Math.ceil(512*64*4/3);
      assert.ok(tris<53000&&full<1500000);
      const g=shed.geometry,bare=g.drawRange.count;
      assert.ok(bare>0&&bare<g.index.count);
      let passage=0;
      for(const [u,v,w,d]of [[-7.5,4,9,4],[-7.4,-17,-7.4,5],[-4.58,4,-4.58,1.346]]){
        for(let i=0;i<=512;i++){
          const p=at(u+(w-u)*i/512,v+(d-v)*i/512);
          const h=surfaceAt(p.x,p.z);
          assert.ok(Math.abs(h-y)<.01);
          assert.ok(!collider.push(p,.32,h+.14));
          passage++;
        }
      }
      const roof=at(2.77,1.22);
      assert.ok(Math.abs(collider.roofAt(roof.x,roof.z,Infinity)-y-2.436)<.01);
      for(const [u,v]of [[1.75,1.012],[-.102,1.303],[4.55,1.36]]){
        assert.ok(collider.push(at(u,v),.2,y+.346));
      }
      for(const sky of ['clear','storm','rain','snow']){
        mode.mode=sky;
        read('autumn',12);
        assert.equal(row.count,mode.mode==='clear'?61:15);
        assert.equal(g.drawRange.count,mode.mode==='clear'?bare:g.index.count);
        read('autumn',17);assert.equal(row.count,15);
        read('bare',12);assert.equal(row.count,15);
        read('spring',12);assert.equal(row.count,0);
        assert.equal(g.drawRange.count,bare);
      }
      mode.mode='clear';read('autumn',11,at(50,0));assert.equal(row.count,0);
      read('autumn',11);assert.equal(row.count,61);
      yard.dispose();yard.dispose();
      assert.equal(getReleased(),5);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      console.log('[PASS] Musu back yard',tris,'triangles',full,'bytes, roof, weather, disposal and',passage,'clearances');
    }finally{
      globalThis.__game=old;
      globalThis.__koopWork=work;
    }
  }
  // Sinuiju. The two street displays use different ground and are
  // over three kilometres apart. Test each one in a fresh scene.
  for(const [origin,make,key,en] of [
    [musuStore,queueAtMusu,'신의주 무수식료상점','Musu Food Store, Sinuiju'],
    [hadanQuay,riverShops,'신의주 위화도 하단동 상가','Hadan Shops, Wihwa Island']
  ]){
    const n=world.north,pin=n.places.find(p=>p.name===key);
    assert.equal(pin?.en,en);
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    const {x,z,angle}=origin,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const start=(terrain=n.terrain)=>make({T,scene,sites:[origin],terrain,collider});
    const view=start(),pos={x:px,z:pz};
    await view.ready;
    const [town,figure]=scene.children,{tris,bytes,getReleased}=measure(scene);
    const skin=figure.skeleton,g=town.geometry;
    assert.equal(scene.children.length,2);
    assert.ok(tris>16000&&tris<=20000&&bytes+4096<2e6);
    assert.ok(!figure.visible);
    const dry=()=>({k:'summer'}),cold=()=>({k:'bare'});
    const height=({x,z})=>view.surface?.floor(x,z)??surfaceAt(x,z);
    const stop=p=>!!collider.push({...p},.38,height(p)+.36);
    const sample=()=>{
      skin.update();
      assert.ok(skin.boneMatrices.every(Number.isFinite));
      return skin.boneMatrices.slice();
    };
    view.watch(dry,12,pos,0);
    assert.ok(!stop(pos)&&figure.visible);
    const full=collider.extra.length,colors=g.attributes.color.array.slice(),pose=sample();
    view.watch(dry,12,pos,188);
    const moved=sample();
    assert.notDeepEqual(moved,pose);
    view.watch(dry,12,at(100,100),392);
    assert.deepEqual(sample(),moved);
    if(origin===musuStore){
      assert.equal(full-base,14);
      for(const [u,v] of [[-.132,6.295],[5.074,7.133],[8.227,7.241],[5.617,4.278]]){
        assert.ok(stop(at(u,v)));
      }
      for(let j=0;j<450;j++){
        const u=-22+j*.1;
        assert.ok(!stop(at(u,2.47))&&!stop(at(u,9.245)));
      }
      for(let j=0;j<80;j++)assert.ok(!stop(at(2.764,10.1-j*.1)));
      const jackets=figure.geometry.index.count;
      assert.ok(figure.geometry.drawRange.count<jackets);
      view.watch(cold,12,pos,601);
      assert.equal(figure.geometry.drawRange.count,jackets);
      view.watch(cold,22,pos,781);
      const cart=at(5.617,4.278);
      assert.ok(!figure.visible&&!stop(cart));
      assert.equal(collider.extra.length,full-3);
      // A resident will not appear on top of a player standing here.
      view.watch(dry,12,cart,903);
      assert.ok(!figure.visible&&!stop(cart));
    }else{
      assert.equal(full-base,39);
      const doors=[
        [-18.68,-11.85,8.031,[-11.2,11.2]],[30.38,-11.214,9.294,[0]],
        [-84.57,-8.803,7.966,[0]],[-3.918,5.74,4.24,[3,9,14].map(i=>(i-7.5)*53.97/16)]
      ];
      for(const [u,v,span,widths] of doors)for(const side of [-1,1])for(const off of widths){
        const x=u+side*off,z=v+side*span;
        assert.ok(stop(at(x,z+.253*side)));
        let previous=height(at(x,z+.769*side));
        for(let i=0;i<61;i++){
          const q=at(x,z+side*(.769+.034*i)),h=height(q);
          assert.ok(!stop(q)&&Math.abs(h-previous)<.215);
          previous=h;
        }
      }
      assert.ok(stop(at(-8,18.197))&&!stop(at(6,24)));
      const hand=skin.bones.find(b=>b.name==='hand1'),lower=skin.bones.find(b=>b.name==='lower1');
      for(let j=0;j<52;j++){
        view.watch(dry,12,pos,510+133*j);
        assert.ok(Math.abs(hand.position.distanceTo(lower.position)-.325)<1e-5);
        assert.ok(Math.abs(hand.position.z+.399)<1e-5);
      }
      view.watch(cold,12,pos,8100);
      const bare=g.drawRange.count;
      assert.ok(!figure.visible&&bare<g.index.count);
      view.watch(dry,19,pos,8231);
      assert.ok(!figure.visible&&g.drawRange.count>bare&&g.drawRange.count<g.index.count);
      const autumn=()=>({k:'autumn'});
      const indoors=g.drawRange.count;
      view.watch(dry,12,pos,8244);
      const laundry=g.drawRange.count;
      view.watch(autumn,7,pos,8250);
      assert.ok(!figure.visible&&g.drawRange.count===g.index.count);
      assert.ok(indoors<laundry&&g.index.count-laundry>=270*3);
      // Ears and drying board lie on top of the solid sill, just
      // behind the open ironwork. No part is a self-lit window.
      const sill=new T.Box3();
      for(let j=laundry;j<g.index.count;j++){
        const i=g.index.getX(j);
        sill.expandByPoint(new T.Vector3().fromBufferAttribute(g.attributes.position,i));
        assert.equal(g.attributes.kpLamp.getX(i),0);
      }
      assert.ok(sill.min.x> -2&&sill.max.x<.5&&sill.max.x-sill.min.x>1.9);
      assert.ok(Math.abs(sill.min.y-21.257)<.002&&sill.max.y>21.64);
      assert.ok(sill.min.z> -4.86&&sill.max.z< -4.01);
      view.watch(autumn,18,pos,8263);
      assert.equal(g.drawRange.count,indoors);
      const prior=globalThis.__game;
      try{
        for(const mode of ['storm','rain','snow']){
          globalThis.__game={...prior,weather:{mode}};
          view.watch(autumn,12,pos,8271);
          assert.ok(!figure.visible&&g.drawRange.count===indoors);
        }
      }finally{
        if(prior===undefined)delete globalThis.__game;
        else globalThis.__game=prior;
      }
      view.watch(autumn,12,pos,8288);
      assert.ok(figure.visible&&g.drawRange.count===g.index.count);
    }
    view.watch(dry,19,pos,8414);
    assert.notDeepEqual(g.attributes.color.array,colors);
    // Window paint alone disappears in the night exposure. Only the
    // static mesh should emit. The resident uses the same material.
    const lamp=g.attributes.kpLamp;
    assert.equal(lamp.count,g.attributes.position.count);
    assert.equal(figure.geometry.attributes.kpLamp,undefined);
    const shader={uniforms:{},vertexShader:'#include <color_vertex>',fragmentShader:'#include <emissivemap_fragment>'};
    town.material.onBeforeCompile(shader);
    assert.ok(shader.vertexShader.includes('USE_SKINNING')&&shader.fragmentShader.includes('totalEmissiveRadiance'));
    const evening=lamp.array.slice();
    const rooms=a=>a.filter(k=>k===1||k===2).length;
    assert.ok(rooms(evening)>16);
    if(origin===hadanQuay){
      assert.ok(shader.uniforms.kpPatch.value.every(Number.isFinite));
      for(const kind of [3,4,5,6,7])assert.ok(evening.includes(kind));
    }else assert.ok(!evening.some(k=>k>2));
    view.watch(dry,22,pos);
    const lateLights=lamp.array.slice();
    assert.ok(rooms(lateLights)>0&&rooms(lateLights)<rooms(evening));
    assert.ok(lateLights.every((k,j)=>!k||k===evening[j]));
    view.watch(dry,23,pos);
    assert.ok(!lamp.array.some(Boolean));
    view.watch(dry,5,pos);
    assert.deepEqual(lamp.array,lateLights);
    view.watch(dry,12,pos,8701);
    assert.ok(!lamp.array.some(Boolean));
    assert.ok(figure.visible&&collider.extra.length===full);
    assert.deepEqual(g.attributes.color.array,colors);
    view.dispose();view.dispose();
    assert.equal(getReleased(),4);
    const late=start(()=>Promise.resolve(null));
    late.dispose();
    await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS]',en,tris,'triangles',bytes,'bytes, access, seasons and cleanup');
  }
  // Wihwa. The three spans by the open doors share the original
  // ground with the access lane. Only the closed spans supply a roof.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='신의주 위화도 온실농장');
    assert.equal(pin?.en,'Wihwa Greenhouses, Sinuiju');
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    const {x,z,angle}=wihwaFarm,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    for(const [other,r] of [[hadanQuay,355],[musuStore,185]]){
      assert.ok(Math.hypot(x-other.x,z-other.z)>670+r+2*78);
    }
    const start=(terrain=n.terrain)=>greenhouses({T,scene,collider,terrain,sites:[wihwaFarm]});
    const farm=start();
    await farm.ready;
    const {tris,bytes,getReleased}=measure(scene),g=scene.children[0].geometry;
    assert.equal(scene.children.length,2);
    const actor=scene.children[1],bones=actor.skeleton.bones;
    assert.ok(actor.isSkinnedMesh&&!actor.visible);
    assert.ok(tris>15500&&tris<=20000&&bytes+4096<2e6);
    assert.equal(collider.extra.length-base,141);
    const stopped=([x,z])=>!!collider.push({x,z},.38,surfaceAt(x,z)+.48);
    const walk=(u,v)=>{
      const p=at(u,v);
      assert.equal(farm.surface.floor(...p),undefined);
      assert.ok(!stopped(p));
    };
    assert.ok(!stopped([px,pz]));
    for(let i=-625;i<=625;i++){
      walk(0,i/2);walk(-22.66,i/2);
    }
    for(let u=-366;u<=222;u+=.5)walk(u,0);
    for(const side of [-1,1]){
      for(let i=0;i<14;i++){
        const v=side*(24.5+21.84*i)-3.009;
        for(let j=0;j<=36;j++)walk(-22.66-j*.25,v);
        assert.ok(stopped(at(-32.1,v)));
        assert.ok(farm.surface.floor(...at(-33,v))>7);
        assert.ok(farm.surface.floor(...at(-198,v))>8);
      }
      for(let i=0;i<4;i++){
        const v=52.226+side*(3.188+i*3.64);
        assert.ok(stopped(at(40,v)));
        if(i<3)for(let j=0;j<120;j++)walk(38+j*.206,v+side*1.82);
      }
      assert.ok(stopped(at(37,52.226+4*side)));
      for(let j=0;j<68;j++){
        walk(38,52.226+side*.25*j);walk(62.704,52.226+side*.25*j);
      }
    }
    for(let j=0;j<248;j++)walk(1+j*.25,52.226);
    assert.ok(stopped(at(32.05,57.144))&&stopped(at(63.55,52.226)));
    assert.ok(farm.surface.floor(...at(65,52.226))>10);
    const dry=()=>({k:'summer'}),pos={x:px,z:pz};
    const stand=at(32.05,56.102);
    const [u,v]=stand;
    assert.ok(!stopped(stand));
    farm.watch(dry,8,{x:u,z:v},0);
    assert.ok(!actor.visible&&!stopped(stand));
    const item=bones.find(b=>b.name==='vegetable');
    let held;
    for(let i=0;i<49;i++){
      farm.watch(dry,12,pos,126*i);
      actor.skeleton.update();
      assert.ok(actor.visible&&stopped(stand)&&actor.skeleton.boneMatrices.every(Number.isFinite));
      for(let j=0;j<2;j++){
        const wrist=bones.find(b=>b.name==='hand'+j);
        const elbow=bones.find(b=>b.name==='lower'+j);
        assert.ok(Math.abs(elbow.position.distanceTo(wrist.position)-.325)<.0001);
        const grip=new T.Vector3(j?.103:-.103,-.037,.094)
          .applyQuaternion(item.quaternion).add(item.position);
        assert.ok(wrist.position.distanceTo(grip)<.0001);
      }
      if(!i)held=item.position.clone();
      if(i===20)assert.ok(item.position.y>held.y+.2);
    }
    const last=item.position.clone();
    farm.watch(dry,12,{x:x+115,z},7013);
    assert.ok(last.equals(item.position));
    farm.watch(dry,17,pos,7142);
    assert.ok(!actor.visible&&!stopped(stand));
    farm.watch(()=>({k:'bare'}),12,pos,8073);
    assert.ok(!actor.visible&&!stopped(stand));
    assert.equal(g.index.count-g.drawRange.count,35*3*6);
    farm.watch(dry,12,pos,8198);
    assert.equal(g.drawRange.count,g.index.count);
    assert.equal(collider.extra.length-base,142);
    farm.dispose();farm.dispose();
    assert.equal(getReleased(),4);
    assert.equal(farm.surface.floor(...at(65,52.226)),undefined);
    const late=start(()=>Promise.resolve(null));
    late.dispose();
    await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS]',pin.en,tris,'triangles',bytes,'bytes, lanes, covered aisles and cleanup');
  }
  // Follow the south side of Chongbong Street to the pin. Also
  // sample each approach from its own grade, including the uphill one.
  {
    const street=()=>avenue({T,scene,sites:[chongbongWalk],terrain:world.north.terrain,collider});
    const first=street();
    first.dispose();
    await first.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const view=street();
    await view.ready;
    const lights=scene.getObjectByName('KP Chongbong lamps');
    const birches=scene.getObjectByName('KP Chongbong birches');
    assert.equal(scene.children.length,2);
    assert.equal(lights.count,12);
    assert.equal(birches.count,20);
    assert.equal(collider.extra.length,base+32);
    const texture=birches.material.map.image;
    let triangles=0,memory=8+Math.ceil(texture.data.byteLength*4/3),disposed=0;
    assert.ok(birches.material.alphaTest>0);
    const mask=texture.data.filter((_,i)=>i%4===3);
    assert.ok(mask.includes(0)&&mask.includes(255));
    for(const obj of [lights,birches]){
      const g=obj.geometry;
      assert.ok(obj.isInstancedMesh && Number.isFinite(obj.boundingSphere.radius));
      for(const part of [obj,obj.material,g,obj.material.map||obj.material.emissiveMap]){
        part.addEventListener('dispose',()=>disposed++);
      }
      triangles+=g.index.count/3*obj.count;
      memory+=g.index.array.byteLength+obj.instanceMatrix.array.byteLength;
      for(const attr of Object.values(g.attributes)){
        memory+=attr.array.byteLength;
        assert.ok(attr.array.every(Number.isFinite));
      }
      for(let i=0;i<obj.count;i++){
        const {x,y,z}=new T.Vector3().setFromMatrixPosition(
          new T.Matrix4().fromArray(obj.instanceMatrix.array,i*16)).add(obj.position);
        assert.ok(Math.abs(heightAt(x,z)-y)<.008);
        assert.notEqual(coverAt(x,z),3);
        assert.ok(collider.push({x,z},.36,y+.59));
        assert.ok(trees.every(([a,b])=>Math.hypot(a-x,b-z)>3));
      }
    }
    assert.ok(triangles<=20000 && memory<91000);
    const pin=world.north.places.find(p=>p.name==='삼지연 청봉거리');
    assert.equal(pin?.en,'Chongbong Street, Samjiyon');
    assert.ok(Math.hypot(pin.x-118455.2,pin.z+469660.08)<.02);
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.hypot(px-118378.7,pz+469672.47)<.02);
    assert.ok(Math.abs(yaw+99.2*Math.PI/180)<.001);
    const local=[...collider.byChunk.values()].flat();
    const clear=(x,z)=>{
      assert.notEqual(coverAt(x,z),3);
      assert.ok(!collider.push({x,z},.36,surfaceAt(x,z)+.47));
    };
    for(let j=0;j<=500;j++)for(const d of [-.72,0,.72])
      clear(px+(pin.x-px)*j/500+d*Math.cos(yaw),pz+(pin.z-pz)*j/500-d*Math.sin(yaw));
    for(const [x,z,h,n,u,v,degrees] of [
      [118445.16,-469604.95,40.5,288,118444.6,-469615.59,-170.86],
      [118447.62,-469710.84,31,288,118445.4,-469699.7,8.59],
      [118486.48,-469739.9,46.5,336,118484.3,-469727.84,8.88],
      [118529.06,-469689.55,12.5,81,118527.9,-469680.05,7.42],
      [118497.28,-469699.41,12.5,81,118495.95,-469689.95,8.28],
      [118419.92,-469708.04,12.5,81,118418.55,-469698.59,8.68],
      [118432.5,-469635.48,15.5,108,118433.7,-469643.3,-172.39],
      [118405.06,-469646.98,12.5,84,118406.5,-469655.34,-171.28],
      [118470.84,-469699.41,9.5,46,118469.85,-469692.39,7.49],
      [118556.55,-469692.56,6.5,23,118555.55,-469685.55,6.83],
      [118391.79,-469707.02,6.5,16,118390.1,-469700.84,13.66],
    ]){
      const building=local.find(b=>Math.hypot((b.x0+b.x1)/2-x,(b.z0+b.z1)/2-z)<.52);
      assert.equal(building?.win,n);
      assert.ok(Math.abs(building.top-heightAt(x,z)-h)<.24);
      if(h<16)assert.ok(building.ridge?.[4]>1);
      const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
      for(let i=0;i<120;i++)for(const d of [-.8,0,.8]){
        const l=.48+i*.08;
        clear(u+d*c-l*s,v+d*s+l*c);
      }
    }
    const {x,z,angle}=chongbongWalk;
    const t=angle*Math.PI/180;
    for(let j=-736;j<=752;j++)for(const v of [-10.16,-9.46,-8.65,8.65,9.46,10.16]){
      clear(x+j/8*Math.cos(t)-v*Math.sin(t),z+j/8*Math.sin(t)+v*Math.cos(t));
    }
    const lamp=lights.material.emissiveMap.image.data;
    const paint=birches.material.map.image.data;
    const summer=Array.from(paint);
    view.watch(()=>({k:'bare'}),21);
    assert.ok(birches.geometry.drawRange.count<birches.geometry.index.count);
    assert.ok(lamp[4]>lamp[6] && lamp[6]>0);
    view.watch(()=>({k:'autumn'}),9);
    assert.equal(lamp[4],0);
    assert.equal(birches.geometry.drawRange.count,birches.geometry.index.count);
    const center=(24*texture.width+26)*4;
    assert.ok(paint[center]>paint[center+1]);
    assert.deepEqual(paint.filter((_,i)=>i%4===3),mask);
    view.watch(()=>({k:'summer'}),15);
    assert.deepEqual(Array.from(paint),summer);
    view.dispose();
    view.dispose();
    assert.equal(disposed,8);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Chongbong, 12 lamps, 20 birch frames,',triangles,'triangles,',memory,'bytes');
  }
  // Enter Ryonpho from the road north of the mint house. Each
  // garden has a short path from a lane to the foot of the steps.
  {
    const pin=world.north.places.find(p=>p.name==='련포 농장마을');
    assert.equal(pin?.en,'Ryonpho Farm Village');
    assert.ok(Math.hypot(pin.x-48765.93,pin.z+248013.16)<.015);
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.abs(Math.atan2(-Math.sin(yaw),Math.cos(yaw))-Math.atan2(pin.x-px,pz-pin.z))<.01);
    const rows=[
      [48729.3,-248006.2,14,[-69.089,7.839,0.001,-1]],
      [48765.99,-248006.3,9,[-33.866,8.406,0.001,-1],[-42.446,8.402,0.001,-1]],
      [48802.97,-248008.07,10,[4.251,8.048,0,-1],[-6.611,8.047,0,-1]],
      [48841.13,-248007.18,10,[36.979,9.369,0,-1]],
      [48872.12,-248005.74,6,[67.952,11.176,0,-1]],
      [48883.09,-248008.97,7,[79.901,8.253,0.002,-1]],
      [48730.64,-247986.34,14,[-77.854,38.56,-0.002,1],[-69.487,38.563,-0.001,1]],
      [48767.18,-247985.13,14,[-41.806,40.629,-0.001,1],[-34.421,38.489,-0.282,0.96]],
      [48804.12,-247985.94,15,[-3.992,42.048,0,1],[3.727,39.396,-0.001,1]],
      [48841.55,-247985.69,13,[35.4,40.24,0,1],[38.758,40.239,0,1]],
      [48879.09,-247988.03,12,[71.622,38.737,-0.001,1],[78.749,36.664,-0.001,1]],
      [48729.63,-247959.55,12,[-69.71,54.257,0.001,-1],[-80.593,54.255,0.001,-1]],
      [48767.23,-247961.34,13,[-35.589,54.292,0.001,-1],[-39.327,54.289,0.001,-1]],
      [48805.73,-247960.36,8,[2.337,54.732,0.001,-1]],
      [48842.85,-247961.18,12,[43.113,54.764,0.002,-1]],
      [48878.25,-247962.6,12,[77.19,54.836,-0.001,-1],[69.85,54.84,-0.001,-1]],
      [48729.95,-247938.79,11,[-77.018,84.962,0,1],[-72.964,84.964,0,1]],
      [48766.78,-247939.44,12,[-42.777,85.088,0,1],[-33.577,85.09,0,1]],
      [48804.59,-247938.01,12,[-2.826,87.892,0.001,1],[2.114,87.889,0.001,1]],
      [48841.52,-247939.81,8,[33.227,86.12,0,1],[40.107,86.12,0,1]],
      [48878.3,-247940.03,17,[66.86,86.481,-0.001,1]],
    ];
    const local=[...collider.byChunk.values()].flat();
    const clear=(x,z)=>{
      assert.notEqual(coverAt(x,z),3);
      assert.ok(!collider.push({x,z},.376,surfaceAt(x,z)+.68));
    };
    clear(px,pz);
    for(const [x,z,windows,...doors] of rows){
      const h=local.find(o=>Math.hypot((o.x0+o.x1)/2-x,(o.z0+o.z1)/2-z)<.29);
      assert.equal(h?.win,windows);
      for(const [u,v,nx,nz] of doors)for(const du of [-.41,0,.41]){
        for(let d=.59;d<1.708;d+=.088){
          const a=u+d*nx+du*nz,b=v+d*nz-du*nx;
          clear(48804+.99993163*a+.01169344*b,-248020.42+.99993163*b-.01169344*a);
        }
      }
    }
  }
  // Check the four pairs from the deployed page. A road
  // reaches the steps on only some houses. Keep both aprons passable.
  {
    const pin=world.north.places.find(p=>p.name==='중평 농장마을');
    assert.equal(pin?.en,'Jungphyong Farm Village');
    assert.ok(Math.hypot(pin.x-232759.48,pin.z+443531.02)<.02);
    const [px,pz,yaw]=world.north.view(pin.name,pin.x,pin.z);
    assert.ok(Math.abs(Math.atan2(-Math.sin(yaw),Math.cos(yaw))-Math.atan2(pin.x-px,pz-pin.z))<.01);
    const clear=(x,z)=>{
      assert.notEqual(coverAt(x,z),3);
      assert.ok(!collider.push({x,z},.376,surfaceAt(x,z)+.75));
    };
    clear(px,pz);
    const local=[...collider.byChunk.values()].flat();
    const find=(x,z)=>local.find(h=>Math.hypot((h.x0+h.x1)/2-x,(h.z0+h.z1)/2-z)<.56);
    for(const [x,z] of [[232734,-443520],[232760,-443523],[232775,-443388],[232744.34,-443426.4],
                         [232764,-443482],[232738,-443479],[232748.5,-443385],[232770,-443428.5]]){
      const h=find(x,z);
      assert.equal(h?.win,14);
      assert.equal(h.ridge[4],1.83);
      const cx=(h.x0+h.x1)/2,cz=(h.z0+h.z1)/2;
      for(const u of [.542,1.262,1.982])for(let v=7.99;v<19;v+=.1)
        clear(cx+.9983*u-.0583*v,cz-.0583*u-.9983*v);
    }
    const round=find(232698.31,-443489.75);
    assert.equal(round?.pts.length,28);
    assert.ok(Math.abs(round.top-heightAt(232698.31,-443489.75)-8.5)<.02);
    for(const s of [-1,1])for(let v=13.706;v<26;v+=.1)clear(232698.31,-443489.75+s*v);
  }
  // Start between the farm service road and a workroom. Check the
  // uploaded page and all the adjoining roof spans.
  for(const [name,en,x,z,bearing] of [
    ['중평남새온실농장','Jungphyong Vegetable Greenhouse Farm',234292.11,-442374.66,127.69],
    ['련포온실농장','Ryonpho Greenhouse Farm',48218.16,-247048.16,24.52],
  ]){
    const pin=world.north.places.find(p=>p.name===name);
    assert.equal(pin?.en,en);
    assert.ok(Math.hypot(pin.x-x,pin.z-z)<.01);
    const [px,pz,yaw]=world.north.view(name,x,z);
    assert.notEqual(coverAt(px,pz),3);
    assert.ok(!collider.push({x:px,z:pz},.4,surfaceAt(px,pz)+.81));
    assert.ok(Math.abs(Math.atan2(-Math.sin(yaw),Math.cos(yaw))-Math.atan2(x-px,pz-z))<.12);
    const r=bearing*Math.PI/180,nx=-Math.sin(r),nz=Math.cos(r);
    const houses=[...collider.byChunk.values()].flat();
    const near=(h,d)=>Math.hypot((h.x0+h.x1)/2-x+d*nx,(h.z0+h.z1)/2-z+d*nz);
    const room=houses.find(h=>near(h,3.5)<1);
    assert.equal(room?.k,6);
    assert.equal(room.win,0);
    // Count the whole hall, across the fronts at 8 m intervals.
    const spans=houses.filter(h=>{
      if(!h.ridge?.[7])return false;
      const a=(h.x0+h.x1)/2-x,b=(h.z0+h.z1)/2-z;
      return Math.abs(a*nz-b*nx)<8 && Math.abs(a*nx+b*nz+113)<105;
    });
    assert.equal(spans.length,25);
    assert(spans.every(h=>h.ridge[5]>3.8 && h.ridge[5]<4.4));
  }
  assert.equal(kioskSites.length,7);
  for(const p of kioskSites){
    const {x,z,angle,y}=p,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(a,b)=>({x:x+c*a-s*b,z:z+s*a+c*b});
    assert.ok(world.north.blocked(x,z));
    for(const u of [-1.95,0,1.95])for(const v of [-1.23,0,1.23]){
      const point=at(u,v);
      assert.ok(Math.abs(surfaceAt(point.x,point.z)-y)<.14);
      assert.notEqual(coverAt(point.x,point.z),3);
      assert.ok(!collider.push(point,.15,y+1));
    }
    for(const [a,b] of trees)assert.ok(Math.hypot(a-x,b-z)>2.6);
    const sites=kioskSites.filter(q=>Math.hypot(x-q.x,z-q.z)<696);
    assert.ok(sites.length<=2);
    const stand=createScenery({T,scene,collider,sites});
    assert.equal(scene.children.length,sites.length);
    assert.equal(collider.extra.length,base+sites.length);
    assert.ok(collider.push(at(0,1.19),.33,y+1));
    for(let i=-2;i<=2;i+=.25)assert.ok(!collider.push(at(i,2.2),.33,y+1));
    // Keep the same buffers while the sign, food and seller change.
    // A dry-goods booth can be visible beside a drinks window.
    for(const [i,site] of sites.entries()){
      const booth=scene.children[i],g=booth.geometry,sheet=booth.material.map;
      const step=(k,h)=>{
        stand.watch(()=>({k}),h);
        assert.equal(booth.geometry,g);
        assert.equal(booth.material.map,sheet);
        assert.equal(collider.extra.length,base+sites.length);
        const {start,count}=g.drawRange;
        return [start,count===Infinity?g.index.count:start+count];
      };
      const warm=step('summer',12),closed=step('bare',7.99),served=step('bare',8);
      assert.deepEqual(step('bare',17.99),served);
      assert.deepEqual(step('bare',18),closed);
      assert.deepEqual(step('autumn',12),warm);
      assert.equal(warm[0],0);
      assert.equal(served[1],g.index.count);
      if(site.dry){
        assert.deepEqual(served,warm);
        assert.deepEqual(closed,warm);
      }else{
        assert.equal(served[0],closed[0]);
        assert.ok(served[0]>0&&served[0]<warm[1]&&warm[1]<closed[1]&&closed[1]<served[1]);
        for(const cut of [...warm,...closed,...served])assert.equal(cut%3,0);
        const p=g.attributes.position,n=g.attributes.normal;
        let reads=0;
        const winter=(_,lat,y)=>{
          assert.ok(Math.abs(37.5665-site.z/110950-lat)<.000006);
          assert.equal(y,site.y);
          reads++;
          return {k:'bare'};
        };
        const before=p.version;
        stand.watch(winter,10,{x:site.x,z:site.z+21},200);
        stand.watch(winter,18,site,200);
        assert.equal(p.version,before);
        stand.watch(winter,10,site,0);
        const start=p.updateRanges[0].start;
        assert.equal(start,n.updateRanges[0].start);
        assert.ok(start>3*g.index.getX(closed[1]));
        const values=p.array.slice(start);
        stand.watch(winter,10,site,2345);
        assert.equal(reads,1);
        assert.equal(p.version,before+2);
        assert.notDeepEqual(p.array.subarray(start),values);
        stand.watch(winter,10,site,0);
        assert.deepEqual(p.array.subarray(start),values);
        for(let j=warm[1];j<served[1];j++){
          const v=g.index.getX(j);
          assert.ok(Math.abs(p.getX(v))<.858);
          assert.ok(p.getZ(v)<1.44);
          assert.ok(p.getY(v)>1.17&&p.getY(v)<2.57);
        }
      }
    }
    const {tris,bytes,getReleased}=measure(scene);
    most=Math.max(most,tris);
    largest=Math.max(largest,bytes);
    stand.dispose();
    stand.dispose();
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.equal(getReleased(),sites.length+2);
    assert.ok(!collider.push(at(0,1.19),.33,y+1));
  }
  assert.ok(most<20000 && largest<2000000);
  console.log('KP kiosks',kioskSites.length,'positions, max',most,'triangles,',largest,'geometry and texture bytes');
  most=largest=0;
  // Stand on either side and test the entire width against the real paths,
  // other objects, bench positions, and the streamed street collision mesh.
  assert.equal(posterSites.length,12);
  assert.equal(posterSites.filter(p=>p.art<4).length,7);
  assert.equal(new Set(posterSites.map(p=>p.art)).size,8);
  const seats=JSON.parse(inflateRawSync(read('north/park-seats.bin')));
  for(const p of posterSites){
    const {x,z,angle,y}=p,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(a,b)=>({x:x+c*a-s*b,z:z+s*a+c*b});
    for(const [a,b] of seats)assert.ok(Math.hypot(a/100-x,b/100-z)>3.6);
    for(const [a,b] of trees)assert.ok(Math.hypot(a-x,b-z)>2.1);
    for(let i=-6;i<=6;i++)for(let j=-3;j<=3;j++){
      const q=at(i*.28,j*.16);
      assert.ok(Math.abs(surfaceAt(q.x,q.z)-y)<.07);
      assert.ok(collider.roadAt(q.x,q.z,Infinity)<-1e4);
      assert.ok(!world.north.blocked(q.x,q.z,.8));
      assert.ok(!collider.push(q,.26,y+.58));
    }
    const sites=posterSites.filter(q=>Math.hypot(x-q.x,z-q.z)<696);
    assert.ok(sites.length<=5 && sites.every(q=>(q.art<4)===(p.art<4)));
    const stand=posters({T,scene,collider,sites});
    await stand.ready;
    assert.equal(scene.children.length,1);
    assert.equal(collider.extra.length,base+sites.length);
    const mesh=scene.children[0],{geometry,material}=mesh;
    assert.equal(mesh.name,'KP street posters');
    assert.ok(geometry.boundingSphere.containsPoint(new T.Vector3(x-mesh.position.x,y+1.3,z-mesh.position.z)));
    for(const d of [-1,1]){
      assert.ok(collider.push(at(0,d*.3),.32,y+1));
      for(let j=-6;j<=6;j++)assert.ok(!collider.push(at(j*.27,d*1.2),.32,y+1));
    }
    const {tris,bytes,getReleased}=measure(scene);
    most=Math.max(most,tris);
    largest=Math.max(largest,bytes);
    assert.equal(material.map.image.width,512);
    assert.equal(material.map.image.height,512);
    stand.dispose();
    stand.dispose();
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.ok(!collider.push(at(0,.3),.32,y+1));
  }
  assert.ok(most<=2500 && largest<1600000);
  // A visitor may already be on the porch when the street finishes loading.
  {
    const args={T,scene,collider,sites:[{x:0,y:0,z:0,angle:0}]};
    const view=foodRow(args);
    await view.ready;
    const [fixtures,people]=scene.children;
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<18000&&bytes+4096<1900000);
    const pos={x:-3,z:6},draw=fixtures.geometry.drawRange;
    view.watch(false,12,pos,0);
    assert.ok(!fixtures.visible&&!people.visible);
    view.watch(true,12,{x:10.941,z:4.827},0);
    assert.ok(!fixtures.visible&&!people.visible);
    assert.equal(collider.extra.length,base);
    view.watch(true,12,{x:-3.925,z:4.007},0);
    assert.ok(fixtures.visible&&!people.visible);
    assert.equal(collider.extra.length,base+1);
    view.watch(true,12,pos,0);
    assert.ok(people.visible);
    assert.equal(collider.extra.length,base+2);
    assert.equal(draw.count,fixtures.geometry.index.count);
    const {position,skinIndex}=people.geometry.attributes;
    const bones=people.skeleton.bones;
    const at=name=>bones.find(b=>b.name===name).getWorldPosition(new T.Vector3());
    const first=at('BlackRook'),second=at('RedRook');
    const cuffs=[],pt=new T.Vector3();
    for(let i=0;i<position.count;i++){
      if(/^(Black|Red)RightElbow$/.test(bones[skinIndex.getX(i)].name))cuffs.push(i);
    }
    let high=0,low=1,over=0;
    for(let t=0;t<10000;t+=200){
      view.watch(true,12,pos,t);
      const h=at('CookPancake').y;
      high=Math.max(high,h);low=Math.min(low,h);
      for(const i of cuffs){
        people.applyBoneTransform(i,pt.fromBufferAttribute(position,i));
        if(Math.abs(pt.x-10.941)<.448&&Math.abs(pt.z-4.827)<.561){
          assert.ok(pt.y>.673);
          over++;
        }
      }
    }
    assert.ok(over>0&&high>1.11&&low>.805&&low<.81);
    view.watch(true,12,pos,3300);
    assert.ok(Math.abs(at('BlackRook').z-first.z-.097)<.001);
    assert.ok(at('RedRook').distanceTo(second)<.001);
    view.watch(true,12,pos,8300);
    assert.ok(Math.abs(at('RedRook').z-second.z-.097)<.001);
    view.watch(true,12,{x:53,z:0});
    assert.ok(draw.count>0&&draw.count<fixtures.geometry.index.count&&draw.count%3===0);
    view.watch(true,19,pos);
    assert.ok(fixtures.visible&&!people.visible);
    assert.equal(collider.extra.length,base+1);
    view.watch(true,12,{x:117,z:0});
    assert.ok(!fixtures.visible&&!people.visible);
    assert.equal(collider.extra.length,base);
    view.watch(true,12,pos);
    view.dispose();view.dispose();
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.equal(getReleased(),4);
    const media=globalThis.matchMedia,work=globalThis.__koopWork;
    let pending;
    try{
      globalThis.matchMedia=()=>({matches:true});
      const idle=foodRow(args);
      await idle.ready;
      const rig=scene.children[1].skeleton;
      const point=()=>rig.bones.find(b=>b.name==='BlackRook').getWorldPosition(new T.Vector3());
      idle.watch(true,12,pos,0);
      const stay=point();
      idle.watch(true,12,pos,2400);
      assert.ok(stay.equals(point()));
      idle.dispose();
      globalThis.__koopWork={run(job){pending=job;job.next();}};
      const late=foodRow(args);
      late.dispose();
      assert.ok(pending.next().done);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }finally{
      if(media===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=media;
      if(work===undefined)delete globalThis.__koopWork;
      else globalThis.__koopWork=work;
    }
  }
  // The drawing is a facing on the existing board and shares
  // its collision box. Test the four corners on the rotated site.
  {
    const hotel=world.north.sites.find(p=>p.key==='folkhotel');
    assert.equal(hotel.pack,'folk');
    const {x,z,angle,y}=hotel;
    const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const u=x-13.43*c-6.18*s,v=z-13.43*s+6.18*c;
    const a=t-88.03*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);
    const args={T,scene,collider,sites:[hotel]};
    const guide=hotelGuide(args);await guide.ready;
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<13000&&bytes<1990000);
    const m=scene.getObjectByName('KP Kaesong hotel guide');
    assert.ok(m&&!m.visible);
    guide.watch(true);assert.ok(m.visible);
    assert.equal(base,collider.extra.length);
    m.updateMatrixWorld();
    const dir=new T.Vector3(sn,0,-cs);
    for(const i of [-1.181,0,1.181])for(const j of [-.593,0,.593]){
      const from=new T.Vector3(u+i*cs-sn,y+1.06+j,v+i*sn+cs);
      const hit=new T.Raycaster(from,dir).intersectObject(m)[0];
      assert.ok(Math.abs(.489-hit.distance)<.001);
      assert.ok(Math.abs(hit.uv.x*704-(352+684*i/2.399))<.02);
      assert.ok(Math.abs(hit.uv.y*384-(198+352*j/1.236))<.02);
    }
    guide.watch(false);assert.ok(!m.visible);
    releaseOwned(guide,m.geometry);
    assert.equal(scene.children.length,0);
    assert.equal(getReleased(),3);
    const orig=globalThis.__koopWork;
    try{
      let task;
      globalThis.__koopWork={run(job){task=job;job.next();}};
      const late=hotelGuide(args);late.dispose();
      assert.ok(task.next().done);
      assert.equal(scene.children.length,0);
    }finally{
      globalThis.__koopWork=orig;
    }
    console.log('[PASS] Kaesong hotel guide,',tris,'triangles,',bytes,'bytes, facing and release');
  }
  // The photographed panels face traffic from Pyongyang. Both posts and
  // the split hedge stand clear of the two approach lanes.
  {
    const p=kaesongExit,a=p.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>({x:p.x+c*u-s*v,z:p.z+s*u+c*v});
    const start=terrain=>exitBoards({T,scene,collider,sites:[p],terrain});
    const terrain=world.north.terrain;
    let finish;
    const late=start(()=>new Promise(ok=>{finish=ok;}));
    late.dispose();
    finish(await terrain(-39,-45));
    await late.ready;
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    const sign=start(terrain);
    await sign.ready;
    assert.equal(scene.children.length,2);
    const frame=measure(scene.getObjectByName('KP Kaesong road gantry'));
    const hedge=measure(scene.getObjectByName('KP Kaesong median'));
    assert.ok(frame.tris+hedge.tris<=6000);
    assert.ok(frame.bytes+hedge.bytes<1950000);
    for(const [u,h] of [[-6,p.median],[6,p.shoulder]]){
      const {x,z}=at(u,0);
      assert.ok(Math.abs(heightAt(x,z)-h)<.02);
      assert.ok(collider.push({x,z},.24,h+.9));
    }
    for(let j=-68;j<=75;j++)for(const u of [-3.26,-1.84,0,1.84,3.26]){
      const pos=at(u,j),h=surfaceAt(pos.x,pos.z);
      assert.ok(Number.isFinite(collider.roadAt(pos.x,pos.z)));
      assert.ok(!collider.push(pos,.37,h+.8));
      if(!j)assert.ok(p.y+5.64-h>5.3);
    }
    const q=at(-5.87,5);
    assert.ok(collider.push({...q},.26,heightAt(q.x,q.z)+1));
    sign.dispose();sign.dispose();
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.ok(!collider.push(q,.26,heightAt(q.x,q.z)+1));
    assert.equal(frame.getReleased()+hedge.getReleased(),6);
    console.log('[PASS] Kaesong road, panels and hedge',frame.tris+hedge.tris,frame.bytes+hedge.bytes);
  }
  assert.equal(museumPlan.length,1);
  for(const p of museumPlan){
    const {x,z,y,angle}=p,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    assert.ok(Math.abs(x-(126.571295-manifest.origin.lon)*manifest.origin.kx)<.001);
    assert.ok(Math.abs(z-(manifest.origin.lat-37.9906143)*manifest.origin.kz)<.001);
    // Check both feet across the steep verge and the approach from the path.
    for(const u of [-1.18,-.88,0,.88,1.18])for(const v of [-.342,0,.342]){
      const a=at(u,v);
      assert.ok(collider.roadAt(a.x,a.z,Infinity)<-1e4);
      const floor=surfaceAt(a.x,a.z);
      assert.ok(floor>y-.17 && floor<y+.17);
      assert.ok(!collider.push(a,.12,floor+1));
    }
    for(const [a,b] of trees)assert.ok(Math.hypot(a-x,b-z)>1.8);
    const q=at(0,3.55);
    assert.ok(collider.roadAt(q.x,q.z,Infinity)>y-.24);
    const plan=guide({T,scene,collider,sites:[p]});
    await plan.ready;
    const mesh=scene.getObjectByName('KP Koryo Museum plan');
    const {tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,1);
    assert.ok(tris<=7600 && bytes<2000000);
    assert.equal(collider.extra.length,base+1);
    for(let i=-17;i<=17;i++){
      assert.ok(!collider.push(at(i/10,1.08),.34,y+.79));
      assert.ok(!collider.push(at(i/10,-1.04),.34,y+.79));
    }
    for(const u of [-1.1,0,1.1])assert.ok(collider.push(at(u,.52),.32,y+.79));
    mesh.updateMatrixWorld();
    const hit=(u,h)=>{
      const a=at(u,1);
      return new T.Raycaster(new T.Vector3(a.x,y+h,a.z),new T.Vector3(s,0,-c))
        .intersectObject(mesh)[0];
    };
    // A recessed panel in the foot and the complete painted rectangle.
    assert.ok(hit(0,.17).distance>hit(.92,.17).distance+.14);
    for(const u of [-.76,.76])for(const h of [.69,2.72]){
      const {uv}=hit(u,h);
      assert.ok(Math.abs(uv.x*512-(202+u*396/1.548))<.02);
      assert.ok(Math.abs(uv.y*544-(272+(h-1.704)*528/2.064))<.02);
    }
    for(let i=-4;i<=4;i++)assert.ok(hit(i*.25,3.024+.036*(i*.25/1.12)**4).distance<.36);
    console.log('Koryo Museum map',tris,'triangles,',bytes,'bytes');
    plan.dispose();
    plan.dispose();
    assert.equal(getReleased(),3);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    assert.ok(!collider.push(at(0,.52),.32,y+.79));
  }
  assert.equal(postBoxes.length,4);
  assert.equal(postBoxes.filter(p=>p.museum).length,1);
  assert.equal(postBoxes.filter(p=>p.stand).length,2);
  for(const p of postBoxes){
    const {x,z,angle,y}=p,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    // The 172 m request and 250 m retention circles never overlap.
    for(const q of postBoxes)if(q!==p)assert.ok(Math.hypot(q.x-x,q.z-z)>500);
    for(const u of [-.29,0,.29])for(const v of [0,.2,.415]){
      const q=at(u,v);
      assert.ok(collider.roadAt(q.x,q.z,Infinity)<-1e4);
      assert.notEqual(coverAt(q.x,q.z),3);
      assert.ok(Math.abs(surfaceAt(q.x,q.z)+(p.museum ? .128 : 0)-y)<.023);
    }
    // Rebuild the short walls that appear only when the civic props
    // arrive. At Saesallim an apartment fence cuts across the old spot.
    const tx=Math.floor(x/500),tz=Math.floor(z/500);
    const coll=(collider.byChunk.get(tx+','+tz)||[]).filter(b=>
      b.x0<x+4 && b.x1>x-4 && b.z0<z+4 && b.z1>z-4);
    const props=placeCivic({coll,own:roadsOfChunk(tx,tz),H:heightAt});
    const walls=props.filter(q=>q.sc&&Math.hypot(q.x-x,q.z-z)<7).map(q=>q.sc);
    collider.addExtra(walls);
    if(p===postBoxes[1])assert.ok(collider.push(at(0,-.44),.08,y+.75));
    if(p.stand)for(const u of [-.31,0,.31])assert.ok(!collider.push(at(u,-.064),.05,y+.75));
    const current=base+walls.length;
    if(!p.stand && !p.museum)assert.ok(collider.push(at(0,0),.08,y+.75));
    assert.ok(!collider.push(at(0,.53),.31,y+.77));
    const box=mail({T,scene,collider,sites:[p]});
    await box.ready;
    const model=scene.getObjectByName('KP post boxes');
    const {tris,bytes,getReleased}=measure(scene,false);
    assert.equal(scene.children.length,1);
    assert.ok(tris<1100 && bytes<65000);
    assert.equal(collider.extra.length,current+1);
    assert.ok(collider.push(at(0,.53),.31,y+.77));
    // A letter can pass the .22 m slit. Either side of it is enamel.
    const probe=(u,h)=>{
      const q=at(u,.51);
      const ray=new T.Raycaster(new T.Vector3(q.x,y+h,q.z),
        new T.Vector3(s,0,-c));
      return .51-ray.intersectObject(model)[0].distance;
    };
    model.updateMatrixWorld();
    const slot=probe(0,1.406);
    assert.ok(Math.abs(slot-.352)<.001);
    for(const u of [-.16,.16])assert.ok(probe(u,1.406)>slot+.003);
    for(let i=-14;i<=14;i++)assert.ok(!collider.push(at(i/10,1.05),.33,y+.77));
    console.log('Pyongyang post box',tris,'triangles,',bytes,'bytes');
    box.dispose();
    box.dispose();
    assert.equal(getReleased(),2);
    assert.equal(collider.extra.length,current);
    collider.removeExtra(walls);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    assert.ok(!collider.push(at(0,.53),.31,y+.77));
  }
  // Nampho. Both displays share the paving datum but have their own
  // walking space and hours. They can be in memory at the same time.
  {
    const summer=()=>({k:'summer'}),bare=()=>({k:'bare'});
    let bytes=0,tris=0;
    for(const [site,make,name,n] of [
      [stationCourt,roadside,'KP Nampho bicycle repair',3],
      [stationWalk,refreshments,'KP Nampho refreshments',6]
    ]){
      const view=make({T,scene,sites:[site],collider});
      await view.ready;
      const model=scene.getObjectByName(name);
      assert.ok(model?.isSkinnedMesh&&!model.visible);
      assert.equal(scene.children.length,1);
      const {geometry:g,position:p}=model,at=(x,z)=>({x:p.x+x,z:p.z+z});
      assert.ok(Math.abs(surfaceAt(p.x,p.z)+.12-p.y)<.001);
      assert.equal(collider.extra.length,base);
      const watch=(t,pos=at(-4,1),hour=12)=>make===roadside?
        view.watch(hour,pos,t):view.watch(summer,hour,pos,t);
      watch(0,p);
      assert.ok(!model.visible);
      watch(0);
      assert.ok(model.visible);
      assert.equal(collider.extra.length,base+n);
      assert.ok(collider.push(at(0,0),.3,p.y+.46));
      assert.ok(!collider.push(at(-2.51,1),.38,p.y+.56));
      const j=Object.fromEntries(model.skeleton.bones.map(b=>[b.name,b]));
      if(make===roadside){
        // The roadster uses smooth normals. The rubber and hub caps must
        // still have positive area after inversion and quantisation.
        const {index,attributes:{position,normal}}=g;
        const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
        for(let i=0;i<index.count;i+=3){
          const first=index.getX(i);
          a.fromBufferAttribute(position,first);
          b.fromBufferAttribute(position,index.getX(i+1)).sub(a);
          c.fromBufferAttribute(position,index.getX(i+2)).sub(a);
          assert.ok(b.cross(c).dot(a.fromBufferAttribute(normal,first))>0);
        }
        watch(2000);
        assert.ok(j.wheel.rotation.z>0&&j.wheel.rotation.z<1);
        watch(3100);
        assert.ok(j.wheel.rotation.z>3);
        watch(5480);
        assert.ok(Math.abs(j.wheel.rotation.z-2*Math.PI)<1e-6);
        watch(3550,at(49,0));
        assert.equal(j.wheel.rotation.z,0);
      }else{
        measure(scene,false);
        watch(2090);
        assert.ok(j.water.scale.y>.5);
        assert.equal(j.water.position.z,j.cup.position.z);
        for(const ms of [5350,11625]){
          watch(ms);
          for(const hand of [j.hold,j.fingers])
            assert.ok(hand.position.distanceTo(j.cup.position)<.0001);
        }
        watch(8785);
        const lip=new T.Vector3(0,.061,-.09).applyQuaternion(j.visitor.quaternion).add(j.visitor.position);
        const rim=new T.Vector3(0,.05,.044).applyQuaternion(j.cup.quaternion).add(j.cup.position);
        assert.ok(lip.distanceTo(rim)<.0001&&j.water.scale.y<.01);
        let sampled=false;
        view.watch((now,lat,h)=>{
          assert.equal(lat,site.lat);
          assert.equal(h,site.y);
          sampled=true;
          return bare();
        },12,at(-4,1));
        assert.ok(sampled);
        assert.ok(!model.visible);
      }
      watch(0,at(-4,1),18);
      assert.ok(!model.visible);
      assert.equal(collider.extra.length,base);
      watch(0,at(-4,1),8);
      assert.ok(model.visible);
      bytes+=g.index.array.byteLength;
      for(const a of Object.values(g.attributes))bytes+=a.array.byteLength;
      tris+=g.index.count/3;
      releaseOwned(view,g);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }
    assert.ok(bytes+8192<2000000&&tris<24000);
    console.log('[PASS] Nampho station and drinks stand',tris,bytes);
  }
  // Each wheel channel and the two aisles are in the same sloping
  // frame as the slab. Test the full footprint against the game terrain.
  assert.equal(cycleLots.length,2);
  assert.ok(Math.hypot(cycleLots[0].x-cycleLots[1].x,cycleLots[0].z-cycleLots[1].z)>696);
  for(const p of cycleLots){
    const {x,z,y,angle,dx,dz,covered}=p,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const level=(u,v)=>y+u*dx+v*dz;
    const half=covered?21.11:2.935,deep=covered?4.545:2.145;
    for(let i=-48;i<=48;i++)for(let j=-12;j<=12;j++){
      const u=half*i/48,v=deep*j/12,q=at(u,v);
      const rise=level(u,v)+.036-surfaceAt(q.x,q.z);
      assert.ok(rise>.004 && rise<.096,'Parking floor '+[u,v,rise]);
      assert.notEqual(coverAt(q.x,q.z),3);
      assert.ok(collider.roadAt(q.x,q.z,Infinity)<-1e4);
      assert.ok(!collider.push(q,.35,level(u,v)+.5));
    }
    const lot=parking({T,scene,collider,sites:[p]});
    await lot.ready;
    const body=scene.getObjectByName('KP cycle parking'),bikes=scene.getObjectByName('KP parked bicycles');
    assert.equal(scene.children.length,1);
    assert.ok(bikes.isInstancedMesh && bikes.parent===body && body.children.length===1);
    assert.equal(bikes.count,covered?8:2);
    scene.updateMatrixWorld();
    for(let i=0;i<bikes.count;i++){
      const m=new T.Matrix4();
      bikes.getMatrixAt(i,m);
      const u=m.elements[12],v=m.elements[14];
      const q=at(u,v),pos=new T.Vector3(0,0,0).applyMatrix4(m).applyMatrix4(bikes.matrixWorld);
      assert.ok(Math.hypot(pos.x-q.x,pos.y-level(u,v),pos.z-q.z)<.001,'Unseated rack');
      assert.ok(collider.push(q,.3,pos.y+.62));
    }
    for(const offset of [-.78,0,.78]){
      for(let u=-half;u<half;u+=.11){
        const v=covered?offset:1.21+offset*.6;
        assert.ok(!collider.push(at(u,v),.35,level(u,v)+.6),'Long aisle '+[u,v]);
      }
      if(covered)for(let v=-6;v<=6;v+=.09){
        assert.ok(!collider.push(at(offset,v),.35,level(offset,v)+.6),'Cross aisle '+[offset,v]);
      }
    }
    const {tris,bytes,getReleased}=measure(scene,false);
    assert.ok(tris<20000 && bytes<400000);
    console.log('Rajin parking',3*bikes.count,'bicycles,',tris,'triangles,',bytes,'bytes');
    lot.dispose();
    lot.dispose();
    assert.equal(getReleased(),4);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
  }
  // Chimchon shares the train's warning state and traffic stop points.
  // The deployed page is the authority for the track axis and slot.
  {
    const {x,z,angle}=chimchon,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const point=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const label='침촌리 철길건널목';
    const place=world.north.places.find(p=>p.name===label);
    assert.equal(place?.en,'Chimchon-ri Railway Crossing');
    assert.ok(Math.hypot(place.x-x,place.z-z)<.05);
    const [px,pz,yaw]=world.north.view(label,place.x,place.z);
    const west=point(-21.8,-6.57);
    assert.ok(Math.hypot(px-west.x,pz-west.z)<.03);
    const walk=surfaceAt(px,pz);
    assert.ok(walk-heightAt(px,pz)>.2);
    assert.ok(!collider.push({x:px,z:pz},.55,walk));
    assert.ok(Math.abs(yaw+134.22*Math.PI/180)<.001);
    const tracks=(await world.north.rail('-7_-8')).t.filter(([,p])=>p.crossing);
    assert.equal(tracks.length,1);
    const [[cls,p]]=tracks;
    assert.equal(cls,0);
    const pos=[];
    for(let i=0,X=0,Z=0;i<p.length;i+=3){
      X+=p[i];Z+=p[i+1];pos.push([X/10,Z/10]);
    }
    const k=pos.findIndex(([u,v])=>Math.hypot(u-x,v-z)<.05);
    assert.ok(k>0&&k+1<pos.length);
    const cx=createCrossings({THREE:T,scene:new T.Scene()});
    scene.userData.trainsApi=()=>({crossings:cx});
    const display=hut({T,scene,collider,sites:[chimchon]});
    await display.ready;
    const mesh=scene.getObjectByName('KP Chimchon hut');
    const {position,normal}=mesh.geometry.attributes;
    const {tris,bytes,getReleased}=measure(scene,false);
    assert.ok(tris<9800&&bytes<760000);
    const bulbs=mesh.material.emissiveMap;
    let dropped=0;
    bulbs.addEventListener('dispose',()=>dropped++);
    const open=position.array.slice(),normals=normal.array.slice();
    // Check the actual ends of both moving arms against the lanes.
    function tips(high){
      const sides=new Set();
      for(let i=0;i<position.count;i++){
        const X=position.getX(i),Y=position.getY(i),Z=position.getZ(i);
        const u=c*X+s*Z,v=c*Z-s*X;
        if(Math.abs(Math.abs(u)-10.53)>.075)continue;
        if(high?Y>13.8&&Math.abs(v)>5.4:
           Math.abs(v)<.09&&Y>8.04&&Y<8.48&&open[i*3+1]>13.8)sides.add(Math.sign(u));
      }
      assert.equal(sides.size,2);
    }
    tips(true);
    for(const [u,v] of [[-14.24,11.72],[12.28,-6.09],[-12.28,6.09],[10.81,-5.87],[-10.81,5.87]]){
      assert.ok(collider.push(point(u,v),.13,7.9));
    }
    // Follow all four treads to the door. The +v side is
    // the entrance, while the former mirrored footprint stays clear.
    const byDoor=(u,v=.644)=>point(-14.24+u,11.72+v);
    for(const offset of [-.24,0,.24]){
      const heights=[];
      for(const u of [3.82,3.584,3.286,2.988,2.69,2.46]){
        const q=byDoor(u,.644+offset);
        const h=display.surface.floor(q.x,q.z)??surfaceAt(q.x,q.z);
        assert.ok(!collider.push(q,.35,h+.5));
        heights.push(h);
      }
      for(let i=1;i<5;i++){
        const step=heights[i]-heights[i-1];
        assert.ok(step>.15&&step<.21);
      }
      assert.ok(Math.abs(heights[5]-7.458)<.001);
      assert.equal(heights[4],heights[5]);
    }
    assert.ok(collider.push(byDoor(2.34),.35,7.958));
    const openGround=byDoor(3.23,-.644);
    assert.equal(display.surface.floor(openGround.x,openGround.z),undefined);
    assert.ok(!collider.push(openGround,.35,7.26));
    for(const side of [-1,1])for(let i=-60;i<=60;i++){
      const q=point(i*.24,side*3.1);
      assert.ok(!collider.push(q,1.06,7.76));
      const rise=display.surface.floor(q.x,q.z);
      if(rise!=null)assert.ok(Math.abs(rise-surfaceAt(q.x,q.z))<.215);
    }
    for(const step of [5,10]){
      const pts=[],D=[],gates=[];
      let dist=0;
      for(let i=k-1;i<=k;i++){
        const [u,v]=pos[i],dx=pos[i+1][0]-u,dz=pos[i+1][1]-v;
        const len=Math.hypot(dx,dz),n=Math.ceil(len/step);
        for(let j=i===k?1:0;j<=n;j++){
          const X=u+dx*j/n,Z=v+dz*j/n;
          pts.push([X,Z,heightAt(X,Z)+.25,0,dist+len*j/n]);D.push(dist+len*j/n);
        }
        dist+=len;
      }
      const unmodified=structuredClone(pts);
      p.crossing(pts,gates,x+1351,z);
      assert.deepEqual(pts,unmodified);
      assert.equal(gates.length,0);
      p.crossing(pts,gates,x,z);
      assert.equal(gates.length,1);
      assert.equal(gates[0].posts.length,0);
      assert.equal(gates[0].p.length,4);
      const center=pts.findIndex(q=>q[0]===x&&q[1]===z);
      assert.equal(pts[center][8],2);
      for(let i=0;i<pts.length-1;i++){
        const [u,v,h]=pts[i],b=pts[i+1];
        assert.ok(Math.abs(h-b[2])/(D[i+1]-D[i])<.045);
        for(let j=0;j<24;j++){
          const f=j/24,X=u+(b[0]-u)*f,Z=v+(b[1]-v)*f;
          const slab=display.surface.floor(X,Z);
          if(slab==null)continue;
          const rail=h+.47+(b[2]-h)*f;
          assert.ok(rail-slab>.017&&rail-slab<.033);
          assert.ok(rail>surfaceAt(X,Z));
        }
      }
      const r={pts,D,L:dist},runs=[r];
      for(const dir of [1,-1]){
        const at=dir===1?D[center]:dist-D[center];
        const t={r,dir,u:at+58,v:17,len:111.42};
        // Direct travel can first load this road while a carriage is
        // already across it, or with just two seconds to spare.
        cx.set([]);cx.set(gates);
        cx.update(.016,[t],runs);display.watch(12);
        assert.equal(cx.list[0].a,1,'arrival during a passing train');
        tips(false);
        assert.equal(cx.shut().length,4);
        cx.set([]);cx.set(gates);
        t.u=at-2*t.v;
        cx.update(.016,[t],runs);
        assert.ok(cx.list[0].a>=2/3&&cx.list[0].a<.68);
        cx.set([]);t.u=at-700;
        cx.set(gates);cx.update(.01,[t],runs);display.watch(12);
        assert.equal(cx.open().length,4);assert.equal(cx.shut().length,0);
        assert.deepEqual(position.array,open);
        assert.ok(!bulbs.image.data.some(Boolean));
        t.u=at-169;
        for(let j=0;j<62;j++)cx.update(.1,[t],runs);
        display.watch(12);
        assert.equal(cx.list[0].a,1);
        assert.equal(cx.shut().length,4);assert.equal(cx.open().length,0);
        assert.ok(bulbs.image.data[4]||bulbs.image.data[8]);
        tips(false);
        assert.equal(cx.booms.count,0);
        assert.equal(cx.lamps.count,0);
        // Rebuilding the same piece under a passing train must not
        // lift the barriers, even if a later update reverses the arm.
        cx.set(gates);
        t.u=at+t.len-1;
        cx.update(.1,[t],runs);display.watch(22);
        assert.ok(bulbs.image.data[12]);
        assert.equal(cx.shut().length,4);
        t.u=at+t.len+8;
        cx.update(2,[t],runs);display.watch(22);
        assert.ok(cx.list[0].a>.2&&cx.list[0].a<1);
        for(let j=0;j<48;j++)cx.update(.1,[t],runs);
        display.watch(12);
        assert.deepEqual(position.array,open);
        assert.deepEqual(normal.array,normals);
        assert.equal(cx.open().length,4);
      }
    }
    tips(true);
    display.dispose();display.dispose();
    const media=globalThis.matchMedia;
    try{
      globalThis.matchMedia=()=>({matches:true});
      cx.list[0].on=true;
      const still=hut({T,scene,collider,sites:[chimchon]});
      await still.ready;
      still.watch(12);
      const pixels=scene.getObjectByName('KP Chimchon hut').material.emissiveMap.image.data;
      assert.equal(pixels[4],255);
      assert.equal(pixels[8],255);
      still.dispose();
    }finally{
      if(media===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=media;
    }
    cx.dispose();
    delete scene.userData.trainsApi;
    assert.equal(dropped,1);assert.equal(getReleased(),2);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Chimchon crossing',tris,'triangles',bytes+64,'bytes, both directions, road, light and cleanup');
  }
  // The irrigation follows the real packed slope across a chunk seam.
  // It can finish loading after the player returns to the station.
  {
    const {x,z}=chimchon;
    const create=(terrain=world.north.terrain)=>furrows({T,scene,terrain,sites:[chimchon]});
    const display=create();
    await display.ready;
    const mesh=scene.getObjectByName('KP Chimchon irrigation');
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<15000&&bytes<1080000);
    const {geometry:g,material:{map}}=mesh;
    const {position:p,uv}=g.attributes;
    let field=0,dry=0;
    for(let i=0;i<p.count;++i){
      const dx=p.getX(i),dz=p.getZ(i),X=x+dx,Z=z+dz;
      assert.ok(Math.abs(.7565*dx+.654*dz)>7);
      assert.ok(!Number.isFinite(collider.roadAt(X,Z)));
      if(uv.getX(i)>.02&&uv.getX(i)<.48){
        assert.ok(Math.abs(p.getY(i)-heightAt(X,Z)-.105)<.003);
        if(coverAt(X,Z)===11)dry++;
        field++;
      }
    }
    assert.ok(field>1000&&dry/field>.95);
    for(const [dx,dz] of [[-8.723,-20.932],[28.43,33.03]]){
      const y=display.surface.floor(x+dx,z+dz);
      assert.ok(Math.abs(y-heightAt(x+dx,z+dz)-.369)<.01);
    }
    assert.equal(display.surface.floor(x,z),undefined);
    const pixels=map.image.data.slice(),summer=g.drawRange.count;
    assert.equal(summer,tris*3);
    const cold=()=>({k:'bare'});
    display.watch(cold);
    assert.notDeepEqual(map.image.data,pixels);
    assert.ok(g.drawRange.count<summer*.8&&g.drawRange.count%3===0);
    const stamp=map.version;
    display.watch(cold);
    assert.equal(map.version,stamp);
    display.watch(()=>({k:'spring'}));
    assert.notDeepEqual(map.image.data,pixels);
    display.watch(()=>({k:'autumn'}));
    assert.equal(g.drawRange.count,summer);
    assert.notDeepEqual(map.image.data,pixels);
    display.watch(()=>({k:'summer'}));
    assert.deepEqual(map.image.data,pixels);
    display.dispose();display.dispose();
    assert.equal(getReleased(),3);
    assert.equal(display.surface.floor(x+28.43,z+33.03),undefined);
    let finish;
    const late=create(()=>new Promise(resolve=>{finish=resolve;}));
    late.dispose();finish(null);await late.ready;
    assert.equal(scene.children.length,0);
    console.log('[PASS] Chimchon irrigation',tris,'triangles',bytes,'bytes,',dry,'of',field,'crop corners on farmland');
  }
  // Eojeok. Test the raised floors, open bays, autumn colour
  // and pump at the short end of the tallest building.
  {
    const {x,z,y,angle}=eojeok,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const n=world.north,place=n.places.find(p=>p.name==='의주군 어적도 살림집 (위치 추정)');
    assert.equal(place?.en,'Eojeok Island Apartments, Uiju (approximate location)');
    const [px,pz,heading]=n.view(place.name,place.x,place.z);
    const [a,b]=at(-.357,37.42);
    assert.ok(Math.hypot(a-px,b-pz)<.01);
    assert.ok(Math.cos(Math.atan2(place.x-px,pz-place.z)+heading)>.999);
    const previous=globalThis.__game,weather={mode:'clear'},saved=context.fillText;
    const media=globalThis.matchMedia,pref={matches:false},near={x:px,z:pz};
    let h=11;
    try{
      const numbers=new Set();
      context.fillText=t=>numbers.add(t);
      globalThis.__game={clockH:()=>h,weather};
      globalThis.matchMedia=()=>pref;
      const flats=riverFlats({T,scene,collider,sites:[eojeok]});
      await flats.ready;
      const field=scene.getObjectByName('KP Eojeok apartments');
      const rider=scene.getObjectByName('KP Eojeok bicycle pump');
      const floor=flats.surface.floor,fixed=collider.extra.length;
      assert.ok(field&&rider&&!rider.visible&&fixed>base);
      assert.deepEqual([...numbers],['1','2','3','4','5','6']);
      const main=measure(field,true,false,true),actor=measure(rider,false);
      const {geometry:g,material:m}=field;
      let lights=0;
      m.emissiveMap.addEventListener('dispose',()=>lights++);
      const tris=main.tris+actor.tris,bytes=main.bytes+actor.bytes+m.emissiveMap.image.data.byteLength;
      assert.ok(tris<=35000&&bytes<=2000000);
      const step=(ms,k='summer',p=near,hour)=>flats.watch(()=>({k}),hour,p,ms);
      const hit=(u,v)=>{
        const [x,z]=at(u,v);
        return !!collider.push({x,z},.399,y+.699);
      };
      const walk=(a,b,c,d)=>{
        const steps=Math.ceil(Math.hypot(a-c,b-d)/.131);
        let last;
        for(let i=0;i<=steps;i++){
          const [x,z]=at(a+(c-a)*i/steps,b+(d-b)*i/steps);
          const h=Math.max(surfaceAt(x,z),floor(x,z)??-Infinity);
          assert.ok(!collider.push({x,z},.399,h+.59));
          if(i)assert.ok(Math.abs(h-last)<.172);
          assert.notEqual(coverAt(x,z),3);
          last=h;
        }
      };
      step(0,'summer',rider.position);
      assert.ok(!rider.visible&&!hit(10.44,-8.892));
      step(250);
      assert.ok(rider.visible&&hit(10.44,-8.892));
      assert.ok(hit(25.22-2.918,-18.26)&&hit(25.22+18.79*.486,-18.26));
      assert.equal(floor(...at(114,13)),undefined);
      for(const span of [[0,52,0,-35],[44,32,-207,32],[1,0,-49,0],
        [-1,-2.6,48,-2.6],[25.22,-3,25.22,-31],[25.28,-1,25.28,28],
        [-174.14,39,-174.14,69]])walk(...span);
      for(const side of [-1,1])for(const dir of [-1,1]){
        const u=25.22+dir*18.79*.486;
        walk(u,-18.26+side*12.54,u,-18.26+side*9.28);
        assert.ok(Math.abs(floor(...at(u,-18.26+side*9.28))-y-.931)<.002);
      }
      const bone=id=>rider.skeleton.bones.find(b=>b.name===id);
      const bar=bone('bar'),p=new T.Vector3();
      for(let ms=420;ms<6480;ms+=120){
        step(ms);
        for(const s of [-1,1]){
          const a=bone('shoulder'+s),b=bone('elbow'+s),hand=bone('grip'+s);
          assert.ok(Math.abs(a.position.distanceTo(b.position)-.315)<.0001);
          assert.ok(Math.abs(b.position.distanceTo(hand.position)-.306)<.0001);
          assert.ok(hand.position.distanceTo(p.set(s*.108,0,0).add(bar.position))<.0001);
        }
        assert.ok(bar.position.y-.492>.03&&bar.position.y-.492<.59);
      }
      pref.matches=true;step(6780);
      const still=bar.position.clone();
      step(7150);
      assert.ok(still.equals(bar.position));
      pref.matches=false;
      step(7790);
      assert.ok(!still.equals(bar.position));
      weather.mode='rain';step(8160);
      assert.ok(!rider.visible&&!hit(10.44,-8.892)&&collider.extra.length===fixed);
      const summer=g.attributes.color.array.slice();
      step(8370,'autumn',near,22);
      assert.ok(m.emissiveIntensity>0&&!rider.visible);
      assert.notDeepEqual(g.attributes.color.array,summer);
      weather.mode='clear';h=21;step(8580,'bare',near,10);
      const winter=g.drawRange.count;
      assert.ok(!rider.visible&&winter<g.index.count&&m.emissiveIntensity===0);
      h=11;step(8790,'bare',{x:x+359,z});
      assert.ok(!rider.visible&&g.drawRange.count<winter);
      step(9000);
      assert.ok(rider.visible&&g.drawRange.count===g.index.count);
      assert.deepEqual(g.attributes.color.array,summer);
      flats.dispose();flats.dispose();
      assert.equal(floor(px,pz),undefined);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      assert.equal(main.getReleased(),3);
      assert.equal(actor.getReleased(),2);
      assert.equal(lights,1);
      console.log('[PASS] Eojeok, steps, pump, seasons and cleanup',tris,'triangles',bytes,'bytes');
    }finally{
      if(saved===undefined)delete context.fillText;else context.fillText=saved;
      if(previous===undefined)delete globalThis.__game;else globalThis.__game=previous;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Follow the two banks and cross the bridge. The cart, tractor,
  // regulator and harvested sheaves keep their own footprints.
  {
    const {x,z,angle}=sindo,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const n=world.north,key='신도군 비단섬 갈대밭 (위치 추정)';
    const pin=n.places.find(p=>p.name===key);
    assert.equal(pin?.en,'Reed beds on Pidan Island, Sindo (approximate location)');
    const [px,pz,yaw]=n.view(key,pin.x,pin.z),pos={x:px,z:pz};
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    const make=()=>marsh({T,scene,collider,terrain:n.terrain,sites:[sindo]});
    const early=make();
    early.dispose();await early.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const farm=make(),step=p=>farm.surface.floor(p.x,p.z);
    const yard=at(-3.58,5.34);
    assert.equal(step(yard),undefined);
    await farm.ready;
    const h=p=>Math.max(step(p)??-Infinity,surfaceAt(p.x,p.z));
    const hit=p=>!!collider.push({...p},.397,h(p)+.59);
    const {tris,bytes,getReleased}=measure(scene,true,false,true);
    assert.equal(scene.children.length,1);
    assert.ok(tris<30000&&bytes<1650000);
    assert.ok(!hit(pos)&&hit(at(-2.5,8))&&hit(at(5,7.5)));
    assert.ok(hit(at(-.28,-7.32))&&hit(at(.3,3.08))&&hit(at(4,-3.02)));
    assert.ok(Number.isFinite(step(yard))&&step(pos)==null);
    const g=scene.children[0].geometry,range=g.drawRange;
    const sheaf=at(-14.782,-14.038);
    const {treeSeason}=await import('../src/season.js');
    const date=m=>(_,lat,y)=>treeSeason(Date.UTC(2026,m,13),lat,y);
    const show=(m,p=pos)=>farm.watch(date(m),12,p);
    show(6);
    const green=g.attributes.color.array.slice(),tall=g.attributes.position.array.slice();
    const leaves=range.count,summer=collider.extra.length;
    assert.ok(range.start>0&&!hit(sheaf));
    show(9);
    assert.ok(range.count>leaves&&range.start+range.count===g.index.count);
    assert.notDeepEqual(g.attributes.color.array,green);
    show(10,sheaf);
    assert.ok(!hit(sheaf)&&range.start>0);
    show(10);
    assert.ok(hit(sheaf)&&range.start===0&&collider.extra.length>summer);
    const bundle=range.count;
    show(0);assert.equal(range.count,bundle);
    let walked=0;
    for(const [u,v,a,b]of [[-18,.08,13,.08],[-9.77,-.32,-9.77,-45.68],
      [10.3,-1.71,10.46,-33],[-7.72,-2.1,-7.852,11.034],[9.64,-1.44,9.552,11.003],
      [-9.652,5.44,9.724,5.463],[-8.889,10.279,8.931,10.513],
      [-10.956,10.75,-10.89,24.654],[-10.89,24.654,12.772,24.654],[12.772,24.654,12.894,10.89],
      [-9.374,-9.9,8.145,-10.423]]){
      let prev;
      const limit=v===5.44 ? .117:u===-18 ? .063:.233;
      const n=Math.ceil(Math.hypot(a-u,b-v)/.135);
      for(let j=0;j<=n;j++){
        const p=at(u+(a-u)*j/n,v+(b-v)*j/n);
        assert.ok(!hit(p));
        const y=h(p);
        if(prev!=null)assert.ok(Math.abs(y-prev)<limit);
        prev=y;walked++;
      }
    }
    show(3);
    assert.ok(range.start>0&&range.count===leaves&&!hit(sheaf));
    assert.equal(collider.extra.length,summer);
    const shoot=g.index.getX(bundle);
    const rise=p=>p[3*shoot+10]-p[3*shoot+1];
    assert.ok(rise(g.attributes.position.array)>0&&rise(g.attributes.position.array)<rise(tall)/3);
    show(6);
    assert.deepEqual(g.attributes.position.array,tall);
    assert.deepEqual(g.attributes.color.array,green);
    show(0);
    farm.dispose();farm.dispose();
    assert.equal(getReleased(),3);
    assert.equal(step(yard),undefined);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    console.log('[PASS] Sindo reeds',tris,'triangles',bytes,'bytes',walked,'footfalls');
  }

  // From the first coach to the water stand and through both gaps.
  {
    const n=world.north,place=n.places.find(p=>p.name==='평성 버스 주차장 (위치 추정)');
    assert.equal(place?.en,'Pyongsong Coach Yard (approximate location)');
    const {x,z,angle}=coachYard,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const [px,pz,heading]=n.view(place.name,place.x,place.z);
    const [A,B]=at(-10.752,7.425);
    assert.ok(Math.hypot(A-px,B-pz)<.025&&Math.cos(heading+67.7534*Math.PI/180)>.99999);
    const near={x:px,z:pz},pref={matches:false},weather={mode:'clear'};
    const previous=globalThis.__game,media=globalThis.matchMedia;
    const make=()=>loadYard({T,scene,sites:[coachYard],terrain:n.terrain,collider});
    try{
      globalThis.__game={weather,clockH:()=>12};
      globalThis.matchMedia=()=>pref;
      const gone=make();
      gone.dispose();await gone.ready;
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      const view=make();
      await view.ready;
      const main=scene.getObjectByName('KP Pyongsong coaches'),g=main.geometry;
      const pair=scene.getObjectByName('KP Pyongsong travellers');
      assert.equal(scene.children.length,2);
      const fixed=collider.extra.length;
      assert.ok(fixed===base+16&&!pair.visible);
      const wall=measure(main,true,false,true),people=measure(pair,false,false,true);
      const tris=wall.tris+people.tris;
      const bones=pair.skeleton.bones.length;
      const bytes=wall.bytes+people.bytes+Math.ceil(Math.sqrt(bones*4)/4)**2*256;
      assert.ok(tris<=49000&&bytes<=2000000);
      assert.ok(g.attributes.position.count<65535&&g.index.array instanceof Uint16Array);
      const cut=k=>{view.watch(()=>({k}));return g.drawRange.count;};
      const summer=cut('summer'),leaf=g.index.array[cut('bare')];
      assert.ok(leaf>0&&g.drawRange.count<summer);
      const pigment=()=>g.attributes.color.getX(leaf);
      cut('spring');const green=pigment();
      cut('autumn');assert.ok(pigment()>green);
      assert.equal(cut('summer'),g.index.count);
      view.frame(1000,near);
      assert.ok(pair.visible);
      let count=0;
      const walk=(u,v,r,t)=>{
        const n=Math.ceil(Math.hypot(r-u,t-v)*11);
        let last;
        for(let j=0;j<=n;j++){
          const a=u+(r-u)*j/n,b=v+(t-v)*j/n;
          const [x,z]=at(a,b);
          const y=surfaceAt(x,z);
          assert.ok(Number.isFinite(y)&&coverAt(x,z)!==3);
          assert.ok(!collider.push({x,z},.391,y+.448));
          assert.ok(!j||Math.abs(y-last)<.24);
          last=y;count++;
        }
      };
      for(const d of [-.32,0,.32]){
        for(const i of [-7.96,-2.426,2.58,7.75])walk(i+d,10.68,i+d,-13.15);
        for(const v of [-11.12,3.417,6.78,11.66])walk(-13.64,v+d,17.35,v+d);
      }
      for(const [u,v]of [[-5.284,-3.34],[.025,-4.48],[5.361,-3.95],[9.824,.803],[.526,1.976]]){
        const [x,z]=at(u,v);
        assert.ok(collider.push({x,z},.39,surfaceAt(x,z)+.411));
      }

      const joint=id=>pair.skeleton.bones.find(b=>b.name===id);
      const axle=joint('-1bed'),q=new T.Vector3(),p=new T.Vector3();
      for(let j=0;j<261;j++){
        view.frame(2101+169*j,near,12);
        for(const i of [0,1]){
          for(const s of [-1,1]){
            const hand=joint(i+'hand'+s),elbow=joint(i+'elbow'+s);
            assert.ok(Math.abs(elbow.position.distanceTo(hand.position)-.302)<.0001);
            q.set(i?-.899:1.308,i?.825:.574,-s*.219);
            assert.ok(axle.localToWorld(q).distanceTo(hand.getWorldPosition(p))<.00001);
          }
        }
      }
      const wheel=joint('-1wheel1');
      pref.matches=true;view.frame(49001,near);
      const frozen=wheel.quaternion.clone();
      view.frame(50010,near);assert.ok(frozen.equals(wheel.quaternion));
      pref.matches=false;view.frame(51003,near);assert.ok(!frozen.equals(wheel.quaternion));
      const alpha=pair.geometry.attributes.color;
      const [bx,bz]=at(-7.106,.986);
      view.frame(51006,{x:bx,z:bz});
      const body=pair.geometry.attributes.skinIndex.array.indexOf(pair.skeleton.bones.indexOf(joint('2jacket')));
      assert.ok(body>=0&&alpha.getW(body/4)===0);
      view.frame(51416,near);assert.equal(alpha.getW(body/4),1);
      for(const [mode,hour]of [['storm',12],['clear',6.99],['clear',18]]){
        weather.mode=mode;
        view.frame(52101,near,hour);
        assert.ok(!pair.visible&&collider.extra.length===fixed);
        weather.mode='clear';
        view.frame(52510,near,7);assert.ok(pair.visible);
      }
      view.frame(54117,{x:x-115,z:z+187},11);
      assert.ok(!pair.visible&&collider.extra.length===fixed);
      view.dispose();view.dispose();
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(wall.getReleased(),3);assert.equal(people.getReleased(),2);
      console.log('[PASS] Pyongsong coaches, cart, steps and release',tris,bytes,count);
    }finally{
      if(previous===undefined)delete globalThis.__game;else globalThis.__game=previous;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Keep the bend, bike, steps up the cut and the passage between
  // the two plots walkable with both residents present.
  {
    const n=world.north,place=n.places.find(p=>p.name==='정평군 밭머리 원두막 (위치 추정)');
    assert.equal(place?.en,'Jongphyong Field Shelter (approximate location)');
    const {x,z,y,angle}=fieldLane,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const [px,pz,heading]=n.view(place.name,place.x,place.z);
    const [A,B]=at(4.187,3.652);
    assert.ok(Math.hypot(A-px,B-pz)<.025&&Math.cos(heading+157.4325*Math.PI/180)>.99999);
    const near={x:px,z:pz},pref={matches:false},weather={mode:'clear'};
    const previous=globalThis.__game,media=globalThis.matchMedia;
    const make=()=>fieldView({T,scene,sites:[fieldLane],terrain:n.terrain,collider});
    try{
      globalThis.__game={weather,clockH:()=>12};
      globalThis.matchMedia=()=>pref;
      const gone=make();
      gone.dispose();await gone.ready;
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      const view=make();
      await view.ready;
      const main=scene.getObjectByName('KP Jongphyong lane'),g=main.geometry;
      const pair=scene.getObjectByName('KP Jongphyong repair');
      assert.equal(scene.children.length,2);
      const fixed=collider.extra.length;
      assert.ok(fixed>base&&!pair.visible);
      const wall=measure(main,true,false,true),people=measure(pair,false,false,true);
      const tris=wall.tris+people.tris;
      const bones=pair.skeleton.bones.length;
      const bytes=wall.bytes+people.bytes+Math.ceil(Math.sqrt(bones*4)/4)**2*256;
      assert.ok(tris<=46000&&bytes<=1950000);
      assert.ok(g.attributes.position.count<65535&&g.index.array instanceof Uint16Array);
      const floor=(u,v)=>view.surface.floor(...at(u,v));
      let before=0;
      for(const k of ['bare','spring','summer','autumn']){
        view.watch(()=>({k}));
        view.frame(1200,near);
        assert.ok(g.drawRange.count>before&&g.drawRange.count<=g.index.count);
        assert.equal(pair.visible,k!=='bare');
        before=g.drawRange.count;
      }
      assert.equal(before,g.index.count);
      assert.equal(collider.extra.length,fixed+1);
      let count=0;
      const walk=(u,v,r,t)=>{
        const n=Math.ceil(Math.hypot(r-u,t-v)*11);
        let last;
        for(let j=0;j<=n;j++){
          const a=u+(r-u)*j/n,b=v+(t-v)*j/n;
          const [x,z]=at(a,b);
          const y=Math.max(surfaceAt(x,z),floor(a,b)??-Infinity);
          assert.ok(Number.isFinite(y)&&coverAt(x,z)!==3);
          assert.ok(!collider.push({x,z},.391,y+.448));
          assert.ok(!j||Math.abs(y-last)<.24);
          last=y;count++;
        }
      };
      // Measure the height of the walkable bank above the original terrain.
      const top=floor(-5.701,-19.884);
      assert.ok(top>y+1&&top<y+2.12);
      assert.equal(floor(0,-11),undefined);
      for(const d of [-.32,0,.32]){
        walk(-25,1.07+d,28,1.07+d);
        walk(-2.529+d,-1.871,-2.529+d,-41.512);
        walk(-15,-5.203+d,18,-5.203+d);
        walk(3.142+d,2.831,3.142+d,9.246);
      }
      walk(9.969,4.271,9.939,9.521);
      walk(-4.233,-16.616,-2.883,-17.133);
      for(const [u,v]of [[8.46,6.461],[5.39,7.598],[4.822,6.875],[7.05,5.883]]){
        const [x,z]=at(u,v);
        assert.ok(collider.push({x,z},.39,surfaceAt(x,z)+.411));
      }
      const joint=id=>pair.skeleton.bones.find(b=>b.name===id);
      const key=joint('key'),left=joint('0hand-1').position;
      for(let j=0;j<53;j++){
        view.frame(3201+j*137,near,12);
        for(const i of [0,1]){
          for(const s of [-1,1]){
            const elbow=joint(i+'wrist'+s).position,hand=joint(i+'hand'+s);
            assert.ok(Math.abs(elbow.distanceTo(joint(i+'arm'+s).position)-.317)<.0001);
            assert.ok(Math.abs(elbow.distanceTo(hand.position)-.281)<.0001);
          }
        }
        const grip=new T.Vector3(-.139,0,-.032).applyQuaternion(key.quaternion);
        const target=joint('0hand-1').getWorldPosition(new T.Vector3());
        assert.ok(grip.add(key.position).distanceTo(target)<.00001);
      }
      pref.matches=true;
      view.frame(11402,near,12);
      const frozen=left.clone();
      view.frame(12402,near,12);
      assert.ok(left.equals(frozen));
      pref.matches=false;
      view.frame(12802,near,12);
      assert.ok(left.distanceTo(frozen)>.001);
      for(const [mode,hour]of [['snow',12],['rain',11],['clear',8.99],['clear',17]]){
        weather.mode=mode;
        view.frame(13101,near,hour);
        assert.ok(!pair.visible&&collider.extra.length===fixed);
        weather.mode='clear';
        view.frame(13504,pair.position,12);
        assert.ok(!pair.visible&&collider.extra.length===fixed);
        view.frame(13913,near,9);
        assert.ok(pair.visible&&collider.extra.length===fixed+1);
      }
      view.frame(14117,{x:x-95,z:z+186},11);
      assert.ok(!pair.visible&&collider.extra.length===fixed);
      view.frame(14533,near,15.99);
      assert.ok(pair.visible);
      view.watch(()=>({k:'bare'}));
      assert.ok(!pair.visible&&collider.extra.length===fixed);
      view.watch(()=>({k:'autumn'}));view.frame(16001,near,12);
      view.dispose();view.dispose();
      assert.equal(floor(-5.701,-19.884),undefined);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(wall.getReleased(),3);assert.equal(people.getReleased(),2);
      console.log('[PASS] Jongphyong bank, wrench, furrows, weather and release',tris,bytes,count);
    }finally{
      if(previous===undefined)delete globalThis.__game;else globalThis.__game=previous;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // At Unbong the wet-weather retreat must remove both the
  // salting board and the small temporary collider around it.
  {
    const n=world.north,place=n.places.find(p=>p.name==='평원군 운봉리 김장마당 (위치 추정)');
    assert.equal(place?.en,'Unbong Kimchi Yard, Phyongwon (approximate location)');
    const {x,z,y,angle}=unbongYard,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const [px,pz,heading]=n.view(place.name,place.x,place.z);
    const [A,B]=at(-2.229,20);
    assert.ok(Math.hypot(A-px,B-pz)<.025&&Math.cos(heading+a)>.99999);
    const near={x:px,z:pz},pref={matches:false},weather={mode:'clear'};
    const previous=globalThis.__game,media=globalThis.matchMedia;
    const make=()=>unbongView({T,scene,sites:[unbongYard],terrain:n.terrain,collider});
    try{
      globalThis.__game={weather,clockH:()=>12};
      globalThis.matchMedia=()=>pref;
      const gone=make();
      gone.dispose();await gone.ready;
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      const view=make();
      await view.ready;
      const main=scene.getObjectByName('KP Unbong farm'),g=main.geometry;
      const pair=scene.getObjectByName('KP Unbong kimchi');
      assert.equal(scene.children.length,2);
      const fixed=collider.extra.length;
      assert.ok(fixed>base&&!pair.visible);
      const wall=measure(main,true,false,true),people=measure(pair,false,false,true);
      const tris=wall.tris+people.tris;
      const bones=pair.skeleton.bones.length;
      const bytes=wall.bytes+people.bytes+Math.ceil(Math.sqrt(bones*4)/4)**2*256;
      assert.ok(tris<=46000&&bytes<=1950000);
      assert.ok(g.attributes.position.count<65535&&g.index.array instanceof Uint16Array);
      const floor=(u,v)=>view.surface.floor(...at(u,v));
      let before=0;
      for(const k of ['bare','spring','summer','autumn']){
        view.watch(()=>({k}));
        view.frame(1200,near,11);
        assert.ok(g.drawRange.count>before&&g.drawRange.count<=g.index.count);
        assert.equal(pair.visible,k==='autumn');
        before=g.drawRange.count;
      }
      assert.equal(before,g.index.count);
      assert.equal(collider.extra.length,fixed+1);
      let count=0;
      const walk=(u,v,r,t)=>{
        const n=Math.ceil(Math.hypot(r-u,t-v)*11);
        let last;
        for(let j=0;j<=n;j++){
          const a=u+(r-u)*j/n,b=v+(t-v)*j/n;
          const [x,z]=at(a,b);
          const y=Math.max(surfaceAt(x,z),floor(a,b)??-Infinity);
          assert.ok(Number.isFinite(y)&&coverAt(x,z)!==3);
          assert.ok(!collider.push({x,z},.391,y+.448));
          assert.ok(!j||Math.abs(y-last)<.24);
          last=y;count++;
        }
      };
      for(const d of [-.42,0,.42]){
        walk(-2.229+d,27.12,-2.229+d,6.743);
        walk(-9.472+d,20.1,-9.472+d,46.337);
        walk(-13.549+d,-12.83,-13.549+d,-24.624);
        walk(-14.176,16.517+d,.651,16.517+d);
        walk(-14.318,44.072+d,-4.395,44.072+d);
      }
      walk(-2.229,11.328,-15.342,11.328);
      walk(-15.342,15.871,-15.342,-11.412);
      walk(-32.179,19.921,3.395,19.921);
      assert.ok(Math.abs(floor(-2.229,6.843)-y-.632)<.001);
      assert.ok(Math.abs(floor(-9.472,45.821)-y+.784)<.001);
      assert.equal(floor(-4.471,45.821),undefined);
      for(const [u,v]of [[0,0],[-7.633,8.107],[-10,-30],[-9.472,52.581],[-8.137,13.743]]){
        const [x,z]=at(u,v);
        assert.ok(collider.push({x,z},.39,surfaceAt(x,z)+.43));
      }
      const joint=id=>pair.skeleton.bones.find(b=>b.name===id);
      const left=joint('0hand-1').position;
      const tip=(i,s)=>{
        const leaf=joint(i+'leaf'+s);
        const p=new T.Vector3(1,0,0).multiplyScalar(leaf.scale.x);
        return p.applyQuaternion(leaf.quaternion).add(leaf.position);
      };
      for(let j=0;j<53;j++){
        view.frame(3201+j*137,near,12);
        for(const i of [0,1]){
          for(const s of [-1,1]){
            const elbow=joint(i+'wrist'+s).position,hand=joint(i+'hand'+s);
            assert.ok(Math.abs(elbow.distanceTo(joint(i+'arm'+s).position)-.303)<.0001);
            assert.ok(Math.abs(elbow.distanceTo(hand.position)-.271)<.0001);
            const pinch=new T.Vector3(-.016*s,-.063,.041).applyQuaternion(hand.quaternion);
            assert.ok(pinch.add(hand.position).distanceTo(joint(i+'leaf'+s).position)<1e-5);
          }
          assert.ok(tip(i,-1).distanceTo(tip(i,1))<1e-5);
        }
      }
      pref.matches=true;
      view.frame(11402,near,12);
      const frozen=left.clone();
      view.frame(12402,near,12);
      assert.ok(left.equals(frozen));
      pref.matches=false;
      view.frame(12802,near,12);
      assert.ok(left.distanceTo(frozen)>.001);
      for(const [mode,hour]of [['snow',12],['rain',11],['clear',7.99],['clear',16]]){
        weather.mode=mode;
        view.frame(13101,near,hour);
        assert.ok(!pair.visible&&collider.extra.length===fixed);
        weather.mode='clear';
        view.frame(13504,pair.position,12);
        assert.ok(!pair.visible&&collider.extra.length===fixed);
        view.frame(13913,near,8);
        assert.ok(pair.visible&&collider.extra.length===fixed+1);
      }
      view.frame(14117,{x:x-95,z:z+186},11);
      assert.ok(!pair.visible&&collider.extra.length===fixed);
      view.frame(14533,near,15.99);
      assert.ok(pair.visible);
      view.watch(()=>({k:'bare'}));
      assert.ok(!pair.visible&&collider.extra.length===fixed);
      view.watch(()=>({k:'autumn'}));view.frame(16001,near,12);
      view.dispose();view.dispose();
      assert.equal(floor(-2.229,6.843),undefined);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(wall.getReleased(),3);assert.equal(people.getReleased(),2);
      console.log('[PASS] Unbong kimchi, crops, return stairs, weather and release',tris,bytes,count);
    }finally{
      if(previous===undefined)delete globalThis.__game;else globalThis.__game=previous;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Look into the pens from the lane. Check the actual shelter,
  // walkway and cross path through the perforated fence in the same tile.
  {
    const {x,z,angle}=stockyard,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const create=(terrain=world.north.terrain)=>yard({T,scene,collider,terrain,sites:[stockyard]});
    const hit=(u,v)=>{
      const p=at(u,v);
      return !!collider.push(p,.24,heightAt(p.x,p.z)+1);
    };
    assert.ok(hit(18,3.8));
    assert.ok(!hit(18,7.98));
    const media=globalThis.matchMedia,steady={matches:false};
    let display;
    try{
      globalThis.matchMedia=()=>steady;
      display=create();
      await display.ready;
    }finally{
      if(media===undefined)delete globalThis.matchMedia;
      else globalThis.matchMedia=media;
    }
    assert.equal(scene.children.length,2);
    assert.equal(collider.extra.length,base+4);
    for(let u=-21;u<=21;u+=3){
      assert.ok(hit(u,8));
      assert.ok(!hit(u,8.75)&&!hit(u,11.7)&&!hit(u,14.99));
    }
    assert.ok(!hit(3.2,15.75)&&hit(-5,15.75)&&hit(8,15.75));
    const wall=scene.getObjectByName('KP Gyenam pens');
    const pigs=scene.getObjectByName('KP Gyenam piglets');
    const g=wall.geometry,model=pigs.geometry;
    assert.equal(pigs.count,19);
    const tris=(g.index.count+model.index.count*pigs.count)/3;
    let bytes=Math.ceil(wall.material.map.image.data.byteLength*4/3);
    const buffers=b=>[b.index,...Object.values(b.attributes),...Object.values(b.morphAttributes).flat()];
    for(const buf of [...buffers(g),...buffers(model),pigs.instanceMatrix,pigs.instanceColor]){
      assert.ok(buf.array.every(Number.isFinite));
      bytes+=buf.array.byteLength;
    }
    bytes+=pigs.morphTexture.image.data.byteLength;
    assert.ok(tris<20000&&bytes<1120000);
    assert.equal(g.drawRange.count,g.index.count);
    display.watch(()=>({k:'bare'}));
    assert.ok(g.drawRange.count<.7*g.index.count&&g.drawRange.count%3===0);
    display.watch(()=>({k:'autumn'}));
    assert.equal(g.drawRange.count,g.index.count);
    const here=at(17,9),uv=g.attributes.uv.array.slice();
    display.frame(500,here,12);
    assert.ok(pigs.visible);
    assert.notDeepEqual(g.attributes.uv.array,uv);
    const mt=pigs.morphTexture;
    const start=mt.image.data.slice();
    display.frame(1220,here,12);
    assert.notDeepEqual(mt.image.data,start);
    steady.matches=true;
    display.frame(2300,here,12);
    const stamp=mt.version;
    display.frame(5400,here,12);
    assert.equal(mt.version,stamp);
    // The lowest vertex of each cloven hoof stays fixed through all
    // poses, even at the nose's lowest point.
    const points=model.attributes.position,delta=model.morphAttributes.position;
    let feet=0,nose=Infinity;
    for(let i=0;i<points.count;i++){
      if(points.getX(i)>.55)nose=Math.min(nose,points.getY(i)+delta[0].getY(i));
      if(points.getY(i)>.001)continue;
      feet++;
      for(const p of delta)assert.ok(Math.hypot(p.getX(i),p.getY(i),p.getZ(i))<1e-6);
    }
    assert.equal(feet,32);
    assert.ok(nose>=0&&nose<.07);
    display.frame(6300,here,18.5);
    assert.ok(!pigs.visible&&wall.visible);
    assert.deepEqual(g.attributes.uv.array,uv);
    display.frame(7100,here,7);
    assert.ok(pigs.visible);
    display.frame(8100,at(162,10),13);
    assert.ok(!pigs.visible);
    let dropped=0;
    for(const item of [wall.material.map,mt,wall.material,pigs.material,g,model,pigs])
      item.addEventListener('dispose',()=>dropped++);
    display.dispose();display.dispose();
    assert.equal(dropped,7);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.ok(!hit(18,7.98)&&!hit(8,15.75));
    let finish;
    const late=create(()=>new Promise(resolve=>{finish=resolve;}));
    late.dispose();finish(null);await late.ready;
    assert.equal(scene.children.length,0);
    console.log('[PASS] Gyenam yard',tris,'triangles',bytes,'bytes, foot contact, lane, weathering, reduced motion, release');
  }
  {
    const create=(terrain=world.north.terrain)=>beds({T,scene,terrain,sites:[kitchenGardens],collider});
    const display=create();
    await display.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    const {geometry,material}=scene.children[0];
    assert.ok(tris<=20000&&bytes<1.55e6);
    assert.ok(material.map.version>0&&material.alphaTest>0);
    const at=k=>display.watch(()=>({k}));
    at('bare');
    const cut=geometry.drawRange.count;
    assert.ok(cut>0&&cut<geometry.index.count);
    at('spring');assert.equal(geometry.drawRange.count,cut);
    at('summer');assert.equal(geometry.drawRange.count,geometry.index.count);
    assert.equal(plots.length,29);
    assert.equal(collider.extra.length,base+6*plots.length);
    for(const [id,x,z,angle,h,d,right=6.21] of plots){
      const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
      const point=(u,v)=>[x-100000+c*u-s*(h+v),z-157800+s*u+c*(h+v)];
      const hit=(u,v,r=.35)=>{
        const [x,z]=point(u,v);
        return collider.push({x,z},r,heightAt(x,z)+.42);
      };
      assert.ok(hit(-1,-1),'House behind plot '+id);
      assert.ok(hit(-4.99,d)&&hit(right*.46,d),'Fence '+id);
      assert.ok(hit(-6.21,d/2)&&hit(right,d/2),'Return '+id);
      // Leave room for the steps, the opened gates and the tree outside
      // w1248926337. Use the ground and pavement of the packed game.
      for(let v=.43;v<=d+.54;v+=.11){
        const u=-1.65-.55*Math.min(1,v/d);
        assert.ok(!hit(u,v,.4),'Gate '+id);
        const [x,z]=point(u,v);
        assert.ok(trees.every(([a,b])=>Math.hypot(x-a,z-b)>.61));
      }
      for(let i=0;i<=48;i++)for(const v of [d/2,d]){
        const u=-6.21+(right+6.21)*i/48;
        const [x,z]=point(u,v);
        assert.notEqual(coverAt(x,z),3);
        assert.ok(surfaceAt(x,z)-heightAt(x,z)<.011,'Kerb '+id);
      }
    }
    display.dispose();display.dispose();
    assert.equal(getReleased(),3);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    let resolve;
    const late=create(()=>new Promise(done=>{resolve=done;}));
    late.dispose();resolve(null);await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Jangchon',plots.length,'gates',tris,'triangles',bytes,'bytes');
  }
  {
    const {x,z,angle}=kosan,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const point=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const label='고산과수종합농장';
    const place=world.north.places.find(p=>p.name===label);
    assert.equal(place?.en,'Kosan Combined Fruit Farm');
    assert.ok(Math.hypot(place.x-x,place.z-z)<.01);
    const [px,pz,yaw]=world.north.view(label,x,z),[u,v]=point(9.4,13.34);
    assert.ok(Math.hypot(px-u,pz-v)<.01);
    assert.ok(Math.abs(yaw+63.158*Math.PI/180)<.001);
    assert.ok(!collider.push({x:px,z:pz},.55,surfaceAt(px,pz)+.5));
    const create=(terrain=world.north.terrain)=>apples({T,scene,terrain,sites:[kosan],collider});
    const grove=create();
    const season=()=>({k:'autumn',a:.05});
    grove.watch(season);
    await grove.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<20000&&bytes<2e6);
    const {material:{map},geometry}=scene.children[0];
    assert.equal(geometry.drawRange.count,geometry.index.count);
    assert.equal(collider.extra.length,base+67);
    const autumn=map.image.data.slice(),version=map.version;
    assert.ok(grove.ripe);
    grove.watch(season);
    assert.equal(map.version,version,'No repaint on the next frame');
    const layers=[];
    for(const k of ['spring','summer','bare']){
      grove.watch(()=>({k}),Date.UTC(2026,6,9));
      assert.ok(!grove.ripe);
      assert.ok(geometry.drawRange.count<geometry.index.count);
      assert.notDeepEqual(map.image.data,autumn);
      for(const layer of layers)assert.notDeepEqual(map.image.data,layer);
      layers.push(map.image.data.slice());
    }
    const winter=geometry.drawRange.count/3;
    grove.watch(()=>({k:'summer'}),Date.UTC(2026,8,20));
    assert.ok(grove.ripe);
    assert.deepEqual(map.image.data,autumn);
    grove.watch(season);
    assert.deepEqual(map.image.data,autumn);
    assert.equal(geometry.drawRange.count,geometry.index.count);
    const blocked=(u,v)=>{
      const [x,z]=point(u,v);
      return !!collider.push({x,z},.35,heightAt(x,z)+.5);
    };
    for(let i=-99;i<=99;i+=.5)for(const d of [-4.5,0,4.5]){
      assert.ok(!blocked(i,d)&&!blocked(d,i),'Open crossing '+[i,d]);
    }
    for(const f of [-1,1])for(const g of [-1,1])for(let j=0;j<16;j++){
      const u=f*(11.46+4.47*j);
      for(let v=16;v<85;v+=2){
        const [x,z]=point(u,v*g);
        assert.equal(coverAt(x,z),11,'Arable land');
        assert.ok(surfaceAt(x,z)-heightAt(x,z)<.011);
        assert.ok(blocked(u,v*g),'Posts '+[f,g,j,v]);
        assert.ok(!blocked(u+f*2.2,v*g),'Aisle '+[f,g,j,v]);
      }
    }
    for(const p of [[13.46,11.5],[13.46,8.8],[11.49,9.6],[16.29,9.08]])assert.ok(blocked(...p));
    for(const p of [[9.4,13.34],[14.85,9.1],[13.45,13.08]])assert.ok(!blocked(...p));
    // The apple the worker holds is on the near side of the second row.
    // Verify the plant before measuring the independent figure below.
    const {position:pts,uv}=geometry.attributes;
    const [fx,fz]=point(15.0021,14.2864);
    let fruit=0;
    for(let i=0;i<pts.count;i++){
      if(Math.abs(uv.getX(i)*512-388)>.02||Math.abs((1-uv.getY(i))*256-158)>.02)continue;
      const p=new T.Vector3().fromBufferAttribute(pts,i).lerp(
        new T.Vector3().fromBufferAttribute(pts,i+2),.5);
      if(Math.hypot(x+p.x-fx,z+p.z-fz)<.003&&Math.abs(p.y-surfaceAt(fx,fz)-1.842)<.003)fruit++;
    }
    assert.equal(fruit,1);
    grove.dispose();grove.dispose();
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    let resolve;
    const late=create(()=>new Promise(r=>{resolve=r;}));
    late.dispose();resolve(null);await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Kosan 64 rows',tris,'triangles',winter,'winter',bytes,'bytes');
  }
  {
    const make=(terrain=world.north.terrain)=>picking({T,scene,sites:[kosan],collider,terrain});
    const pref=globalThis.matchMedia,game=globalThis.__game;
    const reduce={matches:false},weather={mode:'clear'};
    try{
      globalThis.matchMedia=()=>reduce;
      globalThis.__game={weather};
      const worker=make();
      await worker.ready;
      const mesh=scene.getObjectByName('KP Kosan apple picker');
      assert.ok(mesh?.isSkinnedMesh&&!mesh.visible);
      const shade=mesh.children[0],here=mesh.position,geo=mesh.geometry;
      const {width,height}=mesh.material.map.image;
      let bytes=Math.ceil(width*height*4*4/3),tris=0;
      for(const owner of [mesh,shade]){
        const g=owner.geometry;
        tris+=g.index.count/3;
        for(const a of [g.index,...Object.values(g.attributes)])bytes+=a.array.byteLength;
        assert.ok(g.attributes.position.array.every(Number.isFinite));
      }
      const bones=mesh.skeleton.bones;
      bytes+=bones.length*16*4;
      assert.ok(tris<20000&&bytes<2e6);
      const palm=bones.find(b=>b.name==='palm-1'),head=bones.find(b=>b.name==='face');
      const target=new T.Vector3(.5658,1.8312,-.2541);
      const [x,z]=[here.x,here.z];
      const angle=kosan.angle*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
      assert.ok(Math.abs(here.y-surfaceAt(x,z))<.002);
      assert.ok(Math.abs(x-kosan.x-c*14.437+s*14.542)<.001);
      assert.ok(Math.abs(z-kosan.z-s*14.437-c*14.542)<.001);
      const near={x:x-1.1,z:z-2},far={x:x+42,z};
      worker.watch(12,here,0);
      assert.ok(!mesh.visible,'Do not place the worker on top of the visitor');
      // Without a pinned time of day, follow the moving clock.
      globalThis.__game.clockH=()=>4;
      worker.watch(undefined,near,0);
      assert.ok(!mesh.visible);
      globalThis.__game.clockH=()=>11.5;
      worker.watch(undefined,near,0);
      assert.ok(mesh.visible);
      globalThis.__game.clockH=()=>18.75;
      worker.watch(undefined,near,0);
      assert.ok(!mesh.visible);
      worker.watch(12,near,0);
      assert.ok(mesh.visible);
      assert.equal(collider.extra.length,base+2);
      assert.ok(collider.push({x,z},.31,here.y+.5));
      for(let i=0;i<=106;i++){
        const u=13.374,v=10+i*.1;
        const x=kosan.x+c*u-s*v,z=kosan.z+s*u+c*v;
        assert.ok(!collider.push({x,z},.42,surfaceAt(x,z)+.01));
      }
      const low=palm.position.clone(),gaze=head.rotation.z;
      const tip=new T.Vector3(),dir=new T.Vector3();
      for(let t=0;t<=8800;t+=50){
        worker.watch(12,near,t);
        for(const s of [-1,1]){
          const wrist=bones.find(b=>b.name==='palm'+s).position;
          const elbow=bones.find(b=>b.name==='elbow'+s);
          tip.copy(elbow.position).add(dir.set(0,-.307,0).applyQuaternion(elbow.quaternion));
          assert.ok(tip.distanceTo(wrist)<.0001);
        }
        if(t!==4200)continue;
        assert.ok(head.rotation.z>gaze+.8&&palm.position.y>low.y+.68);
        // Compare the inside of the fingers to the position of the fruit.
        const {position:p,skinIndex:id}=geo.attributes;
        let nearest=Infinity;
        for(let i=0;i<p.count;i++){
          if(id.getX(i)!==bones.indexOf(palm))continue;
          mesh.applyBoneTransform(i,tip.fromBufferAttribute(p,i));
          nearest=Math.min(nearest,tip.distanceTo(target));
        }
        assert.ok(nearest>.049&&nearest<.066);
      }
      assert.ok(low.distanceTo(palm.position)<.001);
      reduce.matches=true;
      worker.watch(12,near,200);
      const held=palm.position.clone();
      assert.ok(held.distanceTo(low)>.65);
      worker.watch(12,near,5800);
      assert.ok(palm.position.equals(held));
      reduce.matches=false;
      worker.watch(12,far,300);
      assert.ok(palm.position.equals(held));
      for(const sky of ['rain','storm','snow']){
        weather.mode=sky;
        worker.watch(12,near);
        assert.ok(!mesh.visible);
        assert.equal(collider.extra.length,base);
        weather.mode='clear';worker.watch(12,near);
        assert.ok(mesh.visible);
      }
      worker.watch(18,near);
      assert.ok(!mesh.visible);
      assert.equal(collider.extra.length,base);
      worker.watch(11,near);
      let released=0;
      for(const part of [mesh.geometry,mesh.material,mesh.material.map,shade.geometry,shade.material])
        part.addEventListener('dispose',()=>released++);
      worker.dispose();worker.dispose();
      assert.equal(released,5);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      let finish;
      const late=make(()=>new Promise(r=>{finish=r;}));
      late.dispose();finish(null);await late.ready;
      assert.equal(scene.children.length,0);
      console.log('[PASS] Kosan apple picker',tris,'triangles',bytes,'bytes, reach, weather and release');
    }finally{
      if(game===undefined)delete globalThis.__game;else globalThis.__game=game;
      if(pref===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=pref;
    }
  }
  // Both courtyards of Sinhung are open. Walk all nine bays along
  // the hill. Neither the last riser nor the bottom landing is flat
  // with respect to the road, especially near the west end.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='함흥 신흥관');
    assert.equal(pin?.en,'Sinhung Restaurant, Hamhung');
    const {x,z,y,angle}=sinhung,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.9999);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const hit=(x,z,h=surfaceAt(x,z))=>collider.push({x,z},.37,h+.52);
    assert.ok(n.walls(96,-521).endsWith('/north-sinhung.js'));
    assert.notEqual(n.walls(97,-521),n.walls(96,-521));
    assert.ok(hit(...at(0,30)));
    for(const v of [11,-16])assert.ok(!hit(...at(-4,v)));
    const make=()=>restaurant({T,scene,collider,terrain:n.terrain});
    const early=make();early.dispose();await early.ready;
    assert.equal(scene.children.length,0);
    const view=make();await view.ready;
    assert.equal(scene.children.length,1);
    assert.ok(!hit(px,pz));
    assert.ok(hit(...at(16.42,55.82)));
    assert.ok(hit(...at(-30.02,49.16),y));
    const g=scene.children[0].geometry;
    const {tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<16500&&bytes<1650000);
    view.watch(()=>({k:'summer'}));
    assert.equal(g.drawRange.count,g.index.count);
    view.watch(()=>({k:'bare'}));
    assert.ok(g.drawRange.count>0&&g.drawRange.count<g.index.count);
    let steps=0;
    for(let i=0;i<9;i++){
      let last;
      const u=-30.02+40.53/9*(i+.5);
      for(let j=0;j<323;j++){
        const v=62.055-j*.043,[a,b]=at(u,v);
        const h=view.surface.floor(a,b)??surfaceAt(a,b);
        assert.ok(!hit(a,b,h)&&Number.isFinite(h));
        assert.ok(last==null||Math.abs(last-h)<.19);
        last=h;steps++;
      }
      assert.ok(Math.abs(last-y-.06)<.001);
    }
    releaseOwned(view,g);
    assert.equal(view.surface.floor(...at(0,49.1)),undefined);
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Sinhung',tris,'triangles',bytes,'bytes',steps,'steps, courts and cleanup');
  }
  // Pyongsong. Use the actual hillside under the hotel forecourt.
  // The front stair has six rises and three gaps between the piers.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='평성 장수산려관');
    assert.equal(pin?.en,'Jangsusan Hotel, Pyongsong');
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    const {x,y,z,angle}=jangsusan,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    assert.ok(n.walls(-198,-373).endsWith('/north-jangsusan.js'));
    assert.notEqual(n.walls(-198,-373),n.walls(-198,-374));
    const open=()=>hotelCourt({T,scene,sites:[jangsusan],collider,terrain:n.terrain});
    const early=open();early.dispose();await early.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const court=open(),floor=(u,v)=>court.surface.floor(...at(u,v));
    assert.equal(floor(0,8),undefined);
    await court.ready;
    const [entry]=scene.children,{tris,bytes,getReleased}=measure(scene);
    assert.equal(scene.children.length,1);
    assert.ok(tris>8100&&tris<12600&&bytes<1180000);
    assert.equal(collider.extra.length,base+3);
    const stopped=([x,z])=>!!collider.push({x,z},.38,(court.surface.floor(x,z)??surfaceAt(x,z))+.42);
    assert.ok(!stopped([px,pz]));
    for(const u of [-4.705,-.25,4.703]){
      let last;
      for(let j=0;j<=225;j++){
        const v=12.359-j*.05,h=floor(u,v);
        if(last!=null)assert.ok(h>=last-.004&&h-last<.178);
        if(v<8.57)assert.equal(h,y);
        assert.ok(!stopped(at(u,v)));
        last=h;
      }
    }
    for(const p of [[0,.28],[3.19,7.46],[-3.19,7.44],[8.96,14.73],[-11,8],[12,9]])
      assert.ok(stopped(at(...p)));
    for(const [u,v,rise]of [[0,6,4.605],[-21,-4,14.21],[7,-2,17.89]])
      assert.ok(Math.abs(collider.roofAt(...at(u,v),Infinity)-y-rise)<.012);
    const g=entry.geometry;
    court.watch(()=>({k:'summer'}));
    assert.equal(g.drawRange.count,g.index.count);
    court.watch(()=>({k:'bare'}));
    assert.ok(g.drawRange.count<g.index.count);
    releaseOwned(court,g);
    assert.equal(floor(0,8),undefined);
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
  }
  // The existing road, both pavements and the underpass occupy four
  // worker chunks at Kilju. Select the lower crossing by foot height.
  {
    const {x,z,y,angle}=kilju,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const n=world.north,place=n.places.find(p=>p.name==='길주읍 북쪽 개울다리 (위치 추정)');
    assert.equal(place?.en,'Stream Bridge North of Kilju (approximate location)');
    const [px,pz,yaw]=n.view(place.name,place.x,place.z);
    const [a,b]=at(-20,-32);
    assert.ok(Math.hypot(a-px,b-pz)<.01&&Math.cos(Math.atan2(x-px,pz-z)+yaw)>.999);
    const previous=globalThis.__game,media=globalThis.matchMedia,pref={matches:false},weather={mode:'clear'};
    globalThis.__game={clockH:()=>11,weather};
    globalThis.matchMedia=()=>pref;
    try{
      const bank=streamBridge({T,scene,collider,sites:[kilju],terrain:n.terrain});
      await bank.ready;
      const stone=scene.getObjectByName('KP Kilju bridge'),bike=scene.getObjectByName('KP Kilju cyclists');
      assert.ok(stone&&bike&&!bike.visible);
      const fixed=collider.extra.length;
      const solid=measure(stone,true,false,true),moving=measure(bike,false);
      const tris=solid.tris+moving.tris,bytes=solid.bytes+moving.bytes;
      assert.ok(tris<=35000&&bytes<=2000000);
      const tick=(t,h=11,k='summer',pos=kilju)=>{
        bank.watch(()=>({k}),h,pos);bank.frame(t,pos,h);
      };
      tick(0);
      assert.ok(bike.visible&&fixed>base&&collider.extra.length===fixed+2);
      const g=stone.geometry,full=g.index.count,green=g.attributes.color.array.slice();
      assert.equal(g.drawRange.count,full);
      const hit=(u,v,h)=>{
        const [x,z]=at(u,v);
        return !!collider.push({x,z},.399,h+.59);
      };
      for(const d of [-1,1]){
        assert.ok(hit(0,d*7.678,y)&&hit(d*6.86,0,y-5.5));
        assert.ok(!hit(0,d*7.678,y-5.5)&&!hit(d*6.86,0,y));
      }
      const walk=(u,v,a,b,low=false)=>{
        let last;
        const steps=Math.ceil(Math.hypot(a-u,b-v)/.147);
        for(let j=0;j<=steps;j++){
          const x=u+(a-u)*j/steps,z=v+(b-v)*j/steps,p=at(x,z);
          const h=low?surfaceAt(...p,heightAt(...p)+.33,1.6):surfaceAt(...p);
          assert.ok(Number.isFinite(h)&&!hit(x,z,h)&&coverAt(...p)!==3);
          if(j)assert.ok(Math.abs(h-last)<.19);
          if(low&&Math.abs(z)<7.7)assert.ok(surfaceAt(...p)-h>4.46);
          last=h;
        }
      };
      walk(-20,-32,-24.09,-12);walk(-23.4,-6.96,23.1,-6.96);
      walk(-59,6.834,36,6.834);walk(-53,0,54,0);
      walk(-3.214,-21.76,-3.214,26,true);walk(2.351,-21,2.351,16,true);
      walk(-39.94,15,-39.94,27.9);walk(-39.94,27.9,-26.1,28.25);
      const joints=Object.fromEntries(bike.skeleton.bones.map(b=>[b.name,b]));
      const p=new T.Vector3(),q=new T.Vector3();
      const pedal=joints['1/pedals'];
      for(let i=1;i<=36;i++){
        bank.frame(i*51,kilju,11);
        for(const d of [-1,1]){
          const foot=joints['1/shoe'+d];
          p.set(.163*d,0,.149*d).applyQuaternion(pedal.quaternion).add(pedal.position);
          q.set(.094,-.013,0).add(foot.position);
          assert.ok(p.distanceTo(q)<.001);
        }
      }
      pref.matches=true;
      tick(2100,11,'autumn');
      const spin=pedal.rotation.z;
      assert.notDeepEqual(g.attributes.color.array,green);
      const wet=stone.material.map.image.data.slice();
      tick(2600,11,'bare');
      assert.notDeepEqual(wet,stone.material.map.image.data);
      assert.equal(spin,pedal.rotation.z);
      assert.ok(g.drawRange.count<full);
      weather.mode='rain';tick(2900);
      assert.ok(!bike.visible&&collider.extra.length===fixed);
      weather.mode='clear';tick(3100,20);
      assert.ok(!bike.visible&&g.drawRange.start>0);
      tick(3300,11,'summer',{x:0,z:0});
      assert.ok(!bike.visible&&g.drawRange.count<full*.48);
      tick(3500);
      assert.deepEqual(wet,stone.material.map.image.data);
      assert.ok(bike.visible&&g.drawRange.count===full);
      assert.deepEqual(g.attributes.color.array,green);
      bank.dispose();bank.dispose();
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      assert.equal(solid.getReleased(),3);assert.equal(moving.getReleased(),2);
      console.log('[PASS] Kilju, upper and lower crossings, pedals and cleanup',tris,'triangles',bytes,'bytes');
    }finally{
      if(previous===undefined)delete globalThis.__game;else globalThis.__game=previous;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Gaepung. The through road and the plank crossings stay open
  // when harvested rice appears on the verge.
  {
    const {x,z,angle}=paddyLane,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const n=world.north,place=n.places.find(p=>p.name==='개풍군 논길 (위치 추정)');
    assert.equal(place?.en,'Paddy Lane, Kaepung (approximate location)');
    const [px,pz,yaw]=n.view(place.name,place.x,place.z);
    const [X,Z]=at(-5.86,4.94),[tx,tz]=at(1.489,-.087);
    assert.ok(Math.hypot(X-px,Z-pz)<.01&&Math.cos(Math.atan2(tx-px,pz-tz)+yaw)>.999);
    const old=globalThis.__game,media=globalThis.matchMedia,pref={matches:false},weather={mode:'clear'};
    globalThis.__game={clockH:()=>11,weather};
    globalThis.matchMedia=()=>pref;
    try{
      const opts={T,scene,collider,sites:[paddyLane],terrain:n.terrain};
      const lane=oxCart(opts);
      await lane.ready;
      const still=scene.getObjectByName('KP Gaepung paddy lane'),team=scene.getObjectByName('KP Gaepung harvest cart');
      assert.ok(still&&team&&!team.visible);
      const bed=measure(still,true,false,true),move=measure(team,false,false,true);
      const tris=bed.tris+move.tris,bytes=bed.bytes+move.bytes;
      assert.ok(tris<=35000&&bytes<1860000);
      const g=still.geometry,summer=g.drawRange.count,green=g.attributes.color.array.slice();
      const bars=collider.extra.length,foot=lane.surface.floor;
      const y=(x,z)=>foot(x,z)??surfaceAt(x,z);
      function blocked(u,v){
        const [x,z]=at(u,v);
        return !!collider.push({x,z},.373,y(x,z)+.474);
      }
      const update=(ms,k='autumn',hour=11,pos=paddyLane)=>{
        lane.watch(()=>({k}),hour,pos);
        lane.frame(ms,pos,hour);
      };
      const [hx,hz]=at(-52,-2.685);
      update(0,'autumn',11,{x:hx,z:hz});
      assert.equal(collider.extra.length,bars);
      update(300);
      assert.ok(team.visible&&g.drawRange.count>summer&&blocked(-52,-2.685));
      assert.equal(collider.extra.length,bars+34);
      assert.ok(blocked(4.102,3.64)&&blocked(-.896,-4.129));
      const bones=Object.fromEntries(team.skeleton.bones.map(b=>[b.name,b]));
      const {bed:wagon,rein0,rein6,poll}=bones;
      const point=(node,x=0,y=0,z=0)=>new T.Vector3(x,y,z).applyMatrix4(node.matrixWorld);
      const before=point(wagon);
      for(let j=1;j<=60;j++){
        update(300+j*67);
        assert.ok(point(rein0).distanceTo(point(poll,-.782,-.106))<1e-5);
        assert.ok(point(rein6,1).distanceTo(point(bones['hand-1'],0,-.04))<1e-5);
        for(const sign of [-1,1]){
          const wheel=point(bones['wheel'+sign]);
          assert.ok(Math.abs(wheel.y+paddyLane.y-foot(...at(wheel.x,wheel.z))-.538)<1e-4);
        }
      }
      assert.ok(Math.abs(before.x-point(wagon).x-3.35)<1e-5);
      for(const offset of [-1.45,0,1.45])for(let i=-420;i<=420;i++)assert.ok(!blocked(i*.2,offset));
      for(const x of [-38,1.64,51]){
        let last;
        for(let i=0;i<=120;i++){
          const v=i*.062;
          const top=y(...at(x,v));
          assert.ok(!blocked(x,v)&&Math.abs(top-(last??top))<.16);
          last=top;
        }
      }
      pref.matches=true;
      update(4600);
      const hold=point(wagon);
      update(5600);
      assert.deepEqual(point(wagon),hold);
      weather.mode='storm';update(6000,'spring');
      assert.ok(!team.visible&&!blocked(-52,-2.685)&&collider.extra.length===bars);
      assert.equal(g.drawRange.count,summer);
      assert.notDeepEqual(g.attributes.color.array,green);
      weather.mode='clear';update(6200,'bare',22);
      assert.ok(!team.visible&&g.drawRange.count<summer);
      update(6400,'summer',11,{x:x+190,z});
      assert.ok(!team.visible);
      assert.deepEqual(g.attributes.color.array,green);
      update(6600);
      assert.ok(team.visible);
      lane.dispose();lane.dispose();
      assert.equal(bed.getReleased(),3);assert.equal(move.getReleased(),2);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(x,z),undefined);
      console.log('[PASS] Gaepung, field crossings, harness, seasons and release',tris,'triangles',bytes,'bytes');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }

  // Check the actual lanes, the four roof supports, and the old
  // shop footprints. Keep enough width for traffic between islands.
  for(const site of fuelCourts){
    const n=world.north,{x,z,angle,y,court}=site,r=angle*Math.PI/180;
    const at=(u,v)=>[x+u*Math.cos(r)-v*Math.sin(r),z+u*Math.sin(r)+v*Math.cos(r)];
    const name=['원산 연유판매소 (외관 추정)',null,'사리원 문명 연유판매소'][court];
    if(name){
      const place=n.places.find(p=>p.name===name);
      const [px,pz,h]=n.view(name,place.x,place.z);
      assert.ok(place.en.endsWith(court?'Fuel Station':'(estimated exterior)'));
      assert.ok(Math.hypot(px-place.x,pz-place.z)<.036);
      assert.ok(Math.cos(h+Math.atan2(x-px,pz-z))>.999);
      assert.ok(!collider.hits({x:px,z:pz},.47));
    }
    if(court){
      const [x,z]=at(...(court===1?[22.45,-19.2]:[4.76,-13.27]));
      const top=collider.roofAt(x,z,Infinity);
      assert.ok(top-y>4.9&&top-y<6.51);
      assert.equal(collider.lastRoof.win,court===1?12:28);
    }
    const view=loadCourt({T,scene,sites:[site],collider});
    await view.ready;
    assert.equal(scene.children.length,1);
    const mesh=scene.getObjectByName('KP fuel court'),cost=measure(mesh,true,false,true);
    assert.ok(cost.tris<31000&&cost.bytes<1910000);
    const roof=(u,v)=>collider.roofAt(...at(u,v),Infinity);
    const high=roof(.113,.61),low=roof(6.91,.61);
    assert.ok(high-y>5.5&&high-y<8.32);
    assert.ok(!court?high-low>1.809:Math.abs(high-low)<.004);
    assert.equal(collider.roofAt(x,z,y,.3,y+2),-Infinity);
    const [a,b]=[[4.125,4.069],[3.636,3.811],[4.219,3.417]][court];
    for(const i of [-1,1])for(const j of [-1,1]){
      const [x,z]=at(i*a,j*b);
      assert.ok(collider.push({x,z},.238,y+1.6));
    }
    let steps=0;
    const floor=view.surface.floor;
    function path(u,v,w,d,r){
      const length=Math.ceil(Math.hypot(w-u,d-v)/.093);
      let last;
      for(let j=0;j<=length;j++){
        const [x,z]=at(u+(w-u)*j/length,v+(d-v)*j/length);
        const h=Math.max(surfaceAt(x,z),floor(x,z)??-Infinity);
        assert.ok(Number.isFinite(h)&&(last==null||Math.abs(h-last)<.169));
        assert.ok(!collider.push({x,z},r,h+.41));
        steps++;last=h;
      }
    }
    path(-15,0,15,0,1.316);
    path(-.49,-1.68,.49,-1.68,.443);
    if(!court){
      path(-17,.316,17,-.462,1.513);
      path(-18,8.24,18,8.077,1.502);
      path(-2,17,-2,6.237,.417);
      path(-7.46,-8.55,7.32,-8.55,.382);
    }
    if(court===1)path(-12,-.61,12,1.284,1.34);
    assert.ok(Math.abs(floor(x,z)-y-.173)<1e-6);
    releaseOwned(view,mesh.geometry);
    assert.equal(cost.getReleased(),3);assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);assert.equal(floor(x,z),undefined);
    console.log('Fuel court',court,cost.tris,cost.bytes,steps,'lane samples and release');
  }

  // Follow both sides of the broad path by the divided road.
  {
    const n=world.north,place=n.places.find(p=>p.name==='함흥 생선국집과 배추 수레 (위치 추정)');
    assert.equal(place?.en,'Hamhung Fish Soup Shop and Cabbage Cart (approximate location)');
    const {x,z,angle}=fishSoup,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const [px,pz,heading]=n.view(place.name,place.x,place.z);
    const [A,B]=at(.261,11.815);
    assert.ok(Math.hypot(A-px,B-pz)<.025&&Math.cos(heading+132.5973*Math.PI/180)>.99999);
    const near={x:px,z:pz},pref={matches:false},weather={mode:'clear'};
    const previous=globalThis.__game,media=globalThis.matchMedia;
    const make=()=>loadBroth({T,scene,sites:[fishSoup],terrain:n.terrain,collider});
    try{
      globalThis.__game={weather,clockH:()=>12};
      globalThis.matchMedia=()=>pref;
      const gone=make();
      gone.dispose();await gone.ready;
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      const view=make();
      await view.ready;
      const main=scene.getObjectByName('KP Hamhung kitchen'),g=main.geometry;
      const pair=scene.getObjectByName('KP Hamhung porters');
      assert.equal(scene.children.length,2);
      const fixed=collider.extra.length;
      assert.ok(fixed===base+23&&!pair.visible);
      const wall=measure(main,true,false,true),people=measure(pair,false,false,true);
      const tris=wall.tris+people.tris;
      const bones=pair.skeleton.bones.length;
      const bytes=wall.bytes+people.bytes+Math.ceil(Math.sqrt(bones*4)/4)**2*256;
      assert.ok(tris<=41500&&bytes<=2000000);
      assert.ok(g.attributes.position.count<65535&&g.index.array instanceof Uint16Array);
      const cut=k=>{view.watch(()=>({k}));return g.drawRange.count;};
      const summer=cut('summer'),leaf=g.index.array[cut('bare')];
      assert.ok(leaf>0&&g.drawRange.count<summer);
      const pigment=()=>g.attributes.color.getX(leaf);
      cut('spring');const green=pigment();
      cut('autumn');assert.ok(pigment()>green);
      assert.equal(cut('summer'),g.index.count);
      view.frame(1000,near);
      assert.ok(pair.visible);
      let count=0;
      const walk=(u,v,r,t)=>{
        const n=Math.ceil(Math.hypot(r-u,t-v)*11);
        let last;
        for(let j=0;j<=n;j++){
          const a=u+(r-u)*j/n,b=v+(t-v)*j/n;
          const [x,z]=at(a,b);
          const street=surfaceAt(x,z),paving=view.surface.floor(x,z);
          assert.ok(Number.isFinite(paving)&&Math.abs(paving-street)<.224);
          const y=Math.max(street,paving);
          assert.ok(Number.isFinite(y)&&coverAt(x,z)!==3);
          assert.ok(!collider.push({x,z},.391,y+.448));
          assert.ok(!j||Math.abs(y-last)<.24);
          last=y;count++;
        }
      };

      for(const d of [-.33,0,.33]){
        for(const i of [-5.87,.27,5.71])walk(i+d,10.71,i+d,2.954);
        for(const v of [3.51,4.24,6.18,9.065,10.34])walk(-27.13,v+d,26.69,v+d);
        walk(.261+d,12.19,.261+d,2.567);
      }
      for(const [u,v]of [[-.688,1.713],[.21,.81],[13.27,1.364],[7.15,11.83],[3.84,1.137]]){
        const [x,z]=at(u,v);
        assert.ok(collider.push({x,z},.39,surfaceAt(x,z)+.411));
      }
      assert.equal(view.surface.floor(...at(34.5,4)),undefined);
      assert.equal(view.surface.floor(...at(0,13.47)),undefined);
      // The footpath and the nearer carriageway are slightly skew.
      // Sample both the tree strip and the clear centre crossing.
      for(const u of [-31.42,-15.93,-.316,.741,15.191,32.92]){
        let prior;
        for(let j=0;j<=60;j++){
          const [a,b]=at(u,12.316+j*.031);
          const h=Math.max(surfaceAt(a,b),view.surface.floor(a,b)??-Infinity);
          assert.ok(Number.isFinite(h)&&(!j||Math.abs(h-prior)<.116));
          prior=h;
        }
      }
      const light=pair.geometry.drawRange.count;
      cut('autumn');view.frame(1203,near);
      assert.ok(pair.geometry.drawRange.start>0&&pair.geometry.drawRange.count>light);
      cut('summer');view.frame(1502,near);
      assert.equal(pair.geometry.drawRange.start,0);
      assert.equal(pair.geometry.drawRange.count,light);
      const joint=id=>pair.skeleton.bones.find(b=>b.name===id);
      const axle=joint('bed'),q=new T.Vector3(),p=new T.Vector3();
      for(let j=0;j<353;j++){
        view.frame(2101+359*j,near,12);
        for(const i of [0,1]){
          for(const s of [-1,1]){
            const hand=joint(i+'hand'+s),elbow=joint(i+'elbow'+s);
            assert.ok(Math.abs(elbow.position.distanceTo(hand.position)-.293)<.0001);
            q.set(i?-.388:.944,i?.775:.55,-s*(i?.194:.262));
            assert.ok(axle.localToWorld(q).distanceTo(hand.getWorldPosition(p))<.00001);
          }
        }
      }
      const wheel=joint('wheel1');
      pref.matches=true;view.frame(49001,near);
      const frozen=wheel.quaternion.clone();
      view.frame(50010,near);assert.ok(frozen.equals(wheel.quaternion));
      pref.matches=false;view.frame(51003,near);assert.ok(!frozen.equals(wheel.quaternion));
      const [bx,bz]=at(axle.position.x,axle.position.z);
      view.frame(51003,{x:bx,z:bz});assert.ok(!pair.visible);
      view.frame(51416,near);assert.ok(pair.visible);
      for(const [mode,hour]of [['storm',12],['clear',6.99],['clear',17.5]]){
        weather.mode=mode;
        view.frame(52101,near,hour);
        assert.ok(!pair.visible&&collider.extra.length===fixed);
        weather.mode='clear';
        view.frame(52510,near,7);assert.ok(pair.visible);
      }
      view.frame(54117,{x:x-115,z:z+187},11);
      assert.ok(!pair.visible&&collider.extra.length===fixed);
      view.dispose();view.dispose();
      assert.equal(view.surface.floor(px,pz),undefined);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(wall.getReleased(),3);assert.equal(people.getReleased(),2);
      console.log('[PASS] Hamhung kitchen, hands, steps and release',tris,bytes,count);
    }finally{
      if(previous===undefined)delete globalThis.__game;else globalThis.__game=previous;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // The shop and salon entrances share one roof but have different open
  // approaches. The cycle is outdoors and the haircut continues in rain.
  {
    const {x,z,y,angle}=jadeRow,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const n=world.north,place=n.places.find(p=>p.name==='라진 청록색 상가 (위치 추정)');
    assert.equal(place?.en,'Turquoise Shops, Rajin (approximate location)');
    const [px,pz,yaw]=n.view(place.name,place.x,place.z);
    const [a,b]=at(12.417,38.25),[tx,tz]=at(-3.12,4.611);
    assert.ok(Math.hypot(a-px,b-pz)<.01&&Math.cos(Math.atan2(tx-px,pz-tz)+yaw)>.999);
    const previous=globalThis.__game,media=globalThis.matchMedia,pref={matches:false},weather={mode:'clear'};
    globalThis.__game={clockH:()=>11,weather};
    globalThis.matchMedia=()=>pref;
    try{
      const row=rajinShops({T,scene,collider,sites:[jadeRow],terrain:n.terrain});
      await row.ready;
      const shops=scene.getObjectByName('KP Rajin jade row'),people=scene.getObjectByName('KP Rajin neighbours');
      assert.ok(shops&&people&&!people.visible);
      const g=shops.geometry,full=g.index.count,green=g.attributes.color.array.slice();
      const solid=measure(shops,true,false,true),moving=measure(people,false,false,true);
      const glow=shops.material.emissiveMap;
      let lights=0;
      glow.addEventListener('dispose',()=>lights++);
      const tris=solid.tris+moving.tris,bytes=solid.bytes+moving.bytes+glow.image.data.byteLength;
      assert.ok(tris<=32000&&bytes<=1620000&&people.geometry.attributes.color.itemSize===4);
      const fixed=collider.extra.length,limbs=people.skeleton.bones;
      const arm=limbs.find(b=>b.name==='blade'),crank=limbs.find(b=>b.name==='shopper/pedals');
      const step=(t,h=11,k='summer',pos=jadeRow)=>{
        row.watch(()=>({k}),h,pos,t);row.frame(t,pos,h);
      };
      const hit=(u,v)=>{
        const [x,z]=at(u,v);
        return !!collider.push({x,z},.368,surfaceAt(x,z)+.496);
      };
      step(0);
      const both=people.geometry.index.count;
      assert.ok(people.visible&&fixed>base&&collider.extra.length===fixed+1);
      assert.equal(people.geometry.drawRange.count,both);
      assert.equal(g.drawRange.count,full);
      const blade=arm.position.clone(),spin=crank.rotation.z;
      step(410);
      assert.ok(Math.abs(crank.rotation.z-spin)>.71&&arm.position.distanceTo(blade)>.01);
      for(const [u,v]of [[0,4.61],[-4.58,-.712],[7.298,-1.41],[10.1,3.33],[-10.49,8.1],[1.82,.041]]){
        assert.ok(hit(u,v));
      }
      const walk=(u,v,a,b)=>{
        const steps=Math.ceil(Math.hypot(a-u,b-v)/.157);
        let last;
        for(let j=0;j<=steps;j++){
          const x=u+(a-u)*j/steps,z=v+(b-v)*j/steps,p=at(x,z);
          const h=surfaceAt(...p);
          assert.ok(Number.isFinite(h)&&!hit(x,z)&&coverAt(...p)!==3);
          if(j)assert.ok(Math.abs(h-last)<.16);
          last=h;
        }
      };
      walk(12.417,38.25,3.65,19.41);walk(-3.49,19.41,3.65,19.41);
      walk(3.65,19.41,3.65,-2.26);walk(-3.49,19.41,-3.49,.71);
      walk(-23.36,1.42,-.377,1.42);walk(2.63,1.516,23.06,1.516);
      walk(-12.41,2.56,-12.41,-1.79);walk(17.162,1.342,17.162,-2.667);
      walk(-28.61,12.1,28.61,12.1);
      weather.mode='rain';step(810,12,'autumn');
      assert.ok(people.visible&&people.geometry.drawRange.start===0);
      const part=people.geometry.drawRange.count;
      assert.ok(part>0&&part<both);
      assert.notDeepEqual(g.attributes.color.array,green);
      weather.mode='clear';step(1305,8,'bare');
      assert.equal(people.geometry.drawRange.start,part);
      assert.ok(people.visible&&g.drawRange.count<full&&collider.extra.length===fixed);
      step(1587,20);
      assert.ok(!people.visible&&shops.material.emissiveIntensity>0);
      pref.matches=true;step(2628);
      const still=crank.rotation.z,first=arm.position.clone();
      step(4832);assert.equal(crank.rotation.z,still);assert.deepEqual(first,arm.position);
      assert.equal(shops.material.emissiveIntensity,0);
      assert.deepEqual(g.attributes.color.array,green);
      step(4900,11,'summer',{x:x+140,z});
      assert.ok(!people.visible&&g.drawRange.start>0&&collider.extra.length===fixed);
      step(5310);
      assert.ok(people.visible&&g.drawRange.count===full);
      row.dispose();row.dispose();
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(solid.getReleased(),3);assert.equal(moving.getReleased(),2);assert.equal(lights,1);
      console.log('[PASS] Rajin, open doors, shared actors and cleanup',tris,'triangles',bytes,'bytes');
    }finally{
      if(previous===undefined)delete globalThis.__game;else globalThis.__game=previous;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }

  // The road and both public walks stay open between the piers.
  {
    const {x,y,z,angle}=hoeryongTurn,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    collider.warm(1701,x,z);
    const options={T,scene,collider,terrain:world.north.terrain,sites:[hoeryongTurn]};
    const early=turnScene(options);early.dispose();await early.ready;
    assert.equal(scene.children.length,0);
    const view=turnScene(options);
    await view.ready;
    assert.equal(collider.extra.length,base+18);
    assert.equal(scene.children.length,2);
    const [piers,trees]=scene.children;
    assert.equal(trees.count,12);
    assert.equal(piers.material.map,trees.material.map);
    const {width,height}=piers.material.map.image;
    let bytes=width*height*4*7/3+2*trees.instanceMatrix.array.byteLength,tris=0,out=0;
    const gone=()=>out++;
    for(const o of scene.children){
      const g=o.geometry;
      tris+=g.index.count/3*(o.count||1);
      for(const b of [g.index,...Object.values(g.attributes)])bytes+=2*b.array.byteLength;
      o.material.addEventListener('dispose',gone);g.addEventListener('dispose',gone);
    }
    piers.material.map.addEventListener('dispose',gone);trees.addEventListener('dispose',gone);
    assert.ok(bytes<1850000&&tris>19000&&tris<24600);
    const bump=(u,v)=>{
      const [x,z]=at(u,v);
      return collider.push({x,z},.29,(view.surface.floor(x,z)??surfaceAt(x,z))+.5);
    };
    for(const sign of [-1,1]){
      assert.ok(bump(sign*21.57,18.51));
      for(const u of [7,12,16,19.83]){
        let last;
        for(let i=0;i<=195;i++){
          const v=13.3+i*.358;
          assert.ok(!bump(sign*u,v),'blocked Hoeryong walk '+[sign*u,v]);
          const q=view.surface.floor(...at(sign*u,v));
          if(v>15.1&&v<81&&u>10){
            assert.ok(Math.abs(y-q)<2.6);
            if(last!=null)assert.ok(Math.abs(last-q)<.082);
            last=q;
          }
        }
      }
      for(let i=0;i<6;i++)assert.ok(bump(sign*17.74,27.31+i*9.784));
    }
    assert.equal(view.surface.floor(...at(0,44)),undefined);
    const full=trees.geometry.index.count;
    view.watch(()=>({k:'bare'}));assert.ok(trees.geometry.drawRange.count<full*.59);
    view.watch(()=>({k:'summer'}));assert.equal(trees.geometry.drawRange.count,full);
    view.dispose();view.dispose();assert.equal(out,6);
    assert.equal(view.surface.floor(...at(18,48)),undefined);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Hoeryong walks, two piers and twelve willows',tris,Math.ceil(bytes));
  }
  // Hoeryong. The three groups share one mesh. Verify the first
  // frame after binding as well as the indices hidden outside hours.
  {
    const {x,z,angle}=foodStreet,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const n=world.north,place=n.places.find(p=>p.name==='회령 음식점거리');
    assert.equal(place?.en,'Hoeryong Food Street');
    const [px,pz,yaw]=n.view(place.name,place.x,place.z);
    const [X,Z]=at(-21.85,-10.56),[tx,tz]=at(5,-16.15);
    assert.ok(Math.hypot(X-px,Z-pz)<.01&&Math.cos(Math.atan2(tx-px,pz-tz)+yaw)>.999);
    const old=globalThis.__game,media=globalThis.matchMedia,pref={matches:false},weather={mode:'clear'};
    globalThis.__game={clockH:()=>11,weather};
    globalThis.matchMedia=()=>pref;
    try{
      const row=noodleHouse({T,scene,collider,sites:[foodStreet],terrain:n.terrain});
      await row.ready;
      const still=scene.getObjectByName('KP Hoeryong food street'),team=scene.getObjectByName('KP Hoeryong shift');
      assert.ok(still&&team&&!team.visible);
      const bed=measure(still,true,false,true),move=measure(team,false,false,true);
      const lights=still.material.emissiveMap;
      const tris=bed.tris+move.tris,bytes=bed.bytes+move.bytes+lights.image.data.byteLength;
      assert.ok(tris<=34000&&bytes<1860000);
      let freed=0;
      lights.addEventListener('dispose',()=>freed++);
      const g=still.geometry,r=team.geometry.drawRange;
      const bars=collider.extra.length,foot=row.surface.floor;
      function blocked(u,v){
        const [x,z]=at(u,v);
        return !!collider.push({x,z},.373,(foot(x,z)??surfaceAt(x,z))+.474);
      }
      const update=(ms,k='summer',hour=11,pos=foodStreet)=>{
        row.watch(()=>({k}),hour,pos);row.frame(ms,pos,hour);
      };
      const [hx,hz]=at(-4.813,-14.867);
      update(0,'summer',11,{x:hx,z:hz});
      assert.ok(team.visible&&r.start>0&&!blocked(-4.813,-14.867));
      assert.equal(collider.extra.length,bars);
      update(400);
      assert.ok(r.start===0&&r.count===team.geometry.index.count&&blocked(-4.813,-14.867));
      assert.equal(collider.extra.length,bars+2);
      const summer=g.drawRange.count,green=g.attributes.color.array.slice();
      const bones=Object.fromEntries(team.skeleton.bones.map(b=>[b.name,b]));
      const point=(name,x=0,y=0,z=0)=>new T.Vector3(x,y,z).applyMatrix4(bones[name].matrixWorld);
      const guest=point('guest0'),before=point('lever',1);
      assert.ok(Math.hypot(guest.x+5.978,guest.z+15.643)<.001);
      assert.ok(Math.abs(guest.y+foodStreet.y-foot(...at(guest.x,guest.z)))<.001);
      update(2970);
      assert.ok(point('lever',1).distanceTo(before)>.29&&bones.strands.scale.y>.96);
      for(const v of [-10.693,-13.2])for(let i=-684;i<=629;i++)assert.ok(!blocked(i*.2,v));
      for(const u of [-.5,0,.5]){
        let last;
        for(let i=0;i<=122;i++){
          const v=-9.34-.099*i,h=foot(...at(u,v));
          assert.ok(!blocked(u,v)&&Math.abs(h-(last??h))<.16);
          last=h;
        }
      }
      assert.ok(blocked(0,-22.42)&&blocked(17.34,-19));
      pref.matches=true;
      update(3600);
      const held=point('lever',1),bike=point('errand/frame');
      update(4800);
      assert.deepEqual(point('lever',1),held);
      assert.deepEqual(point('errand/frame'),bike);
      weather.mode='rain';update(5100,'spring');
      assert.ok(team.visible&&r.start>0&&r.start+r.count<team.geometry.index.count);
      assert.equal(collider.extra.length,bars);
      assert.notDeepEqual(g.attributes.color.array,green);
      weather.mode='clear';update(5300,'autumn',8);
      assert.ok(team.visible&&r.start>0&&r.start+r.count===team.geometry.index.count);
      update(5800,'bare',22);
      assert.ok(!team.visible&&g.drawRange.count<summer&&still.material.emissiveIntensity>0);
      update(6100,'summer',11,{x:x+186,z});
      assert.ok(!team.visible&&g.drawRange.start>0&&!still.material.emissiveIntensity);
      assert.deepEqual(g.attributes.color.array,green);
      update(6500);
      assert.ok(team.visible&&g.drawRange.start===0);
      row.dispose();row.dispose();
      assert.equal(bed.getReleased(),3);assert.equal(move.getReleased(),2);
      assert.equal(freed,1);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(X,Z),undefined);
      console.log('[PASS] Hoeryong, pavers, noodle stall, visitors and release',tris,'triangles',bytes,'bytes');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Sepho. Step between the fences, approach both folds and the
  // feed aisle, then leave a walking flock and its grass behind.
  {
    const {x,z,angle}=pasture,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const n=world.north,place=n.places.find(p=>p.name==='세포등판 목장 (위치 추정)');
    assert.equal(place?.en,'Sepho Tableland Farm (approximate location)');
    const [px,pz,yaw]=n.view(place.name,place.x,place.z);
    const [X,Z]=at(1.22,-12.5),[tx,tz]=at(0,.717);
    assert.ok(Math.hypot(X-px,Z-pz)<.01&&Math.cos(Math.atan2(tx-px,pz-tz)+yaw)>.999);
    const old=globalThis.__game,media=globalThis.matchMedia,pref={matches:false},weather={mode:'clear'};
    globalThis.__game={clockH:()=>11,weather};
    globalThis.matchMedia=()=>pref;
    try{
      const row=sheepFarm({T,scene,collider,sites:[pasture],terrain:n.terrain});
      await row.ready;
      const still=scene.getObjectByName('KP Sepho pasture'),team=scene.getObjectByName('KP Sepho sheep');
      assert.ok(still&&team&&!team.visible);
      const bed=measure(still,true,false,true),move=measure(team,false,false,true);
      const tris=bed.tris+move.tris,bytes=bed.bytes+move.bytes;
      assert.ok(tris<=43000&&bytes<1730000);
      const g=still.geometry,foot=row.surface.floor;
      const bars=collider.extra.length,open=(u,v)=>{
        const [x,z]=at(u,v);
        return !collider.push({x,z},.376,(foot(x,z)??surfaceAt(x,z))+.472);
      };
      const update=(ms,k='summer',hour=11,pos=pasture)=>{
        row.watch(()=>({k}),hour,pos);row.frame(ms,pos,hour);
      };
      const [hx,hz]=at(-4.572,-5.171);
      update(0,'summer',11,{x:hx,z:hz});
      assert.ok(!team.visible&&open(-4.572,-5.171));
      update(399);
      assert.ok(team.visible&&!open(-4.572,-5.171));
      assert.ok(!open(1.984,-5.5)&&!open(7.168,3.75));
      assert.equal(foot(...at(0,4.99)),pasture.y+.052);
      for(const u of [-1.271,0,1.271])for(let i=-142;i<=528;i++)assert.ok(open(u,i*.1));
      for(const v of [4.58,5.23])for(let i=-110;i<=110;i++)assert.ok(open(i*.1,v));
      for(const v of [38.98,65.77])for(let i=-330;i<=456;i++)assert.ok(open(i*.1,v));
      assert.ok(open(1.22,-12.5)&&!open(-26.75,23.901));
      assert.ok(!open(-7.742,29.332)&&!open(11.103,-2.93));
      const poses=Object.fromEntries(team.skeleton.bones.map(b=>[b.name,b]));
      const point=(id,h=0)=>new T.Vector3(0,h,0).applyMatrix4(poses[id].matrixWorld);
      const group=point('10/body'),toe=point('1/hoof2',-.066);
      const tips=point('14/comb');
      const green=g.attributes.color.array.slice(),pos=g.attributes.position.array;
      const blades=pos.slice();
      update(2730);
      assert.ok(group.distanceTo(point('10/body'))>.13);
      assert.ok(toe.distanceTo(point('1/hoof2',-.066))<.14);
      assert.ok(tips.distanceTo(point('14/comb'))>.186);
      assert.ok(point('14/grip1').distanceTo(point('14/shaft',1.166))<.0001);
      assert.notDeepEqual(blades,pos);
      pref.matches=true;
      update(3100);
      const held=point('10/body'),calm=pos.slice();
      update(4740);
      assert.deepEqual(held,point('10/body'));assert.deepEqual(calm,pos);
      pref.matches=false;
      update(4930,'spring');
      assert.notDeepEqual(g.attributes.color.array,green);
      update(5230,'bare');
      assert.ok(!team.visible&&g.drawRange.count<g.index.count&&open(-4.572,-5.171));
      assert.equal(collider.extra.length,bars);
      update(6120,'autumn');
      assert.ok(team.visible&&g.drawRange.count===g.index.count);
      weather.mode='rain';update(6500);
      assert.ok(!team.visible);assert.deepEqual(g.attributes.color.array,green);
      weather.mode='clear';update(7310,'summer',11,{x:x+192,z});
      assert.ok(!team.visible&&g.drawRange.count<g.index.count);
      update(8000,'summer',19);assert.ok(!team.visible);
      update(8490);assert.ok(team.visible);
      row.dispose();row.dispose();
      assert.equal(bed.getReleased(),3);assert.equal(move.getReleased(),2);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(X,Z),undefined);
      console.log('[PASS] Sepho barn, feed aisle, flock, weather and release',tris,'triangles',bytes,'bytes');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Nampho. Walk the path beside the raised pavement. The two pupils
  // have independent support at the turns and leave no resident records.
  {
    const site=namphoLane,{x,z}=site;
    const prior=globalThis.__game,media=globalThis.matchMedia,pref={matches:false};
    const weather={mode:'clear',feelsC:18};
    globalThis.__game={weather};globalThis.matchMedia=()=>pref;
    const before=collider.extra.length;
    const opts={T,scene,sites:[site],terrain:world.north.terrain,collider};
    const lane=namphoPupils(opts);
    try{
      await lane.ready;
      const kerb=scene.getObjectByName('KP Nampho gateposts');
      const team=scene.getObjectByName('KP Nampho schoolmates');
      assert.ok(kerb&&team&&!team.visible);
      const a=measure(kerb,false,false,true),b=measure(team,false,false,true);
      const tris=a.tris+b.tris,bytes=2*(a.bytes+b.bytes);
      assert.ok(tris>6000&&tris<7600&&bytes<530000);
      const posts=collider.extra.slice(before);
      assert.equal(posts.length,8);
      const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
      kerb.updateMatrixWorld(true);
      for(const post of posts){
        const x=(post.x0+post.x1)/2,z=(post.z0+post.z1)/2;
        ray.set(new T.Vector3(x,post.top+2,z),down);
        assert.ok(Math.abs(ray.intersectObject(kerb)[0].point.y-post.top)<.002);
        assert.equal(collider.footingAt({x,z},heightAt(x,z),post.top+.05),post.top);
        assert.equal(collider.roofAt(x,z,Infinity),-Infinity);
      }
      const joint=name=>team.skeleton.bones.find(o=>o.name===name);
      const feet=[0,1].flatMap(i=>[-1,1].map(s=>joint(i+'/shoe'+s)));
      const centre=joint('0/body');
      const p=new T.Vector3();
      let near=0,far=0;
      for(let i=0;i<334;i++){
        lane.frame(i*100,site,9);
        team.updateMatrixWorld(true);
        assert.ok(team.visible);
        for(const foot of feet){
          p.setFromMatrixPosition(foot.matrixWorld).applyMatrix4(team.matrixWorld);
          const h=p.y-surfaceAt(p.x,p.z);
          assert.ok(h>-.018&&h<.155);
          if(p.z<z-4)near++;
          if(p.z>z+4)far++;
        }
      }
      assert.ok(near>100&&far>100);
      pref.matches=true;lane.frame(35100,site,11);
      const held=centre.matrixWorld.clone();
      lane.frame(35700,site,11);
      assert.deepEqual(centre.matrixWorld,held);
      pref.matches=false;
      for(const [ms,hour,mode,feelsC] of [[36,18,'clear',14],[37,9,'rain',17],[38,9,'clear',6]]){
        Object.assign(weather,{mode,feelsC});
        lane.frame(ms*1000,site,hour);
        assert.ok(!team.visible);
      }
      weather.feelsC=19;
      lane.frame(39000,{x:x+84,z},12);
      assert.ok(!team.visible);
      lane.frame(39900,site,15);
      assert.ok(team.visible);
      lane.dispose();lane.dispose();
      assert.equal(a.getReleased(),2);
      assert.equal(b.getReleased(),2);
      const pending=namphoPupils(opts);
      pending.dispose();
      await pending.ready;
      assert.ok(!kerb.parent&&!team.parent&&collider.extra.length===before);
      console.log('[PASS] Nampho gate, paving and school walk',tris,'triangles',bytes,'bytes');
    }finally{
      lane.dispose();globalThis.__game=prior;globalThis.matchMedia=media;
    }
  }

  // Pongsan. Use the same 179 contact rings as the built gallery.
  // The service apron and the pedestrian routes are in the site frame.
  {
    const site=unjongHall,{x,z,y}=site,[u,v]=unjongPitch(site);
    const pack=inflateRawSync(read('north/unjong.bin'));
    const [spec]=JSON.parse(pack.subarray(4,4+pack.readUInt32LE()).toString());
    const hall=landmarkContacts(site,spec),before=collider.extra.length;
    collider.addExtra(hall);
    const a=site.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(h,k)=>({x:x+c*h-s*k,z:z+s*h+c*k,y});
    const market=new T.Group(),outside=at(16.2,26.36);
    const prior=globalThis.__game,media=globalThis.matchMedia;
    const weather={mode:'clear',feelsC:23},pref={matches:false};
    globalThis.__game={weather};globalThis.matchMedia=()=>pref;
    const display=tasting({T,scene:market,site,collider,x:u,z:v});
    try{
      await display.ready;
      const table=market.getObjectByName('KP Unjong folding table');
      const staff=market.getObjectByName('KP Unjong shop attendants');
      const one=measure(table,false),two=measure(staff,false);
      assert.equal(market.children.length,2);
      staff.skeleton.computeBoneTexture();
      const bytes=2*(one.bytes+two.bytes+staff.skeleton.boneTexture.image.data.byteLength);
      assert.ok(bytes<2000000,bytes);
      const count=before+hall.length;
      function visible(active){
        assert.equal(staff.visible,active);assert.equal(table.visible,active);
        assert.equal(collider.extra.length,count+(active?3:0));
      }
      display.frame(1000,at(13.1,26.33),12);
      visible(false);
      display.frame(1100,outside,12);
      visible(true);
      assert.ok(Math.abs(table.position.y-y)<1e-5);
      for(const path of site.walks){
        for(let i=2;i<path.length;i+=2){
          const [h,k,l,m]=path.slice(i-2,i+2),n=Math.ceil(Math.hypot(l-h,m-k)/.14);
          for(let j=0;j<=n;j++)assert.ok(!collider.push(at(h+(l-h)*j/n,k+(m-k)*j/n),.35,y+.5));
        }
      }
      for(const off of [-1.488,0,1.488]){
        assert.ok(collider.push(at(13.973,26.32+off),.35,y+.5));
      }
      const slot=id=>staff.skeleton.bones.find(p=>p.name===id);
      let high=0,low=2;
      for(let i=0;i<=110;i++){
        display.frame(1200+i*100,outside,13);
        const box=slot('case').position;
        high=Math.max(high,box.y);low=Math.min(low,box.y);
        for(const n of [-1,1])for(const j of [0,1]){
          const tag=j+'_'+n,w=slot('wrist'+tag).position,h=slot('palm'+tag).position;
          assert.ok(Math.abs(w.distanceTo(slot('arm'+tag).position)-.31)<1e-5);
          assert.ok(Math.abs(w.distanceTo(h)-.279)<1e-5);
          if(j===0)assert.ok(Math.abs(h.distanceTo(box)-.18544)<.001);
        }
      }
      assert.ok(high-low>.11);
      pref.matches=true;
      display.frame(13000,outside,14);
      const pose=slot('drink').matrixWorld.clone();
      display.frame(18112,outside,14);
      assert.ok(pose.equals(slot('drink').matrixWorld));
      for(const [h,mode,temp,show]of [[12,'rain',20,false],[15,'clear',5,false],
        [7,'clear',23,false],[11,'clear',22,true],[18,'clear',22,false],[15,'clear',22,true]]){
        weather.mode=mode;weather.feelsC=temp;
        display.frame(20100,outside,h);
        visible(show);
      }
      console.log('Pongsan sales table',one.tris+two.tris,'triangles',bytes,'bytes');
    }finally{
      display.dispose();
      collider.removeExtra(hall);
      if(prior===undefined)delete globalThis.__game;else globalThis.__game=prior;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
    assert.equal(collider.extra.length,before);
    assert.equal(market.children.length,0);
  }

  // Kaesong. The open gate faces a cobbled T junction. Check both
  // approaches and the interior paving, changes of time and departure.
  {
    const {x,z,angle}=pukan,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const n=world.north,place=n.places.find(p=>p.name==='개성 북안동 기와골목');
    assert.equal(place?.en,'Buk-an-dong Tiled Alley, Kaesong');
    const [px,pz,yaw]=n.view(place.name,place.x,place.z);
    const [X,Z]=at(.36,8.373),[tx,tz]=at(-.148,-3.016);
    assert.ok(Math.hypot(X-px,Z-pz)<.01&&Math.cos(Math.atan2(tx-px,pz-tz)+yaw)>.999);
    const old=globalThis.__game,media=globalThis.matchMedia,pref={matches:false},weather={mode:'clear'};
    globalThis.__game={clockH:()=>11,weather};
    globalThis.matchMedia=()=>pref;
    try{
      const row=tileLane({T,scene,collider,sites:[pukan],terrain:n.terrain});
      await row.ready;
      const still=scene.getObjectByName('KP Pukan lane'),team=scene.getObjectByName('KP Pukan neighbours');
      assert.ok(still&&team&&!team.visible);
      const bed=measure(still,true,false,true),move=measure(team,false,false,true);
      const light=still.material.emissiveMap;
      const tris=bed.tris+move.tris,bytes=bed.bytes+move.bytes+light.image.data.byteLength;
      assert.ok(tris<=39000&&bytes<1830000);
      assert.match(n.walls(-76,-91),/north-pukan-courts\.js$/);
      const g=still.geometry,foot=row.surface.floor;
      const count=collider.extra.length,open=(u,v)=>{
        const [x,z]=at(u,v);
        return !collider.push({x,z},.376,Math.max(foot(x,z)??-Infinity,surfaceAt(x,z))+.472);
      };
      const step=(ms,k='summer',hour=11,pos=pukan)=>{
        row.watch(()=>({k}),hour,pos);row.frame(ms,pos,hour);
      };
      step(30);
      assert.ok(team.visible&&collider.extra.length===count+1);
      for(let j=0;j<=152;j++){
        const t=j/152;
        assert.ok(open(.36-.89*t,8.373-10.178*t));
        assert.ok(open(-.53+.89*t,-1.805-7.1*t));
      }
      for(let i=-315;i<=290;i++)assert.ok(open(i/10,Math.max(0,-.01336*i)));
      assert.ok(!open(-2.87,-2.27)&&!open(2.89,-2.22));
      assert.ok(open(.36,8.373)&&!open(1.29,-6.49));
      const bones=Object.fromEntries(team.skeleton.bones.map(b=>[b.name,b]));
      const centre=id=>new T.Vector3().applyMatrix4(bones[id].matrixWorld);
      const green=g.attributes.color.array.slice(),was=centre('0/body'),tip=centre('2/can');
      step(245);
      assert.ok(was.distanceTo(centre('0/body'))>.12);
      step(2415);
      assert.ok(tip.distanceTo(centre('2/can'))>.045);
      const boy=centre('0/body'),[bx,bz]=at(boy.x,boy.z),pos={x:bx,z:bz};
      step(2660,'spring',11,pos);
      assert.equal(collider.extra.length,count+3);
      assert.notDeepEqual(g.attributes.color.array,green);
      step(3130,'autumn',11,pos);
      assert.ok(Math.abs(centre('0/body').x-boy.x)<.001);
      step(3640,'bare',11,pos);
      assert.ok(team.visible&&team.geometry.drawRange.start>0&&g.drawRange.count<g.index.count);
      assert.equal(collider.extra.length,count+2);
      pref.matches=true;
      step(4130);
      const stillPose=centre('1/leg1'),stillCan=centre('2/can');
      step(6220);
      assert.deepEqual(centre('1/leg1'),stillPose);assert.deepEqual(centre('2/can'),stillCan);
      pref.matches=false;
      assert.deepEqual(g.attributes.color.array,green);
      weather.mode='rain';step(6430);
      assert.ok(!team.visible&&collider.extra.length===count);
      weather.mode='clear';step(7530,'summer',11,{x:x+172,z});
      assert.ok(!team.visible);
      step(8010,'summer',21);
      assert.ok(!team.visible&&still.material.emissiveIntensity>0);
      step(8720);
      assert.ok(team.visible&&still.material.emissiveIntensity===0);
      let freed=false;
      light.addEventListener('dispose',()=>{freed=true;});
      row.dispose();row.dispose();
      assert.ok(freed);
      assert.equal(bed.getReleased(),3);assert.equal(move.getReleased(),2);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(X,Z),undefined);
      console.log('[PASS] Pukan gate, school walk, watering can, seasons and release',tris,'triangles',bytes,'bytes');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Ragwon. Cross the promenade, enter the middle home, follow the
  // outer arm, then let the cart pass and follow both lifting nets.
  {
    const {x,z}=ragwon,at=(u,v)=>[x+u,z+v];
    const n=world.north,place=n.places.find(p=>p.name==='락원군 어촌문화주택지구');
    assert.equal(place?.en,'Fishing Village Housing District, Ragwon County');
    const [px,pz,yaw]=n.view(place.name,place.x,place.z);
    const [X,Z]=at(24,65),[tx,tz]=at(-13,34);
    assert.ok(Math.hypot(X-px,Z-pz)<.01&&Math.cos(Math.atan2(tx-px,pz-tz)+yaw)>.999);
    const old=globalThis.__game,media=globalThis.matchMedia,pref={matches:false},weather={mode:'clear'};
    let hourNow=11;
    globalThis.__game={clockH:()=>hourNow,weather};
    globalThis.matchMedia=()=>pref;
    try{
      const row=fishingBay({T,scene,collider,sites:[ragwon],terrain:n.terrain});
      await row.ready;
      const still=scene.getObjectByName('KP Ragwon seafront'),team=scene.getObjectByName('KP Ragwon launch');
      assert.ok(still&&team&&!team.visible);
      const bed=measure(still,true,false,true),move=measure(team,false,false,true);
      const light=still.material.emissiveMap;
      const tris=bed.tris+move.tris,bytes=bed.bytes+move.bytes+light.image.data.byteLength;
      assert.ok(tris<=43100&&bytes<1850000);
      const g=still.geometry,foot=row.surface.floor;
      const count=collider.extra.length,open=(u,v)=>{
        const [x,z]=at(u,v);
        return !collider.push({x,z},.376,Math.max(foot(x,z)??-Infinity,surfaceAt(x,z))+.472);
      };
      const step=(ms,k='summer',hour=11,pos=ragwon)=>{
        row.watch(()=>({k}),hour,pos);row.frame(ms,pos,hour);
      };
      step(30);
      assert.ok(team.visible&&collider.extra.length===count);
      const full=team.geometry.drawRange.count;
      assert.equal(full,team.geometry.index.count);
      for(let j=0;j<=207;j++){
        const v=30.18+j*.28;
        assert.ok(open(0,v));
        if(j){
          const level=a=>Math.max(foot(x,z+a)??-Infinity,surfaceAt(x,z+a));
          assert.ok(Math.abs(level(v)-level(v-.28))<.171);
        }
      }
      assert.ok(!open(-3.15,37.34)&&open(0,37.34)&&!open(-2.8,94.16));
      for(let i=0;i<200;i++){
        const t=i/200;
        assert.equal(foot(x+160-t*202,z+313-t*20),2.006);
      }
      const bones=Object.fromEntries(team.skeleton.bones.map(b=>[b.name,b]));
      const centre=id=>new T.Vector3().applyMatrix4(bones[id].matrixWorld);
      const green=g.attributes.color.array.slice(),start=centre('cart/carry');
      for(let j=1;j<=20;j++)step(30+j*92);
      const cart=centre('cart/carry');
      assert.ok(start.distanceTo(cart)>1.31);
      const pos={x:x+cart.x,z:z+94.16+cart.z};
      step(2010,'spring',11,pos);
      assert.equal(collider.extra.length,count+2);
      assert.notDeepEqual(g.attributes.color.array,green);
      step(3110,'autumn',11,pos);
      assert.deepEqual(centre('cart/carry'),cart);
      step(3640,'bare',11,pos);
      assert.ok(team.visible&&g.drawRange.count<g.index.count);
      pref.matches=true;
      step(4130);
      const net=centre('0/cage'),wheel=centre('cart/wheel1');
      step(6220);
      assert.deepEqual(centre('0/cage'),net);assert.deepEqual(centre('cart/wheel1'),wheel);
      pref.matches=false;
      assert.deepEqual(g.attributes.color.array,green);
      weather.mode='rain';step(6430);
      const boat=team.geometry.drawRange.count;
      assert.ok(team.visible&&boat>0&&boat<full&&collider.extra.length===count);
      weather.mode='clear';step(7030,'summer',11,pos);
      assert.ok(team.geometry.drawRange.count<full&&team.geometry.drawRange.count>boat);
      step(7530,'summer',11,{x:x+182,z});
      assert.equal(team.geometry.drawRange.count,boat);
      step(8010,'summer',21);
      assert.ok(team.geometry.drawRange.count===boat&&still.material.emissiveIntensity>0);
      step(8720);
      assert.ok(team.geometry.drawRange.count===full&&still.material.emissiveIntensity===0);
      const samples=[[],[]];
      for(let i=0;i<84;i++){
        step(9000+100*i);
        for(const j of [0,1])samples[j].push(bones[j+'/cage'].position.y);
      }
      for(const s of samples)assert.ok(Math.max(...s)-Math.min(...s)>.55);
      hourNow=23;
      row.frame(17780,ragwon);
      assert.equal(team.geometry.drawRange.count,boat);
      hourNow=11;
      row.frame(18160,ragwon);
      assert.equal(team.geometry.drawRange.count,full);
      let freed=false;
      light.addEventListener('dispose',()=>{freed=true;});
      row.dispose();row.dispose();
      assert.ok(freed);
      assert.equal(bed.getReleased(),3);assert.equal(move.getReleased(),2);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(X,Z),undefined);
      console.log('[PASS] Ragwon quay, house, cart, nets, seasons and release',tris,'triangles',bytes,'bytes');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Ipal-ri. The ruts and steps follow the slope. The ox and cart
  // share one harvest mesh with the worker, separate from the sheds.
  {
    const {x,z,angle}=pujon,theta=angle*Math.PI/180;
    const c=Math.cos(theta),s=Math.sin(theta),at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const n=world.north,place=n.places.find(p=>p.name==='부전고원 배추밭길 (위치 추정)');
    assert.equal(place?.en,'Pujon Highlands Cabbage Fields (approximate location)');
    const [px,pz,yaw]=n.view(place.name,place.x,place.z);
    const [X,Z]=at(-6.32,35.1),[tx,tz]=at(-6.42,7.1);
    assert.ok(Math.hypot(X-px,Z-pz)<.08&&Math.cos(Math.atan2(tx-px,pz-tz)+yaw)>.999);
    const old=globalThis.__game,media=globalThis.matchMedia,pref={matches:false},weather={mode:'clear'};
    let hourNow=11;
    globalThis.__game={clockH:()=>hourNow,weather};
    globalThis.matchMedia=()=>pref;
    try{
      const row=highlands({T,scene,collider,sites:[pujon],terrain:n.terrain});
      await row.ready;
      const still=scene.getObjectByName('KP Pujon gardens'),team=scene.getObjectByName('KP Pujon harvest');
      assert.ok(still&&team&&!team.visible);
      const bed=measure(still,true,false,true),move=measure(team,false,false,true);
      const light=still.material.emissiveMap;
      const tris=bed.tris+move.tris,bytes=bed.bytes+move.bytes+light.image.data.byteLength;
      assert.ok(tris<=42200&&bytes<1664000);
      assert.equal(still.material.map.image.width,320);
      const g=still.geometry,foot=row.surface.floor;
      const count=collider.extra.length;
      function clear(u,v){
        const [x,z]=at(u,v),h=Math.max(foot(x,z)??-Infinity,surfaceAt(x,z));
        assert.ok(!collider.push({x,z},.379,h+.453));
        return h;
      }
      const step=(ms,k='summer',hour=11,pos=pujon)=>{
        row.watch(()=>({k}),hour,pos);row.frame(ms,pos,hour);
      };
      step(30);
      assert.ok(team.visible&&collider.extra.length===count+3);
      for(const u of [-7.026,-5.17]){
        let h=clear(u,-28);
        for(let i=1;i<=393;i++){
          const b=clear(u,-28+i*.2);
          assert.ok(Math.abs(b-h)<.206);h=b;
        }
      }
      for(let j=0;j<92;j++)clear(-13.141+j*.12,22.821);
      const bones=Object.fromEntries(team.skeleton.bones.map(b=>[b.name,b]));
      const point=(id,...p)=>new T.Vector3(...p).applyMatrix4(bones[id].matrixWorld);
      const green=g.attributes.color.array.slice(),start=point('harvest');
      const stay=['wheel1','front-1foot','boot1'].map(id=>[id,point(id)]);
      for(let j=1;j<=34;j++){
        step(30+j*98);
        for(const [id,p]of stay)assert.deepEqual(point(id),p);
        for(const d of [-1,1]){
          const grip=point('harvest',-.036,-.035,.158*d);
          assert.ok(grip.distanceTo(point('hand'+d))<.0001);
        }
      }
      assert.ok(start.distanceTo(point('harvest'))>.181);
      const full=g.drawRange.count;
      step(3790,'spring');
      const young=g.drawRange.count;
      assert.ok(!team.visible&&collider.extra.length===count&&young<full);
      step(3900,'bare');
      assert.ok(!team.visible&&g.drawRange.count<young);
      const [a,b]=at(2.592,22.653);
      step(4150,'autumn',9,{x:a,z:b});
      assert.ok(!team.visible&&collider.extra.length===count);
      assert.notDeepEqual(g.attributes.color.array,green);
      pref.matches=true;
      step(4660,'autumn');
      assert.ok(team.visible&&g.drawRange.count===full);
      const leaf=point('harvest'),ear=point('left');
      step(5870);
      assert.deepEqual(point('harvest'),leaf);assert.deepEqual(point('left'),ear);
      assert.deepEqual(g.attributes.color.array,green);
      pref.matches=false;
      weather.mode='rain';step(6300);
      assert.ok(!team.visible&&collider.extra.length===count);
      weather.mode='clear';step(6930,'summer',11,{x:x+180,z});
      assert.ok(!team.visible);
      step(7300,'summer',21);
      assert.ok(!team.visible&&still.material.emissiveIntensity>0);
      step(7720);
      assert.ok(team.visible&&still.material.emissiveIntensity===0);
      hourNow=17.5;
      row.frame(8810,pujon);
      assert.ok(!team.visible);
      hourNow=7;
      row.frame(9320,pujon);
      assert.ok(team.visible);
      let freed=false;
      light.addEventListener('dispose',()=>{freed=true;});
      row.dispose();row.dispose();
      assert.ok(freed);
      assert.equal(bed.getReleased(),3);assert.equal(move.getReleased(),2);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(X,Z),undefined);
      console.log('[PASS] Pujon steps, ruts, seasonal harvest, tether and release',tris,'triangles',bytes,'bytes');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Hyoksin. Keep the middle of the apron open through both rows.
  // Check the hands of the clock even after the morning flags go.
  {
    const {x,z,angle}=hyoksin,theta=angle*Math.PI/180;
    const c=Math.cos(theta),s=Math.sin(theta),at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const n=world.north,place=n.places.find(p=>p.name==='평양 혁신역 출근길');
    assert.equal(place?.en,'Morning at Hyoksin Station, Pyongyang');
    const [px,pz,yaw]=n.view(place.name,place.x,place.z);
    const [X,Z]=at(9.46,36.202),[tx,tz]=at(-.481,22.82);
    assert.ok(Math.hypot(X-px,Z-pz)<.08&&Math.cos(Math.atan2(tx-px,pz-tz)+yaw)>.999);
    const old=globalThis.__game,media=globalThis.matchMedia,pref={matches:false},weather={mode:'clear'};
    let hourNow=7;
    globalThis.__game={clockH:()=>hourNow,weather};
    globalThis.matchMedia=()=>pref;
    try{
      const row=morning({T,scene,collider,sites:[hyoksin],terrain:n.terrain});
      await row.ready;
      const still=scene.getObjectByName('KP Hyoksin entrance'),team=scene.getObjectByName('KP Hyoksin clock');
      assert.ok(still&&team&&team.visible);
      const bed=measure(still,true,false,true),move=measure(team,false,false,true);
      const light=still.material.emissiveMap;
      const tris=bed.tris+move.tris,bytes=bed.bytes+move.bytes+light.image.data.byteLength;
      assert.ok(tris<=35600&&bytes<1580000);
      const g=still.geometry,foot=row.surface.floor;
      const count=collider.extra.length;
      function clear(u,v){
        const [x,z]=at(u,v),h=Math.max(foot(x,z)??-Infinity,surfaceAt(x,z));
        assert.ok(!collider.push({x,z},.379,h+.453),[u,v].join(','));
        return h;
      }
      const step=(ms,k='summer',hour=7.46,pos=hyoksin)=>{
        row.watch(()=>({k}),hour,pos);row.frame(ms,pos,hour);
      };
      assert.equal(team.geometry.attributes.color.itemSize,3);
      assert.equal(team.skeleton.bones.length,255);
      const faces=team.geometry,off=faces.drawRange.count;
      assert.equal(off,150);
      const bones=Object.fromEntries(team.skeleton.bones.map(b=>[b.name,b]));
      const point=(id,...p)=>new T.Vector3(...p).applyMatrix4(bones[id].matrixWorld);
      const toe=()=>point('0/shoe1',.119,-.103,0);
      const blue=faces.attributes.color.array.slice();
      step(30);
      const full=g.drawRange.count;
      assert.equal(faces.drawRange.count,faces.index.count);
      assert.equal(collider.extra.length,count+16);
      assert.notDeepEqual(faces.attributes.color.array,blue);
      for(const u of [-4.39,-.983,0,.983,4.39]){
        let h=clear(u,36);
        const steps=Math.abs(u)>2?78:127;
        for(let i=1;i<=steps;i++){
          const b=clear(u,36-.16*i);
          assert.ok(Math.abs(b-h)<.187);h=b;
        }
      }
      for(let j=0;j<174;j++)clear(-12.111+j*.14,28.377);
      const start=point('0/wand1'),shoe=toe();
      for(let j=1;j<=33;j++){
        step(30+j*93);
        assert.ok(toe().distanceTo(shoe)<.00001);
        const grip=point('0/cuff1',0,-.271,0);
        assert.ok(grip.distanceTo(point('0/wand1'))<.00001);
      }
      assert.ok(start.distanceTo(point('0/wand1'))>.163);
      step(3279,'spring');
      assert.deepEqual(faces.attributes.color.array,blue);
      step(3581,'bare');
      assert.ok(g.drawRange.count<full&&faces.drawRange.count===off);
      assert.equal(collider.extra.length,count);
      const [a,b]=at(-2.647,26.711);
      step(4150,'autumn',8,{x:a,z:b});
      assert.equal(faces.drawRange.count,off);
      pref.matches=true;
      step(4660,'autumn');
      assert.ok(faces.drawRange.count>off&&g.drawRange.count===full);
      const wand=point('2/wand-1');
      step(5870);
      assert.deepEqual(point('2/wand-1'),wand);
      pref.matches=false;
      weather.mode='rain';step(6300);
      assert.ok(faces.drawRange.count===off&&collider.extra.length===count);
      weather.mode='clear';step(6930,'summer',7,{x:x+180,z});
      assert.equal(faces.drawRange.count,off);
      step(7300,'summer',21.25);
      assert.ok(faces.drawRange.count===off&&still.material.emissiveIntensity>0);
      assert.ok(Math.abs(bones.minute.rotation.z+Math.PI/2)<.0001);
      assert.ok(Math.abs(bones.hour.rotation.z+Math.PI*21.25/6)<.0001);
      hourNow=6.75;
      row.frame(8810,hyoksin);
      assert.ok(faces.drawRange.count>off);
      hourNow=8.75;
      row.frame(9320,hyoksin);
      assert.equal(faces.drawRange.count,off);
      step(9833);
      assert.ok(faces.drawRange.count>off&&still.material.emissiveIntensity===0);
      let freed=false;
      light.addEventListener('dispose',()=>{freed=true;});
      row.dispose();row.dispose();
      assert.ok(freed);
      assert.equal(bed.getReleased(),3);assert.equal(move.getReleased(),2);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(a,b),undefined);
      console.log('[PASS] Hyoksin route, dial, sleeves, flags and release',tris,'triangles',bytes,'bytes');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Stop inside the Sokhyon loop. Check door side, bench, pole
  // offsets, the through road, tyre grade and both release paths.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='강계 석현 무궤도전차 종점');
    assert.equal(pin?.en,'Sokhyon trolleybus terminus, Kanggye');
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    const {x,z,angle,y}=sokhyon,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const look=at(5.721,-3.161);
    assert.ok(Math.cos(Math.atan2(look.x-px,pz-look.z)+yaw)>.999);
    const make=(terrain=n.terrain)=>sokhyonStand({T,scene,collider,terrain,sites:[sokhyon]});
    collider.warm(3572,x,z);
    const before=collider.extra.length,track=make();
    assert.equal(collider.extra.length,before);
    await track.ready;
    assert.equal(scene.children.length,2);
    assert.equal(collider.extra.length,before+7);
    const [car,glass]=scene.children;
    const body=measure(car),pane=measure(glass,false);
    assert.ok(body.bytes+pane.bytes<960000);
    assert.ok(body.tris+pane.tris<13400);
    assert.equal(glass.material.depthWrite,false);
    assert.equal(glass.material.forceSinglePass,true);
    const touch=({x,z})=>!!collider.push({x,z},.358,surfaceAt(x,z)+.627);
    assert.ok(!touch({x:px,z:pz}));
    for(const [u,v] of [[-9.631,-3.773],[11.803,-3.773],[7.739,1.816],
      [4.843,2.284],[-2.413,1.422],[-1.352,-4.04],[8.41,-3.934]]){
      assert.ok(touch(at(u,v)));
    }
    for(let i=0;i<=198;i++){
      const u=i/198;
      assert.ok(!touch(at(-26+39.25*u,-11.532)));
      assert.ok(!touch(at(-13+26*u,-6.55)));
      assert.ok(!touch(at(-13+20*u,-1.677)));
      assert.ok(!touch(at(-7.328+17.406*u,-.118)));
      for(const x of [-6.33,10.75])assert.ok(!touch(at(x,-8+11.07*u)));
    }
    // Compare the lowest edge of each tread with the ground rather
    // than using the same hub height at all four wheels.
    const p=car.geometry.attributes.position;
    const low=[];
    for(const u of [.735,6.679])for(const v of [-4.932,-2.936]){
      let min=Infinity;
      for(let i=0;i<p.count;i++){
        if(Math.abs(p.getX(i)-u)>.11||Math.abs(Math.abs(p.getZ(i)-v)-.134)>.001)continue;
        min=Math.min(min,p.getY(i));
      }
      const pt=at(u,v),d=min+y-surfaceAt(pt.x,pt.z);
      assert.ok(d>.011&&d<.068);
      low.push(min);
    }
    assert.ok(Math.max(...low)-Math.min(...low)>.12);
    track.dispose();track.dispose();
    assert.equal(body.getReleased(),3);
    assert.equal(pane.getReleased(),2);
    assert.equal(car.parent,null);
    assert.equal(glass.parent,null);
    assert.ok(!touch(at(4.843,2.284)));
    let resume;
    const late=make(()=>new Promise(done=>{resume=done;}));
    late.dispose();
    resume(await n.terrain(Math.floor(x/1000),Math.floor(z/1000)));
    await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Sokhyon terminus, three open approaches, overhead line, wheels and disposal');
  }
  // Both flights lead to the two open doors on the same deck.
  {
    const {x,z,angle}=jangja,theta=angle*Math.PI/180;
    const c=Math.cos(theta),s=Math.sin(theta),at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const n=world.north,place=n.places.find(p=>p.name==='강계 장자강 선착장 (위치 추정)');
    assert.equal(place?.en,'Jangja River Landing, Kanggye (approximate location)');
    const [px,pz,yaw]=n.view(place.name,place.x,place.z);
    const [X,Z]=at(-26.85,38.32),[tx,tz]=at(5.71,69.12);
    assert.ok(Math.hypot(X-px,Z-pz)<.08&&Math.cos(Math.atan2(tx-px,pz-tz)+yaw)>.999);
    const old=globalThis.__game,media=globalThis.matchMedia,pref={matches:false};
    let hourNow=12;
    globalThis.__game={clockH:()=>hourNow};
    globalThis.matchMedia=()=>pref;
    try{
      const row=landing({T,scene,collider,sites:[jangja],terrain:n.terrain});
      await row.ready;
      const still=scene.getObjectByName('KP Jangja landing'),team=scene.getObjectByName('KP Jangja tea');
      assert.ok(still&&team&&!team.visible);
      const bed=measure(still,true,false,true),move=measure(team,false,false,true);
      const light=still.material.emissiveMap;
      const tris=bed.tris+move.tris,bytes=bed.bytes+move.bytes+light.image.data.byteLength;
      assert.ok(tris<=42800&&bytes<1520000);
      const g=still.geometry,foot=row.surface.floor;
      const count=collider.extra.length;
      function clear(u,v){
        const [x,z]=at(u,v),h=Math.max(foot(x,z)??-Infinity,surfaceAt(x,z));
        assert.ok(!collider.push({x,z},.379,h+.453),[u,v].join(','));
        return h;
      }
      const step=(ms,k='summer',hour=12,pos=jangja)=>{
        row.watch(()=>({k}),hour,pos);row.frame(ms,pos,hour);
      };
      assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
      assert.equal(team.skeleton.bones.length,31);
      const bones=Object.fromEntries(team.skeleton.bones.map(b=>[b.name,b]));
      const point=(id,...p)=>new T.Vector3(...p).applyMatrix4(bones[id].matrixWorld);
      step(3617);
      const full=g.drawRange.count;
      assert.ok(team.visible&&full===g.index.count);
      assert.equal(collider.extra.length,count+1);
      const cup=point('dinner',-.141,.097,-.402);
      assert.ok(cup.distanceTo(point('0/flow',0,-.18,.023))<.001);
      assert.ok(point('0/flow').distanceTo(point('0/urn',0,.107,.232))<.001);
      const lip=point('2/head',0,-.061,.117);
      assert.ok(lip.distanceTo(point('2/china',0,.061,-.05))<.006);
      const wrist=()=>point('0/hand-1');
      const held=wrist();
      pref.matches=true;
      step(4021);
      const stillHand=wrist();
      step(6867);
      assert.ok(held.distanceTo(stillHand)>.05&&stillHand.equals(wrist()));
      pref.matches=false;
      for(const u of [-24.94,39.41]){
        let last=clear(u,28.13);
        for(let v=28.233;v<=64.61;v+=.115){
          const h=clear(u,v);
          assert.ok(h<=last+.001&&last-h<.166);
          last=h;
        }
        assert.ok(Math.abs(last-277.696)<.001);
      }
      for(let u=-25;u<40;u+=.185)clear(u,64.74);
      for(const u of [4.34,23.11])for(let v=64.721;v<72.25;v+=.087)clear(u,v);
      for(const u of [4.34,23.11]){
        assert.ok(Math.abs(clear(u,68.24)-277.696)<.001);
        assert.ok(Math.abs(clear(u,72.31)-277.71)<.001);
      }
      for(let u=-6.55;u<28;u+=.145)clear(u,72.19);
      const [a,b]=at(7.584,74.563),here={x:a,z:b};
      step(7239,'bare',14);
      assert.ok(!team.visible&&g.drawRange.count<full&&!still.material.emissiveIntensity);
      assert.equal(collider.extra.length,count);
      step(7570,'summer',17,here);
      assert.ok(!team.visible);
      step(7890,'summer',19);
      assert.ok(team.visible&&g.drawRange.count===full&&still.material.emissiveIntensity>0);
      hourNow=21.5;
      row.frame(8027,jangja);
      assert.ok(!team.visible);
      step(8310,'summer',12,{x:x-149,z});
      assert.equal(collider.extra.length,count);
      hourNow=11;
      row.frame(8751,jangja);
      assert.ok(team.visible);
      // Match a fully frozen lake. The platform and the tea service
      // are independent of the temporary course and its spectators.
      const name='KP Jangja winter',weather={lakeIce:.96,mode:'clear'};
      globalThis.__game.weather=weather;
      const ice=()=>scene.getObjectByName(name);
      const shore={x:X,z:Z},surface=()=>foot(...at(-51,105));
      function winter(ms,h=15,p=shore){
        row.watch(()=>({k:'bare'}),h,p);
        return row.frame(ms,p,h);
      }
      await winter(9050);
      assert.ok(!ice()&&surface()==null&&!team.visible);
      weather.lakeIce=1;
      await winter(10150);
      const pack=ice(),iceCost=measure(pack,false,false,true);
      const {skeleton,geometry:geo}=pack;
      const side=Math.ceil(Math.sqrt(skeleton.bones.length*4)/4)*4;
      const memory=iceCost.bytes+side*side*16;
      assert.ok(memory<1710000&&iceCost.tris>31000&&iceCost.tris<39000);
      assert.ok(geo.index.array instanceof Uint16Array);
      assert.ok(Math.abs(surface()-276.047)<.0001);
      assert.equal(foot(...at(-51,128)),undefined);
      const fullIce=geo.index.count,track=geo.drawRange.count;
      assert.ok(track>0&&track<fullIce);
      const closed=()=>assert.equal(geo.drawRange.count,track);
      winter(10192,9,ptAt(-29.778,65.982));
      closed();
      winter(10242,9,ptAt(-28.104,66.089));
      closed();
      winter(10295,8.99);
      closed();
      winter(10361,9);
      assert.equal(geo.drawRange.count,fullIce);
      assert.equal(collider.extra.length,count+5);
      function ptAt(u,v){
        const [x,z]=at(u,v);
        return {x,z};
      }
      for(let i=0;i<345;i++)clear(-30+i*.219,65.156);
      for(let i=0;i<144;i++)clear(-24.89,62.121+i*.027);
      const athletes=Array.from({length:6},(_,i)=>[-1,1].map(s=>
        skeleton.bones.find(b=>b.name===i+'/boot'+s)));
      const positions=()=>{skeleton.update();return skeleton.boneMatrices.slice();};
      const tip=new T.Vector3(),heel=new T.Vector3(),ankle=new T.Vector3();
      let hits=0;
      for(let j=0;j<341;j++){
        winter(10401+j*97);
        for(const pair of athletes){
          let down=false;
          for(const shoe of pair){
            const m=shoe.matrixWorld;
            tip.set(0,0,.143).applyMatrix4(m);
            heel.set(0,0,-.133).applyMatrix4(m);
            assert.ok(Math.min(tip.y,heel.y)>=.04699);
            if(Math.max(tip.y,heel.y)<.04701){hits++;down=true;}
            assert.ok(foot(...at(tip.x,tip.z))>276);
            if(shoe===pair[0])ankle.set(0,.132,0).applyMatrix4(m);
            else assert.ok(heel.set(0,.132,0).applyMatrix4(m).distanceTo(ankle)>.18);
          }
          assert.ok(down);
        }
      }
      assert.ok(hits>2090&&hits<2500);
      pref.matches=true;
      winter(45000);
      const posed=positions();
      winter(47600);
      assert.deepEqual(positions(),posed);
      pref.matches=false;
      winter(47800,16.49);
      assert.notDeepEqual(positions(),posed);
      const lead=athletes[0][0].parent.position,rgba=geo.attributes.color.array;
      const hidden=()=>rgba.some((v,i)=>i%4===3&&v<65535);
      winter(47801,16.49,ptAt(lead.x,lead.z));
      assert.ok(hidden());
      winter(47807,16.5);
      closed();
      assert.equal(collider.extra.length,count);
      winter(47820);
      assert.ok(!hidden());
      weather.mode='rain';
      winter(47850);
      assert.ok(!ice()&&surface()==null);
      assert.equal(collider.extra.length,count);
      assert.equal(iceCost.getReleased(),2);
      console.log('[PASS] Jangja skating',hits,'blade contacts',iceCost.tris,'triangles',memory,'bytes');
      let freed=false;
      light.addEventListener('dispose',()=>{freed=true;});
      row.dispose();row.dispose();
      assert.ok(freed);
      assert.equal(bed.getReleased(),3);assert.equal(move.getReleased(),2);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(X,Z),undefined);
      console.log('[PASS] Jangja stairs, tea, hours, seasons and release',tris,'triangles',bytes,'bytes');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // The two stairs of each Yangdok house should meet their own
  // landing, including the three rows next to the raised sidewalk.
  {
    const n=world.north,place=n.places.find(p=>p.name==='양덕 온정리 붉은지붕길 (위치 추정)');
    assert.equal(place?.en,'Red Roof Lane, Onjong-ri, Yangdok (approximate location)');
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X+13880.893,Z+181756.305)<.08);
    assert.ok(Math.cos(Math.atan2(2.563,10.296)+yaw)>.999);
    const {x,z}=onjong;
    const pos={x:X,z:Z},weather={mode:'clear'};
    const old=globalThis.__game,media=globalThis.matchMedia,pref={matches:false};
    globalThis.__game={weather,clockH:()=>12};
    globalThis.matchMedia=()=>pref;
    try{
      const row=yangdokRow({T,scene,collider,sites:[onjong],terrain:n.terrain});
      await row.ready;
      const still=scene.getObjectByName('KP Onjong lane'),team=scene.getObjectByName('KP Onjong welcome');
      assert.ok(still&&team&&!team.visible);
      const bed=measure(still,true,false,true),move=measure(team,false,false,true);
      const light=still.material.emissiveMap;
      const tris=bed.tris+move.tris,bytes=bed.bytes+move.bytes+light.image.data.byteLength;
      assert.ok(tris<=42500&&bytes<1490000);
      const g=still.geometry,foot=row.surface.floor;
      const count=collider.extra.length;
      const step=(ms,k='summer',hour=12,p=pos)=>{
        row.watch(()=>({k}),hour,p);row.frame(ms,p,hour);
      };
      function clear(x,z){
        const h=foot(x,z)??surfaceAt(x,z);
        assert.ok(h>=surfaceAt(x,z)-.016);
        assert.ok(!collider.push({x,z},.379,h+.453),[x,z].join(','));
        return h;
      }
      clear(X,Z);
      assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
      for(const p of onjongPlots)for(const s of [-1,1]){
        const {x:u,z:v,y}=onjongWing(p,s);
        const a=p.angle*Math.PI/180,c=Math.cos(a),r=Math.sin(a);
        const at=q=>clear(p.x+c*u-r*q,p.z+r*u+c*q);
        let last=at(v+1.19);
        assert.ok(Math.abs(last-y)<.005);
        for(let q=v+1.31;q<15.233;q+=.122){
          const h=at(q);
          assert.ok(Math.abs(h-last)<.19);
          last=h;
        }
      }
      assert.equal(team.skeleton.bones.length,39);
      const bones=Object.fromEntries(team.skeleton.bones.map(b=>[b.name,b]));
      const point=(id,...p)=>new T.Vector3(...p).applyMatrix4(bones[id].matrixWorld);
      step(3317);
      const full=g.drawRange.count;
      assert.ok(team.visible&&full===g.index.count);
      assert.equal(collider.extra.length,count+3);
      for(const d of [-1,1])for(const i of [0,1,2]){
        const cuff=point(i+'/cuff'+d,0,-.282,0);
        assert.ok(cuff.distanceTo(point(i+'/hand'+d))<.001);
      }
      const held=point('0/hand-1');
      pref.matches=true;
      step(4256);
      const wrist=point('0/hand-1');
      step(7124);
      assert.ok(held.distanceTo(wrist)>.016&&wrist.equals(point('0/hand-1')));
      pref.matches=false;
      weather.mode='rain';
      step(7298);
      const damp=g.drawRange.count;
      assert.ok(!team.visible&&damp<full&&collider.extra.length===count);
      weather.mode='clear';
      step(7421,'bare');
      assert.ok(!team.visible&&g.drawRange.count<damp);
      step(7537,'summer',9);
      assert.ok(team.visible);
      step(7643,'summer',16);
      assert.ok(!team.visible);
      step(7942,'spring',19);
      assert.ok(!team.visible&&still.material.emissiveIntensity>0);
      step(8107,'summer',13,{x:x-146,z});
      assert.ok(!team.visible&&collider.extra.length===count);
      step(8233,'summer',13);
      assert.ok(team.visible);
      let freed=false;
      light.addEventListener('dispose',()=>{freed=true;});
      row.dispose();row.dispose();
      assert.ok(freed);
      assert.equal(bed.getReleased(),3);assert.equal(move.getReleased(),2);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(X,Z),undefined);
      console.log('[PASS] Yangdok stairs, welcome, seasons and release',tris,'triangles',bytes,'bytes');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Both paths climb through openings in the hedge rows. The
  // winter cut still retains the evergreen bushes and baskets.
  {
    const n=world.north,place=n.places.find(p=>p.name==='강령군 등암리 은정차밭 (위치 추정)');
    assert.equal(place?.en,'Unjong tea fields, Tungam-ri, Kangryong (approximate location)');
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X+143281.95442,Z+17834.5702)<.08);
    assert.ok(Math.cos(Math.atan2(4.87383,1.49291)+yaw)>.999);
    const {x,z}=tungam;
    const pos={x:X,z:Z},weather={mode:'clear'};
    const old=globalThis.__game,media=globalThis.matchMedia,pref={matches:false};
    globalThis.__game={weather,clockH:()=>12};
    globalThis.matchMedia=()=>pref;
    try{
      const row=teaHill({T,scene,collider,sites:[tungam],terrain:n.terrain});
      await row.ready;
      const still=scene.getObjectByName('KP Tungam tea'),team=scene.getObjectByName('KP Tungam pickers');
      assert.ok(still&&team&&!team.visible);
      const bed=measure(still,true,false,true),move=measure(team,false,false,true);
      const tris=bed.tris+move.tris,bytes=bed.bytes+move.bytes;
      assert.ok(tris<=38500&&bytes<1610000);
      const g=still.geometry,foot=row.surface.floor;
      const count=collider.extra.length;
      const step=(ms,k='summer',hour=12,p=pos)=>{
        row.watch(()=>({k}),hour,p);row.frame(ms,p,hour);
      };
      function clear(x,z){
        const h=foot(x,z)??surfaceAt(x,z);
        assert.ok(h>=surfaceAt(x,z)-.016);
        assert.ok(!collider.push({x,z},.379,h+.453),[x,z].join(','));
        return h;
      }
      clear(X,Z);
      assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
      const a=tungam.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
      for(const [along,line,lo,hi,w]of teaPaths){
        for(const offset of [0,w-.276,.276-w]){
          let prev;
          for(let t=lo;t<=hi;t+=.22){
            const l=line(t)+offset,u=along?l:t,v=along?t:l;
            const h=clear(x+u*c-v*s,z+v*c+u*s);
            assert.ok(Math.abs(h-(prev??h))<.214);
            prev=h;
          }
        }
      }
      assert.equal(team.skeleton.bones.length,32);
      const bones=Object.fromEntries(team.skeleton.bones.map(b=>[b.name,b]));
      const point=(id,...p)=>new T.Vector3(...p).applyMatrix4(bones[id].matrixWorld);
      step(2023,'autumn');
      const full=g.drawRange.count;
      assert.ok(team.visible&&full===g.index.count);
      assert.equal(collider.extra.length,count+2);
      for(const d of [-1,1])for(const i of [0,1]){
        const cuff=point(i+'/cuff'+d,0,-.277,0);
        assert.ok(cuff.distanceTo(point(i+'/hand'+d))<.001);
      }
      const basket=bones['0/creel'];
      const drop=point('0/tea').applyMatrix4(basket.matrixWorld.clone().invert());
      assert.ok(Math.hypot(drop.x,drop.z)<.08&&drop.y<.019);
      const held=point('0/hand1');
      pref.matches=true;
      step(4256);
      const wrist=point('0/hand1');
      step(7124);
      assert.ok(held.distanceTo(wrist)>.016&&wrist.equals(point('0/hand1')));
      pref.matches=false;
      weather.mode='rain';
      step(7298);
      const damp=g.drawRange.count;
      assert.ok(!team.visible&&damp<full&&collider.extra.length===count);
      weather.mode='clear';
      step(7421,'bare');
      assert.ok(!team.visible&&g.drawRange.count<damp);
      step(7537,'summer',7.5);
      assert.ok(team.visible);
      step(7643,'summer',16.5);
      assert.ok(!team.visible);
      step(7942,'spring',19);
      assert.ok(!team.visible);
      step(8107,'summer',13,{x:x-146,z});
      assert.ok(!team.visible&&collider.extra.length===count);
      step(8233,'summer',13);
      assert.ok(team.visible);
      row.dispose();row.dispose();
      assert.equal(bed.getReleased(),3);assert.equal(move.getReleased(),2);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(X,Z),undefined);
      console.log('[PASS] Tungam paths, tea picking, seasons and release',tris,'triangles',bytes,'bytes');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Walk both openings in the wall. Fruit, leaves and the two
  // people have different cutoffs, but share one local visit.
  {
    const n=world.north,place=n.places.find(p=>p.name==='개성 고려박물관 옆 인삼밭');
    assert.equal(place?.en,'Ginseng field by the Koryo Museum, Kaesong');
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X+35845.84283,Z+47149.63001)<.08);
    assert.ok(Math.cos(Math.atan2(5.21247,3.74679)+yaw)>.999);
    const {x,z}=insam;
    const pos={x:X,z:Z},weather={mode:'clear'};
    const old=globalThis.__game,media=globalThis.matchMedia,pref={matches:false};
    globalThis.__game={weather,clockH:()=>12};
    globalThis.matchMedia=()=>pref;
    try{
      const row=insamPlot({T,scene,collider,sites:[insam],terrain:n.terrain});
      await row.ready;
      const still=scene.getObjectByName('KP Kaesong ginseng'),team=scene.getObjectByName('KP Insam growers');
      assert.ok(still&&team&&!team.visible);
      const bed=measure(still,true,false,true),move=measure(team,false,false,true);
      const tris=bed.tris+move.tris,bytes=bed.bytes+move.bytes;
      assert.ok(tris<=42600&&bytes<1810000);
      const g=still.geometry,foot=row.surface.floor;
      const count=collider.extra.length;
      const step=(ms,k='summer',hour=12,p=pos)=>{
        row.watch(()=>({k}),hour,p);row.frame(ms,p,hour);
      };
      function clear(x,z){
        const h=foot(x,z)??surfaceAt(x,z);
        assert.ok(h>=surfaceAt(x,z)-.016);
        assert.ok(!collider.push({x,z},.379,h+.453),[x,z].join(','));
        return h;
      }
      assert.ok(foot(X,Z)!=null);
      clear(X,Z);
      assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
      const a=insam.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
      for(const [along,lo,hi,w,line]of insamWays){
        for(const offset of [0,w-.276,.276-w]){
          let prev;
          for(let t=lo;t<=hi;t+=.22){
            const l=line(t)+offset,u=along?l:t,v=along?t:l;
            const h=clear(x+u*c-v*s,z+v*c+u*s);
            assert.ok(Math.abs(h-(prev??h))<.214);
            prev=h;
          }
        }
      }
      assert.equal(team.skeleton.bones.length,30);
      const bones=Object.fromEntries(team.skeleton.bones.map(b=>[b.name,b]));
      const point=(id,...p)=>new T.Vector3(...p).applyMatrix4(bones[id].matrixWorld);
      step(3236);
      const full=g.drawRange.count;
      assert.ok(team.visible&&full===g.index.count);
      assert.equal(collider.extra.length,count+2);
      for(const d of [-1,1])for(const i of [0,1]){
        const cuff=point(i+'/cuff'+d,0,-.277,0);
        assert.ok(cuff.distanceTo(point(i+'/hand'+d))<.001);
      }
      const heldRoot=point('0/root1',.051,-.184,.023);
      assert.ok(heldRoot.distanceTo(point('1/hand-1'))<.036);
      const held=point('0/hand1');
      const colours=g.attributes.color.array,green=colours.slice();
      step(3519,'autumn');
      const leaf=g.drawRange.count;
      assert.ok(leaf<full&&colours.some((v,i)=>green[i]!==v));
      step(3737,'spring');
      assert.ok(leaf===g.drawRange.count&&colours.every((v,i)=>green[i]===v));
      pref.matches=true;
      step(4256);
      const wrist=point('0/hand1');
      step(7124);
      assert.ok(held.distanceTo(wrist)>.016&&wrist.equals(point('0/hand1')));
      pref.matches=false;
      weather.mode='rain';
      step(7298);
      const damp=g.drawRange.count;
      assert.ok(!team.visible&&damp===full&&collider.extra.length===count);
      weather.mode='clear';
      step(7421,'bare');
      assert.ok(!team.visible&&g.drawRange.count<leaf);
      step(7479,'summer',8.95);
      assert.ok(!team.visible);
      step(7537,'summer',9);
      assert.ok(team.visible);
      step(7643,'summer',16.5);
      assert.ok(!team.visible);
      step(7942,'spring',19);
      assert.ok(!team.visible);
      step(8107,'summer',13,{x:x-146,z});
      assert.ok(!team.visible&&collider.extra.length===count);
      step(8233,'summer',13);
      assert.ok(team.visible);
      row.dispose();row.dispose();
      assert.equal(bed.getReleased(),3);assert.equal(move.getReleased(),2);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(X,Z),undefined);
      console.log('[PASS] Kaesong ginseng, field paths, roots, berries, leaf colours and release',tris,'triangles',bytes,'bytes');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Check all thirteen entrances against real streets and elevations.
  {
    const n=world.north,place=n.places.find(p=>p.name==='단천시 금골1동 비탈길 (위치 추정)');
    assert.equal(place?.en,'Kumgol 1-dong hillside, Tanchon (approximate location)');
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X-162196.58447,Z+373096.94356)<.08);
    assert.ok(Math.cos(Math.atan2(13.43872,14.22358)+yaw)>.999);
    const {x,z}=kumgol;
    const pos={x:X,z:Z},weather={mode:'clear'};
    const old=globalThis.__game,media=globalThis.matchMedia,pref={matches:false};
    globalThis.__game={weather,clockH:()=>12};
    globalThis.matchMedia=()=>pref;
    try{
      const row=kumgolSlope({T,scene,collider,sites:[kumgol],terrain:n.terrain});
      await row.ready;
      const still=scene.getObjectByName('KP Kumgol terraces'),team=scene.getObjectByName('KP Kumgol street');
      assert.ok(still&&team&&!team.visible);
      const bed=measure(still,true,false,true),move=measure(team,false,false,true);
      const tris=bed.tris+move.tris,bytes=bed.bytes+move.bytes+Math.ceil(128*64*16/3);
      assert.ok(tris<=49100&&bytes<1880000);
      const g=still.geometry,foot=row.surface.floor;
      const count=collider.extra.length;
      const step=(ms,k='summer',hour=12,p=pos)=>{
        row.watch(()=>({k}),hour,p);row.frame(ms,p,hour);
      };
      function clear(x,z){
        const h=foot(x,z)??surfaceAt(x,z);
        assert.ok(h>=surfaceAt(x,z)-.016);
        assert.ok(!collider.push({x,z},.379,h+.453),[x,z].join(','));
        return h;
      }
      clear(X,Z);
      assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
      const a=kumgol.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
      const pt=(u,v)=>[x+u*c-v*s,z+v*c+u*s];
      const level=(u,v)=>heightAt(...pt(u,v))-kumgol.y;
      assert.equal(kumgolLots.length,13);
      for(const [i,lot]of kumgolLots.entries()){
        const f=kumgolSteps(kumgolRise(lot,i,level),level);
        const {u,z:v,end}=f;
        let prev;
        for(let j=0;j<=111;j++){
          const h=clear(...pt(u,v+(end+1.169)*(1-j/111)));
          assert.ok(Math.abs(h-(prev??h))<.185);
          prev=h;
        }
      }
      const bones=Object.fromEntries(team.skeleton.bones.map(b=>[b.name,b]));
      const point=id=>new T.Vector3().applyMatrix4(bones[id].matrixWorld);
      step(291);
      assert.ok(team.visible);
      const cut=g.drawRange.count;
      const buf=point('1/broom');
      assert.ok(cut<g.index.count&&collider.extra.length===count+1);
      step(1142);
      assert.ok(buf.distanceTo(point('1/broom'))>.46);
      assert.ok(point('0/cup').distanceTo(point('0/hand1'))<.09);
      pref.matches=true;
      step(1511);
      const cup=point('0/cup');
      step(1721);
      assert.ok(cup.equals(point('0/cup')));
      pref.matches=false;
      weather.mode='snow';
      step(1934);
      assert.ok(team.visible&&g.drawRange.count===g.index.count);
      weather.mode='storm';
      step(2113);
      assert.ok(!team.visible&&collider.extra.length===count);
      weather.mode='clear';
      step(2447,'bare',22);
      assert.ok(g.drawRange.count===g.index.count&&still.material.emissiveIntensity>0);
      assert.ok(!team.visible);
      step(2663,'spring',7.95);
      assert.ok(!team.visible&&g.drawRange.count===cut&&!still.material.emissiveIntensity);
      step(2982,'spring',8);
      assert.ok(team.visible);
      step(3678,'autumn',17);
      assert.ok(!team.visible);
      step(3811,'summer',12,{x:x-185,z});
      assert.ok(!team.visible);
      step(4000);
      assert.ok(team.visible);
      let lampsGone=false;
      still.material.emissiveMap.addEventListener('dispose',()=>{lampsGone=true;});
      row.dispose();row.dispose();
      assert.ok(lampsGone);
      assert.equal(bed.getReleased(),3);assert.equal(move.getReleased(),2);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(162204.802,-373106.50422),undefined);
      console.log('[PASS] Kumgol stairs, cloth and broom, snow, lights and release',tris,'triangles',bytes,'bytes');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    }
  }
  // Keep every numbered door reachable through the open gates.
  {
    const n=world.north,place=n.places.find(p=>p.name==='해칠보 민박마을 (위치 추정)');
    assert.equal(place?.en,'Haechilbo homestay village (approximate location)');
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X-241684.33802,Z+384639.02228)<.08);
    assert.ok(Math.cos(Math.atan2(-22.62393,8.02607)+yaw)>.999);
    const {x,z,angle,cabins}=chilbo,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+u*c-v*s,z+v*c+u*s];
    const weather={mode:'clear'},old=globalThis.__game;
    globalThis.__game={weather,clockH:()=>12};
    try{
      const row=chilboVillage({T,scene,collider,sites:[chilbo],terrain:n.terrain});
      await row.ready;
      const still=scene.getObjectByName('KP Chilbo lodging');
      const bed=measure(still,true,false,true),mat=still.material;
      const bytes=bed.bytes+Math.ceil(mat.emissiveMap.image.width*mat.emissiveMap.image.height*16/3);
      assert.ok(bed.tris<=45200&&bytes<1770000);
      const g=still.geometry,foot=row.surface.floor;
      assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
      function clear(x,z){
        const h=foot(x,z)??surfaceAt(x,z);
        assert.ok(h>=surfaceAt(x,z)-.016);
        assert.ok(!collider.push({x,z},.349,h+.47),[x,z].join(','));
        return h;
      }
      clear(X,Z);
      const rooms=[];
      function walk(u,end,v){
        let h=clear(...at(u,v));
        for(let j=v-.073;j>=end;j-=.073){
          const y=clear(...at(u,j));
          assert.ok(Math.abs(h-y)<.177,[u,j,h,y].join(','));
          h=y;
        }
        assert.ok(foot(...at(u,end))!=null);
      }
      for(const lot of cabins){
        const q=chilboHome(lot,(u,v)=>surfaceAt(...at(u,v))-chilbo.y);
        const garden=chilboCourt(q);
        const doors=q.n<7?[-1,1]:[q.sign];
        for(const [i,d]of doors.entries()){
          rooms.push(q.n+i);
          for(const a of [-.43,0,.43])walk(q.x+d*q.w*.748+a,q.z+q.d+.64,garden.z+.68);
        }
      }
      assert.deepEqual(rooms,Array.from({length:20},(_,i)=>i+1));
      for(const u of [-.4,1.36,3.08])walk(u,11.65,23.31);
      const step=(k,hour,mode='clear')=>{
        weather.mode=mode;row.watch(()=>({k}),hour,{x:X,z:Z});
        return g.drawRange.count;
      };
      assert.equal(step('autumn',13),g.index.count);
      assert.equal(mat.emissiveIntensity,0);
      const rain=step('summer',19,'rain'),spring=step('spring',20),bare=step('bare',22);
      assert.ok(bare>0&&bare<spring&&spring<rain&&rain<g.index.count&&mat.emissiveIntensity>.4);
      assert.equal(step('spring',11,'snow'),bare);
      assert.equal(step('summer',9),g.index.count);
      let lamp=0;
      mat.emissiveMap.addEventListener('dispose',()=>lamp++);
      row.dispose();row.dispose();
      assert.equal(lamp,1);
      assert.equal(bed.getReleased(),3);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(...at(1.36,11.65)),undefined);
      console.log('[PASS] Chilbo, 20 doorways, stairs, gardens, drying racks, lights and release',bed.tris,'triangles',bytes,'bytes');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
    }
  }
  // Haechilbo. Play can pause independently of the static court.
  {
    const {x,z,y,angle}=chilbo,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+(courtX+u)*c-(courtZ+v)*s,z+(courtZ+v)*c+(courtX+u)*s];
    const [u,v]=at(-10,5),pos={x:u,z:v},weather={mode:'clear'};
    const before=globalThis.__game,media=globalThis.matchMedia,reduce={matches:false};
    const restore=(k,value)=>{if(value===undefined)delete globalThis[k];else globalThis[k]=value;};
    globalThis.__game={weather,clockH:()=>11};
    globalThis.matchMedia=()=>reduce;
    try{
      const court=chilboPlay({T,scene,collider,sites:[chilbo],terrain:world.north.terrain});
      await court.ready;
      const ground=scene.getObjectByName('KP Chilbo court');
      const team=scene.getObjectByName('KP Chilbo volleyball');
      const pad=measure(ground,true,false,true),rally=measure(team,false,false,true);
      const tris=pad.tris+rally.tris,bytes=pad.bytes+rally.bytes;
      const still=collider.extra.length,foot=court.surface.floor;
      assert.ok(tris<39300&&bytes<1620000&&still>base+20);
      assert.equal(team.visible,false);
      let ms=0;
      function frame(k='summer',light=11,mode='clear',eye=pos){
        weather.mode=mode;
        court.watch(()=>({k}),light,eye);
        court.frame(ms+=233,eye);
        assert.equal(collider.extra.length,still+(team.visible?8:0));
        return team.visible;
      }
      const [px,pz]=at(-6.27,-2.246);
      assert.ok(!frame('summer',11,'clear',{x:px,z:pz}));
      assert.ok(frame('summer',9));
      const ball=team.skeleton.bones.at(-1),spot=()=>ball.position.toArray();
      const first=spot();
      assert.ok(frame());
      assert.notDeepEqual(spot(),first);
      reduce.matches=true;
      assert.ok(frame('spring'));
      const held=spot();
      assert.ok(frame('autumn',16.99));assert.deepEqual(spot(),held);
      reduce.matches=false;assert.ok(frame());assert.notDeepEqual(spot(),held);
      function walk(a,b,m,n){
        let h;
        for(let i=0;i<=128;i++){
          const [x,z]=at(a+(b-a)*i/128,m+(n-m)*i/128);
          const value=foot(x,z)??surfaceAt(x,z);
          if(h!=null)assert.ok(Math.abs(h-value)<.16);
          assert.ok(!collider.push({x,z},.35,value+.45));
          h=value;
        }
      }
      for(const d of [-1,1]){
        walk(d*10.34,d*10.34,8.26,-6.3);
        walk(d*10.34,d*1.2,5.18,5.18);
      }
      walk(-10.34,10.34,-6.3,-6.3);
      walk(-1.2,1.2,6.4,6.4);
      assert.ok(collider.push({x:px,z:pz},.35,y+courtH+.5));
      assert.ok(!frame('summer',11,'clear',{x:x-281,z}));
      assert.ok(!frame('summer',17)&&!frame('summer',8.99));
      assert.ok(!frame('bare')&&!frame('spring',11,'snow'));
      assert.ok(!frame('summer',12,'storm')&&!frame('autumn',13,'rain'));
      assert.ok(!collider.push({x:px,z:pz},.35,y+courtH+.5));
      assert.ok(Math.abs(foot(px,pz)-y-courtH)<1e-6);
      assert.equal(foot(...at(13,0)),undefined);
      assert.ok(frame());
      court.dispose();court.dispose();
      assert.equal(pad.getReleased(),3);assert.equal(rally.getReleased(),2);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(px,pz),undefined);
      console.log('[PASS] Chilbo volleyball, apron, net, match, reduced motion and release',tris,'triangles',bytes,'bytes');
    }finally{restore('__game',before);restore('matchMedia',media);}
  }
  // Taechon. Follow the camera arm and both footpaths. Each
  // stair must reach its landing before the solid wall.
  {
    const n=world.north,place=n.places.find(p=>p.name==='태천읍 중심거리');
    assert.equal(place?.en,'Taechon Avenue');
    assert.match(n.walls(-262,-522),/north-taechon-block\.js$/);
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X+130782.00631,Z+260790.7428)<.075);
    assert.ok(Math.cos(Math.atan2(-11.68179,43.29237)+yaw)>.9999);
    const {x,z,angle}=taechon,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const view=taechonView({T,scene,collider,terrain:n.terrain});
    await view.ready;
    const mesh=scene.getObjectByName('KP Taechon avenue');
    const {tris,bytes,getReleased}=measure(mesh,true,false,true);
    assert.ok(tris<40100&&bytes<1300000);
    const g=mesh.geometry,colour=g.attributes.color;
    assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
    const program={uniforms:{},fragmentShader:'#include <emissivemap_fragment>'};
    mesh.material.onBeforeCompile(program);
    const power=program.uniforms.kpTownLight;
    for(const h of [0,5.99,6,17.99,18,22]){
      view.watch({k:'summer'},h);
      assert.equal(power.value,h>=18||h<6?1:0);
    }
    const summer=colour.array.slice(),all=g.index.count;
    view.watch({k:'bare'},12);
    const winter=g.drawRange.count;
    view.watch({k:'spring'},8);
    const bloom=g.drawRange.count;
    view.watch({k:'autumn'},8);
    assert.ok(winter>0&&winter<bloom&&bloom<all&&g.drawRange.count===all);
    assert.notDeepEqual(colour.array,summer);
    view.watch({k:'summer'},20);
    assert.deepEqual(colour.array,summer);
    const version=colour.version;
    view.watch({k:'summer'},20);
    assert.equal(colour.version,version);
    let count=0;
    function walk(a,b,last,step=.26){
      const f=view.surface.floor(a,b),h=Math.max(surfaceAt(a,b),f??-Infinity);
      assert.ok(Number.isFinite(h)&&!collider.push({x:a,z:b},.421,h+.33));
      if(last!=null)assert.ok(Math.abs(last-h)<step);
      count++;
      return h;
    }
    for(let t=0;t<7.1;t+=.13)walk(X+Math.sin(yaw)*t,Z+Math.cos(yaw)*t);
    for(const v of [-14.59,-14,11.94,12.51,12.95,-6.34,6.51,0]){
      let last;
      for(let i=-727;i<=889;i++)last=walk(...at(i*.1,v),last);
    }
    for(const [sign,open]of [[-14,[-64.5,-36,-10.1,24.3]],[12,[-29,-6.3,14.87,37.41,52.07]]]){
      for(const u of open){
        let last;
        for(let i=0;i<250;i++)last=walk(...at(u,sign*i/249),last);
      }
    }
    for(const [u,v,turn,w,,dy,bays]of taechonRows){
      const angle=turn*Math.PI/180,C=Math.cos(angle),S=Math.sin(angle);
      for(const side of [-1,1])for(const shift of [-.68,-.36,0,.36,.68]){
        const gap=side*(bays-3)*.5*w/bays+shift;
        let last;
        for(let j=0;j<=95;j++){
          const t=3.513-j*.0312;
          const p=at(u+C*gap-S*t,v+S*gap+C*t);
          last=walk(...p,last,.191);
          if(t<1.59)assert.ok(view.surface.floor(...p)>surfaceAt(...p));
        }
        assert.ok(Math.abs(last-taechon.y-dy-.428)<.001);
      }
    }
    view.dispose();view.dispose();
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    assert.equal(getReleased(),3);assert.equal(view.surface.floor(X,Z),undefined);
    console.log('[PASS] Taechon shops, steps, seasonal flowers, lamps and release',tris,'triangles',bytes,'bytes',count,'steps');
  }
  // Kowon. Keep the drink stand and nine doors on the walking side
  // of the avenue. Check the apron at both ends of the long block.
  {
    const n=world.north,place=n.places.find(p=>p.name==='고원읍 고원상점거리 (위치 추정)');
    assert.equal(place?.en,'Kowon shop street (approximate location)');
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X-23650.72622,Z+207929.21172)<.08);
    assert.ok(Math.cos(Math.atan2(-15.55017,9.14294)+yaw)>.999);
    const {x,z,angle}=kowon,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+c*v+s*u];
    const old=globalThis.__game,weather={mode:'clear'};
    globalThis.__game={weather,clockH:()=>12};
    try{
      const row=kowonShops({T,scene,collider,sites:[kowon],terrain:n.terrain});
      await row.ready;
      const shops=scene.getObjectByName('KP Kowon shops');
      const cost=measure(shops,true,false,true),g=shops.geometry,mat=shops.material;
      const light=mat.emissiveMap,foot=row.surface.floor;
      const bytes=cost.bytes+Math.ceil(light.image.width*light.image.height*16/3);
      assert.ok(cost.tris<30000&&bytes<1510000);
      assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
      let count=0;
      function walk(a,b,u,v){
        const steps=Math.ceil(Math.hypot(u-a,v-b)/.116);
        let y;
        for(let j=0;j<=steps;j++){
          const [x,z]=at(a+(u-a)*j/steps,b+(v-b)*j/steps);
          const h=foot(x,z)??surfaceAt(x,z);
          if(y!=null)assert.ok(Math.abs(h-y)<.18);
          assert.ok(h>=surfaceAt(x,z)-.013);
          assert.ok(!collider.push({x,z},.35,h+.47));
          count++;y=h;
        }
        return y;
      }
      let doors=0;
      for(let i=0;i<4;i++){
        const a=kowonLot(i);
        for(const u of kowonDoors(i)){
          const x=a.x+u,v=a.front+(i===1?1.391:.909);
          for(const d of [-1,0,1]){
            const p=x+d*(i===1?1.745:1.326);
            assert.ok(walk(p,-9.376,p,v)>4.25);
          }
          doors++;
        }
      }
      assert.equal(doors,9);
      for(const v of [-9.247,-10.034])walk(-92,v,125,v);
      for(let j=0;j<=96;j++)walk(-92,-11+j*.044,-90,-11+j*.044);
      assert.ok(Math.abs(foot(23636.43656,-207936.73734)-4.791)<.018);
      assert.equal(foot(...at(137,-10)),undefined);
      const [vx,vz]=at(22.517,-13.262);
      assert.ok(collider.push({x:vx,z:vz},.32,4.51));
      const step=(k,hour,mode='clear')=>{
        weather.mode=mode;
        row.watch(()=>({k}),hour,{x:X,z:Z});
        return g.drawRange.count;
      };
      const full=step('summer',12),colors=g.attributes.color.array;
      const leaves=colors.slice(-896);
      assert.ok(full>0&&g.drawRange.start>0);
      assert.equal(step('autumn',16),full);
      assert.notDeepEqual(colors.slice(-896),leaves);
      const empty=step('bare',21);
      assert.ok(empty<full&&g.drawRange.start===0&&mat.emissiveIntensity>.4);
      assert.equal(step('spring',10,'snow'),empty);
      assert.equal(mat.emissiveIntensity,0);
      assert.equal(step('summer',9),full);
      assert.deepEqual(colors.slice(-896),leaves);
      let freed=0;
      light.addEventListener('dispose',()=>freed++);
      row.dispose();row.dispose();
      assert.equal(freed,1);
      assert.equal(cost.getReleased(),3);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(X,Z),undefined);
      console.log('[PASS] Kowon shops, portals, kiosk, autumn trees, lights and release',cost.tris,'triangles',bytes,'bytes',count,'steps');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
    }
  }
  // Kowon. Keep the playground open when the daytime cart closes.
  {
    const {x,z,y,angle}=kowon,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const [a,b]=at(-66.337,-13.468),[m,n]=at(-64.92,-10.12);
    const pos={x:m,z:n},weather={mode:'clear'},reduce={matches:false};
    const before=globalThis.__game,media=globalThis.matchMedia;
    const restore=(k,o)=>{if(o===undefined)delete globalThis[k];else globalThis[k]=o;};
    globalThis.__game={weather,clockH:()=>11};
    globalThis.matchMedia=()=>reduce;
    try{
      const view=kowonCourt({T,scene,collider,sites:[kowon]});
      await view.ready;
      const yard=scene.getObjectByName('KP Kowon courtyard');
      const vendor=scene.getObjectByName('KP Kowon vendor');
      const common=measure(yard,true,false,true),worker=measure(vendor,true,false,true);
      const tris=common.tris+worker.tris,tex=yard.material.map;
      const bytes=common.bytes+worker.bytes-Math.ceil(tex.image.width*tex.image.height*16/3);
      assert.equal(tex,vendor.material.map);
      assert.ok(tris<20800&&bytes<1360000);
      const g=yard.geometry,still=collider.extra.length,foot=view.surface.floor;
      const ladle=vendor.skeleton.bones.find(j=>j.name==='ladle');
      const spot=()=>ladle.position.toArray();
      let ms=0;
      function frame(k='summer',hour=11,mode='clear',eye=pos){
        weather.mode=mode;view.watch(()=>({k}),hour);view.frame(ms+=367,eye);
        assert.equal(collider.extra.length,still+(g.drawRange.start===0?5:0));
        return vendor.visible;
      }
      assert.ok(!frame('summer',10,'clear',{x:a,z:b}));
      assert.ok(!collider.push({x:a,z:b},.35,y+.45));
      assert.ok(frame('summer',9));assert.ok(collider.push({x:a,z:b},.35,y+.45));
      assert.equal(g.drawRange.count,g.index.count);
      const first=spot();assert.ok(frame());assert.notDeepEqual(spot(),first);
      reduce.matches=true;
      assert.ok(frame('spring'));const held=spot();
      assert.ok(frame('autumn',17.92));assert.deepEqual(spot(),held);
      reduce.matches=false;assert.ok(frame());assert.notDeepEqual(spot(),held);
      function walk(a,b,m,n){
        let h;
        for(let i=0;i<=125;i++){
          const [x,z]=at(a+(m-a)*i/125,b+(n-b)*i/125);
          const value=foot(x,z)??y;
          if(h!=null)assert.ok(Math.abs(h-value)<.1);
          assert.ok(!collider.push({x,z},.36,value+.45));
          h=value;
        }
      }
      walk(-.882,-17.56,-.882,-32.943);
      walk(-9.784,-32.943,8.608,-32.943);
      walk(-78,-11.516,-54.054,-11.516);
      walk(-64,-12.331,-64,-17.164);
      assert.ok(!frame('summer',18)&&g.drawRange.start>0);
      const full=g.drawRange.count;
      assert.ok(!frame('bare')&&g.drawRange.count<full);
      assert.ok(!frame('summer',12,'snow')&&g.drawRange.count<full);
      assert.ok(!frame('spring',12,'storm')&&!frame('autumn',14,'rain'));
      assert.ok(!collider.push({x:a,z:b},.35,y+.45));
      const [u,v]=at(2.015,-35.21);
      assert.ok(collider.push({x:u,z:v},.35,y+.45));
      assert.ok(Math.abs(foot(u,v)-y-.016)<.001);
      assert.ok(frame());view.dispose();view.dispose();
      assert.equal(common.getReleased(),3);assert.equal(worker.getReleased(),3);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(u,v),undefined);
      console.log('[PASS] Kowon cart, server, playground, gate and release',tris,'triangles',bytes,'bytes');
    }finally{restore('__game',before);restore('matchMedia',media);}
  }
  // Unhung. Cross the nursery between the open beds, visit the
  // round office and climb the hill without stepping through a shed.
  {
    const n=world.north,place=n.places.find(p=>p.name==='평성 운흥리 평안남도양묘장 (위치 추정)');
    assert.equal(place?.en,'South Phyongan Tree Nursery in Unhung-ri (approximate location)');
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X+99369.25137,Z+198304.89632)<.075);
    assert.ok(Math.cos(Math.atan2(-37.3047,3.6926)+yaw)>.999);
    const {x,z,y,angle}=unhung,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const weather={mode:'clear'},old=globalThis.__game;
    globalThis.__game={weather,clockH:()=>11};
    try{
      const view=unhungView({T,scene,collider,sites:[unhung],terrain:n.terrain});
      await view.ready;
      const mesh=scene.getObjectByName('KP Unhung nursery');
      const g=mesh.geometry,mat=mesh.material,light=mat.emissiveMap;
      const cost=measure(mesh,true,false,true),foot=view.surface.floor;
      const bytes=cost.bytes+Math.ceil(light.image.width*light.image.height*16/3);
      assert.ok(cost.tris<39500&&bytes<1860000);
      assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
      let count=0;
      function visit(a,b,m,n){
        let prev;
        const steps=Math.ceil(Math.hypot(m-a,n-b)/.116);
        for(let i=0;i<=steps;i++){
          const [x,z]=at(a+(m-a)*i/steps,b+(n-b)*i/steps);
          const ground=surfaceAt(x,z),h=foot(x,z)??ground;
          assert.ok(Number.isFinite(h)&&h>=ground-.013);
          if(prev!=null)assert.ok(Math.abs(prev-h)<.167);
          assert.ok(!collider.push({x,z},.36,h+.43));
          prev=h;count++;
        }
      }
      visit(-123,0,318,0);
      visit(0,80,0,-157.44);
      for(const u of [-64,73,126,181,238])visit(u,-11,u,-102.37);
      for(const v of [33.41,35.5,37.32])visit(313.136,v,291.5,v);
      assert.ok(Math.abs(foot(...at(291.331,35.5))-y+4.779)<.009);
      for(const [u,v]of [[63,26.42],[285,21.78],[241.101,24.331],[-24,-15.76]]){
        const [x,z]=at(u,v);
        assert.ok(collider.push({x,z},.36,foot(x,z)+.41));
      }
      function season(k,h,mode='clear'){
        weather.mode=mode;view.watch(()=>({k}),h);return g.drawRange.count;
      }
      const full=season('summer',11),bare=season('bare',21);
      assert.ok(bare<full&&full===g.index.count&&mat.emissiveIntensity>.4);
      assert.equal(season('spring',10,'snow'),bare);
      assert.equal(season('autumn',17),full);assert.equal(mat.emissiveIntensity,0);
      let gone=0;
      light.addEventListener('dispose',()=>gone++);
      view.dispose();view.dispose();
      assert.equal(gone,1);assert.equal(cost.getReleased(),3);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(X,Z),undefined);
      console.log('[PASS] Unhung shade houses, yard, nursery lanes, season and release',cost.tris,'triangles',bytes,'bytes',count,'steps');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
    }
  }
  // Unhung. The worker and hose stay out of the path and leave
  // together. Rain clears the worker but keeps the broad leaves.
  {
    const {x,z,y,angle}=unhung,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const [a,b]=at(264.157,39.092),[m,n]=at(267.184,37.462);
    const h=y-264.157*.0185+.149;
    const pos={x:m,z:n},weather={mode:'clear'},reduce={matches:false};
    const before=globalThis.__game,media=globalThis.matchMedia;
    const restore=(k,o)=>{if(o===undefined)delete globalThis[k];else globalThis[k]=o;};
    globalThis.__game={weather,clockH:()=>11};
    globalThis.matchMedia=()=>reduce;
    try{
      const view=unhungStock({T,scene,collider,sites:[{base:unhung}]});
      await view.ready;
      const yard=scene.getObjectByName('KP Unhung stock');
      const attendant=scene.getObjectByName('KP Unhung attendant');
      const one=measure(yard,true,false,true),two=measure(attendant,false,false,true);
      const tris=one.tris+two.tris,bytes=one.bytes+two.bytes;
      assert.ok(tris<29400&&bytes<1680000);
      const g=yard.geometry,still=collider.extra.length,foot=view.surface.floor;
      const bones=attendant.skeleton.bones;
      const wand=bones.find(j=>j.name==='wand'),tip=()=>wand.position.toArray();
      let ms=0;
      function frame(k='summer',hour=11,mode='clear',eye=pos){
        weather.mode=mode;view.watch(()=>({k}),hour);view.frame(ms+=367,eye);
        assert.equal(collider.extra.length,still+Number(attendant.visible));
        return attendant.visible;
      }
      const blocked=()=>collider.push({x:a,z:b},.35,h+.44);
      assert.ok(!frame('summer',10,'clear',{x:a,z:b})&&!blocked());
      assert.ok(frame('summer',8)&&blocked());
      assert.equal(g.drawRange.count,g.index.count);
      const first=tip();assert.ok(frame());assert.notDeepEqual(tip(),first);
      reduce.matches=true;
      assert.ok(frame('spring'));const held=tip();
      assert.ok(frame('autumn',17.92));assert.deepEqual(tip(),held);
      reduce.matches=false;assert.ok(frame());assert.notDeepEqual(tip(),held);
      assert.ok(Math.abs(foot(a,b)-h)<.001);
      for(const u of [255,260.116,262.159,265.171,267.216,271.695,273.842]){
        for(let j=0;j<164;j++){
          const v=13+.307*j,[x,z]=at(u,v);
          const h=foot(x,z)??y-.0185*u+.109;
          assert.ok(!collider.push({x,z},.36,h+.45));
        }
      }
      for(const v of [26.167,35.896,45.395]){
        for(let j=0;j<68;j++){
          const u=249+.433*j,[x,z]=at(u,v);
          if(v!==35.896&&u>257.6)break;
          assert.ok(!collider.push({x,z},.36,y-.0185*u+.54));
        }
      }
      assert.ok(!frame('summer',18)&&!blocked());
      assert.ok(!frame('summer',11,'rain')&&g.drawRange.count===g.index.count);
      assert.ok(!frame('spring',12,'storm'));
      assert.ok(!frame('bare')&&g.drawRange.count<g.index.count);
      assert.ok(!frame('summer',12,'snow')&&g.drawRange.count<g.index.count);
      assert.ok(frame()&&!frame('summer',10,'clear',{x:m+123,z:n}));
      assert.ok(frame());view.dispose();view.dispose();
      assert.equal(one.getReleased(),3);assert.equal(two.getReleased(),2);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(a,b),undefined);
      console.log('[PASS] Unhung stock, water, doors and release',tris,'triangles',bytes,'bytes');
    }finally{restore('__game',before);restore('matchMedia',media);}
  }
  // Myongsasimni. Approach from the existing road, use the hall
  // and both staircases and walk each platform to its ends.
  {
    const n=world.north,place=n.places.find(p=>p.name==='원산 명사십리역');
    assert.equal(place?.en,'Myongsasimni Station, Wonsan');
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X-44641.52166,Z+175999.33438)<.075);
    assert.ok(Math.cos(Math.atan2(-59.90911,-8.66159)+yaw)>.999);
    const {x,z,y,angle}=myongsasimni,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    let hour=11;
    const old=globalThis.__game;
    globalThis.__game={clockH:()=>hour};
    try{
      const view=myongsasimniView({T,scene,collider,sites:[myongsasimni],terrain:n.terrain});
      await view.ready;
      const mesh=scene.getObjectByName('KP Myongsasimni concourse');
      const g=mesh.geometry,mat=mesh.material,light=mat.emissiveMap;
      const cost=measure(mesh,true,false,true),foot=view.surface.floor;
      const bytes=cost.bytes+Math.ceil(light.image.width*light.image.height*16/3);
      assert.ok(cost.tris<44800&&bytes<1870000);
      assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
      let count=0;
      assert.match(n.walls(89,-352),/north-myongsasimni-block\.js$/);
      function visit(a,b,m,n){
        let prev;
        const steps=Math.ceil(Math.hypot(m-a,n-b)/.116);
        for(let i=0;i<=steps;i++){
          const [x,z]=at(a+(m-a)*i/steps,b+(n-b)*i/steps);
          const ground=surfaceAt(x,z),h=foot(x,z)??ground;
          assert.ok(Number.isFinite(h)&&h>=ground-.013);
          if(prev!=null)assert.ok(Math.abs(prev-h)<.167);
          assert.ok(!collider.push({x,z},.36,h+.43));
          prev=h;count++;
        }
      }
      visit(25,81,25,23.5);
      visit(0,80,0,-17.53);
      visit(-13.643,24.381,13.643,24.381);
      visit(-16.11,-11.18,16.11,-11.18);
      for(const u of [-10.8,10.8]){
        visit(u,10.119,u,-9.37);
        assert.ok(Math.abs(foot(...at(u,-6.83))-y-4.193)<.009);
      }
      for(const v of [-16.24,-32.74,-36.13,-55.33,-61.56])visit(-154,v,154,v);
      for(const [u,v]of [[-6.878,22.661],[10.4,26],[33.14,68.101],[51.37,51.581],[46.31,8.563]]){
        const [x,z]=at(u,v);
        assert.ok(collider.push({x,z},.36,y+.48));
      }
      view.watch({k:'bare'},21);
      const cut=g.drawRange.count;
      assert.ok(cut<g.index.count&&mat.emissiveIntensity>.4);
      const {position:p,uv}=g.attributes,start=g.index.getX(cut-30*6);
      function digits(){
        const seen=[];
        for(let i=0;i<4;i++){
          let mask=0;
          for(let j=0;j<7;j++){
            if(uv.getY(start+8+28*i+4*j)>.13)mask|=1<<j;
          }
          seen.push(mask);
        }
        return seen;
      }
      assert.deepEqual(digits(),[6,6,63,63]);
      hour=15.25;view.watch({k:'summer'},12);
      assert.equal(g.drawRange.count,g.index.count);
      assert.deepEqual(digits(),[6,109,6,109]);
      const [a,b]=[p.getX(start+6)*mesh.scale.x,p.getY(start+6)*mesh.scale.y];
      assert.ok(Math.abs(a-47.943)<.008&&Math.abs(b-22.864)<.008);
      const versions=[p.version,uv.version];
      hour+=.01;view.watch({k:'summer'},12);
      assert.deepEqual([p.version,uv.version],versions);
      hour=0;view.watch({k:'bare'},20);
      assert.deepEqual(digits(),[63,63,63,63]);
      let gone=0;
      light.addEventListener('dispose',()=>gone++);
      view.dispose();view.dispose();
      assert.equal(gone,1);assert.equal(cost.getReleased(),3);
      assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
      assert.equal(foot(X,Z),undefined);
      console.log('[PASS] Myongsasimni platforms, clock, plaza, winter cut and release',cost.tris,'triangles',bytes,'bytes',count,'steps');
    }finally{
      if(old===undefined)delete globalThis.__game;else globalThis.__game=old;
    }
  }
  // Songgok. Step off the road, pass between the cases and reach
  // the row ends along both cross paths.
  {
    const n=world.north,place=n.places.find(p=>p.name==='과일군 송곡리 과수원');
    assert.equal(place?.en,'Songgok-ri Orchard, Kwail County');
    assert.match(n.walls(-355,-189),/north-songgok-block\.js$/);
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X+177197.10597,Z+94384.09938)<.075);
    assert.ok(Math.cos(Math.atan2(5.7198,5.80315)+yaw)>.999);
    const {x,z,angle}=songgok,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const view=songgokView({T,scene,collider,sites:[songgok],terrain:n.terrain});
    await view.ready;
    const mesh=scene.getObjectByName('KP Songgok orchard');
    const crew=scene.getObjectByName('KP Songgok sorters');
    const g=mesh.geometry,h=g.attributes.uv,still=measure(mesh,true,false,true);
    const moving=measure(crew,false,false,true);
    const tris=still.tris+moving.tris,bytes=still.bytes+moving.bytes;
    assert.ok(tris<43500&&bytes<1470000);
    assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
    const fall=()=>({k:'autumn',a:.15});
    const pos={x:X,z:Z},empty=g.drawRange.count,b=collider.extra.length;
    view.watch(fall);
    const [u,v]=at(-16.6725,-17.222);
    view.frame(1,{x:u,z:v},11);
    assert.ok(!crew.visible&&b===collider.extra.length);
    view.frame(45,pos,7.5);
    assert.ok(crew.visible&&collider.extra.length===b+2);
    assert.ok(empty<g.drawRange.count&&g.drawRange.count===g.index.count);
    const fruit=crew.skeleton.bones.find(q=>q.name==='0/fruit');
    const start=fruit.position.clone();
    view.frame(931,pos,12);
    assert.ok(start.distanceTo(fruit.position)>.128);
    let count=0;
    function visit(a,b,m,n){
      const steps=Math.ceil(Math.hypot(m-a,n-b)/.134);
      for(let i=0;i<=steps;i++){
        const [x,z]=at(a+(m-a)*i/steps,b+(n-b)*i/steps);
        assert.ok(!collider.push({x,z},.396,surfaceAt(x,z)+.47));
        count++;
      }
    }
    visit(-20.165,-12.151,-14,-12);
    visit(-24.1,-15.297,-7.425,-15.297);
    visit(-22.217,-18.632,-7.82,-18.632);
    visit(-3.614,-9,-3.74,-171);
    visit(-6.263,-13.102,15.429,-13.102);
    visit(6.701,-16.543,28.491,-16.543);
    visit(15.992,-10.198,15.965,-19.613);
    visit(-119,-59.489,79,-59.489);
    visit(-119,-115.859,40,-115.859);
    view.frame(950,pos,17.5);
    assert.ok(!crew.visible&&collider.extra.length===b);
    assert.equal(g.drawRange.count,g.index.count);
    const marks=h.array.slice();
    view.watch({k:'autumn',a:.88});view.frame(1400,pos,11);
    assert.ok(!crew.visible&&g.drawRange.count===empty);
    view.watch({k:'bare'});view.watch({k:'spring'});view.watch(fall);
    assert.deepEqual(h.array,marks);
    view.dispose();view.dispose();
    assert.equal(still.getReleased(),3);assert.equal(moving.getReleased(),2);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Songgok orchard lanes, sorting, apple load and disposal',tris,'triangles',bytes,'bytes',count,'steps');
  }

  // Chongjin. Walk the two aisles, the gap beside the seats and
  // the four lowered approaches to the centre of the green.
  {
    const {x,z,angle}=stationYard,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const make=()=>chongjinView({T,scene,collider,sites:[stationYard],terrain:world.north.terrain});
    const first=make();
    first.dispose();
    await first.ready;
    assert.equal(scene.children.length,0);
    const view=make();
    await view.ready;
    const mesh=scene.getObjectByName('KP Chongjin forecourt');
    const {geometry:g,material:{map,emissiveMap}}=mesh;
    const stats=measure(mesh,true,false,true);
    const {width,height}=emissiveMap.image;
    const porter=scene.getObjectByName('KP Chongjin porter');
    const moving=measure(porter,false,false,true);
    const bytes=stats.bytes+Math.ceil(width*height*16/3)
      +moving.bytes+porter.skeleton.bones.length*64;
    assert.ok(stats.tris+moving.tris<52000&&bytes<1900000);
    const [u,w]=at(-2,52),spot={x:u,z:w};
    view.frame(15000,spot,7.49);
    assert.ok(!porter.visible);
    let freed=0,count=0;
    emissiveMap.addEventListener('dispose',()=>freed++);
    const v=map.version;
    view.watch({k:'spring'},13);view.watch({k:'spring'},13);
    assert.equal(map.version,v+1);
    view.watch({k:'bare'},21);
    assert.ok(g.drawRange.count<g.index.count);
    view.watch({k:'summer'},12);
    assert.equal(g.drawRange.count,g.index.count);
    view.frame(15000,spot,7.5);
    assert.ok(porter.visible);
    const wheel=porter.skeleton.bones[0].position;
    const point=wheel.clone(),gear=porter.geometry;
    assert.ok(gear.drawRange.count<gear.index.count);
    view.frame(16000,spot,9);
    assert.ok(wheel.distanceTo(point)>.9);
    view.frame(15000,spot,9);
    assert.ok(wheel.distanceTo(point)<1e-6);
    const [px,pz]=at(point.x,point.z);
    view.frame(15000,{x:px,z:pz},12);
    assert.ok(!porter.visible);
    view.watch({k:'bare'},12);view.frame(15000,spot,12);
    assert.ok(porter.visible);
    assert.equal(gear.drawRange.count,gear.index.count);
    view.frame(15000,spot,18);
    assert.ok(!porter.visible);
    function walk(u,v,a,b){
      const n=Math.ceil(Math.hypot(u-a,v-b)/.124);
      let prev;
      for(let i=0;i<=n;i++){
        const [x,z]=at(u+i*(a-u)/n,v+i*(b-v)/n);
        const y=Math.max(surfaceAt(x,z),view.surface.floor(x,z)??-Infinity);
        assert.ok(Math.abs(y-(prev??y))<.162);
        assert.ok(!collider.push({x,z},.397,y+.47));
        prev=y;count++;
      }
    }
    for(const d of [-1.51,0,1.51]){
      walk(-2.17+d,26.72,-2.17+d,78.67);
      walk(-29.49,52.86+d,25.04,52.86+d);
      walk(-28.12,-21+d,28.12,-21+d);
    }
    for(const d of [-.49,0,.49]){
      walk(-123,-41.12+d,-106,-42.14+d);
      walk(-106,-42.14+d,0,-43.97+d);
      walk(0,-43.97+d,128,-45.16+d);
      walk(-32,18.38+d,32,18.38+d);
      walk(26.818+d,21.397,26.818+d,9.759);
      walk(32.861+d,21.397,32.861+d,9.759);
    }
    view.dispose();view.dispose();
    assert.equal(freed,1);assert.equal(stats.getReleased(),3);
    assert.equal(moving.getReleased(),2);
    assert.equal(view.surface.floor(...at(0,-41)),undefined);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Chongjin square and porter',stats.tris+moving.tris,'triangles',bytes,'bytes',count,'steps');
  }
  // Sabong boarding paths and both sets of doors. The cyclist
  // never registers an obstacle or changes the household inventory.
  {
    const n=world.north,place=n.places.find(p=>p.name==='청진 사봉 전차정류장');
    assert.equal(place?.en,'Sabong tram stop, Chongjin');
    assert.match(n.walls(487,-931),/north-sabong-block\.js$/);
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X-243627.11984,Z+465184.55177)<.075);
    assert.ok(Math.cos(yaw+178.524469*Math.PI/180)>.999);
    const {x,z,angle}=sabong,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const view=sabongView({T,scene,collider,sites:[sabong],terrain:n.terrain});
    await view.ready;
    const mesh=scene.getObjectByName('KP Sabong'),bike=scene.getObjectByName('KP Sabong cyclist');
    const still=measure(mesh,true,false,true),moving=measure(bike,false,false,true);
    const tris=still.tris+moving.tris,light=mesh.material.emissiveMap;
    const bytes=still.bytes+moving.bytes+Math.ceil(light.image.width*light.image.height*16/3);
    assert.ok(tris<51000&&bytes<1775000);
    const g=mesh.geometry,h=g.attributes.uv,all=g.index.count,uv=h.array.slice();
    assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
    const pos={x:X,z:Z},b=collider.extra.length;
    view.watch({k:'autumn'},12);view.frame(0,pos,12);
    assert.ok(bike.visible&&g.drawRange.count===all&&h.version>0);
    const rear=bike.skeleton.bones.find(q=>q.name==='rear');
    const a=rear.getWorldPosition(new T.Vector3());
    view.frame(478,pos,12);
    assert.ok(rear.getWorldPosition(new T.Vector3()).distanceTo(a)>1);
    view.watch({k:'bare'},21);view.frame(550,pos,21);
    assert.ok(!bike.visible&&g.drawRange.count<all);
    view.watch({k:'spring'},9);view.watch({k:'summer'},9);
    assert.deepEqual(h.array,uv);
    let count=0;
    function visit(a,b,m,n){
      const steps=Math.ceil(Math.hypot(m-a,n-b)/.137);
      let last;
      for(let i=0;i<=steps;i++){
        const [x,z]=at(a+(m-a)*i/steps,b+(n-b)*i/steps);
        const y=view.surface.floor(x,z);
        assert.ok(Number.isFinite(y)&&(!i||Math.abs(last-y)<.043));
        assert.ok(!collider.push({x,z},.395,y+.431));
        last=y;count++;
      }
    }
    visit(-34,5.63,22,5.63);
    visit(-27,-25.52,12,-25.52);
    visit(-39,12.4,-39,28.1);
    visit(27,9.7,27,27.91);
    visit(-36,28.3,25.8,28.3);
    for(const u of [-5.67,-.45,4.77]){
      visit(u,3.69,u,6.254);
      visit(-u,-22.941,-u,-27);
    }
    for(const d of [-1,0,1]){
      const u=-5.52+19.064*d,v=-5.91+16.513*d;
      visit(u,5.2,u,12.431);
      visit(v,-26.52,v,-36.61);
    }
    // Side benches face different ways. Leave room on each approach.
    visit(-24.4,-28.36,-6.15,-28.36);
    visit(-3.45,-34.84,10.11,-34.84);
    const rowTurn=-1.219518*Math.PI/180;
    for(const j of [-1,0,1]){
      const u=j*19.064;
      const point=(v)=>at(-5.4043+Math.cos(rowTurn)*u-Math.sin(rowTurn)*v,
        19.661+Math.sin(rowTurn)*u+Math.cos(rowTurn)*v);
      assert.ok(Math.abs(view.surface.floor(...point(6.26))-sabong.y-.207)<.001);
      assert.ok(Math.abs(view.surface.floor(...point(6.69))-sabong.y-.082)<.001);
    }
    assert.equal(collider.extra.length,b);
    let disposed=0;
    light.addEventListener('dispose',()=>disposed++);
    view.dispose();view.dispose();
    assert.equal(disposed,1);
    assert.equal(still.getReleased(),3);assert.equal(moving.getReleased(),2);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Sabong, two platforms, shops, ride and disposal',tris,'triangles',bytes,'bytes',count,'steps');
  }
  // Munak. Both lanes, including the turn between the two stands.
  {
    const n=world.north,place=n.places.find(p=>p.name==='만포 문악동 농로');
    assert.equal(place?.en,'Munak Farm Lane, Manpo');
    assert.match(n.walls(-118,-809),/north-munak-block\.js$/);
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X+58745.17852,Z+404328.3336)<.075);
    assert.ok(Math.cos(Math.atan2(9.91079,10.07764)+yaw)>.999);
    const {x,z,angle}=munak,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const view=munakView({T,scene,collider,sites:[munak],terrain:n.terrain});
    await view.ready;
    const mesh=scene.getObjectByName('KP Munak lane');
    const crew=scene.getObjectByName('KP Munak pasture');
    const g=mesh.geometry,h=g.attributes.uv,still=measure(mesh,true,false,true);
    const moving=measure(crew,false,false,true);
    const tris=still.tris+moving.tris,bytes=still.bytes+moving.bytes;
    assert.ok(tris<48000&&bytes<1450000);
    assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
    const pos={x:X,z:Z},rg=crew.geometry,original=h.array.slice();
    const season=(k,ms=17)=>{
      view.watch(()=>({k}));
      view.frame(ms,pos,12);
      return g.drawRange.count;
    };
    const summer=season('summer'),stock=rg.drawRange.count;
    assert.ok(crew.visible&&stock<rg.index.count);
    const winter=season('bare');
    assert.ok(!crew.visible&&winter<summer);
    const spring=season('spring');
    assert.ok(crew.visible&&spring>winter&&spring<summer);
    assert.equal(season('autumn'),g.index.count);
    assert.ok(summer<g.index.count&&rg.drawRange.count===rg.index.count);
    const shirt=crew.skeleton.bones.find(b=>b.name==='chest');
    const start=shirt.position.clone();
    view.frame(16000,pos,12);
    assert.ok(start.distanceTo(shirt.position)>9);
    const [u,v]=at(shirt.position.x,shirt.position.z);
    view.frame(16000,{x:u,z:v},12);
    assert.equal(rg.drawRange.count,stock);
    view.frame(16000,pos,21);assert.ok(!crew.visible);
    season('summer',16100);assert.deepEqual(h.array,original);
    let count=0;
    function visit(a,b,m,n){
      const steps=Math.ceil(Math.hypot(m-a,n-b)/.126);
      let last;
      for(let i=0;i<=steps;i++){
        const [x,z]=at(a+(m-a)*i/steps,b+(n-b)*i/steps);
        const y=view.surface.floor(x,z)??surfaceAt(x,z);
        assert.ok(!collider.push({x,z},.358,y+.47));
        assert.ok(!i||Math.abs(last-y)<.225);
        last=y;count++;
      }
    }
    visit(-6.398,3.382,-6.398,42.61);
    visit(11.431,7.475,11.431,44.991);
    visit(-7.231,36.193,11.791,36.193);
    visit(-12.358,7.476,16.78,7.476);
    for(let j=-1;j<3;j++)visit(6.752*j,7.49,6.752*j,3.182);
    // Along the storehouse landing between the two sloping ends.
    const a=101.563*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a);
    const step=(x,z)=>[41.636+x*ca-z*sa,26.751+z*ca+x*sa];
    visit(...step(-16.098,8.73),...step(16.093,8.73));
    for(const d of [-1.5,-.5,.5,1.5]){
      const x=d*29.492/4;
      visit(...step(x,11.82),...step(x,8.184));
    }
    view.dispose();view.dispose();
    assert.equal(still.getReleased(),3);assert.equal(moving.getReleased(),2);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Munak lanes, herd, harvest and release',tris,'triangles',bytes,'bytes',count,'steps');
  }
  // Hwangju. One approach along the front, one between the rows.
  {
    const n=world.north,place=n.places.find(p=>p.name==='황주 양봉장 (위치 추정)');
    assert.equal(place?.en,'Hwangju apiary (estimated location)');
    const {x,z,angle}=hwangju,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const [px,pz,yaw]=n.view(place.name,place.x,place.z),[a,b]=at(3.28,7.22);
    const [tx,tz]=at(0,2.84);
    assert.ok(Math.hypot(px-a,pz-b)<.07&&Math.cos(Math.atan2(tx-px,pz-tz)+yaw)>.999);
    const make=()=>apiaryView({T,scene,collider,sites:[hwangju],terrain:n.terrain});
    const size=collider.extra.length,short=make();
    short.dispose();await short.ready;
    assert.equal(collider.extra.length,size);
    const yard=make();
    await yard.ready;
    const mesh=scene.getObjectByName('KP Hwangju apiary'),patch=mesh.children[0];
    assert.ok(mesh.isSkinnedMesh&&patch.isMesh&&patch.material.transparent);
    const map=mesh.material.map.image,g=mesh.geometry;
    let bytes=Math.ceil(map.width*map.height*4*7/3),tris=0,freed=0;
    mesh.skeleton.computeBoneTexture();
    bytes+=mesh.skeleton.boneTexture.image.data.byteLength*2;
    for(const m of [mesh,patch]){
      const h=m.geometry;
      for(const attr of [h.index,...Object.values(h.attributes)])bytes+=2*attr.array.byteLength;
      tris+=h.index.count/3;
      assert.ok(h.attributes.position.array.every(Number.isFinite));
      for(const owner of [m.material,h])owner.addEventListener('dispose',()=>freed++);
    }
    assert.ok(tris>10000&&tris<12000&&bytes<2e6);
    const arrive={x:px,z:pz},[bx,bz]=at(0,2.94);
    function blocked(u,v){
      const [x,z]=at(u,v);
      return !!collider.push({x,z},.32,surfaceAt(x,z)+.356);
    }
    for(const k of ['summer','bare','spring','autumn']){
      yard.watch(()=>({k}));
      yard.frame(1001,{x:bx,z:bz},10);
      assert.ok(!blocked(0,2.94));
      yard.frame(2212,arrive,10);
      const live=k!=='bare';
      assert.equal(g.drawRange.count===g.index.count,live);
      assert.equal(collider.extra.length-size,live?36:35);
      assert.equal(blocked(0,2.94),live);
      assert.ok(blocked(.73,2.79)&&blocked(-.73,2.79));
      for(let i=-50;i<=50;i++){
        assert.ok(!blocked(i*.21,5.6)&&!blocked(i*.21,.39));
        assert.ok(!blocked(i*.42,16.42));
      }
      yard.frame(6001,arrive,17);
      assert.equal(collider.extra.length-size,35);
      assert.ok(g.drawRange.count<g.index.count);
    }
    yard.dispose();yard.dispose();
    assert.equal(freed,4);
    assert.equal(mesh.parent,null);
    assert.equal(collider.extra.length,size);
    console.log('[PASS] Hwangju hive rows, approach, working bay and release',tris,bytes);
  }
  // Tongchon. From the quay road to both sides of the shop entrance.
  {
    const n=world.north,place=n.places.find(p=>p.name==='통천 종합상점');
    assert.equal(place?.en,'Tongchon Department Store');
    assert.match(n.walls(161,-308),/north-tongchon-block\.js$/);
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X-80552.41371,Z+153949.08438)<.075);
    assert.ok(Math.cos(Math.atan2(10.35099,0.0452)+yaw)>.999);
    const {x,z,angle}=tongchon,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const view=tongchonView({T,scene,collider,sites:[tongchon],terrain:n.terrain});
    await view.ready;
    const mesh=scene.getObjectByName('KP Tongchon lane');
    const crew=scene.getObjectByName('KP Tongchon shoppers');
    const g=mesh.geometry,h=g.attributes.color,still=measure(mesh,true,false,true);
    const moving=measure(crew,false,false,true);
    const tris=still.tris+moving.tris,bytes=still.bytes+moving.bytes;
    assert.ok(tris<55000&&bytes<1830000);
    assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
    const pos={x:X,z:Z},rg=crew.geometry;
    function show(k,ms=33){
      view.watch(()=>({k}));view.frame(ms,pos,12);
      return g.drawRange.count;
    }
    assert.equal(show('summer'),g.index.count);
    const colors=h.array.slice();
    assert.ok(crew.visible);
    const winter=show('bare');
    assert.ok(!crew.visible&&winter<g.index.count);
    assert.equal(show('spring'),g.index.count);
    assert.notDeepEqual(h.array,colors);
    assert.equal(show('autumn'),g.index.count);
    assert.notDeepEqual(h.array,colors);
    show('summer');
    assert.deepEqual(h.array,colors);
    const find=key=>crew.skeleton.bones.find(b=>b.name===key);
    const coat=find('jacket'),initial=coat.position.clone();
    const foot=find('foot1');
    const right=find('hand1'),bag=find('parcel');
    const hem=find('hem');
    let reach=0;
    for(let k=0;k<=90;k++){
      view.frame(797*k,pos,12);
      assert.ok(right.position.distanceTo(bag.position)<.0001);
      const [x,z]=at(foot.position.x,foot.position.z);
      const above=yOf(foot)-view.surface.floor(x,z);
      assert.ok(above>.083&&above<.203);
      assert.ok(hem.scale.z>.18&&hem.scale.z<.49);
      reach=Math.max(reach,coat.position.distanceTo(initial));
    }
    function yOf(part){return tongchon.y+part.position.y;}
    assert.ok(reach>18);
    const [u,v]=at(coat.position.x,coat.position.z);
    view.frame(797*90,{x:u,z:v},12);
    const rgba=rg.attributes.color;
    assert.equal(rgba.getW(0),0);
    assert.equal(rgba.getW(rgba.count-1),1);
    view.frame(74000,pos,21);assert.ok(!crew.visible);
    let count=0;
    function visit(a,b,m,n){
      const steps=Math.ceil(Math.hypot(m-a,n-b)/.126);
      let last;
      for(let i=0;i<=steps;i++){
        const [x,z]=at(a+(m-a)*i/steps,b+(n-b)*i/steps);
        const y=Math.max(surfaceAt(x,z),view.surface.floor(x,z)??-Infinity);
        assert.ok(!collider.push({x,z},.358,y+.47));
        assert.ok(!i||Math.abs(last-y)<.225);
        last=y;count++;
      }
    }
    const turn=(u,v)=>[(u-v)*Math.SQRT1_2,(u+v)*Math.SQRT1_2];
    for(const d of [-1,1]){
      visit(...turn(2.917*d,16.283),...turn(2.917*d,9.523));
      visit(...turn(2.917*d,9.523),...turn(.261*d,9.523));
      visit(...turn(.261*d,9.523),...turn(.261*d,9.045));
    }
    visit(-10.724,-24,-10.724,1.736);
    visit(-14.27,-25,-14.27,4.687);
    visit(1.375,10.782,14.231,10.782);
    visit(12.314,13.711,65.4,9.991);
    visit(20.034,9.94,65.182,7.277);
    view.dispose();view.dispose();
    assert.equal(still.getReleased(),3);assert.equal(moving.getReleased(),2);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Tongchon corner shop, steps, shopper, poplars and release',tris,'triangles',bytes,'bytes',count,'steps');
  }
  // Raksan. Follow the corrected road bends and step through all six gates.
  {
    const n=world.north,place=n.places.find(p=>p.name==='락산 바닷마을');
    assert.equal(place?.en,'Raksan coastal village');
    assert.match(n.walls(566,-1012),/north-raksan-block\.js$/);
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X-283160.25,Z+505647.7)<.075);
    assert.ok(Math.cos(56.4*Math.PI/180+yaw)>.999);
    const {x,z}=raksan;
    const view=raksanView({T,scene,collider,sites:[raksan],terrain:n.terrain});
    await view.ready;
    const mesh=scene.getObjectByName('KP Raksan lane');
    const sea=scene.getObjectByName('KP Raksan shore');
    const g=mesh.geometry,h=g.attributes.color,lane=measure(mesh,true,false,true);
    const coast=measure(sea,false,false,true);
    const tris=lane.tris+coast.tris,bytes=lane.bytes+coast.bytes;
    assert.ok(tris<57500&&bytes<1870000);
    for(const geo of [g,sea.geometry]){
      assert.ok(geo.index.array instanceof Uint16Array&&geo.attributes.position.count<65535);
    }
    function show(k){
      view.watch(()=>({k}));
      return g.drawRange.count;
    }
    const summer=show('summer'),leaf=h.array.slice();
    const winter=show('bare');
    assert.ok(winter<summer&&summer<g.index.count);
    assert.ok(sea.geometry.drawRange.count<sea.geometry.index.count);
    assert.equal(show('spring'),summer);
    assert.notDeepEqual(h.array,leaf);
    assert.equal(show('autumn'),g.index.count);
    assert.notDeepEqual(h.array,leaf);
    assert.equal(sea.geometry.drawRange.count,sea.geometry.index.count);
    assert.equal(show('summer'),summer);
    assert.deepEqual(h.array,leaf);
    let count=0;
    function visit(a,b,m,n){
      const steps=Math.ceil(Math.hypot(m-a,n-b)/.067);
      let last;
      for(let i=0;i<=steps;i++){
        const X=x+a+(m-a)*i/steps,Z=z+b+(n-b)*i/steps;
        const y=Math.max(surfaceAt(X,Z),view.surface.floor(X,Z)??-Infinity);
        assert.ok(!collider.push({x:X,z:Z},.344,y+.47));
        assert.ok(!i||Math.abs(last-y)<.235);
        last=y;count++;
      }
    }
    for(const road of [
      [[-4.81,14.19],[-14.81,7.69],[-23.19,-3.31],[-28.41,-19.09],[-36.69,-39.19]],
      [[3.59,5.69],[17.41,0],[24.31,-7.41],[28.59,-24.5],[46.19,-53],
        [60.31,-73.59],[77.91,-76.5],[104,-83.69]]
    ]){
      for(let i=1;i<road.length;i++){
        const [a,b]=road[i-1],[m,n]=road[i],len=Math.hypot(m-a,n-b);
        for(const r of [-1.52,0,1.52]){
          const u=(b-n)*r/len,v=(m-a)*r/len;
          visit(a+u,b+v,m+u,n+v);
        }
      }
    }
    assert.equal(raksanGates.length,6);
    for(const [a,b,m,n] of raksanGates){
      const u=(a+m)/2,v=(b+n)/2,w=1.76/Math.hypot(a-m,b-n);
      const p=w*(b-n),q=w*(m-a);
      visit(u+p,v+q,u-p,v-q);
    }
    view.dispose();view.dispose();
    assert.equal(lane.getReleased(),3);assert.equal(coast.getReleased(),2);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Raksan road bends, gates, garden, shore and release',tris,'triangles',bytes,'bytes',count,'steps');
  }
  // Pochon. Both flights rise towards the wall. The street and the
  // opening in the lower courtyard wall stay clear at the winter cut.
  {
    const n=world.north,place=n.places.find(p=>p.name==='보천보 옛거리 (위치 추정)');
    assert.equal(place?.en,'Old street in Pochonbo (estimated location)');
    const {x,z,y,angle}=pochon,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const [px,pz,yaw]=n.view(place.name,place.x,place.z),[a,b]=at(13.27,8.136);
    const [tx,tz]=at(-2,10.72);
    assert.ok(Math.hypot(px-a,pz-b)<.07&&Math.cos(Math.atan2(tx-px,pz-tz)+yaw)>.999);
    const make=()=>pochonView({T,scene,collider,sites:[pochon],terrain:n.terrain});
    const size=collider.extra.length,short=make();
    short.dispose();await short.ready;
    assert.equal(collider.extra.length,size);
    const view=make();
    await view.ready;
    const mesh=scene.getObjectByName('KP Pochon courtyard');
    assert.equal(scene.children.length,1);
    assert.equal(collider.extra.length,size+26);
    const g=mesh.geometry,{tris,bytes,getReleased}=measure(mesh);
    assert.ok(tris>11000&&tris<14500&&bytes*2+4096<1.925e6);
    function stopped(u,v){
      const [x,z]=at(u,v),floor=Math.max(surfaceAt(x,z),view.surface.floor(x,z)??-Infinity);
      return !!collider.push({x,z},.35,floor+.5,floor+.5,floor+.260001);
    }
    for(const k of ['bare','summer']){
      view.watch(()=>({k}));
      assert.equal(g.drawRange.count,g.index.count-(k==='bare'?1890:0));
      for(let i=-100;i<=100;i++){
        assert.ok(!stopped(i*.25,7.89));
        assert.ok(!stopped(i*.25,8.443));
      }
      assert.ok(stopped(-2.35,9.79)&&stopped(-6,9.962));
      for(const [u,v,h] of [[4.326,11.18,.394],[-11.671,13.799,-.148]]){
        assert.ok(Math.abs(view.surface.floor(...at(u,v))-y-h)<.001);
        for(const side of [-.78,0,.78]){
          for(let i=0;i<=130;i++)assert.ok(!stopped(u+side,7.7+(v-7.7)*i/130));
        }
      }
    }
    releaseOwned(view,g);
    assert.equal(collider.extra.length,size);
    assert.equal(getReleased(),3);
    assert.equal(view.surface.floor(...at(4.326,11.18)),undefined);
    console.log('[PASS] Pochon street, courtyard gate, stairs, winter canopy and release',tris,bytes);
  }

  // Songo-ri. Cross both streamed cells, the west gate and the north recess.
  {
    const n=world.north,place=n.places.find(p=>p.name==='신천군 송오리 탈곡마당 (위치 추정)');
    assert.equal(place?.en,'Songo-ri threshing yard, Sinchon (estimated location)');
    for(const tz of [-177,-176])assert.match(n.walls(-257,tz),/north-songo-block\.js$/);
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X+128061.33604,Z+87973.812)<.075);
    assert.ok(Math.cos(Math.atan2(-8.3891,8.4438)+yaw)>.999);
    const {x,z,angle}=songo,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const view=songoView({T,scene,collider,sites:[songo],terrain:n.terrain});
    await view.ready;
    const mesh=scene.getObjectByName('KP Songo yard');
    const crew=scene.getObjectByName('KP Songo harvest');
    const g=mesh.geometry,still=measure(mesh,true,false,true);
    const moving=measure(crew,false,false,true);
    const tris=still.tris+moving.tris,bytes=still.bytes+moving.bytes;
    assert.ok(tris<47000&&bytes<1490000);
    assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
    const pos={x:X,z:Z};
    const season=(k,ms=17)=>{
      view.watch(()=>({k}));view.frame(ms,pos,12);
      return g.drawRange.count;
    };
    const summer=season('summer');
    assert.ok(crew.visible&&summer===g.index.count);
    const winter=season('bare');
    assert.ok(!crew.visible&&winter<summer);
    const spring=season('spring');
    assert.ok(!crew.visible&&spring>winter&&spring<summer);
    assert.equal(season('autumn'),summer);
    const bone=name=>crew.skeleton.bones.find(b=>b.name===name);
    const rice=bone('0/rice1'),sample=bone('0/hand1');
    const height=sample.position.y;
    view.frame(1824,pos,12);
    assert.ok(sample.position.y>height+.39);
    const drop=rice.position.y;
    view.frame(2811,pos,12);
    assert.ok(drop>rice.position.y+.48);
    view.frame(2812,pos,21);assert.ok(!crew.visible);
    const [u,v]=at(-4.852,-4.841);
    view.frame(2900,{x:u,z:v},12);assert.ok(!crew.visible);
    season('summer',2999);assert.ok(crew.visible);
    let count=0;
    function visit(a,b,m,n){
      const steps=Math.ceil(Math.hypot(m-a,n-b)/.126);
      let last;
      for(let i=0;i<=steps;i++){
        const [x,z]=at(a+(m-a)*i/steps,b+(n-b)*i/steps);
        const y=view.surface.floor(x,z)??surfaceAt(x,z);
        assert.ok(!collider.push({x,z},.358,y+.47));
        assert.ok(!i||Math.abs(last-y)<.184);
        last=y;count++;
      }
    }
    visit(-52.645,-3.762,-18.437,-4.093);
    visit(-2.211,4.74,-4.56,-1.936);
    visit(-14.858,-1.329,27.259,-1.148);
    visit(-15.321,-1.712,-15.146,-22.098);
    visit(-14.229,-16.981,12.619,-17.994);
    visit(-28.125,-55.421,31.018,-54.988);
    visit(-28.077,-62.466,-28.079,-51.003);
    visit(30.764,-62.361,30.765,-51.776);
    view.dispose();view.dispose();
    assert.equal(still.getReleased(),3);assert.equal(moving.getReleased(),2);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Songo threshing yard, ramp, rice and release',tris,'triangles',bytes,'bytes',count,'steps');
  }
  // Only two low bases and two parts of the leaning stem are solid.
  // Kuju already owns the stone wall, stairs and arch.
  {
    const gate=world.north.sites.find(p=>p.key==='kuju');
    const {x,y,z,angle}=gate,t=angle*Math.PI/180;
    const at=(u,v)=>({x:x+Math.cos(t)*u-Math.sin(t)*v,z:z+Math.sin(t)*u+Math.cos(t)*v});
    const size=collider.extra.length;
    const view=kujuYard({T,scene,sites:[gate],collider});
    await view.ready;
    const {tris,bytes,getReleased}=measure(scene);
    const [mesh]=scene.children,{geometry:g}=mesh;
    assert.equal(scene.children.length,1);
    assert.equal(mesh.name,'KP Kuju stonework');
    assert.ok(tris>=9900&&tris<11600&&bytes+4096<1.61e6);
    assert.equal(collider.extra.length,size+4);
    assert.equal(g.drawRange.count,g.index.count);
    for(const k of ['bare','summer']){
      view.watch(()=>({k}));
      assert.equal(g.drawRange.count,g.index.count-(k==='bare'?864:0));
      const hit=(a,b)=>!!collider.push(at(a,b),.35,y+.535);
      for(const s of [-1,1]){
        assert.ok(hit(s*6.185,9.712+s*.03));
        for(let i=-84;i<=84;i++){
          assert.ok(!hit(1.28*s,i*.28));
          assert.ok(!hit(i*.09,8.42*s));
        }
      }
      assert.ok(hit(-11.432,14.274));
    }
    releaseOwned(view,g);
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,size);
    console.log('[PASS] Kuju gate, arch, bases, winter canopy and release',tris,bytes);
  }

  // Jongju. Keep the steps, end lines and east passage open.
  {
    const n=world.north,place=n.places.find(p=>p.name==='정주청년체육관');
    assert.equal(place?.en,'Jongju Youth Gymnasium');
    assert.match(n.walls(-313,-471),/north-jongju-block\.js$/);
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X+156166.66416,Z+235500.54381)<.075);
    assert.ok(Math.cos(Math.atan2(33.196,3.982)+yaw)>.999);
    const {x,z,angle}=jongju,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const view=jongjuView({T,scene,collider,sites:[jongju],terrain:n.terrain});
    await view.ready;
    const mesh=scene.getObjectByName('KP Jongju gym courtyard');
    const crew=scene.getObjectByName('KP Jongju badminton');
    const g=mesh.geometry,still=measure(mesh,true,false,true);
    const moving=measure(crew,false,false,true);
    const tris=still.tris+moving.tris,bytes=still.bytes+moving.bytes;
    assert.ok(tris<30000&&bytes<1010000);
    assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
    const pos={x:X,z:Z};
    const season=(k,ms=17)=>{
      view.watch(()=>({k}));view.frame(ms,pos,12);
      return g.drawRange.count;
    };
    const summer=season('summer');
    assert.ok(crew.visible&&summer===g.index.count);
    const winter=season('bare');
    assert.ok(!crew.visible&&winter<summer);
    const spring=season('spring');
    assert.ok(crew.visible&&spring===summer);
    assert.equal(season('autumn'),summer);
    const bone=name=>crew.skeleton.bones.find(b=>b.name===name);
    const bird=bone('shuttle'),point=new T.Vector3();
    for(const [j,t]of [0,1559,2730,3622,5295,6763,7757,9119].entries()){
      view.frame(t,pos,12);
      const racket=bone(j%2+'/racket');
      point.set(0,.462,.015).applyMatrix4(racket.matrixWorld);
      assert.ok(point.distanceTo(bird.position)<.002);
    }
    let crosses=0,previous;
    for(let t=0;t<10182;t+=33){
      view.frame(t,pos,12);
      const {x,y,z}=bird.position;
      assert.ok(Math.abs(x-23.08)<6.7&&Math.abs(z-49.503)<2.59&&y>.61&&y<5.47);
      if((x-23.08)*(previous-23.08)<0){
        assert.ok(y>1.68);
        crosses++;
      }
      previous=x;
    }
    assert.equal(crosses,8);
    view.frame(11025,pos,21);assert.ok(!crew.visible);
    const [u,v]=at(18.55,49.05);
    view.frame(12000,{x:u,z:v},12);assert.ok(!crew.visible);
    season('summer',12608);assert.ok(crew.visible);
    const [a,b]=at(23.08,49.503);
    const height=view.surface.floor(a,b);
    assert.ok(Math.abs(height-jongju.y-.027)<.001&&collider.push({x:a,z:b},.364,height+.46));
    let count=0;
    function visit(a,b,m,n){
      const steps=Math.ceil(Math.hypot(m-a,n-b)/.126);
      let last;
      for(let i=0;i<=steps;i++){
        const [x,z]=at(a+(m-a)*i/steps,b+(n-b)*i/steps);
        const y=view.surface.floor(x,z)??surfaceAt(x,z);
        assert.ok(!collider.push({x,z},.358,y+.47));
        assert.ok(!i||Math.abs(last-y)<.184);
        last=y;count++;
      }
    }
    visit(11.496,66.207,1.042,49.553);
    visit(.405,50.95,.405,39.827);
    visit(-4.542,49.66,-4.542,39.866);
    visit(-31.371,48.797,11.258,48.891);
    visit(13.326,55.111,12.764,41.21);
    visit(23.112,43.42,23.143,11.97);
    visit(20.722,55.761,33.471,55.76);
    visit(32.1,54.562,32.265,43.225);
    view.dispose();view.dispose();
    assert.equal(still.getReleased(),3);assert.equal(moving.getReleased(),2);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Jongju gym steps, eight racket contacts, shuttle clearance and release',tris,'triangles',bytes,'bytes',count,'steps');
  }
  // Changgwang Street. Cross the forecourt and check both doorways.
  {
    const n=world.north,place=n.places.find(p=>p.name==='창광음식점거리');
    assert.equal(place?.en,'Changgwang Restaurant Street');
    assert.match(n.walls(-219,-321),/north-changgwang-block\.js$/);
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X+109459.7071,Z+160248.0639)<.074);
    assert.ok(Math.cos(Math.atan2(-10.351,-6.725)+yaw)>.999);
    const {x,z,angle}=restaurantRow,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const view=restaurantView({T,scene,collider,sites:[restaurantRow],terrain:n.terrain});
    await view.ready;
    const mesh=scene.getObjectByName('KP Changgwang restaurants');
    const crew=scene.getObjectByName('KP Changgwang counter');
    const light=scene.getObjectByName('KP Changgwang tubes');
    const g=mesh.geometry,still=measure(mesh,true,false,true);
    assert.ok(crew.material.map===mesh.material.map&&light.material.map===mesh.material.map);
    assert.ok(light.material.isMeshBasicMaterial);
    let bytes=still.bytes,tris=still.tris,freed=0;
    for(const m of [crew,light]){
      const a=m.geometry;
      assert.ok(!a.attributes.normal&&a.attributes.position.normalized);
      assert.ok(a.index.array instanceof Uint16Array);
      for(const b of [...Object.values(a.attributes),a.index])bytes+=b.array.byteLength;
      tris+=a.index.count/3;
      for(const o of [m.material,a])o.addEventListener('dispose',()=>freed++);
    }
    assert.ok(tris<44000&&bytes<1580000);
    assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
    const pos={x:X,z:Z};
    const state=(k,t,p=pos)=>view.watch(()=>({k}),t,p);
    const hit=(u,v,above=.471)=>{
      const [x,z]=at(u,v);
      return !!collider.push({x,z},.241,view.surface.floor(x,z)+above);
    };
    state('summer',12);
    const cut=crew.geometry.drawRange.count;
    assert.ok(crew.visible&&!light.visible&&g.drawRange.count===g.index.count);
    assert.ok(!hit(-4.179,-.16));
    state('bare',12);
    assert.equal(crew.geometry.drawRange.start,cut);
    assert.ok(hit(-4.179,-.16)&&crew.visible&&g.drawRange.count<g.index.count);
    state('winter',19);
    assert.ok(light.visible&&!crew.visible&&!hit(-4.179,-.16));
    state('autumn',19,{x:x+200,z});
    assert.ok(!light.visible&&!crew.visible);
    state('spring',10);
    assert.ok(crew.visible&&g.drawRange.count===g.index.count);
    assert.ok(hit(-4.179,-1.326)&&hit(3.602,-3.129));
    assert.ok(!hit(3.602,-3.129,1.1));
    assert.ok(hit(-9.7,8.618)&&hit(23.276,9.882));
    let count=0;
    function visit(a,b,m,n){
      const steps=Math.ceil(Math.hypot(m-a,n-b)/.101);
      let last;
      for(let i=0;i<=steps;i++){
        const [x,z]=at(a+(m-a)*i/steps,b+(n-b)*i/steps);
        const y=view.surface.floor(x,z)??surfaceAt(x,z);
        assert.ok(!collider.push({x,z},.397,y+.47));
        assert.ok(!i||Math.abs(last-y)<.184);
        last=y;count++;
      }
    }
    visit(-147,5.95,147,5.95);
    visit(10,6.4,9.483,1.776);
    visit(9.483,1.776,9.486,-4.03);
    visit(-7.984,5.523,-7.986,-4.053);
    visit(.741,5.21,.741,-2.596);
    visit(3.315,5.311,3.301,13.172);
    visit(-14.921,12.996,-14.927,-2.837);
    visit(-102,13.035,-102.5,-5.362);
    view.dispose();view.dispose();
    assert.equal(still.getReleased(),3);assert.equal(freed,4);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Changgwang, restaurant doors, service, evening lights and release',
      tris,'triangles',bytes,'bytes',count,'steps');
  }
  // Phungdok-ri. Turn off the road, climb two different flights and
  // check the gate at the foot of each veranda, including closed ones.
  {
    const n=world.north,name='순천 풍덕리 살림집 (위치 추정)';
    const place=n.places.find(p=>p.name===name);
    assert.equal(place?.en,'Phungdok-ri Homes, Sunchon (approximate location)');
    assert.match(n.walls(-191,-400),/north-phungdok-block\.js$/);
    const [X,Z,yaw]=n.view(name,place.x,place.z);
    assert.ok(Math.hypot(X+95068.7985,Z+199597.0254)<.074);
    assert.ok(Math.cos(Math.atan2(-14.552,4.715)+yaw)>.999);
    const {x,z,angle}=phungdok,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const view=phungdokView({T,scene,collider,sites:[phungdok],terrain:n.terrain});
    await view.ready;
    const mesh=scene.getObjectByName('KP Phungdok courts');
    const row=scene.getObjectByName('KP Phungdok cottages');
    const g=mesh.geometry,{tris,bytes,getReleased}=measure(scene,true,false,true);
    assert.ok(tris<56000&&bytes<1900000);
    assert.ok(row.isInstancedMesh&&row.count===15&&row.material===mesh.material);
    assert.equal(row.geometry.attributes.kpPhungdok.count,15);
    for(const a of [g,row.geometry])assert.ok(a.index.array instanceof Uint16Array&&
      a.attributes.position.count<65535);
    function state(k,h){
      view.watch(()=>({k}),h);
      return g.drawRange.count;
    }
    const green=state('summer',11),empty=state('summer',19);
    const autumn=state('autumn',11),winter=state('bare',11);
    assert.ok(g.index.count===autumn&&autumn>green&&green>empty&&empty>winter);
    assert.equal(state('summer',11),green);
    const hit=(u,v)=>{
      const [x,z]=at(u,v),y=view.surface.floor(x,z)??surfaceAt(x,z);
      return !!collider.push({x,z},.313,y+.483);
    };
    for(const [i,[u,v]]of phungdokLots.entries()){
      assert.equal(hit(u+phungdokGates[i],v+8.49),[1,6,10,12].includes(i));
      assert.ok(hit(u+3.382,v+8.49)&&hit(u,v));
    }
    assert.ok(hit(-8.561,-15.676));
    assert.ok(!hit(-2,-9.65));
    let count=0;
    function walk(a,b,m,n){
      const steps=Math.max(1,Math.ceil(Math.hypot(m-a,n-b)/.094));
      let last;
      for(let i=0;i<=steps;i++){
        const [x,z]=at(a+(m-a)*i/steps,b+(n-b)*i/steps);
        const y=view.surface.floor(x,z)??surfaceAt(x,z);
        assert.ok(!collider.push({x,z},.352,y+.47));
        assert.ok(!i||Math.abs(last-y)<.196);
        last=y;count++;
      }
    }
    for(const offset of [-.178,0,.178]){
      walk(26+offset,-4,26+offset,-101);
      walk(-2,-9.65,-5.88+offset,-13.34);
      walk(-5.88+offset,-13.34,-5.88+offset,-20.55);
      walk(-5.88+offset,-20.55,-12.34+offset,-20.55);
      walk(-12.34+offset,-20.55,-12.34+offset,-22.31);
      walk(-32+offset,-63,-32+offset,-72.89);
      walk(-.5+offset,7,-.5+offset,38);
    }
    view.dispose();view.dispose();
    assert.equal(getReleased(),5);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Phungdok-ri, gates, landings, fields and drying',
      tris,'triangles',bytes,'bytes',count,'steps');
  }

  // Pegaebong. Check the uphill and valley platforms on the ground
  // tiles the player actually sees. No treads belong to the span.
  {
    const n=world.north,name='삼지연 베개봉스키장';
    const place=n.places.find(p=>p.name===name);
    assert.equal(place?.en,'Pegaebong Ski Centre, Samjiyon');
    assert.match(n.walls(234,-941),/north-pegae-block\.js$/);
    const [X,Z,yaw]=n.view(name,place.x,place.z);
    assert.ok(Math.hypot(X-117275.47436,Z+470077.002)<.074);
    assert.ok(Math.cos(Math.atan2(117240.65065-X,Z+470069.75547)+yaw)>.999);
    const {x,z,angle}=pegae,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const view=pegaeView({T,scene,collider,sites:[{base:pegae}],terrain:n.terrain});
    await view.ready;
    const yard=scene.getObjectByName('KP Pegaebong ski centre');
    const line=scene.getObjectByName('KP Pegaebong double chairs');
    const {tris,bytes,getReleased}=measure(yard,true,false,true);
    assert.ok(line.isInstancedMesh&&line.count===46);
    const g=line.geometry,morph=g.morphAttributes.position;
    assert.equal(morph.length,2);
    for(const o of [yard.geometry,g]){
      assert.ok(o.index.array instanceof Uint16Array&&o.attributes.position.count<65535);
    }
    const buffers=[g.index,...Object.values(g.attributes),line.instanceMatrix];
    const total=bytes+buffers.reduce((a,p)=>a+p.array.byteLength,0)+
      line.morphTexture.image.data.byteLength+16*g.attributes.position.count*morph.length;
    const peak=tris+line.count*g.index.count/3;
    assert.ok(peak<114000&&total<1700000);
    const release=new Set([line,g,line.material,line.morphTexture]);
    for(const resource of release)resource.addEventListener('dispose',()=>release.delete(resource));
    const hit=(u,v)=>{
      const [x,z]=at(u,v),y=view.surface.floor(x,z)??surfaceAt(x,z);
      return !!collider.push({x,z},.307,y+.47);
    };
    assert.ok(!hit(28,-22.45)&&!hit(0,-4.5));
    for(const [u,v]of [[-4,0],[-797,0],[5.122,-18.469],[51.69,-5.936],[8.52,-9.31]]){
      assert.ok(hit(u,v));
    }
    assert.equal(view.surface.floor(...at(-400,-3)),undefined);
    let walked=0;
    function walk(a,b,m,n){
      const steps=Math.ceil(Math.hypot(m-a,n-b)/.085);
      let last;
      for(let i=0;i<=steps;i++){
        const u=a+(m-a)*i/steps,v=b+(n-b)*i/steps;
        const [x,z]=at(u,v),y=view.surface.floor(x,z)??surfaceAt(x,z);
        assert.ok(Number.isFinite(y)&&!hit(u,v));
        assert.ok(!i||Math.abs(last-y)<.195);
        last=y;walked++;
      }
    }
    for(const off of [-.17,0,.17]){
      walk(-809,4.465+off,-782,4.465+off);
      walk(-11,-4.47+off,11,-4.47+off);
      walk(-9.033,-23.18+off,44,-23.18+off);
      walk(11.33+off,-23.18,11.33+off,-4.416);
      walk(11,-13.69+off,3.618,-14.186+off);
      walk(-3,15.724+off,.88,16.08+off);
      walk(41.37,-11.86+off,53.1,-10.85+off);
      walk(63.781,-41.153+off,68.751,-36.429+off);
    }
    view.dispose();view.dispose();
    assert.equal(release.size,0);assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Pegaebong, stairs at both wheels and four doors',
      peak,'triangles',total,'bytes',walked,'steps');
  }
  // Pegaebong. At the upper landing, approach every lodge on foot.
  // The crossing below the second flight turns away from the next hut.
  {
    const args={T,scene,collider,sites:[{base:pegae}],terrain:world.north.terrain};
    const {x,z,angle}=pegae,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const top=summitView(args);
    await top.ready;
    const yard=scene.getObjectByName('KP Pegaebong upper porches');
    const {tris,bytes,getReleased}=measure(yard,false,false,true);
    assert.ok(tris<24000&&bytes<405000);
    let walks=0;
    for(const [i,[u,v,a,,d,,off]]of lodges.entries()){
      const t=(a+(i?0:180))*Math.PI/180,C=Math.cos(t),S=Math.sin(t);
      for(const offset of [-.46,0,.46]){
        let last,land=0;
        for(let j=0;j<=148;j++){
          let l=off+offset,p=d/2+.73+j*.069;
          if(i===2&&p>d/2+2.188){
            l+=p-d/2-2.188;p=d/2+2.188;
          }
          const [x,z]=at(u+l*C-p*S,v+l*S+p*C);
          const step=top.surface.floor(x,z),level=step??surfaceAt(x,z);
          if(step===undefined)land++;
          if(land>6)break;
          assert.ok(Number.isFinite(level)&&(!j||Math.abs(level-last)<.195));
          assert.ok(!collider.push({x,z},.307,level+.47));
          walks++;last=level;
        }
        assert.ok(land>6);
      }
    }
    top.dispose();top.dispose();
    assert.equal(getReleased(),2);
    assert.equal(collider.extra.length,base);
    assert.ok(walks>475);
    const media=globalThis.matchMedia,reduce={matches:true};
    globalThis.matchMedia=()=>reduce;
    const view=descentView(args),game=globalThis.__game;
    try{
      await view.ready;
      globalThis.__game={weather:{snowLine:()=>1077,mode:'clear'}};
      const pass=scene.getObjectByName('KP Pegaebong downhill');
      const pos={x,z};
      assert.ok(!pass.visible);
      view.watch({k:'bare'},12);view.frame(0,pos);
      assert.ok(pass.isInstancedMesh&&pass.visible&&pass.count>0);
      const g=pass.geometry,m=pass.morphTexture;
      const n=pass.instanceMatrix.count,mat=new T.Matrix4();
      const buf=[g.index,...Object.values(g.attributes),pass.instanceMatrix];
      assert.equal(g.morphAttributes.position.length,2);
      const size=buf.reduce((n,a)=>n+a.array.byteLength,0)+m.image.data.byteLength+
        g.attributes.position.count*32;
      assert.ok(n*g.index.count/3<18500&&size<190000);
      for(const attr of g.morphAttributes.position){
        assert.ok(attr.array.every(Number.isFinite));
      }
      // Positions outside pass.count belong to culled visitors.
      const active=()=>[
        pass.count,pass.instanceMatrix.array.slice(0,pass.count*16),
        m.image.data.slice(0,pass.count*m.image.width)
      ];
      const resting=active();
      view.frame(433,pos);
      assert.deepEqual(active(),resting);
      pass.getMatrixAt(0,mat);
      const u=mat.elements[12],v=mat.elements[14];
      const [px,pz]=at(u,v);
      view.frame(550,{x:px,z:pz});
      for(let j=0;j<pass.count;j++){
        pass.getMatrixAt(j,mat);
        assert.ok(Math.hypot(u-mat.elements[12],v-mat.elements[14])>1.79);
      }
      view.frame(650,pos);
      assert.deepEqual(active(),resting);
      reduce.matches=false;
      view.frame(800,pos);view.frame(900,pos);
      assert.notDeepEqual(active(),resting);
      for(let j=0;j<369;j++){
        [pos.x,pos.z]=at(-715+1.94*j,-34-j*.124);
        view.frame(1000+j*250,pos);
        assert.ok(pass.visible&&pass.count>0&&pass.count<=n);
        for(let i=0;i<pass.count;i++){
          pass.getMatrixAt(i,mat);
          assert.ok(Math.abs(mat.determinant()-1)<1e-5);
          assert.ok(mat.elements[12]<-31&&mat.elements[12]>-740);
        }
      }
      assert.ok(m.image.data.every(Number.isFinite));
      const released=new Set([pass,g,pass.material,m]);
      for(const resource of released)resource.addEventListener('dispose',()=>released.delete(resource));
      view.watch({k:'summer'},12);view.frame(96000,pos);
      assert.ok(!pass.visible&&!pass.count);
      view.dispose();view.dispose();
      assert.equal(released.size,0);
      console.log('[PASS] Pegaebong, five porches and downhill',walks,'steps',tris+n*g.index.count/3,'triangles',size+bytes,'bytes');
    }finally{
      view.dispose();
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
      if(game===undefined)delete globalThis.__game;else globalThis.__game=game;
    }
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
  }
  // Tokchon. Cross the gully, climb the terrace and walk between
  // two catches without colliding with either set of steps.
  {
    const n=world.north,place=n.places.find(p=>p.name==='덕천 사슴골분교 (위치 추정)');
    assert.equal(place?.en,'Sasumgol Branch School, Tokchon (approximate location)');
    assert.match(n.walls(-107,-490),/north-sasum-block\.js$/);
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X+53299.611006,Z+244795.656514)<.075);
    assert.ok(Math.cos(Math.atan2(17.8885,6.7502315)+yaw)>.999);
    const {x,z,angle}=sasum,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const view=sasumView({T,scene,collider,sites:[sasum],terrain:n.terrain});
    await view.ready;
    const mesh=scene.getObjectByName('KP Kumsong lakeside school');
    const crew=scene.getObjectByName('KP Kumsong playground');
    const g=mesh.geometry,h=g.attributes.color,still=measure(mesh,true,false,true);
    const moving=measure(crew,false,false,true);
    const tris=still.tris+moving.tris,bytes=still.bytes+moving.bytes;
    assert.ok(tris<41500&&bytes<1850000);
    assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
    const pos={x:X,z:Z};
    function show(k,hour){
      view.watch(()=>({k}),hour);view.frame(79,pos,hour);
      return g.drawRange.count;
    }
    assert.equal(show('summer',12),g.index.count);
    const colors=h.array.slice();
    assert.ok(crew.visible);
    const winter=show('bare',12);
    assert.ok(!crew.visible&&winter<g.index.count);
    assert.equal(show('spring',11),g.index.count);
    assert.notDeepEqual(h.array,colors);
    assert.equal(show('autumn',13),g.index.count);
    assert.notDeepEqual(h.array,colors);
    show('summer',12);
    assert.deepEqual(h.array,colors);
    const find=key=>crew.skeleton.bones.find(b=>b.name===key);
    const ball=find('ball'),hand=find('1hand1'),shoe=find('0shoe1');
    const point=id=>new T.Vector3().setFromMatrixPosition(id.matrixWorld);
    const foot=point(shoe);
    let high=0,error=0;
    for(let i=0;i<=110;i++){
      view.frame(i*20,pos,12);
      const p=point(ball);
      high=Math.max(high,p.y);
      assert.ok(foot.distanceTo(point(shoe))<.0001);
      if(i>=45)error=Math.max(error,Math.abs(p.distanceTo(point(hand))-.14441));
    }
    assert.ok(high>1.81&&high<1.82&&error<.00001);
    const [u,v]=at(3.412,10.922);
    view.frame(2512,{x:u,z:v},12);
    assert.ok(!crew.visible);
    let count=0;
    function visit(a,b,m,n){
      const steps=Math.ceil(Math.hypot(m-a,n-b)/.106);
      let last;
      for(let i=0;i<=steps;i++){
        const [x,z]=at(a+(m-a)*i/steps,b+(n-b)*i/steps);
        const y=Math.max(surfaceAt(x,z),view.surface.floor(x,z)??-Infinity);
        assert.ok(!collider.push({x,z},.325,y+.47));
        assert.ok(!i||Math.abs(last-y)<.19);
        last=y;count++;
      }
    }
    visit(8.516,28.87,7.584,9.773);
    for(const d of [-.53,0,.53]){
      visit(8.275+d,31,8.275+d,8);
      visit(8.275,8+d,-12.85,8+d);
      visit(d,8,d,4.763);
    }
    view.dispose();view.dispose();
    assert.equal(still.getReleased(),3);assert.equal(moving.getReleased(),2);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Sasumgol bridge, terrace, ball and release',tris,'triangles',bytes,'bytes',count,'steps');
  }
  // Changsong. Enter from the high street, take the steps and
  // approach the counter from the side of the lane.
  {
    const n=world.north,place=n.places.find(p=>p.name==='창성각 앞골목 (위치 추정)');
    assert.equal(place?.en,'Changsonggak restaurant lane (approximate location)');
    for(const j of [-640,-641])assert.match(n.walls(-312,j),/north-changsonggak-block\.js$/);
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X+155530.338722,Z+320026.077054)<.075);
    assert.ok(Math.cos(Math.atan2(18.492065,-45.426378)+yaw)>.999);
    const {x,z,angle}=changsonggak,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const view=courtView({T,scene,collider,sites:[changsonggak],terrain:n.terrain});
    await view.ready;
    const mesh=scene.getObjectByName('KP Changsong restaurant court');
    const crew=scene.getObjectByName('KP bread counter');
    const g=mesh.geometry,h=g.attributes.color,still=measure(mesh,true,false,true);
    const moving=measure(crew,false,false,true);
    const tris=still.tris+moving.tris,bytes=still.bytes+moving.bytes;
    assert.ok(tris<48300&&bytes<1650000);
    assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
    const pos={x:crew.position.x-3,z:crew.position.z+2};
    function show(k,hour){
      view.watch(()=>({k}),hour);view.frame(79,pos,hour);
      return g.drawRange.count;
    }
    assert.equal(show('summer',12),g.index.count);
    const colors=h.array.slice();
    assert.ok(crew.visible&&crew.geometry.drawRange.start>0);
    assert.ok(show('bare',12)<g.index.count);
    assert.equal(crew.geometry.drawRange.start,0);
    assert.equal(show('spring',11),g.index.count);
    assert.notDeepEqual(h.array,colors);
    assert.equal(show('autumn',13),g.index.count);
    assert.notDeepEqual(h.array,colors);
    show('summer',12);
    assert.deepEqual(h.array,colors);
    const find=key=>crew.skeleton.bones.find(b=>b.name===key);
    const tray=find('tray'),hands=[find('hand-1'),find('hand1')];
    const end=new T.Vector3(),tip=new T.Vector3();
    let high=0,low=Infinity;
    for(let i=0;i<=475;i++){
      view.frame(i*20,pos,12);
      const {x,y,z}=tray.position;
      high=Math.max(high,y);low=Math.min(low,y);
      for(const s of [-1,1]){
        end.set(0,-.259,0).applyMatrix4(find('fore'+s).matrixWorld);
        const hand=hands[(s+1)/2].position;
        assert.ok(end.distanceTo(hand)<.00001);
        assert.ok(tip.set(x+.249*s,y+.039,z-.036).distanceTo(hand)<.00001);
      }
    }
    assert.ok(high>1.1&&low>.923&&low<.926);
    let count=0;
    function visit(a,b,m,n){
      const steps=Math.ceil(Math.hypot(m-a,n-b)/.091);
      let last;
      for(let i=0;i<=steps;i++){
        const [x,z]=at(a+(m-a)*i/steps,b+(n-b)*i/steps);
        const y=Math.max(surfaceAt(x,z),view.surface.floor(x,z)??-Infinity);
        assert.ok(!collider.push({x,z},.4,y+.47));
        assert.ok(!i||Math.abs(last-y)<.19);
        last=y;count++;
      }
    }
    visit(10.214,63.612,.273,15.584);
    for(const d of [-1.63,0,1.63]){
      visit(8.18+d,65,8.18+d,33);
      visit(8.18+d,33,d,20);
      visit(d,20,d,11.28);
      visit(-29.277,26+d,23.96,26+d);
    }
    visit(8.18,33,14.866,31.977);
    view.dispose();view.dispose();
    assert.equal(still.getReleased(),3);assert.equal(moving.getReleased(),2);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Changsonggak stairs, service and release',tris,'triangles',bytes,'bytes',count,'steps');
  }
  // The west row stands above the lane. Cross each open gate,
  // then check the cart on the asphalt and on the return path.
  {
    const n=world.north,place=n.places.find(p=>p.name==='금야읍 강냉이밭길 (위치 추정)');
    assert.equal(place?.en,'Maize lane in Kumya (approximate location)');
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X-21126.94338,Z+219858.59001)<.066);
    assert.ok(Math.cos(yaw+65.65864*Math.PI/180)>.999);
    const {x,z,angle}=kumyaLane,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const view=kumyaCart({T,scene,collider,sites:[kumyaLane],terrain:n.terrain});
    await view.ready;
    const mesh=scene.getObjectByName('KP Kumya maize lane');
    const crew=scene.getObjectByName('KP Kumya oxcart');
    const g=mesh.geometry,h=g.attributes.color,still=measure(mesh,true,false,true);
    const moving=measure(crew,false,false,true);
    const tris=still.tris+moving.tris,bytes=still.bytes+moving.bytes;
    assert.ok(tris<36400&&bytes<1558000);
    assert.ok(g.index.array instanceof Uint16Array&&g.attributes.position.count<65535);
    const pos={x:X,z:Z};
    const visit=(k,t=0,p=pos)=>{view.watch(()=>({k}),12);view.frame(t,p);};
    visit('summer');
    assert.equal(g.drawRange.count,g.index.count);
    assert.ok(crew.visible&&crew.material.opacity>.95);
    const green=h.array.slice(),full=g.attributes.position.array.slice();
    visit('bare');
    assert.ok(!crew.visible&&g.drawRange.count>0&&g.drawRange.count<g.index.count);
    // The hut and its four feet stay in the winter batch. There
    // must be headroom along the path between the maize strips.
    const xyz=g.attributes.position,posts=new Set();
    let high=-Infinity;
    for(let j=0;j<g.drawRange.count;j++){
      const i=g.index.getX(j),u=xyz.getX(i)*mesh.scale.x;
      const v=xyz.getZ(i)*mesh.scale.z,y=xyz.getY(i)*mesh.scale.y;
      if(u<5.7||u>9.6||v< -3.6||v>3.3)continue;
      if(v>1.26)assert.ok(y<.96);
      high=Math.max(high,y);
      const a=u-7.525,b=v+.769;
      if(Math.abs(Math.abs(a)-.806)<.084&&Math.abs(Math.abs(b)-.926)<.084&&y<.148){
        posts.add((a>0?2:0)+(b>0?1:0));
      }
    }
    assert.ok(high>5.12&&high<5.65);
    assert.equal(posts.size,4);
    visit('spring');assert.notDeepEqual(full,g.attributes.position.array);
    visit('autumn');assert.deepEqual(full,g.attributes.position.array);
    assert.notDeepEqual(green,h.array);
    visit('summer');assert.deepEqual(green,h.array);
    let count=0;
    function clear(x,z){
      const y=Math.max(surfaceAt(x,z),view.surface.floor(x,z)??-Infinity);
      assert.ok(Number.isFinite(y)&&!collider.push({x,z},.4,y+.47));
      count++;
    }
    for(const [x,z] of [[21126.94338,-219858.59001],[21133.298,-219861.465]])clear(x,z);
    for(let j=0;j<=84;j++)for(const v of [1.819,2.327,2.884])clear(...at(5.21+j*.173,v));
    const a=.738*Math.PI/180;
    for(let i=-2;i<=2;i++)for(let j=0;j<=100;j++){
      for(const side of [-.453,0,.453]){
        const u=i*77.606/5+side,v=6.665+.118*j;
        clear(21082.25+u*Math.cos(a)-v*Math.sin(a),-219924.102+u*Math.sin(a)+v*Math.cos(a));
      }
    }
    const path={};
    for(let j=0;j<=640;j++){
      const d=kumyaLap*j/640;
      kumyaAt(path,d);
      const [x,z]=at(path.x,path.z);
      clear(x,z);
      visit('summer',(d+kumyaLap-20.537)*1000/.852,{x,z});
      assert.ok(crew.visible&&crew.material.opacity<.001);
      assert.ok(crew.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)));
    }
    visit('summer',320000,{x:x+103,z});assert.ok(!crew.visible);
    view.dispose();view.dispose();
    assert.equal(still.getReleased(),3);assert.equal(moving.getReleased(),2);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Kumya gates, seasons and cart',tris,'triangles',bytes,'bytes',count,'steps');
  }
  // The phones share a single mesh and one footprint. Keep the gallery open.
  {
    const {x,z,y,angle}=squareDesk,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const push=(u,v)=>!!collider.push({x:x+u*c-v*s,z:z+u*s+v*c},.29,y+.5);
    collider.warm(602,x,z);
    for(let cycle=0;cycle<2;cycle++){
      const view=phoneDesk({T,scene,collider,sites:[squareDesk]});
      assert.equal(collider.extra.length,base+1);
      assert.equal(scene.children.length,1);
      const [{name,geometry:g,material:m}]=scene.children;
      assert.equal(name,'KP square telephones');
      const tri=g.index.count/3;
      assert.ok(tri>8100&&tri<9400);
      const {width,height}=m.map.image;
      assert.equal(width,512);assert.equal(height,128);
      let bytes=width*height*4*7/3;
      for(const b of [...Object.values(g.attributes),g.index]){
        assert.ok(b.array.every(Number.isFinite));
        bytes+=2*b.array.byteLength;
      }
      assert.ok(bytes<1700000);
      let done=0;
      for(const obj of [g,m,m.map])obj.addEventListener('dispose',()=>done++);
      for(const u of [-.68,-.342,0,.342,.68])assert.ok(push(u,.51));
      for(let i=-16;i<=16;i++)assert.ok(!push(i*.12,1));
      for(const side of [-1,1])assert.ok(!push(side*1.19,.52));
      view.dispose();view.dispose();
      assert.equal(done,3);
      assert.equal(collider.extra.length,base);
      assert.equal(scene.children.length,0);
      assert.ok(!push(0,.51));
      if(!cycle)console.log('[PASS] Pyongyang dial and keypad sets',tri,Math.ceil(bytes));
    }
  }

  // Check the arrival, farm access, tractor, bench, and dry-weather cut.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='개성 서쪽 강냉이 건조마당 (위치 추정)');
    assert.equal(pin?.en,'Maize drying yard west of Kaesong (approximate location)');
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    const {x,z,angle,y}=harvestYard,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const look=at(.872,-5.872);
    assert.ok(Math.cos(Math.atan2(look.x-px,pz-look.z)+yaw)>.999);
    const make=(terrain=n.terrain)=>dryingYard({T,scene,collider,terrain,sites:[harvestYard]});
    const cycle=make();
    await cycle.ready;
    collider.warm(2768,x,z);
    assert.equal(scene.children.length,2);
    const [mesh,cobs]=scene.children,{tris,bytes,getReleased}=measure(scene);
    assert.ok(mesh.isSkinnedMesh&&cobs.isInstancedMesh&&cobs.count===1066);
    assert.equal(collider.extra.length-base,10);
    mesh.skeleton.computeBoneTexture();
    assert.ok(tris<=46500&&2*(bytes+mesh.skeleton.boneTexture.image.data.byteLength)<1950000);
    const floor=({x,z})=>cycle.surface.floor(x,z)??surfaceAt(x,z);
    const blocks=p=>!!collider.push({...p},.35,floor(p)+.5);
    assert.ok(!blocks({x:px,z:pz}));
    for(const [u,v] of [[.207,-7.262],[.207,-11.574],[-2.711,-5.071],[-4.141,-4.14]]){
      assert.ok(blocks(at(u,v)),[u,v].join(','));
    }
    const away=at(95,5),here=at(3.957,10.14),mat=at(4.21,1.28);
    const when=k=>()=>({k});
    const cut=()=>mesh.geometry.drawRange.count;
    const winter=cut(),isBare=()=>{
      assert.equal(cycle.surface.floor(mat.x,mat.z),undefined);
      assert.ok(!cobs.visible&&cut()===winter);
    };
    isBare();
    cycle.watch(when('autumn'),11,away);
    const maize=cut();
    assert.ok(maize>winter&&maize<mesh.geometry.index.count&&!cobs.visible);
    const h=cycle.surface.floor(mat.x,mat.z);
    assert.ok(h>y-.5&&h<y+.5);
    cycle.watch(when('autumn'),11,here);
    assert.ok(cobs.visible&&cut()===mesh.geometry.index.count);
    cycle.frame(0,here);
    const hand=mesh.skeleton.bones.find(b=>b.name==='palm1');
    const first=hand.position.clone();
    cycle.frame(2049,here);
    assert.ok(hand.position.distanceTo(first)>.15);
    const walk=(l,t,r,b)=>{
      const k=Math.ceil(Math.hypot(l-r,t-b)/.18);
      let h=floor(at(l,t));
      for(let i=0;i<=k;i++){
        const p=at(l+(r-l)*i/k,t+(b-t)*i/k);
        assert.ok(!blocks(p)&&Math.abs(floor(p)-h)<.28);
        h=floor(p);
      }
    };
    for(const d of [-1,0,1]){
      walk(10.13+d,-11,10.13+d,14);
      walk(.11+d,10,.11+d,-3.5);
      walk(9,2+d,-3,2+d);
    }
    cycle.watch(when('autumn'),20,here);
    assert.ok(cobs.visible&&cut()===maize);
    cycle.watch(when('spring'),9,here);
    isBare();
    cycle.dispose();cycle.dispose();
    assert.equal(getReleased(),5);
    assert.equal(mesh.parent,null);
    let resume;
    const late=make(()=>new Promise(done=>{resume=done;}));
    late.dispose();
    resume(await n.terrain(Math.floor(x/1000),Math.floor(z/1000)));
    await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Kaesong maize yard, clear road, close harvest, bench and return');
  }

  // Keep a clear way down each pavement and through the courts.
  {
    const n=world.north,place=n.places.find(p=>p.name==='순천 련포동 기와골목 (위치 추정)');
    assert.equal(place?.en,'Tiled lane in Ryonpho-dong, Sunchon (approximate location)');
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X+89552.593166,Z+207940.138054)<.066);
    assert.ok(Math.cos(yaw+22.740105*Math.PI/180)>.999);
    const {x,z,angle}=sunchonLane,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const view=ryonphoView({T,scene,collider,sites:[sunchonLane],terrain:n.terrain});
    await view.ready;
    const mesh=scene.getObjectByName('KP Ryonpho roofs');
    const court=scene.getObjectByName('KP Ryonpho courtyards');
    const g=court.geometry,pos=g.attributes.position,h=g.attributes.color;
    const {bytes,tris,getReleased}=measure(scene,true,false,true);
    assert.equal(scene.children.length,2);assert.equal(mesh.material,court.material);
    assert.ok(bytes<1760000&&tris<47300);
    for(const m of [court,mesh]){
      assert.ok(m.geometry.attributes.position.count<65535);
      assert.ok(m.geometry.index.array instanceof Uint16Array);
    }
    const green=h.array.slice(),initial=pos.array.slice();
    view.watch(()=>({k:'summer'}),12);
    assert.equal(g.drawRange.count,g.index.count);
    view.frame(1803,{x:X,z:Z});
    assert.notDeepEqual(initial,pos.array);
    view.frame(1903,{x:x+123,z});
    assert.deepEqual(initial,pos.array);
    view.watch(()=>({k:'autumn'}),21);
    const bareLine=g.drawRange.count;
    assert.ok(bareLine<g.index.count);assert.notDeepEqual(h.array,green);
    view.watch(()=>({k:'bare'}),12);
    assert.ok(g.drawRange.count>0&&g.drawRange.count<bareLine);
    view.watch(()=>({k:'summer'}),12);assert.deepEqual(h.array,green);
    let steps=0;
    function clear(x,z){
      const y=surfaceAt(x,z);
      assert.ok(Number.isFinite(y)&&!collider.push({x,z},.407,y+.47));
      steps++;
    }
    clear(X,Z);
    const paths=[
      [-6.36,-79,-6.36,-10.31],
      [6.53,-123,6.53,-9.052],
      [6.53,-37.779,19.457,-37.779],
      [19.457,-37.779,19.457,-32.89],
      [19.457,-32.89,30.21,-33.167],
      [30.21,-33.167,33.929,-34.762],
      [33.929,-34.762,33.929,-37.351],
      [33.929,-37.351,19.457,-37.779],
      [6.41,-67.925,16.776,-67.925],
      [16.776,-67.925,16.776,-65.171],
      [16.776,-65.171,31.782,-65.171],
      [-6.512,-40.917,-20.25,-40.917],
      [-20.25,-40.917,-20.25,-51.134],
      [-20.25,-51.134,-12.768,-51.134],
    ];
    for(const [u,v,a,b]of paths){
      const n=Math.ceil(Math.hypot(a-u,b-v)*6);
      for(let j=0;j<=n;j++)clear(...at(u+(a-u)*j/n,v+(b-v)*j/n));
    }
    view.dispose();view.dispose();
    assert.equal(getReleased(),4);
    assert.equal(scene.children.length,0);assert.equal(collider.extra.length,base);
    console.log('[PASS] Sunchon roofs and courts',tris,'triangles',bytes,'bytes',steps,'steps');
  }
  // Rajin. Ascend the real street slope, pass the double doors and
  // reach both sides of the trading floor. No cart remains after dark.
  {
    const n=world.north,place=n.places.find(p=>p.name==='라선시 라진시장');
    assert.equal(place?.en,'Rajin Market, Rason');
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X-294404.11769,Z+519821.72786)<.05);
    assert.ok(Math.cos(yaw+60.455*Math.PI/180)>.999);
    const {x,z,angle}=rajinHall,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const near=(u,v)=>{const [x,z]=at(u,v);return {x,z};};
    const player={x:X,z:Z},hand=near(-3.92,-3.46);
    const media=globalThis.matchMedia,game=globalThis.__game;
    const args={T,scene,collider,sites:[rajinHall],terrain:n.terrain};
    let quiet=false,steps=0;
    try{
      globalThis.__game={clockH:()=>12,weather:{mode:'clear'}};
      globalThis.matchMedia=()=>({matches:quiet});
      const pending=martView(args);
      pending.dispose();await pending.ready;
      assert.ok(!scene.children.length&&collider.extra.length===base);
      const room=martView(args);
      await room.ready;
      const mesh=scene.getObjectByName('KP Rajin Market'),g=mesh.geometry;
      const {tris,bytes,getReleased}=measure(scene,true,false,true);
      const mask=mesh.material.emissiveMap;
      let dim=0;
      mask.addEventListener('dispose',()=>dim++);
      const used=bytes+mask.image.data.byteLength;
      assert.ok(tris<45000&&used<1420000&&scene.children.length===1);
      const {position}=g.attributes;
      assert.ok(position.count<65535&&g.index.array instanceof Uint16Array);
      const floor=(u,v)=>room.surface.floor(...at(u,v));
      const watch=(h,k='summer',p=player)=>room.watch(()=>({k}),h,p);
      const normal=collider.extra.length;
      watch(21);
      const empty=g.drawRange.count;
      for(const p of [near(-13.78,7.483),near(-1.76,-4.716)]){
        watch(9,'bare',p);
        assert.equal(collider.extra.length,normal);
        assert.equal(g.drawRange.count,empty);
      }
      watch(10);
      const warm=g.drawRange.count;
      assert.ok(warm>empty&&warm<g.index.count);
      watch(10,'bare');
      assert.equal(g.drawRange.count,g.index.count);
      assert.equal(collider.extra.length,normal+32);
      const [span]=position.updateRanges;
      assert.ok(span.count<17000&&span.start>position.array.length*.75);
      const pose=()=>position.array.slice(span.start,span.start+span.count);
      const rest=pose();
      room.frame(100,hand,10);
      room.frame(3010,hand,10);assert.notDeepEqual(pose(),rest);
      room.frame(7010,hand,10);const end=pose();
      assert.notDeepEqual(end,rest);
      room.frame(8100,hand,10);assert.deepEqual(pose(),end);
      room.frame(9300,near(26,3),10);assert.deepEqual(pose(),rest);
      quiet=true;
      room.frame(9800,hand,10);const fixed=pose();
      room.frame(17000,hand,10);assert.deepEqual(pose(),fixed);
      assert.notDeepEqual(fixed,rest);
      function path(a,b,d,e){
        const count=Math.ceil(Math.hypot(a-d,b-e)/.063);
        let last;
        for(let j=0;j<=count;j++){
          const u=a+(d-a)*j/count,v=b+(e-b)*j/count,[x,z]=at(u,v);
          const h=Math.max(surfaceAt(x,z),floor(u,v)??-Infinity);
          assert.ok(Number.isFinite(h)&&!collider.push({x,z},.417,h+.45));
          if(j)assert.ok(Math.abs(h-last)<.251);
          last=h;steps++;
        }
      }
      for(const h of [10,19]){
        watch(h);
        path(-11.17,9.291,-5.07,9.291);
        path(-5.07,9.291,-5.07,-21.9);
        path(-15.2,-8.16,15.2,-8.16);
        path(15.196,-2,15.196,-21.8);
        for(const u of [-35,-22,7,18,40,53])path(u,8.13,u,1.94);
        const p=near(-13.78,7.483);
        assert.equal(!!collider.push(p,.417,surfaceAt(p.x,p.z)+.45),h===10);
      }
      assert.ok(Math.abs(floor(-5,-9)-rajinHall.y)<.02);
      assert.equal(collider.extra.length,normal);
      assert.equal(g.drawRange.count,empty);
      watch(10,'summer',near(-112,0));
      assert.ok(g.drawRange.count>0&&g.drawRange.count<empty);
      room.dispose();room.dispose();
      assert.equal(getReleased(),3);assert.equal(dim,1);
      assert.ok(floor(-5,-9)==null&&!scene.children.length&&collider.extra.length===base);
      console.log('[PASS] Rajin Market',tris,'triangles',used,'bytes',steps,'steps');
    }finally{
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
      if(game===undefined)delete globalThis.__game;else globalThis.__game=game;
    }
  }
  // The south gate, west opening and all three gaps in the porch
  // lead across the yard, with no collision seam at the kerb.
  {
    const n=world.north,pin=n.places.find(p=>p.name==='청산리 남서쪽 학교');
    assert.equal(pin?.en,'School southwest of Chongsan-ri');
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    const {x,z,angle,y}=countrySchool,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const gate=at(0,74.1);
    assert.ok(Math.cos(Math.atan2(gate.x-px,pz-gate.z)+yaw)>.999);
    const make=(terrain=n.terrain)=>schoolGates({T,scene,collider,terrain,sites:[countrySchool]});
    const cycle=make();
    await cycle.ready;
    collider.warm(2768,x,z);
    assert.equal(scene.children.length,1);
    const mesh=scene.children[0],{tris,bytes,getReleased}=measure(scene);
    assert.ok(tris<15600&&bytes<1910000);
    assert.equal(collider.extra.length-base,79);
    const floor=({x,z})=>cycle.surface.floor(x,z)??surfaceAt(x,z);
    const blocks=p=>!!collider.push({...p},.35,floor(p)+.5);
    assert.ok(!blocks({x:px,z:pz}));
    for(const [u,v] of [[-12.61,4.475],[-15.288,4.613],[.141,.536],[14.3,.136],[-8,73.603]]){
      assert.ok(blocks(at(u,v)),[u,v].join(','));
    }
    const walk=(l,t,r,b)=>{
      const k=Math.ceil(Math.hypot(l-r,t-b)/.18);
      let h=floor(at(l,t));
      for(let i=0;i<=k;i++){
        const p=at(l+(r-l)*i/k,t+(b-t)*i/k);
        assert.ok(!blocks(p)&&Math.abs(floor(p)-h)<.28);
        h=floor(p);
      }
    };
    for(const d of [-1,0,1]){
      walk(d*1.62,89,d*1.62,6.6);
      walk(-47,31.79+d*1.12,45.2,31.79+d*1.12);
      walk(d*3.2,7.6,d*3.2,1.442);
    }
    for(const [v,dy] of [[2,.716],[3.52,.563],[4,.411],[4.4,.26],[4.97,.108]]){
      const p=at(0,v);
      assert.ok(Math.abs(floor(p)-Math.max(surfaceAt(p.x,p.z),y+dy))<.002);
    }
    const step=at(0,2);
    cycle.dispose();cycle.dispose();
    assert.equal(cycle.surface.floor(step.x,step.z),undefined);
    assert.equal(getReleased(),3);
    assert.equal(mesh.parent,null);
    let resume;
    const late=make(()=>new Promise(done=>{resume=done;}));
    late.dispose();
    resume(await n.terrain(Math.floor(x/1000),Math.floor(z/1000)));
    await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Country school gates, yard crossing, porch, seats, return and disposal');
  }
  // Anbyon. The two moving fruit start at real branch tips.
  // Keep the lane open when one of the pickers cannot appear.
  {
    const n=world.north,place=n.places.find(p=>p.name==='안변군 천삼리 감나무길 (위치 추정)');
    assert.equal(place?.en,'Persimmon lane in Chonsam-ri, Anbyon (approximate location)');
    const [X,Z,yaw]=n.view(place.name,place.x,place.z);
    assert.ok(Math.hypot(X-44992.744217,Z+166539.898067)<.06);
    assert.ok(Math.cos(yaw+99.441*Math.PI/180)>.999);
    const {x,z,angle}=chonsamLane,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const near=(u,v)=>{const [x,z]=at(u,v);return {x,z};};
    const player={x:X,z:Z},media=globalThis.matchMedia,game=globalThis.__game;
    const args={T,scene,collider,sites:[chonsamLane],terrain:n.terrain};
    let reduced=false;
    try{
      globalThis.__game={weather:{mode:'clear'},clockH:()=>11};
      globalThis.matchMedia=()=>({matches:reduced});
      const pending=chonsamView(args);
      pending.dispose();await pending.ready;
      assert.ok(!scene.children.length&&collider.extra.length===base);
      const lane=chonsamView(args);
      await lane.ready;
      const mesh=scene.getObjectByName('KP Chonsam lane'),g=mesh.geometry;
      const {tris,bytes,getReleased}=measure(scene,true,false,true);
      assert.ok(tris<40200&&bytes<1800000&&scene.children.length===1);
      const {position,color}=g.attributes;
      assert.ok(position.count<65535&&g.index.array instanceof Uint16Array);
      const watch=(k,p=player)=>lane.watch(()=>({k}),11,p);
      const floor=(a,b)=>lane.surface.floor(...at(a,b));
      const normal=collider.extra.length;
      watch('summer');
      const saved=color.array.slice(),summer=g.drawRange.count;
      watch('spring');
      const spring=g.drawRange.count;
      watch('bare');
      assert.ok(g.drawRange.count>0&&g.drawRange.count<spring&&spring<summer);
      for(const p of [near(-11.39,6.29),near(-15.13,6.84)]){
        watch('autumn',p);lane.frame(771,p);
        assert.equal(collider.extra.length,normal);
        assert.equal(g.drawRange.count,summer);
      }
      watch('autumn');
      assert.equal(collider.extra.length,normal+2);
      assert.equal(g.drawRange.count,g.index.count);
      const [area]=position.updateRanges;
      assert.ok(area.count<19000&&area.start>position.array.length*.75);
      const arms=()=>position.array.slice(area.start,area.start+area.count);
      const rest=arms();
      lane.frame(800,player);lane.frame(3010,player);
      assert.notDeepEqual(arms(),rest);
      lane.frame(7840,player);
      const full=arms();
      assert.notDeepEqual(full,rest);
      lane.frame(13800,player);assert.deepEqual(arms(),full);
      lane.frame(13900,near(42,10));assert.deepEqual(arms(),rest);
      reduced=true;
      lane.frame(14100,player);const still=arms();
      assert.notDeepEqual(still,rest);
      lane.frame(20200,player);assert.deepEqual(arms(),still);
      watch('summer');
      assert.deepEqual(arms(),rest);assert.deepEqual(color.array,saved);
      assert.equal(collider.extra.length,normal);
      watch('autumn');
      let steps=0;
      function clear(x,z,h=surfaceAt(x,z)){
        assert.ok(Number.isFinite(h)&&!collider.push({x,z},.417,h+.45));
        steps++;
      }
      clear(X,Z);
      // Walk both sides of the bench and across its road approach.
      for(let i=0;i<=200;i++){
        for(const v of [16.85,18.05,19.3,19.85,21.39])clear(...at(-15+.045*i,v));
      }
      for(const u of [-12.98,-10.5,-8.02]){
        const p=near(u,20.6);
        assert.ok(collider.push(p,.417,surfaceAt(p.x,p.z)+.45));
      }
      for(const [i,[,,,u,v,h,s]]of chonsamRows.entries()){
        const a=u-s*2.57;
        for(const d of [-.511,0,.511]){
          let previous;
          for(let b=v+3.5;b<(i===4?9.28:12.8);b+=.047){
            const [x,z]=at(a+d,b),y=floor(a+d,b);
            const level=Math.max(y??-Infinity,surfaceAt(x,z));
            if(previous==null)assert.ok(Math.abs(level-h-.057)<.01);
            else if(y!=null)assert.ok(Math.abs(level-previous)<.16);
            clear(x,z,level);previous=level;
          }
        }
      }
      for(let a=21;a<34.55;a+=.093)clear(...at(a,9.23));
      for(const [u,v]of [[-3.48,7.99],[-89.77,10.97],[-11.39,6.29],[-15.13,6.84]]){
        const p=near(u,v);
        assert.ok(collider.push(p,.417,surfaceAt(p.x,p.z)+.45));
      }
      lane.dispose();lane.dispose();
      assert.equal(getReleased(),3);
      assert.ok(floor(-6.89,4.63)==null&&!scene.children.length&&collider.extra.length===base);
      console.log('[PASS] Chonsam lane',tris,'triangles',bytes,'bytes',steps,'steps');
    }finally{
      if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
      if(game===undefined)delete globalThis.__game;else globalThis.__game=game;
    }
  }
  // Fitted trim must follow the worker's near set, including tile replacement.
  {
    const scene=new T.Scene(),byChunk=new Map();
    const start=()=>kangbukTrim({T,scene,sites:[kangbukLane],collider:{byChunk}});
    const early=start();
    early.dispose();
    await early.ready;
    assert.equal(scene.children.length,0);
    const v=start();
    await v.ready;
    const trim=scene.getObjectByName('KP Kangbuk trim');
    const yard=scene.getObjectByName('KP Kangbuk yard');
    assert.ok(!trim.visible&&!yard.visible);
    const part=id=>({kangbuk:[kangbukLane.x+id,17,kangbukLane.z,1,0,id]});
    byChunk.set('-102,-111',[part(3),{}]);
    byChunk.set('-101,-111',[part(8)]);
    v.frame();
    assert.equal(trim.count,2);
    assert.ok(trim.visible&&yard.visible);
    byChunk.delete('-101,-111');
    v.frame();
    assert.equal(trim.count,1);
    byChunk.set('-102,-111',[{}]);
    v.frame();
    assert.equal(trim.count,0);
    assert.ok(!trim.visible&&!yard.visible);
    v.dispose();
    v.dispose();
    assert.equal(scene.children.length,0);
  }

  // Kimchaek. Local relief, the two curbs, and the bridge still come
  // from the packed world. Keep both approaches clear at walking height.
  for(const [origin,make,key,en] of [
    [washingStones,riverside,'김책역 북쪽 빨래터','Riverside Washing Stones, Kimchaek'],
    [tiledLane,tiledHomes,'김책시장 북쪽 기와골목','Tiled Lane, Kimchaek']
  ]){
    const n=world.north,pin=n.places.find(p=>p.name===key);
    assert.equal(pin?.en,en);
    const [px,pz,yaw]=n.view(pin.name,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    const {x,y,z,angle}=origin,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const stopped=({x,z})=>!!collider.push({x,z},.38,surfaceAt(x,z)+.36);
    const start=(terrain=n.terrain)=>make({T,scene,sites:[origin],terrain,collider});
    const display=start(),pos={x:px,z:pz};
    await display.ready;
    const [view,crew]=scene.children,{tris,bytes,getReleased}=measure(scene);
    const g=view.geometry,skin=crew.skeleton;
    assert.equal(scene.children.length,2);
    assert.ok(tris>16000&&tris<=20000&&bytes+4096<2e6);
    assert.ok(!stopped(pos)&&!crew.visible);
    const dry=()=>({k:'autumn'}),cold=()=>({k:'bare'});
    const sample=()=>{
      skin.update();
      assert.ok(skin.boneMatrices.every(Number.isFinite));
      return skin.boneMatrices.slice();
    };
    const joint=k=>skin.bones.find(b=>b.name===k);
    display.watch(dry,12,pos,0);
    const full=collider.extra.length,colors=g.attributes.color.array.slice(),before=sample();
    assert.ok(crew.visible&&full>base);
    display.watch(dry,12,pos,121);
    assert.notDeepEqual(sample(),before);
    if(origin===washingStones){
      const bridge=roadsOfChunk(Math.floor(x/500),Math.floor(z/500))
        .find(r=>r.bridge&&r.w===7&&r.pts.length===28);
      assert.ok(bridge);
      // The upper edge of the coping sits 1.034 m above every joint.
      const rail=g.attributes.position;
      for(let i=1;i<bridge.ys.length-1;i++){
        const top=y+rail.getY(i*36+28);
        assert.ok(Math.abs(top-1.034-bridge.ys[i])<.001);
      }
      for(let i=-76;i<=76;i++)for(const s of [-1,1]){
        assert.ok(!stopped(at(s*3,i*.5)));
        assert.ok(stopped(at(s*3.655,i*.5)));
      }
      for(let i=-60;i<-13;i++)assert.ok(!stopped(at(i*.5,-.51)));
      const occupied=[[-26.044,2.046],[-25.57,4.854],[-13.666,5.17],[-25.225,4.361]];
      for(const p of occupied)assert.ok(stopped(at(...p)));
      const pause=at(86,0);
      display.watch(dry,12,pause,311);
      assert.deepEqual(sample(),before);
      display.watch(dry,22,pos,332);
      for(const p of occupied)assert.ok(!stopped(at(...p)));
      display.watch(dry,12,at(...occupied[0]),364);
      assert.ok(!crew.visible);
    }else{
      for(let i=-37;i<=37;i++){
        for(const d of [-4.23,-3.11,0,3.27])assert.ok(!stopped(at(i*.5,d)));
      }
      assert.ok(stopped(at(-6.64,-5.26)));
      for(let j=0;j<26;j++)assert.ok(!stopped(at(0,-4.2-j*.37)));
      for(const s of [-1,1]){
        let last;
        for(let j=3;j>=0;j--){
          const {x,z}=at(4.87*s,-9.114+.239*j);
          const h=display.surface.floor(x,z);
          if(h==null){assert.equal(j,3);continue;}
          if(last!=null)assert.ok(Math.abs(h-last-.141)<.001);
          last=h;
        }
        assert.ok(Number.isFinite(last));
      }
      // Stop from mid-stride. Both boots stay planted under the hips,
      // including with reduced motion or outside the moving range.
      display.watch(dry,12,at(56,0),148);
      for(let i=0;i<4;i++){
        assert.ok(joint('body'+i).position.y>.748);
        for(const side of ['l','r'])assert.ok(Math.abs(joint(side+'Step'+i).position.z)<.17);
      }
      const f=new T.Vector3(),b=new T.Vector3();
      let corner=false;
      for(let i=2;i<=161;i++){
        display.watch(dry,12,pos,i*121);
        joint('front').getWorldPosition(f);
        joint('rear').getWorldPosition(b);
        assert.ok(Math.abs(f.distanceTo(b)-1.066)<.001);
        assert.ok(!stopped(at(f.x,f.z))&&!stopped(at(b.x,b.z)));
        if(f.z<-5&&b.z>-5)corner=true;
      }
      assert.ok(corner);
      const halt=joint('body0').getWorldPosition(f);
      const wait=at(halt.x,halt.z);
      display.watch(dry,12,wait,19651);
      const stoppedPose=sample();
      display.watch(dry,12,wait,19776);
      assert.deepEqual(sample(),stoppedPose);
    }
    display.watch(cold,12,pos,21000);
    assert.ok(!crew.visible&&g.drawRange.count<g.index.count);
    if(origin===washingStones)assert.notDeepEqual(colors,g.attributes.color.array);
    display.watch(dry,22,pos,22000);
    assert.ok(!crew.visible&&g.drawRange.count===g.index.count);
    assert.deepEqual(colors,g.attributes.color.array);
    display.watch(dry,12,pos,22500);
    assert.ok(crew.visible&&collider.extra.length===full);
    display.dispose();display.dispose();
    assert.equal(getReleased(),4);
    const late=start(()=>Promise.resolve(null));
    late.dispose();
    await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS]',en,tris,'triangles',bytes,'bytes, lane, movement, seasons, cleanup');
  }
  {
    const {x,z,angle}=chongjinBeach,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const label='청진해수욕장',pin=world.north.places.find(p=>p.name===label);
    assert.equal(pin?.en,'Chongjin Beach');
    const [a,b]=at(0,-37.84);
    assert.ok(Math.hypot(pin.x-a,pin.z-b)<.01);
    const [px,pz,yaw]=world.north.view(label,pin.x,pin.z),[ax,az]=at(-151,-37.8);
    assert.ok(Math.hypot(px-ax,pz-az)<.01 && Math.abs(yaw+103.56*Math.PI/180)<.001);
    // The 2 km surface treats both the beach and the first stretch of sea
    // as land. Check the shader's actual open-sea and sand channels before
    // the ground tiles arrive. The inland lake keeps its regional value.
    const fallback=()=>-1,local=world.north.seaMap(px,pz,fallback,fallback);
    assert.equal(world.north.seaMap(0,0,fallback,fallback),undefined);
    assert.equal(local.land(...at(0,-200)),-1);
    assert.equal(local.cover(...at(0,-200)),-1);
    const task=seaMap(px,pz,local.cover,local.land);
    let result;
    do result=task.next();while(!result.done);
    const {data,box}=result.value;
    for(const u of [-340,-187,-48,52,213,268]){
      const [wx,wz]=at(u,19);
      const i=Math.round((wx-box[0])*box[2]),j=Math.round((wz-box[1])*box[2]);
      const k=(i+j*N)*4;
      assert.ok(data[k]>48&&data[k+2]>127&&data[k+3]>215,'Offshore seam '+[u,...data.slice(k,k+4)]);
      assert.equal(local.cover(...at(u,-15)),8);
      assert.equal(local.cover(...at(u,17)),3);
    }
    const create=(terrain=world.north.terrain)=>beach({T,scene,sites:[chongjinBeach],terrain,collider});
    const real=Date.now;
    try{
      Date.now=()=>Date.UTC(2026,7,31,14,59);
      const view=create();
      await view.ready;
      assert.equal(scene.children.length,1);
      const {tris,bytes,getReleased}=measure(scene);
      const geometry=scene.children[0].geometry;
      assert.ok(tris<20000 && bytes<2e6);
      assert.equal(geometry.drawRange.count/3,tris);
      const summer=collider.extra.length;
      assert.ok(summer>base+320);
      assert.ok(view.walks.length>=25);
      // The coast crosses the 250 km tile boundary. The old grid alternated
      // between dry sand and raised pools, sometimes at the same distance
      // from the road. Check the descent on both sides of that seam.
      for(let u=-350;u<=268;u+=6){
        let last=2.3;
        for(let v=-42;v<=16;v+=2){
          const p=at(u,v),h=heightAt(...p);
          if(v< -9)assert.notEqual(coverAt(...p),3,'Pool under the tents '+[u,v]);
          if(v>=14)assert.ok(coverAt(...p)===3 && h<.07,'Open sea '+[u,v,h]);
          assert.ok(h<=last+.065 && h>=last-.32,'Beach slope '+[u,v,h,last]);
          last=h;
        }
      }
      // Shore-normal transects cross the straight section in the
      // same place even where a triangle straddles the tile boundary.
      for(let u=-218;u<=211;u+=3.41){
        assert.ok(Math.abs(heightAt(...at(u,0)))<.061,'Shoreline tooth at '+u);
        assert.ok(heightAt(...at(u,-4))>.153&&heightAt(...at(u,4))<-.153,'Level foreshore '+u);
      }
      // Trace the public paths in both lanes and the middle. The water,
      // shelter posts and summer displays must all remain outside them.
      let samples=0;
      for(const [u,v,a,b] of view.walks){
        const length=Math.hypot(a-u,b-v),n=Math.ceil(length/.25);
        for(const d of [-.62,0,.62]){
          let prev;
          for(let j=0;j<=n;j++){
            const [x,z]=at(u+(a-u)*j/n+(b-v)*d/length,v+(b-v)*j/n-(a-u)*d/length);
            const h=view.surface.floor(x,z)??heightAt(x,z);
            assert.notEqual(coverAt(x,z),3,'Water on path '+[u,v,j,d]);
            assert.ok(!collider.push({x,z},.35,h+.5),'Blocked path '+[u,v,j,d]);
            if(j)assert.ok(Math.abs(h-prev)<.235,'Step '+[u,v,j,d]);
            prev=h;
            samples++;
          }
        }
      }
      // Both sides of every deck need dry ground even where the relief
      // rises towards the road at the eastern end.
      const roofs=[-314,-287,-238,-220,-185,-112,-78,-56,13,81,107,131,154,187,224,249];
      for(const [index,u]of roofs.entries()){
        const east=u>=180,v=east?-44.78:-48,w=index%3===1?4.76:4.14,d=east?3.64:5.36;
        for(const i of [-1,1])for(const j of [-1,1]){
          const p=at(u+i*(w-.18),v+j*(d-.18));
          const deck=view.surface.floor(...p);
          assert.equal(deck,2.196);
          assert.ok(heightAt(...p)<=deck+.02,'Buried bench '+[u,i,j]);
        }
      }
      const touch=()=>{
        const [x,z]=at(207+3.44+1.016,-28.18+.122);
        return collider.push({x,z},.18,heightAt(x,z)+.54);
      };
      assert.ok(touch());
      Date.now=()=>Date.UTC(2026,7,31,15,0);
      view.watch();
      assert.ok(geometry.drawRange.count/3<tris-3000 && !touch());
      assert.equal(collider.extra.length,base+128);
      const winter=geometry.drawRange.count/3;
      Date.now=()=>Date.UTC(2027,4,31,15,0);
      view.watch();view.watch();
      assert.equal(collider.extra.length,summer);
      assert.equal(geometry.drawRange.count/3,tris);
      assert.ok(touch());
      view.dispose();view.dispose();
      assert.equal(getReleased(),3);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      assert.ok(!view.walks && view.surface.floor(px,pz)==null);
      const late=create(()=>Promise.resolve(null));
      late.dispose();await late.ready;
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      console.log('[PASS] Chongjin beach',tris,'triangles',winter,'winter',bytes,'bytes',samples,'footfalls');
    }finally{ Date.now=real; }
  }
  // The curved track leads from an existing field road into the plot.
  {
    const {x,y,z,angle}=harrowSite,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const bump=(u,v)=>{
      const [x,z]=at(u,v);
      return !!collider.push({x,z},.29,surfaceAt(x,z)+.49);
    };
    collider.warm(2172,x,z);
    const h=surfaceAt(x,z);
    assert.ok(Math.abs(h-y)<.07);
    assert.equal(coverAt(x,z),11);
    const config={T,scene,sites:[harrowSite],collider,terrain:world.north.terrain};
    const early=harrowScene(config);
    early.dispose();await early.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const view=harrowScene(config);
    await view.ready;
    assert.equal(scene.children.length,1);
    assert.equal(collider.extra.length,base+3);
    const [{geometry:g,material:m,name}]=scene.children;
    assert.equal(name,'KP field harrow');
    assert.equal(m.alphaTest,.41);
    const tri=g.index.count/3;
    assert.ok(tri>10800&&tri<13900);
    let bytes=m.map.image.width*m.map.image.height*4*7/3;
    for(const b of [...Object.values(g.attributes),g.index]){
      assert.ok(b.array.every(Number.isFinite));
      bytes+=2*b.array.byteLength;
    }
    assert.ok(bytes<1920000);
    assert.ok(bump(.98,-.88)&&bump(-.98,-.88));
    assert.ok(bump(.72,1.25)&&bump(-1.098,-2.46));
    for(const side of [-1,1]){
      for(let v=-3.58;v<2.36;v+=.083)assert.ok(!bump(1.63*side,v));
    }
    for(let v=-33;v<17;v+=1.24){
      assert.ok(!bump(-44,v));
      assert.ok(Number.isFinite(collider.roadAt(...at(-44,v))));
    }
    for(let u=-40;u<-3;u+=.72)assert.ok(!bump(u,-18));
    let count=0;
    for(const o of [g,m,m.map])o.addEventListener('dispose',()=>count++);
    view.dispose();view.dispose();
    assert.equal(count,3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.ok(!bump(.72,1.25)&&!bump(-1.098,-2.46));
    console.log('[PASS] Chongchon field harrow, access and release',tri,Math.ceil(bytes));
  }

  // Leave room to walk along the road, through the field and between
  // the sheaves. The bank must meet the field even at the angled path.
  for(const site of ricePaths){
    const {x,z,angle,y,west}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const at=(u,v)=>({x:x+u*c-v*s,z:z+v*c+u*s});
    const n=world.north,name=west?'철산 수부리 부근 논길':'안변 상음리 부근 논길';
    const pin=n.places.find(p=>p.name===name);
    assert.equal(pin?.en,west?'Paddy Path near Subu-ri, Cholsan':'Paddy Path near Sangum-ri, Anbyon');
    const [px,pz,yaw]=n.view(name,pin.x,pin.z);
    const pos={x:px,z:pz};
    const view=loadRice({T,scene,collider,sites:[site]});
    await view.ready;
    const [field,crew]=scene.children;
    const cost=measure(field,true,false,true),people=measure(crew,false,false,true);
    const bytes=cost.bytes+people.bytes+16*Math.max(4,4*Math.ceil(Math.sqrt(crew.skeleton.bones.length*4)/4))**2;
    assert.equal(scene.children.length,2);
    assert.ok(cost.tris+people.tris<41600&&bytes<=2000000);
    assert.ok(Math.cos(yaw+Math.atan2(crew.position.x-px,pz-crew.position.z))>.999);
    assert.ok(Math.hypot(px-pin.x,pz-pin.z)<.036);
    assert.ok(!collider.push({...pos},.411,y+.55));
    const walk=west?[[34.72,.198],[34.26,5.01]]:[[-9.25,-30.013],[-11.25,-22.437]];
    let ridge=-Infinity,prior;
    for(let j=0;j<=132;j++){
      const t=j/132,[a,b]=walk;
      const p=at(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);
      const h=heightAt(p.x,p.z);
      const deck=view.surface.floor(p.x,p.z);
      const ground=Math.max(surfaceAt(p.x,p.z,h),deck??-Infinity);
      assert.equal(coverAt(p.x,p.z),11);
      assert.ok(Math.abs(h-y)<.035);
      assert.ok(prior==null||Math.abs(ground-prior)<.14);
      prior=ground;ridge=Math.max(ridge,ground);
    }
    assert.ok(Math.abs(ridge-y-.193)<.002);
    const show=(k,h=11,p=pos)=>{
      view.watch(()=>({k}),h,p);view.frame(1312,p,h);
      for(const {geometry:g}of scene.children){
        const {start,count}=g.drawRange;
        assert.ok(start%3===0&&count%3===0&&start+count<=g.index.count,[k,start,count,g.index.count].join('/'));
      }
      return field.geometry.drawRange.count;
    };
    const bare=show('bare'),wet=show('spring');
    assert.ok(crew.visible&&bare<wet);
    const full=show('summer');assert.ok(!crew.visible&&full>wet);
    const colours=field.geometry.attributes.color.array.slice();
    const grain=show('autumn');
    assert.ok(grain>full&&crew.visible);
    assert.equal(collider.extra.length,base+2);
    const [a,b]=collider.extra.slice(base);
    const pile={x:(a.x0+a.x1)*.5,z:(a.z0+a.z1)*.5};
    assert.ok(collider.push({...pile},.36,y+.55)&&b.top>y+.93);
    assert.equal(show('autumn',22),grain);assert.ok(!crew.visible);
    assert.equal(show('summer'),full);
    assert.deepEqual(field.geometry.attributes.color.array,colours);
    assert.ok(!collider.push({...pile},.36,y+.55));
    assert.ok(!collider.push({...pos},.411,y+.55));
    assert.ok(show('autumn',12,pile)<grain);
    assert.equal(collider.extra.length,base);
    assert.equal(show('autumn'),grain);
    assert.equal(collider.extra.length,base+2);
    view.dispose();view.dispose();
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.equal(cost.getReleased(),3);assert.equal(people.getReleased(),2);
    assert.equal(view.surface.floor(crew.position.x,crew.position.z),undefined);
    console.log('Rice path',name,cost.tris+people.tris,bytes,'bytes, banks, seasons, stack clearance and release');
  }
  // One road, wet rice, a December cut and an interrupted visit.
  {
    const {x,z,angle}=samjigang,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
    const at=(u,v)=>({x:x+u*c-v*s,z:z+v*c+u*s});
    const n=world.north,label='재령 삼지강농장 논판양어 (위치 추정)';
    const pin=n.places.find(p=>p.name===label);
    assert.equal(pin?.en,'Rice and fish at Samjigang Farm, Jaeryong (approximate location)');
    const [px,pz,yaw]=n.view(label,pin.x,pin.z);
    assert.ok(Math.cos(Math.atan2(pin.x-px,pz-pin.z)+yaw)>.999);
    // Probe the back edge of the worker. A player standing as
    // close to the rim as the boots would touch the tank as well.
    const pos={x:px,z:pz},staff=at(5.165,-24.526);
    const solid=p=>!!collider.push({...p},.4,surfaceAt(p.x,p.z)+.51);
    const make=()=>paddy({T,scene,collider,terrain:n.terrain,sites:[samjigang]});
    const lost=make();
    lost.dispose();await lost.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const farm=make();
    await farm.ready;
    const [field,stock]=scene.children;
    const {tris,bytes,getReleased}=measure(scene,true,false,true);
    assert.equal(scene.children.length,2);
    assert.ok(tris<30000&&bytes+4096<2000000);
    assert.ok(stock.isSkinnedMesh&&!solid(pos)&&solid(at(3.82,-22.81)));
    assert.ok(solid(at(4.337,-27.56))&&solid(at(7.533,-19.595)));
    const summer=()=>({k:'summer'}),fall=()=>({k:'autumn'});
    const g=field.geometry,cut=g.drawRange,wet=stock.geometry.drawRange;
    const {treeSeason}=await import('../src/season.js');
    const january=(_,lat,h)=>treeSeason(Date.UTC(2026,0,18),lat,h);
    farm.watch(january,13,pos,310);
    assert.ok(!stock.visible&&!solid(staff));
    assert.equal(cut.start,0);
    const end=cut.count;
    farm.watch(()=>({k:'spring'}),13,pos,310);
    assert.ok(cut.start>0&&cut.start<end&&cut.start+cut.count>end&&!stock.visible);
    const water=cut.count;
    farm.watch(summer,13,staff,0);
    const fish=wet.count,blades=cut.count,green=g.attributes.color.array.slice();
    assert.ok(stock.visible&&!solid(staff)&&blades>water&&fish>0);
    farm.watch(summer,13,pos,0);
    assert.ok(solid(staff)&&wet.count>fish);
    const tip=stock.skeleton.bones.find(o=>o.name==='scoop');
    const raised=tip.quaternion.clone();
    farm.watch(fall,13,pos,3174);
    assert.ok(raised.angleTo(tip.quaternion)>.2);
    assert.equal(cut.start+cut.count,g.index.count);
    assert.ok(cut.count>blades&&!g.attributes.color.array.every((v,i)=>v===green[i]));
    farm.watch(summer,20,pos,3207);
    assert.ok(!solid(staff)&&stock.visible&&wet.count===fish);
    assert.deepEqual(g.attributes.color.array,green);
    farm.watch(summer,13,pos,0);
    const before=tip.quaternion.clone();
    farm.watch(summer,13,at(130,0),3174);
    assert.ok(before.equals(tip.quaternion));
    let steps=0;
    for(const [u,v,l,r]of [[-51,-12,57,-12],[0,-13,0,-94],[-51,-32,57,-32],
      [.1,-16,4,-20.143],[6.438,-21.169,11.75,-20.972],[8.03,-20.8,8.031,-31.414]]){
      const n=Math.ceil(Math.hypot(l-u,r-v)/.203);
      for(let i=0;i<=n;i++){
        assert.ok(!solid(at(u+(l-u)*i/n,v+(r-v)*i/n)));
        steps++;
      }
    }
    farm.watch(january,13,pos,3412);
    assert.ok(!stock.visible&&!solid(staff));
    assert.equal(cut.start,0);
    assert.equal(cut.count,end);
    farm.dispose();farm.dispose();
    assert.equal(getReleased(),4);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Samjigang rice and fish',tris,'triangles',bytes,'bytes',steps,'footfalls');
  }
  {
    const {x,z,angle}=migok,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const label='미곡농장',pin=world.north.places.find(p=>p.name===label);
    assert.equal(pin?.en,'Migok Farm');
    assert.ok(Math.hypot(pin.x-x,pin.z-z)<.01);
    const [px,pz,yaw]=world.north.view(label,x,z),[ax,az]=point(-19.12,.68);
    assert.ok(Math.hypot(px-ax,pz-az)<.01 && Math.abs(yaw+270.218*Math.PI/180)<.001);
    // Leave generic roadside furniture outside this short entrance intact.
    const poles=[[-56,3.6],[98,-9.5],[-32,3.65],[112,-3.6],[251,3.61]].map(([u,v])=>{
      const [x,z]=point(u,v);
      return {x,z,tr:0};
    });
    assert.deepEqual(world.north.filterProps(poles),poles.slice(0,2));
    const create=(terrain=world.north.terrain)=>rice({T,scene,sites:[migok],terrain,collider});
    const real=Date.now;
    try{
      Date.now=()=>Date.UTC(2026,9,12);
      const view=create();
      await view.ready;
      assert.equal(scene.children.length,1);
      const {tris,bytes,getReleased}=measure(scene);
      const {geometry,material:{map}}=scene.children[0];
      assert.ok(tris<20000 && bytes<2e6);
      assert.equal(geometry.drawRange.count/3,tris);
      // A grazing view used to reveal the through road under the soil.
      for(const [key,value] of Object.entries(roadDepth))assert.equal(scene.children[0].material[key],value);
      const count=collider.extra.length;
      assert.equal(count,base+16);
      const solid=(u,v)=>{
        const [x,z]=point(u,v);
        return !!collider.push({x,z},.25,heightAt(x,z)+.611);
      };
      assert.ok(solid(10.26,4.15)&&solid(0,-3.91)&&solid(0,3.91));
      assert.ok(solid(.79,-8.811-5.096*.346));
      let steps=0;
      for(const d of [-2.29,-1,0,1,2.29]){
        let last;
        for(let u=-35;u<=257;u+=.313){
          const [x,z]=point(u,d),y=surfaceAt(x,z);
          assert.ok(coverAt(x,z)!==3&&!collider.push({x,z},.397,y+.61),'Lane blocked '+[u,d]);
          assert.ok(last==null||Math.abs(y-last)<.193,'Step '+[u,d]);
          last=y;steps++;
        }
      }
      assert.ok(solid(119.645,-6.165)&&solid(206.978,-6.165));
      // The farm accesses include the two gaps in the irrigation banks.
      for(const u of [44.4,117.3,205.2]){
        for(let v=-96;v<=103;v+=.41)assert.ok(!solid(u,v),'Bund blocked '+[u,v]);
      }
      const change=month=>{
        Date.now=()=>Date.UTC(2026,month-1,0,15);
        view.watch();
        const version=map.version;
        view.watch();
        assert.equal(map.version,version);
        return geometry.drawRange.count/3;
      };
      const winter=change(12);
      assert.ok(winter<tris-5000);
      assert.equal(collider.extra.length,count-3);
      assert.ok(!solid(.79,-8.811-5.096*.346));
      assert.ok(solid(10.26,4.15));
      const soil=map.image.data.slice();
      assert.equal(change(5),winter);
      assert.notDeepEqual(map.image.data,soil);
      // The shoots break the horizon into clumps, with daylight between
      // them. Read across the same strip at seedling and mature height.
      const shoots=y=>{
        let patches=0,filled=false;
        for(let x=4;x<412;x++){
          const leaf=map.image.data[((255-y)*512+x)*4+3]>0;
          if(leaf&&!filled)patches++;
          filled=leaf;
        }
        return patches;
      };
      assert.equal(shoots(16),0);
      assert.ok(shoots(26)>=12);
      const summer=change(7);
      assert.ok(shoots(16)>=12);
      const ripe=change(9);
      assert.ok(summer>winter&&ripe>summer&&tris>ripe);
      assert.equal(collider.extra.length,count);
      assert.equal(change(10),tris);
      assert.ok(solid(.79,-8.811-5.096*.346));
      releaseOwned(view,geometry);
      assert.equal(getReleased(),3);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      const late=create(()=>Promise.resolve(null));
      late.dispose();await late.ready;
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
      console.log('[PASS] Migok farm lane',tris,'triangles',winter,'winter',bytes,'bytes',steps,'footfalls');
    }finally{ Date.now=real; }
  }
  {
    const {x,z,spans}=chongjinLake;
    const at=(i,u,v=0)=>{
      const [a,b,angle]=spans[i],t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
      return [249000+a+u*c-v*s,-468000+b+u*s+v*c];
    };
    const label='청진청년공원 호수',pin=world.north.places.find(p=>p.name===label);
    const [px,pz,yaw]=world.north.view(label,x,z),[ax,az]=at(0,-17.72);
    assert.equal(pin?.en,'Chongjin Youth Park Lake');
    assert.ok(Math.hypot(px-ax,pz-az)<.01 && Math.abs(yaw+229.481*Math.PI/180)<.001);
    assert.ok(Math.hypot(pin.x-ax,pin.z-az)<.01);
    assert.notEqual(coverAt(px,pz),3);
    const create=(terrain=world.north.terrain)=>waterfront({T,scene,sites:[chongjinLake],terrain,collider});
    const view=create();
    await view.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    const {geometry,material:{map}}=scene.children[0];
    assert.ok(tris<20000 && bytes<2e6);
    assert.equal(geometry.drawRange.count/3,tris);
    assert.equal(view.walks.length,4);
    // All three islands were wet. Test their high ground and the
    // two channels separately so that they cannot become one peninsula.
    const samples=[[235,386],[309,498],[455,564]];
    for(const [a,b] of samples){
      assert.equal(coverAt(249000+a,-468000+b),2);
      assert.ok(heightAt(249000+a,-468000+b)>2.35);
    }
    for(const [a,b]of [[264,450],[383,527],[314,396]]){
      assert.equal(coverAt(249000+a,-468000+b),3);
      assert.ok(heightAt(249000+a,-468000+b)<1.4);
    }
    const count=collider.extra.length;
    let steps=0;
    for(let i=0;i<spans.length;i++){
      const [,,,a,b,w]=spans[i];
      for(const d of [-.67,0,.67]){
        let last;
        for(let u=a-3;u<(i?b+3:39.46);u+=.217){
          const [p,q]=at(i,u,d);
          const h=view.surface.floor(p,q)??surfaceAt(p,q);
          assert.ok(h>2.32,'Low approach '+[i,u,d,h]);
          assert.ok(heightAt(p,q)<h+.035,'Buried deck '+[i,u,d,h]);
          assert.ok(last==null||Math.abs(h-last)<.158,'Deck step '+[i,u,d,h,last]);
          assert.ok(!collider.push({x:p,z:q},.364,h+.65),'Blocked bridge '+[i,u,d]);
          assert.ok(!trees.some(([x,z])=>Math.abs(x-p)<1.1&&Math.abs(z-q)<1.1),'Trunk at '+[i,u,d]);
          steps++;last=h;
        }
      }
      for(const f of [-1,1]){
        const [p,q]=at(i,(a+b)/2,f*(w-.131));
        assert.ok(collider.push({x:p,z:q},.27,3.4),'Missing rail '+[i,f]);
      }
    }
    const home=at(0,38.94);
    assert.equal(view.surface.floor(...home),2.89);
    assert.equal(view.surface.floor(...at(0,14.1,4.6)),undefined);
    const {treeSeason}=await import('../src/season.js');
    const season=(t,lat,y)=>{
      assert.equal(lat,41.78173);
      assert.equal(y,3);
      return treeSeason(t,lat,y);
    };
    view.watch(season,Date.UTC(2027,0,18));
    const winter=geometry.drawRange.count/3;
    assert.ok(winter>8800&&winter<tris-2300);
    assert.equal(collider.extra.length,count);
    const foliage=map.image.data.slice();
    view.watch(season,Date.UTC(2027,9,18));
    assert.notDeepEqual(foliage,map.image.data);
    assert.equal(geometry.drawRange.count/3,tris);
    view.watch(season,Date.UTC(2027,6,18));
    assert.deepEqual(foliage,map.image.data);
    releaseOwned(view,geometry);
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    assert.ok(!view.walks&&view.surface.floor(...home)==null);
    const late=create(()=>Promise.resolve(null));
    late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    console.log('[PASS] Chongjin lake',tris,'triangles',winter,'winter',bytes,'bytes',steps,'footfalls');
  }
  {
    const {createScenery,footways,trace}=await import('../public/app-ext/north-jungphyong-green.js');
    const site=jungphyongGreen;
    const visit=(terrain=world.north.terrain)=>createScenery({T,scene,collider,terrain,sites:[site]});
    const green=visit();
    await green.ready;
    const {tris,bytes,getReleased}=measure(scene,false);
    const mesh=scene.children[0];
    mesh.updateMatrixWorld();
    assert.ok(tris<=13200 && bytes<8e5 && collider.extra.length===base+28);
    const eye=new T.Raycaster(),down=new T.Vector3(0,-1,0);
    let feet=0;
    for(const way of footways){
      for(let i=0;i<=250;i++){
        const [u,v,c,s]=trace(way,i/250);
        for(const offset of [-.352,0,.352]){
          const x=site.x+u-s*offset,z=site.z+v+c*offset;
          const y=green.surface.floor(x,z)??surfaceAt(x,z);
          assert.ok(!collider.push({x,z},.364,y+.31));
          assert.notEqual(coverAt(x,z),3);
          if(i%7===1){
            eye.set(new T.Vector3(x,y+.42,z),down);
            const road=eye.intersectObject(mesh,false)[0];
            assert.ok(road && road.point.y-y<.071);
          }
          feet++;
        }
      }
    }
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/4;
      const x=site.x+55+5.17*Math.cos(a),z=site.z-79+5.17*Math.sin(a);
      assert.ok(collider.push({x,z},.24,green.surface.floor(x,z)+.77));
    }
    for(const [x,z] of [[232744.34,-443426.39],[232770.25,-443428.4]]){
      const clear=(u,v)=>{
        const a=x+u*.9983+v*.0584,b=z-u*.0584+v*.9983;
        return !collider.push({x:a,z:b},.376,heightAt(a,b)+.274);
      };
      for(let i=0;i<=114;i++)for(const d of [-.79,0,.79]){
        assert.ok(clear(1.262+d,-7.861-i*.081));feet++;
      }
      assert.ok(!clear(-6,-11.67) && !clear(6,-11.67));
    }
    const deck=()=>green.surface.floor(site.x+55,site.z-79);
    assert.ok(deck()>7);
    releaseOwned(green,mesh.geometry);
    assert.equal(getReleased(),2);
    assert.equal(deck(),undefined);
    assert.equal(collider.extra.length,base);
    assert.equal(scene.children.length,0);
    const late=visit(()=>Promise.resolve(null));
    late.dispose();
    await late.ready;
    assert.equal(scene.children.length,0);
    console.log('[PASS] Jungphyong lanes',tris,'triangles',bytes,'bytes',feet,'footfalls');
  }

  {
    const {sampleTri}=await import('../src/streamer.js');
    const {createScenery,stations}=await import('../public/app-ext/north-chongjin-track.js');
    const visit=(terrain=world.north.terrain)=>createScenery({T,scene,collider,terrain,sampleTri,sites:[chongjinLake]});
    const track=visit();
    await track.ready;
    assert.equal(scene.children.length,1);
    const {tris,bytes,getReleased}=measure(scene);
    const {geometry}=scene.children[0];
    assert.ok(tris<20000 && bytes<2e6);
    const line=stations(chongjinLake);
    let length=0,steps=0;
    const plant=(p,v)=>[249000+p.x-v*p.s,p.z-468000+v*p.c];
    for(let i=0;i<line.length;i++){
      const p=line[i],q=line[(i+1)%line.length];
      const segment=Math.hypot(q.x-p.x,q.z-p.z);
      assert.ok(segment>3.8 && segment<=4.15);
      length+=segment;
      for(const d of [-3.45,0,3.45]){
        const [x,z]=plant(p,d),[u,v]=plant(q,d);
        let last=surfaceAt(x,z);
        for(let j=0;j<=8;j++){
          const a=x+(u-x)*j/8,b=z+(v-z)*j/8,h=surfaceAt(a,b);
          assert.ok(h>2 && coverAt(a,b)!==3,'Lake over the track at '+p.m);
          assert.ok(Math.abs(h-last)<.16,'Step off the market road at '+p.m);
          assert.ok(!collider.push({x:a,z:b},.387,h+.673),'Blocked track at '+p.m);
          if(j%4===0)assert.ok(!trees.some(([x,z])=>(x-a)**2+(z-b)**2<1.44),'Trunk at '+p.m);
          last=h;steps++;
        }
      }
    }
    assert.ok(length>1200&&length<1300);
    // The west bank has a rail. Leave an opening at the northern street.
    const at=m=>{
      const [x,z]=plant(line.find(p=>p.m>=m),4.428);
      return !!collider.push({x,z},.248,heightAt(x,z)+.681);
    };
    assert.ok(at(847)&&!at(1151));
    // Each sand triangle lies in a single terrain plane or on a flat.
    // Without the cuts, the ground pokes up at the south and east bends.
    const {index,attributes:{position,uv}}=geometry;
    let checked=0;
    for(let i=0;i<index.count;i+=3){
      if(uv.getX(index.getX(i))>=.62)continue;
      let x=0,y=0,z=0;
      for(let j=0;j<3;j++){
        const k=index.getX(i+j);
        x+=position.getX(k);y+=position.getY(k);z+=position.getZ(k);
      }
      const gap=y/3-heightAt(249000+x/3,-468000+z/3);
      assert.ok(Math.abs(gap-.059)<.001,'Sand height '+[x/3,z/3,gap]);
      checked++;
    }
    assert.ok(checked>600);
    const [px,pz,yaw]=chongjinLake.tack,theta=yaw*Math.PI/180;
    // The steps beside the stand end before the verge. The rider can
    // approach the saddle from the lane without clipping the footboard.
    const rail=(u,v)=>{
      const x=249000+px+u*Math.cos(theta)-v*Math.sin(theta);
      const z=-468000+pz+u*Math.sin(theta)+v*Math.cos(theta);
      return !!collider.push({x,z},.232,heightAt(x,z)+.37);
    };
    assert.ok(rail(-.845,.183)&&rail(.87,.765));
    assert.ok(!rail(-.845,.961)&&!rail(.7,1.633));
    releaseOwned(track,geometry);
    assert.equal(getReleased(),3);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const late=visit(()=>Promise.resolve(null));
    late.dispose();await late.ready;
    assert.equal(scene.children.length,0);
    console.log('[PASS] Chongjin riding track',tris,'triangles',bytes,'bytes',Math.round(length),'m',steps,'footfalls');
  }
  // Leave while building the case or painting a sheet. A later frame
  // resuming the job must not attach the previous district's displays.
  const work=globalThis.__koopWork;
  try{
    let task;
    globalThis.__koopWork={run(job){task=job;}};
    const sandTask=beach({T,scene,collider,terrain:world.north.terrain,sites:[chongjinBeach]});
    await sandTask.ready;
    for(let i=0;i<5;i++)assert.ok(!task.next().done);
    sandTask.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const {createScenery:course}=await import('../public/app-ext/north-chongjin-track.js');
    const {sampleTri}=await import('../src/streamer.js');
    const sand=course({T,scene,collider,sampleTri,terrain:world.north.terrain,sites:[chongjinLake]});
    await sand.ready;
    for(let i=0;i<6;i++)assert.ok(!task.next().done);
    sand.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const crossing=waterfront({T,scene,collider,terrain:world.north.terrain,sites:[chongjinLake]});
    await crossing.ready;
    for(let i=0;i<7;i++)assert.ok(!task.next().done);
    crossing.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const riceTask=rice({T,scene,collider,terrain:world.north.terrain,sites:[migok]});
    await riceTask.ready;
    for(let i=0;i<6;i++)assert.ok(!task.next().done);
    riceTask.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const orchardTask=apples({T,scene,collider,terrain:world.north.terrain,sites:[kosan]});
    await orchardTask.ready;
    for(let i=0;i<8;i++)assert.ok(!task.next().done);
    orchardTask.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const plotsTask=beds({T,scene,collider,terrain:world.north.terrain,sites:[kitchenGardens]});
    await plotsTask.ready;
    for(let i=0;i<11;i++)assert.ok(!task.next().done);
    plotsTask.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const yardTask=yard({T,scene,collider,terrain:world.north.terrain,sites:[stockyard]});
    await yardTask.ready;
    for(let i=0;i<4;i++)assert.ok(!task.next().done);
    yardTask.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const fields=furrows({T,scene,terrain:world.north.terrain,sites:[chimchon]});
    await fields.ready;
    for(let i=0;i<6;i++)assert.ok(!task.next().done);
    fields.dispose();
    assert.ok(task.next().done);
    assert.equal(scene.children.length,0);
    for(const steps of [0,1,3,4]){
      const display=hut({T,scene,collider,sites:[chimchon]});
      for(let i=0;i<steps;i++)assert.ok(!task.next().done);
      display.dispose();
      assert.equal(task.next().done,true);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }
    for(const steps of [0,1,11,24,45]){
      const plan=guide({T,scene,collider,sites:museumPlan});
      for(let i=0;i<steps;i++)assert.ok(!task.next().done);
      plan.dispose();
      assert.equal(task.next().done,true);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }
    for(const steps of [0,1,3,5]){
      const box=mail({T,scene,collider,sites:postBoxes.slice(0,1)});
      for(let i=0;i<steps;i++)assert.ok(!task.next().done);
      box.dispose();
      assert.equal(task.next().done,true);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }
    for(const steps of [0,1,6,10,12,15]){
      const lot=parking({T,scene,collider,sites:[cycleLots[0]]});
      for(let i=0;i<steps;i++)assert.ok(!task.next().done);
      lot.dispose();
      assert.equal(task.next().done,true);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }
    for(const steps of [0,1,2,4,5]){
      const stand=posters({T,scene,collider,sites:posterSites.slice(0,1)});
      for(let i=0;i<steps;i++)assert.ok(!task.next().done);
      stand.dispose();
      assert.equal(task.next().done,true);
      assert.equal(scene.children.length,0);
      assert.equal(collider.extra.length,base);
    }
  }finally{
    if(work===undefined)delete globalThis.__koopWork;
    else globalThis.__koopWork=work;
  }
  // Hyesan. Check the walking surface, fan fold, silk and footsteps
  // on the same rendered rig that the north loader attaches.
  {
    const {x,z,y,angle}=artsTheatre,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v});
    const pos=at(-19.54,57),mid=at(-19.54,51.34);
    const make=()=>fanSquare({T,scene,sites:[artsTheatre]});
    const saved=globalThis.matchMedia,media={matches:false};
    globalThis.matchMedia=()=>media;
    const view=make();
    try{
      const tread=()=>view.surface.floor(mid.x,mid.z);
      assert.equal(tread(),undefined);
      await view.ready;
      assert.ok(Math.abs(tread()-y-.109)<1e-5);
      const passage=at(0,49);
      assert.equal(view.surface.floor(passage.x,passage.z),undefined);
      const paving=scene.getObjectByName('KP Hyesan theatre paving');
      const group=scene.getObjectByName('KP Hyesan fan dance');
      const still=measure(paving,false,false,true),live=measure(group,false,false,true);
      const tris=still.tris+live.tris,bytes=still.bytes+live.bytes;
      assert.ok(tris<22600&&bytes<980000);
      const {skinIndex,skinWeight,color}=group.geometry.attributes;
      for(let i=0;i<skinWeight.count;i++){
        assert.equal(skinWeight.array[4*i]+skinWeight.array[4*i+1],255);
      }
      const bones=group.skeleton.bones;
      const joint=Object.fromEntries(bones.map(b=>[b.name,b]));
      const p=new T.Vector3(),q=p.clone(),base=p.clone();
      let wide=0,narrow=1,contacts=0;
      view.watch({k:'summer'},11);
      for(let i=0;i<=288;i++){
        view.frame(i*1000/15,pos);
        assert.ok(group.visible);
        let ground=Infinity;
        for(const side of [-1,1]){
          const arm=joint['2sleeve'+side],hand=joint['2hand'+side],shoe=joint['2shoe'+side];
          p.set(0,-.273,0).applyMatrix4(arm.matrixWorld);
          assert.ok(p.distanceTo(q.setFromMatrixPosition(hand.matrixWorld))<1e-6);
          for(const h of [-.073,.171]){
            ground=Math.min(ground,p.set(0,0,h).applyMatrix4(shoe.matrixWorld).y);
          }
        }
        assert.ok(Math.abs(ground-.109)<.001);
        for(let j=0;j<17;j++){
          const r=fanAngle(j);
          p.set(-.432*Math.sin(r),.432*Math.cos(r),0).applyMatrix4(joint['2rib'+j].matrixWorld);
          if(!j)base.copy(p);
          else if(j===16){
            wide=Math.max(wide,p.distanceTo(base));narrow=Math.min(narrow,p.distanceTo(base));
          }
        }
        for(let j=0;j<10;j++){
          p.set(0,-.102*j,0).applyMatrix4(joint['2bow'+j].matrixWorld);
          assert.ok(p.y>.13);
          if(j)assert.ok(Math.abs(p.distanceTo(q)-.102)<1e-6);
          q.copy(p);
        }
        const gap=joint['5hand1'].position.distanceTo(joint['5hand-1'].position);
        assert.ok(gap>=.05099);
        if(gap<.0515)contacts++;
      }
      assert.ok(wide>.8&&narrow<.5&&contacts>0);
      media.matches=true;
      view.frame(20500,pos);
      const pose=()=>bones.map(b=>b.matrixWorld.elements.slice());
      const frozen=pose();
      view.frame(21700,pos);
      assert.deepEqual(pose(),frozen);
      for(let i=0;i<80;i++)view.frame(22000+i*40,at(-35+i*.399,51.34));
      assert.ok(color.updateRanges.length<=7);
      view.frame(25900,mid);
      for(let i=0;i<skinIndex.count;i++){
        const near=bones[skinIndex.getX(i)].name.startsWith('2');
        assert.equal(color.array[4*i+3],near?0:65535);
      }
      view.frame(26100,at(-19.54,140));assert.ok(!group.visible);
      view.dispose();view.dispose();
      assert.equal(tread(),undefined);
      assert.equal(still.getReleased(),2);assert.equal(live.getReleased(),2);
      assert.ok(!paving.parent&&!group.parent);
      const pending=make();
      pending.dispose();await pending.ready;
      assert.ok(!scene.getObjectByName('KP Hyesan fan dance'));
      console.log('Hyesan theatre square',tris,'triangles,',bytes,'bytes');
    }finally{
      view.dispose();
      if(saved===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=saved;
    }
  }
  {
    const site=world.north.sites.find(p=>p.key==='hyesanStation');
    assert.ok(site);
    const open=()=>stationCarts({T,scene,sites:[site]});
    const handcarts=open();
    await handcarts.ready;
    const mesh=scene.getObjectByName('KP Hyesan freight lashings');
    const {tris,bytes,getReleased}=measure(scene,false);
    assert.ok(tris<20000&&bytes<2e6);
    assert.equal(mesh.position.x,site.x);
    assert.equal(mesh.position.y,site.y);
    assert.equal(mesh.position.z,site.z);
    const p=mesh.geometry.attributes.position;
    const a=site.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    // Each vertex belongs to one parked barrow. The centre one is empty.
    const spots=[[29.12,11.16,-1.19],[34.77,10.09,-.36],[-26.47,12.73,.9]];
    const hits=spots.map(()=>[0,0,0,0]);
    for(let j=0;j<p.count;j++){
      const u=p.getX(j)*c+p.getZ(j)*s,v=p.getZ(j)*c-p.getX(j)*s,y=p.getY(j);
      let owners=0;
      for(let i=0;i<spots.length;i++){
        const [x,z,t]=spots[i];
        const w=(u-x)*Math.cos(t)+(v-z)*Math.sin(t);
        const d=(v-z)*Math.cos(t)-(u-x)*Math.sin(t);
        if(Math.abs(w)>.697||d<-.812||d>2.008)continue;
        assert.ok(y>-.004&&y<(i===1?.91:1.667));
        if(y>1.39)hits[i][0]++;
        if(d>1.72)hits[i][1]++;
        if(Math.abs(Math.hypot(d,y-.351)-.34)<.009&&Math.abs(w)>.568)hits[i][w<0?2:3]++;
        owners++;
      }
      assert.equal(owners,1);
    }
    for(const [i,[high,grip,left,right]] of hits.entries()){
      assert.equal(high>0,i!==1);
      assert.ok(grip>20&&left>=36&&right>=36);
    }
    handcarts.dispose();handcarts.dispose();
    assert.equal(getReleased(),2);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,base);
    const work=globalThis.__koopWork;
    try{
      let resume;
      globalThis.__koopWork={async run(it){
        assert.ok(!it.next().done);
        await new Promise(r=>{resume=r;});
        assert.ok(it.next().done);
      }};
      const slow=open();
      slow.dispose();resume();await slow.ready;
      assert.equal(scene.children.length,0);
    }finally{
      if(work===undefined)delete globalThis.__koopWork;else globalThis.__koopWork=work;
    }
    console.log('[PASS] Hyesan freight',tris,'triangles',bytes,'bytes, 3 carts, 6 wheels');
  }
}finally{
  globalThis.fetch=savedFetch;
  if(savedDoc===undefined)delete globalThis.document;
  else globalThis.document=savedDoc;
}
console.log('KP poster cases',posterSites.length,'positions, max',most,'triangles,',largest,'geometry and texture bytes');
