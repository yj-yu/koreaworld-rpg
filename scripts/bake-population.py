"""Build spatial detail tiles and the national clock from the four source shards.
Run at repository root with Python 3.12, DuckDB 2.0.1 and NumPy.
"""
from pathlib import Path
import gzip
import json
import re
import numpy as np
import duckdb

out = Path('public/population-v1')
out.mkdir(exist_ok=True)
origin = json.loads(Path('public/chunks/manifest.json').read_text())['origin']
db = duckdb.connect(config={'threads': 4, 'memory_limit': '6GB'})
for name in ('buildings', 'schools', 'homes', 'npcs'):
    suffix = '_*' if name == 'npcs' else ''
    db.execute(f"create view {name} as from 'data/npc-4m/{name}{suffix}.parquet'")
# Deterministic systematic sample within district and household size.
# Round down each stratum, then complete the exact quota with singleton homes.
db.execute("""
create table ranked as
select household_id,count_members,
row_number() over(partition by district,count_members order by md5(household_id::varchar), household_id) as rn
from homes join buildings using(building_id);
create table sample as select household_id from ranked where rn%10=0;
insert into sample select household_id from ranked where count_members=1 and rn%10<>0
order by md5(household_id::varchar), household_id
limit (select 400000-sum(count_members) from ranked join sample using(household_id))
""")
data = db.execute("""
select npc_id, name, age, sex='여자' as female, household_id, n.unit_no, count_members,
coalesce(spouse_id,0) as spouse, coalesce(mother_id,0) as mother, coalesce(father_id,0) as father,
home_building_id, coalesce(workplace_id,0) as workplace, (routine_seed%64)::integer as variant,
h.lon as x, h.lat as z, coalesce(w.lon,s.lon,h.lon) as dx,coalesce(w.lat,s.lat,h.lat) as dz,
coalesce(occupation,'') as job,h.dong as dong,coalesce(s.school_id,'') as school
from npcs n join sample using(household_id) join homes using(household_id)
join buildings h on n.home_building_id=h.building_id
left join buildings w on n.workplace_id=w.building_id left join schools s using(school_id)
order by npc_id
""").fetchnumpy()
N = 400000
assert len(np.unique(data['npc_id'])) == N
for key in ('spouse','mother','father'):
    assert np.isin(data[key], np.r_[0,data['npc_id']]).all()
meta = {'origin':origin,'count':N,'tiles':[]}
for key in ('job','dong','school'):
    labels, data[key] = np.unique(data[key],return_inverse=True)
    assert len(labels)<65536
    meta[key] = labels.tolist()
schools = dict(db.execute('select school_id,school_name from schools').fetchall())
meta['schoolName'] = [schools.get(i,'') for i in meta['school']]
assert meta['school'][0]==''
for axis,base,scale in [('x','lon',origin['kx']),('z','lat',-origin['kz'])]:
    for key in (axis,'d'+axis):
        data[key] = np.rint((data[key]-origin[base])*scale).astype('i')
# One byte per NPC. The high bits select local, employed, pupil or weekend worker.
# This script never writes the last one: run scripts/bake-work-hours.mjs afterwards.
# A person recorded as "formerly X, now looking for work" keeps a workplace in the
# source but has no job to go to (SEEKING in public/lib/kr-occupation.js).
seeking = np.array([bool(re.search(r'(?:^|[\s,(])구직(?:\s*중|자)?\s*\)?\s*$',j)) for j in meta['job']])[data['job']]
role = np.select([(data['workplace']>0)&~seeking,data['school']>0],[1,2],0)
clock = (role*64+data['variant']).astype('u1')
def write(path,buf):
    (out/path).write_bytes(gzip.compress(buf,compresslevel=3,mtime=0))
# A separate day-off code lets each household take a walk together.
# Keep weekday jobs and school starts independent.
family = ((data['household_id'].astype('uint64') * 2654435761 >> 26) & 63).astype('u1')
write('clock.bin',clock.tobytes()+family.tobytes())
# Little-endian columns, in the same order as decodeTile. Coordinates in world metres.
data['sexage'] = data['age']+128*data['female'].astype('i')
data['unit'] = data['unit_no']*8+data['count_members']
assert data['unit'].max()<65536
names = np.asarray(data['name'],dtype='<U4').view('<u4').reshape(N,4)
assert names.max()<65536
cols = [data[k].astype('<i4') for k in ('npc_id','x','z','dx','dz','household_id','spouse','mother','father','home_building_id','workplace')]
cols.insert(0,np.arange(N,dtype='<i4'))
cols += [data[k].astype('<u2') for k in ('job','dong','school','unit')]
cols += list(names.astype('<u2').T)+[data['sexage'].astype('u1')]
def tile(prefix):
    return (data[prefix+'x']//4000)*10000+data[prefix+'z']//4000
home,dest = tile(''),tile('d')
other = np.flatnonzero(home!=dest)
tiles = np.r_[home,dest[other]]
order = np.argsort(tiles,kind='stable')
rows = np.r_[np.arange(N),other][order]
ids,starts = np.unique(tiles[order],return_index=True)
for key,a,b in zip(ids,starts,np.r_[starts[1:],len(rows)]):
    gx,gz = divmod(int(key)+5000,10000)
    label = f'{gx}_{gz-5000}'
    meta['tiles'].append(label)
    write(label+'.bin',b''.join(col[rows[a:b]].tobytes() for col in cols))
write('index.bin',json.dumps(meta,ensure_ascii=False,separators=(',',':')).encode())
print(len(ids),'tiles',len(rows),'indexed anchors')
