// Standalone Unreal editor input. No engine, SDK, player code or install paths
// are needed to generate the pack. All float records are little endian.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readModel } from './gltf.mjs';
import { encodeMesh,toUE } from './ue-mesh.mjs';
import { inspect } from './catalog.mjs';
import { stageScene } from './stage.mjs';
import { packInput,readInput } from './editor-input.mjs';
import { meshCache,writeChanged } from './mesh-cache.mjs';
import { texturePack, surfaceCoordinates } from './ue-textures.mjs';
import { writeCurrents } from './current.mjs';
import { cookSkips } from './skip-table.mjs';
import { lightsFor,stoneLight } from './world/landmark-emission.mjs';
import { landmarkFinishes } from './world/landmark-finishes.mjs';
import { packSeason, treeKinds, treeModel } from './world/tree-art.mjs';
import { canopies, canopyName } from './world/canopy.mjs';
import { wornProp } from './world/wear-art.mjs';
import { landmarkDetail } from './world/landmark-art.mjs';
import { lobbySurface } from './world/tower-art.mjs';
import { officeBands,paneCoordinates } from './world/landmark-panes.mjs';
import { stadium, sangam, stadiumDetail } from './world/landmark-stands.mjs';
import { bindSeatedFans,casts } from './world/stand-fans.mjs';
import { domeSource } from './world/hall-inputs.mjs';
import { heritageDetail } from './world/heritage-art.mjs';
import { pineDetail } from './world/landmark-pines.mjs';
import { civicDetail } from './world/civic-fronts.mjs';
import { furnitureDetail } from './world/furniture-art.mjs';
import { bankGroups } from './world/bank-art.mjs';
import { windFarmGroups } from './world/wind-farms.mjs';
import { selectedMap } from './world/map-tiles.mjs';
import { groundcoverGroups } from './world/groundcover.mjs';
import { buildingFixtures,cabinetDetail } from './world/wall-unit-art.mjs';
import { northSeatArt } from './world/north-seat-art.mjs';
import { gyeongjuAsset,gyeongjuBase } from './world/gyeongju-base.mjs';
import { unitAsset } from './world/wall-units.mjs';
import { bankInstances } from './world/riparian.mjs';
import { libraryStyles,surfaceLibrary } from './world/surface-library.mjs';
export { encodeMesh,toUE };

// Count the same final variant references as the UE preflight, including
// overlays that reuse a base part and supporters that share one mould.
// Authored packages have no KWM stream. Count each on-disk mesh only once.
export function editorTotals(groups) {
  const files=new Set();
  let parts=0,triangles=0;
  for (const group of groups) for (const variant of group.variants) {
    for (const part of variant.parts) {
      files.add(part.name);
      ++parts;
      triangles+=part.indices/3;
    }
  }
  return {parts,triangles,meshes:files.size};
}

