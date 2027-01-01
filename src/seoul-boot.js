import { setPlateFinish } from './fleet/finish-values.js';
import { startBuffer, startJson } from './steady-fetch.js';
import { assetUrl, setStreamerShaders } from './streamer.js';
import { decodeMapRoads, tileKeys, unpackChunkIndex } from './chunk-format.js';
import {
  SEOUL_DONGS_URL, WORLD_STATIC_URL, SEOUL_DISTRICT_BOUNDARIES_URL,
  setSeoulDongs, setSeoulDistricts, setLandmarkDemY, setSeoulHeroLandmarks, setSeoulDistrictBoundaries,
} from './districts.js';
import { setTodPresets, setSkyFrag } from './environment.js';
import { setHanBridgeNames, setHanWaterShader, HAN_RIVER_URL, setHanRiverData } from './hanriver.js';
import { CHEONGGYE_URL, setCheonggyeData } from './cheonggyecheon.js';

export const getJ = (u, m = 'json') => (m === 'json' ? startJson : startBuffer)(u);

export function loadSeoulBootData(boot) {
  return Promise.all([
    getJ(assetUrl('chunks/manifest.json')).then(m => (m.chunksP && (m.chunks = unpackChunkIndex(m.chunksP), delete m.chunksP), m.tileKey = tileKeys(m, m.chunks), delete m.tileKeys, m)).then(m => m.mapRoadsBin ? getJ(assetUrl('chunks/' + m.mapRoadsBin), 'arrayBuffer').then(b => (m.mapRoads = decodeMapRoads(new Uint8Array(b)), delete m.mapRoadsBin, m)) : m),
    // The road shader and the worker's packed paint bits must change together.
    getJ(assetUrl('data/streamer-shaders.json') + '?paint=27').then(s => { boot.ui = s.ui; setStreamerShaders(s); setPlateFinish(s.plate); setHanWaterShader(s.hanWater); setSkyFrag(s.skyFrag); }),
    getJ(SEOUL_DONGS_URL).then(setSeoulDongs),
    getJ(WORLD_STATIC_URL).then(j => {
      boot.worldStatic = j; setSeoulDistricts(j.districts); setLandmarkDemY(j.landmarkDemY);
      setSeoulHeroLandmarks(j.heroLandmarks); setTodPresets(j.todPresets); setHanBridgeNames(j.hanBridgeNames);
    }),
    getJ(HAN_RIVER_URL).then(setHanRiverData),
    Promise.all([getJ(assetUrl(CHEONGGYE_URL)), getJ(assetUrl('data/seongbukcheon.json'))]).then(d => setCheonggyeData(...d)).catch(e => console.warn(e)),
    getJ(SEOUL_DISTRICT_BOUNDARIES_URL).then(setSeoulDistrictBoundaries).catch(e => console.warn(e)),
  ]);
}
