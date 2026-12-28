import {readFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {sourceRoutes} from './atlas-build.mjs';
import {compareSnapshots,snapshot} from './checkpoint-diff.mjs';

const {values} = parseArgs({
  options:{
    before:{type:'string'},
    json:{type:'boolean'},
    help:{type:'boolean'}
  }
});

if (values.help) {
  console.log(`Before updating the public data
  node scripts/regional-pass/check-saves.mjs > previous.json
After regenerating the route packs
  node scripts/regional-pass/check-saves.mjs --before previous.json [--json]

Both inputs describe public checkpoints. Do not use player saves.
The exit code is 1 for a removed or redirected save position.
Coordinates within one arrival radius are listed for human review.`);
} else {
  const current = snapshot(sourceRoutes());
  if (!values.before) {
    console.log(JSON.stringify(current));
  } else {
    const text = readFileSync(values.before,'utf8').replace(/^\uFEFF/,'');
    const result = compareSnapshots(JSON.parse(text),current);
    if (values.json) {
      console.log(JSON.stringify(result,null,2));
    } else {
      console.log(result.previous,'previous routes,',result.current,'current,',result.unchanged,'unchanged');
      console.log(result.added.length,'added,',result.retired.length,'retired');
      for (const row of result.retired) console.log('Retired',row.id,row.checkpoints,'save positions');
      for (const row of result.changed) {
        for (const issue of row.problems) console.log('Check',row.id,JSON.stringify(issue));
        for (const edit of row.edits) console.log('Review',row.id,JSON.stringify(edit));
      }
      console.log(result.affectedSavePositions,'positions requiring migration review');
    }
    if (result.affectedSavePositions) process.exitCode = 1;
  }
}
