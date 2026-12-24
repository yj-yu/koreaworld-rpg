"""Update just the authored portions of a landmark in the shared catalogue."""
import json
from pathlib import Path


def clean(value):
    if isinstance(value, dict):
        return {k: clean(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [clean(v) for v in value]
    if isinstance(value, float):
        return int(value) if value.is_integer() else round(float(value), 8)
    return value


def sync_site(key, update, write=False):
    """Check by default. Preserve every byte outside the chosen landmark."""
    path = Path(__file__).resolve().parents[2] / 'public/data/landmarks-meta.json'
    text = path.read_bytes().decode('utf-8')
    row_start = text.index('{"id":"' + key + '",')
    far_start = text.index('"' + key + '":[') + len(key) + 3
    decode = json.JSONDecoder().raw_decode
    row, row_end = decode(text, row_start)
    shapes, far_end = decode(text, far_start)
    update(row, shapes)
    changes = []
    for start, end, value in ((row_start, row_end, row), (far_start, far_end, shapes)):
        value = clean(value)
        if value != json.loads(text[start:end]):
            changes.append((start, end, json.dumps(value, ensure_ascii=False, separators=(',', ':'))))
    if not changes:
        return
    if not write:
        raise ValueError(f'{key} bounds have changed. Check them and rerun with --update-site.')
    for start, end, replacement in sorted(changes, reverse=True):
        text = text[:start] + replacement + text[end:]
    path.write_bytes(text.encode('utf-8'))