const root = fileURLToPath(new URL('../../', import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

// Hand-authored native art may use its own textures, materials and Nanite.
// Resolve an asset package by name only, never an arbitrary object or command.
export async function authoredVariant(rule, tier, base, id) {
  const sourceHash = sha(base);
  if (!['detail', 'ultra'].includes(tier) || rule?.baseSha256 !== sourceHash ||
      !/^\/Game\/KOOP\/Art\/(?:[A-Za-z0-9_]+\/)*[A-Za-z0-9_]+$/.test(rule.package) ||
      ![rule.license, rule.credit].every(s => typeof s === 'string' && s.trim()))
    throw Error('invalid or stale native asset override');
  const { bounds: [x, y, z, X, Y, Z] } = await inspect(base,id);
  return { tier, sourceHash, package: rule.package, license: rule.license, credit: rule.credit,
    min: toUE(x, y, Z), max: toUE(X, Y, z), parts: [] };
}

export async function exportUnreal(out, art = JSON.parse(readFileSync(new URL('unreal-variants.json', import.meta.url))), profile, extraTiles = []) {
  const national = profile ? await import('./world/landmarks.mjs') : null;
  const manifest = stageScene(out, national?.modelIds(profile,extraTiles));
  const sites=national?.selectedSites(profile,extraTiles) ?? [];
  const generated=new Map();
  const builders=sites.filter(({site})=>!site.glb && !site.park);
  const yards=new Map(builders.filter(p=>p.site.yard).map(({row})=>[row.asset,row.id]));
  const parks=sites.filter(({site})=>site.park);
  const gate=sites.find(({row})=>row.asset===stadium);
  if (gate) {
    const {gateKey}=await import('./world/landmark-gate.mjs');
    manifest.assets[stadium].base.gateCook=gateKey(gate.row.light.ramp);
  }
  for (const {row,site} of sites) {
    if (site.park) manifest.assets[row.asset]??={};
    if (site.parkCut) manifest.assets[row.asset].base.parkCut=site.parkCut;
  }
  if (builders.length) {
    const {proceduralModels}=await import('./world/procedural-landmarks.mjs');
    const build=await proceduralModels();
    for (const {row:{id,asset}} of builders) {
      if (manifest.assets[asset]) throw Error('Duplicate landmark model '+asset);
      const {glb,entry}=await build(id);
      generated.set(asset,glb);
      manifest.assets[asset]={base:entry};
    }
  }
  const displays=new Map();
  if (national) {
    const {displaySites}=await import('./world/display-sites.mjs');
    const {cookDisplays}=await import('./world/display-models.mjs');
    const tiles=new Set(extraTiles.map(t=>t.join('_')));
    const rows=displaySites().filter(s=>profile==='atlas' || tiles.has(s.placement.slice(0,2).join('_')));
    for (const {id,entry,glb,placement} of await cookDisplays(rows)) {
      if (manifest.assets[id]) throw Error('Duplicate street model '+id);
      generated.set(id,glb);
      manifest.assets[id]={base:entry};
      displays.set(id,placement);
    }
    if (rows.length) console.log('Stationary street displays',displays.size,'of',rows.length);
  }
  const pack = join(out, 'Unreal'), geom = join(pack, 'Meshes');
  mkdirSync(geom, { recursive: true });
  const textures = texturePack(pack);
  const {bindings,revisions} = landmarkFinishes(pack,sites);
  const cache = meshCache(out,{force:process.env.KOOP_REBUILD==='1',finishes:revisions});
  const rivers = [];
  const read = entry => {
    const bytes = readFileSync(join(out, 'data', entry.path));
    if (sha(bytes) !== entry.sha256) throw Error('invalid source digest');
    return bytes;
  };
  const product = { schema: 1, world: manifest.world, coordinates: ['north', 'east', 'up'], unit: 'cm',
    metadata: manifest.metadata, share: manifest.share, tiers: manifest.tiers, light: manifest.light, entrance: manifest.entrance,
    groups: [], layout: JSON.parse(read(manifest.props)), days: JSON.parse(read(manifest.replay)),
    ...await surfaceLibrary(pack) };
  // Regional landmark footings and wall fitting depend on the same map
  // as the walking session. Keep just its fingerprint in the local pack.
  if (profile==='atlas') product.mapSource=selectedMap();
  async function parts(id, tier, entry, category, input, prepared, lettering, fit) {
    const images = {};
    const doc = prepared ?? await readModel(input ?? read(entry),id,(uri,bytes)=>{ images[uri]=sha(bytes); });
    fit?.apply(doc);
    const source = doc.getRoot();
    if (source.listScenes().length !== 1 || source.listAnimations().length) throw Error('expected a static scene');
    // The district still owns all other buildings. Match stripPark on
    // the original node name instead of discarding a whole GLB.
    if (entry.parkCut) source.listNodes().find(n=>n.getName()===entry.parkCut)?.dispose();
    if (entry.gateCook) {
      const {appendGate,gatePaint}=await import('./world/landmark-gate.mjs');
      appendGate(doc,await gatePaint(),gate.row.light.ramp);
    }
    if (id==='centre') product.layout.banks=bankInstances(source.listScenes()[0],
      [...product.layout.instances,...product.layout.trees]);
    const parts = [], nodes = [];
    source.listScenes()[0].traverse(node => { nodes.push(node); });
    const lamps=category==='prop'?lightsFor(nodes):null;
    for (const node of nodes) {
      for (const prim of node.getMesh()?.listPrimitives() ?? []) {
        const mat = prim.getMaterial();
        const coords = surfaceCoordinates(prim);
        const surface = await textures(prim,coords,!!lettering);
        if (surface.maps && category === 'map') throw Error('map layers have dedicated shaders');
        const alpha = mat?.getAlphaMode() ?? 'OPAQUE';
        if (!['OPAQUE','MASK','BLEND'].includes(alpha) || (category === 'map' && alpha !== 'OPAQUE'))
          throw Error('Unsupported alpha mode ' + id);
        if (alpha === 'BLEND') surface.alpha = 'Blend';
        if (alpha === 'MASK') {
          const cutoff = mat.getAlphaCutoff();
          if (!(cutoff >= 0 && cutoff <= 1)) throw Error('Invalid mask cutoff ' + id);
          surface.alpha = 'Mask' + Math.round(cutoff*1000000);
        }
        // The unused tag channel can describe a window in the base GLB.
        // Authored tiers and all texture coordinates stay in the artist's control.
        const panes = category==='prop' && tier==='base' && surface.maps ?
          paneCoordinates(id,node,prim,coords) : undefined;
        if (panes) {
          surface.paneGrid=panes.paneGrid;
          if (panes.paneRail) surface.paneRail=panes.paneRail;
        } else if (category==='prop' && tier==='base' && surface.maps) {
          const bands=officeBands(id,node,prim,coords);
          if (bands) surface.officeBands=bands;
          else if (lobbySurface(id,node,prim,coords)) surface.lobby=true;
        }
        // Only the original places builder may bind the outdoor feed.
        // The park's spare channel selects a picnic group per triangle.
        const slot=tier==='base' && yards.has(id) && mat?.getExtras().yardSlot;
        if (slot) {
          if (panes || !Number.isInteger(slot) || slot<1 || slot>6) throw Error('Invalid outdoor part '+id);
          surface.yardSlot=slot;
          if (slot===5 && coords) {
            const mask=prim.getAttribute('TEXCOORD_1');
            if (coords.channels.length!==1 || mask?.getCount()!==prim.getAttribute('POSITION').getCount())
              throw Error('No spare picnic channel');
            coords.channels.push(mask);
          }
        }
        if (id.startsWith('exhibits/pond-') && node.getName()==='KP palace-pond-stone') {
          const ranges=prim.getAttribute('TEXCOORD_1');
          if (panes || coords?.channels.length!==1 || ranges?.getCount()!==prim.getAttribute('POSITION').getCount())
            throw Error('No spare garden channel');
          coords.channels.push(ranges);
        }
        if (lettering) {
          const {boardSurface}=await import('./world/board-models.mjs');
          if (panes || alpha!=='MASK' || !id.startsWith('exhibits/seoul-')) throw Error('Invalid shop lettering');
          boardSurface(node,prim,coords);
          surface.lettering=lettering;
        }
        const bytes = encodeMesh(node,prim,!!surface.maps,panes??coords,!!surface.alpha);
        const material = category === 'map' ? mat?.getName() : 'prop';
        if (!['prop','terrain','road','wall','shop','glass','det','water'].includes(material)) throw Error('unknown surface');
        const ior = mat?.getExtension('KHR_materials_ior')?.getIOR() ?? 1.5;
        const spec = mat?.getExtension('KHR_materials_specular');
        const specular = ((ior - 1) / (ior + 1)) ** 2 * (spec?.getSpecularFactor() ?? 1) / 0.08;
        const strength = mat?.getExtension('KHR_materials_emissive_strength')?.getEmissiveStrength() ?? 1;
        const indexCount = bytes.readUInt32LE(8);
        const part = { material, ...surface, sourceNode: node.getName(), vertices: bytes.readUInt32LE(4),
          indices: indexCount, recalcNormals: !prim.getAttribute('NORMAL'),
          roughness: mat?.getRoughnessFactor() ?? 0.8, metal: mat?.getMetallicFactor() ?? 0,
          specular, emission: (mat?.getEmissiveFactor() ?? [0, 0, 0]).map(v => v * strength), twoSided: mat?.getDoubleSided() ?? false,
          nanite: !lettering && material !== 'water' && alpha !== 'BLEND' && indexCount >= 1536 };
        if (libraryStyles.has(material)) part.libraryKey=product.libraryKey;
        if (lamps?.has(mat)) Object.assign(part,lamps.get(mat));
        if (stoneLight(id,tier,node,prim)) part.vertexLight='always';
        if ((generated.has(id) || entry.parkCook || entry.gateCook) && mat?.getExtras().lampRamp) {
          const {lampRamp,vertexLight}=mat.getExtras();
          part.lampRamp=lampRamp;
          if (vertexLight) part.vertexLight=vertexLight;
          part.emission=part.emission.map(c=>c*lampRamp[2]);
        }
        parts.push(part);
        if (material === 'water') rivers.push({ part, bytes });
        else saveMesh(part, bytes);
      }
    }
    if (!parts.length) throw Error('empty mesh ' + id);
    return { tier, sourceHash: entry.sha256, ...(Object.keys(images).length ? { images } : {}),
      ...(entry.parkCut ? {parkCut:entry.parkCut} : {}), ...(entry.parkCook ? {parkCook:entry.parkCook} : {}),
      ...(entry.gateCook ? {gateCook:entry.gateCook} : {}),
      ...(entry.groundHash && {groundHash:entry.groundHash}),
      credit: entry.credit ?? 'KO-OP', license: entry.license ?? 'Review LICENSE-DATA.md', parts };
  }
  function saveMesh(part, bytes) {
    // Hash the final UV channels. Different build settings must not alias a cached mesh.
    part.hash = sha(bytes);
    part.name = 'SM_1_' + part.material + (part.twoSided ? '_Both_' : '_Front_') +
      part.hash.slice(0, 24) + (part.maps ? '_P' + part.surfaceKey : '') + (part.alpha ? '_' + part.alpha : '');
    writeChanged(join(geom, part.name + '.kwm'), packInput(bytes));
  }
  for (const [id, entry] of [['centre', manifest.tile], ['context', manifest.context], ['banks', manifest.banks]]) {
    product.groups.push({ id, category: 'map', variants: [await parts(id, 'base', entry, 'map')] });
  }
  const channels = writeCurrents(rivers.map(({ bytes }) => bytes));
  for (const { part, bytes } of rivers) saveMesh(part, bytes);
  product.groups.push(...await bankGroups(parts));
  product.groups.push(...await groundcoverGroups(parts));
  if (national) {
    product.groups.push(...await buildingFixtures(parts));
    product.groups.push(...await northSeatArt(parts));
  }
  product.groups.push(...await windFarmGroups(parts));
  const season=packSeason();
  const fits=sites.length ? await (await import('./world/landmark-fit.mjs'))
    .landmarkFits(sites,id=>read(manifest.assets[id].base)) : new Map();
  console.log('Estimated surface drift, connected reaches:', channels);
  const writePlan=(id,data)=>writeChanged(join(geom,id+'.kst'),data);
  const fields=parks.length ? await (await import('./world/landmark-parks.mjs'))
    .cookParks(parks,parts,cache,writePlan) : new Map();
  for (const [id, assets] of Object.entries(manifest.assets)) {
    const variants = [];
    const fit=fits.get(id);
    const rules = art[id] ?? {};
    const field=fields.get(id);
    if (Object.keys(rules).some(k => !['detail', 'ultra'].includes(k))) throw Error('unknown native art tier for ' + id);
    // The tower has two verified GLBs. Bind each to the same terrain
    // before cache lookup. Check ownership across the full catalogue even
    // when this cook selected only a single inspection tile.
    const tower=id===gyeongjuAsset && !fit && !generated.has(id) && assets.base &&
      !assets.ultra && !Object.keys(rules).length && sites.some(s=>s.row.asset===id)
      ? {base:read(assets.base),detail:assets.detail && read(assets.detail)} : undefined;
    const podium=tower && await gyeongjuBase(national.locations,tower);
    for (const tier of manifest.tiers) {
      if (field && tier==='base') {
        if (!variants.some(v=>v.tier==='detail')) variants.push(field.detail);
        variants.push(field.base);
        continue;
      }
      if (rules[tier]) variants.push(await authoredVariant(rules[tier], tier, generated.get(id) ?? read(assets.base),id));
      if (assets[tier]) {
        try {
          const tierFit=podium?.get(tier) ?? (tier==='base' ? fit : undefined);
          const entry=tierFit ? {...assets[tier],groundHash:tierFit.hash} : assets[tier];
          const cached=cache.get(id,tier,entry);
          variants.push(cached ?? await parts(id,tier,entry,'prop',tower?.[tier] ?? generated.get(id),undefined,undefined,tierFit));
        }
        catch (error) { throw Error('Could not convert ' + id + ' ' + tier,{ cause:error }); }
      }
    }
    // Only additive overlays reuse the base. Heritage models, street
    // furniture and terrain-fitted replacements own their complete mesh.
    if (yards.has(id)) {
      try {
        const {addYardFinish}=await import('./world/yard-finish.mjs');
        await addYardFinish(yards.get(id),generated.get(id),variants,parts,cache);
      } catch (error) { console.warn('Keeping the outdoor base model',id,error.message); }
    }
    if (id.startsWith('models/heroes/') || id==='models/procedural/seokjojeon') {
      try {
        const {addSurvey}=await import('./world/palace-survey.mjs');
        await addSurvey(id,variants,()=>generated.get(id) ?? read(assets.base),parts,cache);
      } catch (error) { console.warn('Keeping the original palace',id,error.message); }
    }
    if (id==='exhibits/taebong/0') {
      try {
        const {addPavilion}=await import('./world/pavilion.mjs');
        await addPavilion(id,generated.get(id),variants,parts,cache);
      } catch (error) { console.warn('Keeping the original pavilion',id,error.message); }
    }
    if (id !== manifest.light && !assets.base?.parkCut && !generated.has(id) && !podium?.size && !variants.some(v => v.tier === 'detail')) {
      try {
        const hero=id.startsWith('models/heroes/');
        const at = variants.findIndex(v => v.tier === 'base');
        const fanCasts=national && id===stadium ? casts : 0;
        const overlay=hero && at>=0 && cache.frames(id,variants[at],fanCasts);
        let detail=overlay, cached=overlay, replacement=false;
        if (!detail && (id===stadium || id===sangam)) {
          const {doc,bytes,fans}=stadiumDetail(id,fanCasts>0);
          const seatPlan=sha(bytes);
          detail=await parts(id,'detail',{license:'CC-BY-SA-4.0',
            credit:'KO-OP (yj-yu/koreaworld-rpg), original stadium and estimated seating'},'prop',null,doc);
          if (detail.parts.length!==(fans?3:2)) throw Error('Unexpected stand layout');
          // The shared mould uses authored screen sizes. Nanite still
          // applies to the fixed terraces and to the building itself.
          detail.parts[1].nanite=false;
          detail.parts[1].seatPlan=seatPlan;
          if (fans) {
            // The last two slots always belong to the terraces and chair.
            const mould=detail.parts.pop();
            if (mould.sourceNode!=='Jamsil supporters') throw Error('Missing supporter mould');
            mould.nanite=false;
            detail.parts.unshift(mould);
            detail.supporters=fans;
          }
          detail.sourceHash=sha([assets.base.sha256,seatPlan,...(fans?[fans]:[]),...detail.parts.map(p=>p.hash)].join('/'));
          writeChanged(join(geom,seatPlan+'.kst'),bytes);
        } else if (!detail) {
          const original=hero ? read(assets.base) : null;
          const street=hero && id.endsWith('-street') ? sites.find(s=>s.row.asset===id)?.row : null;
          const made = hero ? await heritageDetail(id,original,fit) ??
            (street && await furnitureDetail(id,original,street,season,fit)) ?? await landmarkDetail(id,original) ??
            await pineDetail(id,original,fit,season) :
            treeKinds[id] ? await treeModel(id,season) :
            id===unitAsset ? await cabinetDetail(read(assets.base)) : await wornProp(id,read(assets.base));
          if (made) {
            const entry=fit ? {...made.entry,groundHash:fit.hash} : made.entry;
            cached=cache.get(id,'detail',entry);
            detail=cached ?? await parts(id,'detail',entry,'prop',made.glb);
            replacement=made.replacement;
          }
        }
        if (detail) {
          const base=variants[at];
          if (!cached && hero && !replacement) {
            detail.baseHash=base.sourceHash;
            detail.parts.unshift(...base.parts);
          }
          // Only the generated avenue tree has the normalized pivot and
          // paired bark/crown expected by the optional wind material.
          if (treeKinds[id]) for (const part of detail.parts) part.treeWind=true;
          variants.splice(at,0,detail);
          if (national && treeKinds[id] && !variants.some(v=>v.tier==='ultra')) {
            // The two cheaper models belong to this exact generated tree
            // and season. They are never additional world placements.
            const levels=[];
            const palettes=treeKinds[id]==='pine' ? [season] : canopies;
            for (const palette of palettes) {
              const home=canopyName(palette)===canopyName(season);
              const trunk=home?id:id+'-'+canopyName(palette);
              for (const level of home?['block','far']:['avenue','block','far']) {
                const key=level==='avenue'?trunk:trunk+'-'+level;
                const model=await treeModel(id,palette,level);
                const reused=cache.get(key,'base',model.entry);
                const item=reused ?? await parts(key,'base',model.entry,'prop',model.glb);
                if (level==='avenue') for (const part of item.parts) part.treeWind=true;
                levels.push({id:key,category:'prop',variants:[item]});
              }
            }
            product.groups.push(...levels);
          }
        }
        if (hero && at>=0) {
          const front=civicDetail(id,variants[at],product.libraryKey,
            p=>readInput(join(geom,p.name+'.kwm')),saveMesh);
          if (front) variants.splice(at,detail?1:0,front);
        }
      } catch (error) { console.warn('기본 모델 사용 / Keeping the plain model',id,error.message); }
    }
    if (id===unitAsset) for (const model of variants) for (const part of model.parts) part.fixtureTint=true;
    const finish=bindings.get(id);
    if (finish) await finish(id,variants,()=>read(assets.base));
    const group={ id, category: id === manifest.light ? 'studio' : 'prop', variants };
    if (displays.has(id)) group.display=displays.get(id);
    product.groups.push(group);
  }
  if (national) {
    const {stageBoards}=await import('./world/board-stage.mjs');
    const {stageHan}=await import('./world/han-stage.mjs');
    const tiles=profile==='atlas' ? undefined : new Set(extraTiles.map(t=>t.join('_')));
    const cells=await stageBoards(pack,tiles,cache,parts);
    const {groups:riverGroups,river}=await stageHan(tiles,cache,parts);
    if (river) product.river=river;
    for (const {reused,...group} of [...cells,...riverGroups]) product.groups.push(group);
    if (cells.length) console.log('Seoul sign cells',cells.length,'reused',cells.filter(c=>c.reused).length);
    if (river) console.log('Han River groups',riverGroups.length,'reused',riverGroups.filter(c=>c.reused).length);
    try {
      const {stagePools}=await import('./world/hangang-pools.mjs');
      const pools=await stagePools(tiles,cache,parts);
      product.groups.push(...pools);
      if (pools.length) console.log('Hangang outdoor pools',pools.length);
    } catch (error) { console.warn('Keeping the river without the outdoor pools',error.message); }
    // Region displays share the usual tile queue. Keep the browser's
    // existing lake surface wherever the pond plan requests the map.
    try {
      const {stageGardens}=await import('./world/palace-ponds.mjs');
      const gardens=await stageGardens(sites,parts,cache);
      product.groups.push(...gardens);
      if (gardens.length) console.log('Palace and shrine ponds',gardens.length);
    } catch (error) { console.warn('Keeping the original terrain and lakes',error.message); }
    // Keep the tour out of the street catalogue and actor transforms.
    if (manifest.assets[domeSource]) {
      try {
        const {domeGroup}=await import('./world/landmark-dome.mjs');
        const cooked=await domeGroup(parts,cache,writePlan,manifest.assets[domeSource].base.sha256);
        if (cooked) product.groups.push(cooked.group);
      } catch (error) { console.warn('Keeping only the outdoor stadium',domeSource,error.message); }
    }
    product.profile = profile;
    const placed = sites.map(({row})=>row);
    if (placed.some(row=>!manifest.assets[row.asset])) throw Error('Unresolved landmark model');
    product.landmarks = placed;
    console.log('Landmark placements',placed.length,'of',national.landmarks.length);
    const { stageActors } = await import('./world/models.mjs');
    const { stageLiveries } = await import('./world/transport-paint.mjs');
    product.liveries = await stageLiveries(pack,undefined,cache);
    const { stageDistricts } = await import('./world/district-paint.mjs');
    product.districtPaint = await stageDistricts(pack,undefined,cache);
    const { bindVehicle } = await import('./world/garage.mjs');
    const { suitId,bindFlight } = await import('./world/suit.mjs');
    const factory = new Map();
    const characters = await stageActors(encodeMesh,saveMesh,factory);
    const { actorFile, checkArt, decodeActor } = await import('./world/art.mjs');
    const actorRules = JSON.parse(readFileSync(new URL('variants.json', import.meta.url)));
    for (const group of characters) {
      const { id,variants } = group;
      const bindMotion = id===suitId ? bindFlight : bindVehicle;
      const base = variants[0], [{ name,hash }] = base.parts;
      const rules = art[id] ?? {};
      if (Object.keys(rules).some(k => !['detail','ultra'].includes(k))) throw Error('Unknown actor tier ' + id);
      const extra = [];
      for (const tier of ['ultra','detail']) {
        const glb = actorFile(join(root,'out/pc/actors'),id,tier);
        const generated = tier === 'detail' && !glb && factory.get(id);
        if (!glb && !rules[tier] && !generated) continue;
        const mesh = readInput(join(geom,name+'.kwm'));
        if (sha(mesh) !== hash) throw Error('Changed actor base ' + id);
        if (rules[tier]) {
          const rule = rules[tier], { min,max } = decodeActor(mesh);
          if (rule.baseSha256 !== hash || !/^\/Game\/KOOP\/Art\/(?:[A-Za-z0-9_]+\/)*[A-Za-z0-9_]+$/.test(rule.package) ||
              ![rule.license,rule.credit].every(s => typeof s === 'string' && s.trim()))
            throw Error('Invalid or stale actor package ' + id);
          extra.push({ tier, package:rule.package, license:rule.license, credit:rule.credit,
            sourceHash:base.sourceHash, min,max, parts:[] });
        }
        if (glb) {
          const rule = actorRules[id]?.[tier];
          const entry = await checkArt(rule,mesh,glb);
          const custom = await parts(id,tier,entry,'actor',glb);
          if (rule.motion !== undefined) {
            if (rule.motion !== 'factory') throw Error('Unknown model motion on '+id);
            bindMotion(id,custom.parts,factory.get(id));
          }
          extra.push(custom);
        } else if (generated) {
          const entry = await checkArt({ baseSha256:hash,license:base.license,
            credit:base.credit+', KO-OP tools/pc/world/'+(id===suitId?'suit':'garage')+'.mjs' },mesh,generated.glb);
          const detail = await parts(id,tier,entry,'actor',generated.glb);
          bindMotion(id,detail.parts,generated);
          extra.push(detail);
        }
      }
      variants.unshift(...extra);
    }
    product.groups.push(...characters);
    bindSeatedFans(product.groups,sha);
    const { fixtureGroups } = await import('./world/lamps.mjs');
    product.groups.push(...await fixtureGroups(parts,{native:art,models:actorRules,dir:join(root,'out/pc/actors')}));
    if (profile === 'atlas') {
      const known = new Set(product.groups.map(g => g.id));
      for (const id of Object.keys(art)) if (!known.has(id)) throw Error('Unknown native override '+id);
    }
    // The private game owns individual trees. Include only the two
    // source moulds and one shared seasonal sheet in the art pack.
    const {windbreakGroups}=await import('./world/windbreak-models.mjs');
    product.groups.push(...await windbreakGroups(parts));
    console.log('World movement models and poses:', characters.length);
  }
  const skips = cookSkips(product.metadata.shore);
  product.skipTable = sha(skips);
  if (profile==='atlas' && product.mapSource!==selectedMap()) throw Error('Map changed during PC artwork export');
  writeFileSync(join(pack, 'Skips.kws'), skips);
  writeChanged(join(pack, 'World.json'), JSON.stringify(product));
  const {hit,miss}=cache.finish();
  console.log('배경 모델 변환 / Scenery builds',miss,'of',hit+miss);
  const totals=editorTotals(product.groups);
  console.log('UE editor input:', product.groups.length, 'groups,', totals.parts, 'parts,',
    totals.triangles, 'source triangles,', totals.meshes, 'shared meshes');
  return product;
}

if (import.meta.main) {
  const { parseArgs } = await import('node:util');
  const { values } = parseArgs({ options:{ world:{type:'boolean'},atlas:{type:'boolean'},tile:{type:'string',multiple:true} } });
  if (values.world && values.atlas) throw Error('Choose one profile');
  const tiles = (values.tile ?? ['0,0','183,267','-41,449']).map(arg => {
    if (!/^-?\d+,-?\d+$/.test(arg)) throw Error('Expected --tile=east,south');
    const pair = arg.split(',').map(Number);
    if (!pair.every(Number.isSafeInteger)) throw Error('Invalid tile');
    return pair;
  });
  if (values.tile && !values.world) throw Error('Use --tile with --world');
  await exportUnreal(join(root,'out/pc-ue'),undefined,values.atlas ? 'atlas' : values.world ? 'world' : undefined,tiles);
}
