// Metres. Keep the entrance available to on-foot navigation before
// streaming the geometry, even when the player is in another city.
export const home = 52;
export const run = .81;
export const front = 2.82;

export function frame(site) {
  const a = site.bearing*Math.PI/180, c = Math.cos(a), s = Math.sin(a);
  const [x,z] = site.offset;
  return {
    a, c, s,
    map: (u,v) => [x+u*c-v*s,z+u*s+v*c],
    local: (u,v) => [(u-x)*c+(v-z)*s,(v-z)*c-(u-x)*s],
  };
}

export function entryPlan(site) {
  const [lower,upper] = site.rows;
  const club = front + lower*run + 1.6;
  const back = club + upper*run + 3;
  const door = site.stop + home + back;
  const approach = site.approach ?? 26;
  const steps = site.steps ?? Math.ceil(approach/.41);
  return {club,back,door,approach,steps};
}

export function parkEntrance(site) {
  const {door,approach} = entryPlan(site);
  return frame(site).map(0,door+approach+.55);
}

// A district may contain a closed stadium among other buildings. Keep
// those buildings and their colliders when replacing just that one shell.
export function withParks(original,parks,heroes,toX,toZ) {
  const ids = new Set(parks.map(p=>p.id));
  const districts = new Map(parks.filter(p=>p.district).map(p=>[p.district,p]));
  const list = original.filter(m=>!ids.has(m.id)).map(m=>{
    const site=districts.get(m.id);
    if (!site) return m;
    const dx=toX(site.lon)-toX(m.lon), dz=toZ(site.lat)-toZ(m.lat);
    const keepWall = ({pts}) => !pts || Math.hypot(
      pts.reduce((s,q)=>s+q[0],0)/pts.length-dx,
      pts.reduce((s,q)=>s+q[1],0)/pts.length-dz) > 48;
    return {
      ...m,keepWall,coll:m.coll?.filter(keepWall),
      stripPark(scene) {
        const old=scene.getObjectByName(site.id);
        old?.removeFromParent();
        old?.traverse(o=>o.geometry?.dispose());
      },
    };
  });
  for(const park of parks) list.push({
    id:park.id, name:park.name, lat:park.lat, lon:park.lon, h:48, r:175,
    parkApron:parkEntrance(park), pinName:heroes.get(park.id)?.name,
    near:1950, pre:340, ev:720, park, coll:[], plat:[], kr:1,
    approxDims:true, approxFacade:true,
  });
  return list;
}

export async function loadPark(e,current,work,heightAt,footprints,coll,attach) {
  const {buildPark}=await import('./ballpark.js');
  if (!current()) return e;
  const visit=await work.run(buildPark(e.park));
  if (!visit) return e;
  if (!current()) { visit.dispose(); return e; }
  e.parkVisit=visit;
  e.nearGroup.add(visit.group);
  const y=heightAt && visit.elevation(e.x,e.z,heightAt);
  if (y!=null) e.nearGroup.position.y=e.y=y;
  e.footprints=footprints({...e,coll:visit.walls},e.y);
  coll?.addExtra(e.footprints);
  return attach(e);
}

export function clearPark(e,coll) {
  coll?.removeExtra(e.footprints);
  e.footprints=[];
  e.parkVisit.dispose();
  e.parkVisit=null;
}

// The adjacent Olympic stadium has its own shell and seat loader.
export function olympicSeating(seatView,work,syncGlb) {
  function clearSeating(e) {
    if (e.seating?.bowl) {
      e.glbMats.delete(e.seating.bowl.material);
      e.glbMats.delete(e.seating.seats.material);
      e.seating.dispose();
    }
    e.seating = null;
  }
  function updateSeating(e, camera, shown) {
    const local = seatView.subVectors(camera, e.nearGroup.position);
    if (local.lengthSq() > 300 ** 2) {
      if (e.seating) clearSeating(e);
      return;
    }
    if (!shown) return;
    // The stand is hidden by its own walls from the surrounding streets.
    const outside = local.y < 13 && (local.x / 122) ** 2 + (local.z / 141) ** 2 > 1;
    if (e.seating?.bowl) {
      e.seating.bowl.visible = !outside && local.lengthSq() < 240 ** 2;
      e.seating.update(local);
    } else if (!outside && !e.seating && local.lengthSq() < 265 ** 2) {
      const visit = e.seating = {};
      const current = () => e.seating === visit;
      import('./jamsil-seats.js').then(m => current() && work.run(m.stadiumSeats(current))).then(detail => {
        if (!detail) return;
        if (!current()) return detail.dispose();
        e.seating = detail;
        detail.bowl.visible = false;
        e.nearGroup.add(detail.bowl, detail.seats);
        e.glbMats.add(detail.bowl.material).add(detail.seats.material);
        syncGlb(e);
      }).catch(console.warn);
    }
  }
  return {clearSeating,updateSeating};
}
