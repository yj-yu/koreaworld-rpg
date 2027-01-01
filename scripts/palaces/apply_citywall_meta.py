"""한양도성 성곽 구간 메타 반영: build/citywall/<id>.json, <id>.meta.json → world-static.json, landmarks-meta.json.

- heroLandmarks: hanyang-wall-<n> (exclusionPoly = 성벽 폭 버퍼, audit-conflicts --fix가 성벽 위 일반 청크 건물을 지운다)
- meta: glb, 충돌(곧은 구간 띠), 근거리 반경 = 구간 반경 + 500 m, approxDims (높이 5 m, 폭 2.4 m 추정)
- farShapes: 구간별 성벽 상자 (원거리 실루엣)
사용: python3 scripts/palaces/apply_citywall_meta.py
"""
import json, os, subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
import sys
sys.path.insert(0, os.path.dirname(__file__))
from walls import W  # WALL=hwaseong: 수원 화성
BUILD = os.path.join(ROOT, W['build'])
WS_PATH = os.path.join(ROOT, 'public/data/world-static.json')
LM_PATH = os.path.join(ROOT, 'public/data/landmarks-meta.json')
PREFIX = W['prefix']
STONE = 0xcfc8ba


def far_stone(height):
    """Approximate the texture and shade of Hanyang's sloping stonework in the distant boxes."""
    if PREFIX != 'hanyang-wall-':
        return STONE
    # Sections 13 and 16 have area-weighted vertex RGB 210,204,190.
    # Applying the shared stone texture in linear light yields 179,172,154.
    # These coarse boxes span the entire slope, taller than the 6.2 m wall.
    # Approximate ambient shade and stone coverage in a small palette.
    coverage = round(min(1.0, 6.2 / max(height, 0.1)) * 8) / 8
    shade = max(.45, (.125 + .295 * coverage) ** 0.5)
    r, g, b = (round(c * shade) for c in (179, 172, 154))
    return (r << 16) | (g << 8) | b


def seat_crest(heroes, dem, far):
    """Bridge the DEM resolution change under distant Hanyang silhouettes only."""
    if PREFIX != 'hanyang-wall-':
        return
    pieces = [[h['id'], h['lon'], h['lat'], dem[h['id']], far[h['id']]]
              for h in heroes if h['id'].startswith(PREFIX)]
    # Both grids use the game's triangle split. The overview is drawn 1.5 m
    # below its input. Only widen the earth below a high ridge where the
    # detailed ground contains it. Keep the wall ends and passages open.
    source = """
import {readFileSync as read} from 'node:fs';
import {decodeTerrainOverview,decodeTerrainTile} from './src/chunk-format.js';
import {sampleTri} from './src/streamer.js';
const {origin:o,terrain:t}=JSON.parse(read('public/chunks/manifest.json'));
const bin=file=>new Uint8Array(read('public/'+file)).buffer;
const ov=decodeTerrainOverview(bin(t.overview)),tiles=new Map(),out={};
for(const [id,lon,lat,y,rows] of JSON.parse(read(0))) {
  const x0=(lon-o.lon)*o.kx,z0=(o.lat-lat)*o.kz;
  out[id]=rows.map(([,cx,base,cz,w,,d,a])=>{
    const c=Math.cos(a),s=Math.sin(a),n=Math.ceil(w);
    let low=base;
    function sample(u,v){
      const x=x0+cx+u*c+v*s,z=z0+cz-u*s+v*c;
      const f=t.template.replace('{tx}',Math.floor(x/t.tileSize)).replace('{tz}',Math.floor(z/t.tileSize));
      if(!tiles.has(f))tiles.set(f,decodeTerrainTile(bin(f),1));
      const h=tiles.get(f);
      const fine=sampleTri(h.heights,h.n,h.n,h.x0,h.z0,h.cell,x,z,h.cover)-y;
      const coarse=sampleTri(ov.heights,ov.nx,ov.nz,ov.x0,ov.z0,ov.cell,x,z,ov.cover)-y-1.5;
      low=Math.min(low,coarse-.12,fine-.12);
      return fine;
    }
    for(let i=0;i<=n;i++)for(const v of [-d/2,0,d/2])sample(w*(i/n-.5),v);
    const gap=base-low;
    let run=0;
    if(gap>4){
      outer:for(let reach=Math.min(10,gap*.65);reach>.15;reach*=.5){
        const limit=low;
        for(let k=1;k<=16;k++){
          const q=k/16;
          for(let i=0;i<=n;i++)for(const sign of [-1,1]){
            const fine=sample(w*(i/n-.5),sign*(d/2+reach*q));
            if(fine<base+.15-gap*q){low=limit;continue outer;}
          }
        }
        run=reach;
        break;
      }
    }
    return [Math.floor(low*10)/10,run,gap>4];
  });
}
console.log(JSON.stringify(out));
"""
    grades = json.loads(subprocess.run(['node', '--input-type=module', '-e', source],
                        cwd=ROOT, input=json.dumps(pieces), text=True, capture_output=True, check=True).stdout)
    for i, _, _, _, boxes in pieces:
        banks = []
        for row, (bottom, run, steep) in zip(boxes, grades[i]):
            _, x, y, z, width, height, depth, ry, _ = row
            gap = round(y - bottom, 2)
            if not steep:
                row[2] = bottom
                row[5] = round(height + gap, 2)
                row[8] = far_stone(row[5])
                continue
            # The 4-sided frustum starts at 45 degrees. Its top fits inside
            # the stone and the lower face tapers into the actual hillside.
            span = round((width - .04) / 2**.5, 3)
            foot = round((depth + 2*run) / 2**.5, 3)
            crest = round((depth - .04) / 2**.5, 3)
            banks.append(['f', x, bottom, z, span, foot, span, crest,
                          round(gap + .05, 2), 4, ry, 0x32332d, 0, 0, False])
        boxes.extend(banks)
        # Match the compact numbers used by other landmark recipe checks.
        for box in boxes:
            for j, value in enumerate(box):
                if isinstance(value, float) and value.is_integer():
                    box[j] = int(value)


