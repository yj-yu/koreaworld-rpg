// Offline discovery. The catalogue describes requests but is never executed.
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { values: flags } = parseArgs({
  options: {
    layer: { type: 'string' }, field: { type: 'string' }, code: { type: 'string' },
    source: { type: 'string' }, lang: { type: 'string', default: 'en' },
    json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
  },
});
if (flags.help) {
  console.log(`node scripts/road-sources.mjs [--layer A2 [--field RoadType [--code 5]]]
                              [--source vworld-hdmap] [--lang en|ko] [--json]
Offline only. See docs/ROAD-SOURCES.md. 오프라인 도로 자료 사전.`);
  process.exit(0);
}
function check(ok, message) {
  if (!ok) {
    console.error(message);
    process.exit(1);
  }
}
const read = file => JSON.parse(readFileSync(new URL('../data/ngii/' + file, import.meta.url)));
const { layers } = read('hd-codes.json');
const { sources } = read('road-apis.json');
const lang = flags.lang;
check(['ko', 'en'].includes(lang), 'Use --lang ko or --lang en');
const layerId = flags.layer?.toUpperCase();
check(layerId === undefined || Object.hasOwn(layers, layerId), 'Available layers: ' + Object.keys(layers).join(' '));
check(!flags.field || layerId, '--field requires --layer');
check(flags.code === undefined || flags.field, '--code requires --field');
const layer = layers[layerId];
let field;
let code;
if (flags.field) {
  field = Object.keys(layer.fields).find(k => k.toLowerCase() === flags.field.toLowerCase());
  check(field, 'Available fields: ' + Object.keys(layer.fields).join(' '));
  if (flags.code !== undefined) {
    const table = layer.fields[field].codes;
    check(table && Object.hasOwn(table, flags.code), 'Unknown code. Preserve the source value for review.');
    code = table[flags.code];
  }
}
const selected = sources.filter(s => (!layer || s.layers.includes(layerId)) &&
  (flags.source === undefined || s.id === flags.source));
if (flags.source !== undefined) check(selected.length, 'No matching source. Run without --source for IDs.');
if (flags.json) {
  const definition = field ? layer.fields[field] : layer;
  console.log(JSON.stringify({ layerId, field, code: flags.code, definition: code ?? definition, sources: selected }, null, 2));
} else {
  if (layer) {
    console.log(layer.name, layer.wfs, layer.geometry);
    for (const [key, desc] of Object.entries(layer.fields)) {
      if (field && field !== key) continue;
      console.log(key, desc.table, desc.note?.[lang] ?? '');
      if (field) for (const [value, item] of Object.entries(desc.codes ?? {})) {
        if (!code || value === flags.code) console.log(' ', value, item[lang]);
      }
    }
  }
  for (const s of selected) {
    console.log([s.id, s.name[lang], s.kind, s.scope, s.authEnv].filter(Boolean).join(' | '));
    if (!flags.source) continue;
    console.log(s.provider[lang], s.access[lang]);
    console.log(s.limitations[lang]);
    for (const url of s.docs) console.log(url);
    for (const op of s.operations) {
      console.log(op.method, op.endpoint);
      console.log(' ', op.required.join(', '));
      console.log(' ', JSON.stringify(op.example));
      console.log(' ', op.notes[lang]);
    }
  }
}
