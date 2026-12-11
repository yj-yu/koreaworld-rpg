#!/usr/bin/env python3
# 전국 페르소나 표본 받기: nvidia/Nemotron-Personas-Korea (CC BY 4.0)에서 시군구마다 고정 표본을 뽑아 JSONL로 쓴다.
# Hugging Face에 닿는 곳(노트북 등)에서 돌린다. 클라우드 세션은 huggingface.co가 막혀 있을 수 있다.
#   pip install huggingface_hub pyarrow
#   python3 scripts/fetch-nemotron-korea.py --per 300 --out /tmp/npk-korea.jsonl [--revision <커밋>]
# 표본은 uuid 해시가 가장 작은 N개라서 다시 돌려도 같다(같은 리비전이면). 전체 파일은 저장소에 넣지 않는다.
# 다음 단계: node scripts/bake-korea-personas.mjs --input /tmp/npk-korea.jsonl
import argparse, hashlib, heapq, json, sys

COLS = ['uuid', 'persona', 'professional_persona', 'family_persona', 'cultural_background', 'hobbies_and_interests',
        'career_goals_and_ambitions', 'sex', 'age', 'marital_status', 'military_status', 'family_type', 'housing_type',
        'education_level', 'bachelors_field', 'occupation', 'district', 'province', 'country']

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--per', type=int, default=300)
    ap.add_argument('--out', default='/tmp/npk-korea.jsonl')
    ap.add_argument('--revision', default=None)
    a = ap.parse_args()
    from huggingface_hub import HfApi, hf_hub_download
    import pyarrow.parquet as pq
    api = HfApi()
    info = api.dataset_info('nvidia/Nemotron-Personas-Korea', revision=a.revision)
    rev = info.sha
    files = sorted(f.rfilename for f in info.siblings if f.rfilename.endswith('.parquet'))
    if not files:
        sys.exit('no parquet files found')
    keep = {}  # district -> heap of (-hash, row)
    n = 0
    for f in files:
        p = hf_hub_download('nvidia/Nemotron-Personas-Korea', f, repo_type='dataset', revision=rev)
        pf = pq.ParquetFile(p)
        cols = [c for c in COLS if c in pf.schema_arrow.names]
        for b in pf.iter_batches(columns=cols, batch_size=20000):
            for r in b.to_pylist():
                n += 1
                h = int(hashlib.sha1(str(r['uuid']).encode()).hexdigest()[:12], 16)
                q = keep.setdefault(r.get('district') or '?', [])
                if len(q) < a.per:
                    heapq.heappush(q, (-h, r['uuid'], r))
                elif -q[0][0] > h:
                    heapq.heapreplace(q, (-h, r['uuid'], r))
        print(f, n, file=sys.stderr)
    with open(a.out, 'w', encoding='utf-8') as o:
        o.write(json.dumps({'_meta': {'dataset': 'nvidia/Nemotron-Personas-Korea', 'revision': rev, 'license': 'CC-BY-4.0', 'rows_seen': n, 'per': a.per}}, ensure_ascii=False) + '\n')
        for d in sorted(keep):
            for _, _, r in sorted(keep[d], key=lambda x: -x[0]):
                o.write(json.dumps(r, ensure_ascii=False) + '\n')
    print('districts', len(keep), 'rows', sum(len(v) for v in keep.values()), 'revision', rev, file=sys.stderr)

if __name__ == '__main__':
    main()