def main():
    ws = json.load(open(WS_PATH))
    lm = json.load(open(LM_PATH))
    heroes = [h for h in ws['heroLandmarks'] if not h['id'].startswith(PREFIX)]
    metas = [m for m in lm['meta'] if not m['id'].startswith(PREFIX)]
    far = {k: v for k, v in lm['farShapes'].items() if not k.startswith(PREFIX)}
    dem = {k: v for k, v in ws['landmarkDemY'].items() if not k.startswith(PREFIX)}
    ids = sorted((f[:-5] for f in os.listdir(BUILD) if f.endswith('.json') and not f.endswith('.meta.json')), key=lambda s: int(s[len(PREFIX):]))
    ids = [i for i in ids if os.path.exists(os.path.join(ROOT, f'public/models/heroes/{i}.glb')) and os.path.exists(os.path.join(BUILD, i + '.meta.json'))]
    data = {i: (json.load(open(os.path.join(BUILD, i + '.json'))), json.load(open(os.path.join(BUILD, i + '.meta.json')))) for i in ids}
    gus = [W['gu']] * len(ids) if W['kr'] else json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts/palaces/detect-gu.mjs')], input=json.dumps([[data[i][0]['lat'], data[i][0]['lon']] for i in ids]),
                                    capture_output=True, text=True, check=True).stdout)
    for i, gu in zip(ids, gus):
        d, m = data[i]
        heroes.append({'id': i, 'name': W['label'].format(i[len(PREFIX):]), 'gu': gu, 'lat': d['lat'], 'lon': d['lon'], 'h': round(max(6, m['top']), 1),
                       'exclusionRadius': round(d['r'] + 3), 'exclusionPoly': d['excl'], **({'kr': 1} if W['kr'] else {})})
        dem[i] = d['demY']
        metas.append({'id': i, 'r': round(d['r']), 'far': True, 'near': round(500 + d['r']), 'approxDims': True,
                      'glb': f'models/heroes/{i}.glb', 'ry': 0, 'coll': m['coll']})
        if not m['far']:  # 짧은 구간: 처음과 끝을 잇는 상자 하나 (farShapes는 빈 목록을 받지 않는다)
            import math
            (x0, z0, g0), (x1, z1, g1) = d['pts'][0], d['pts'][-1]
            a = math.atan2(z1 - z0, x1 - x0)
            m['far'] = [('b', (x0 + x1) / 2, min(g0, g1) - 0.5, (z0 + z1) / 2, max(2.0, math.hypot(x1 - x0, z1 - z0)), abs(g1 - g0) + 6.2, 2.4, -a)]
        far[i] = [['b', round(x, 1), round(y0, 2), round(z, 1), round(w, 1), round(h, 2), round(dd, 1), round(ry, 4), far_stone(round(h, 2))] for _, x, y0, z, w, h, dd, ry in m['far']]
    seat_crest(heroes, dem, far)
    # 기존 순서 유지 (뒤에 붙은 다른 히어로와 순서가 바뀌면 world-static diff가 수천 줄이 된다)
    from apply_palace_meta import merge_keep_order as mk
    ws['heroLandmarks'] = mk(ws['heroLandmarks'], [h for h in heroes if h['id'].startswith(PREFIX)], lambda h: h['id'], PREFIX)
    ws['landmarkDemY'] = {k: dem[k] for k in mk(list(ws['landmarkDemY']), [k for k in dem if k.startswith(PREFIX)], lambda k: k, PREFIX)}
    lm['meta'] = mk(lm['meta'], [m for m in metas if m['id'].startswith(PREFIX)], lambda m: m['id'], PREFIX)
    lm['farShapes'] = {k: far[k] for k in mk(list(lm['farShapes']), [k for k in far if k.startswith(PREFIX)], lambda k: k, PREFIX)}
    open(WS_PATH, 'w').write(json.dumps(ws, ensure_ascii=False, indent=2) + '\n')
    json.dump(lm, open(LM_PATH, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('wall heroes', len(ids))


if __name__ == '__main__':
    main()
