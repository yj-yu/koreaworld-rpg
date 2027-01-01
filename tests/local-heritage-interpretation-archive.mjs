import assert from 'node:assert/strict';
import { createInterpretation, setAudience, recordConsent, writePanel, recordFeedback, scoreInterpretation, migrateInterpretation } from '../public/journey/local-heritage/interpretation-model.js';
import { createInterpretationArchive, verifyInterpretationArchive, restoreInterpretationArchive } from '../public/journey/local-heritage/interpretation-archive.js';
let state = setAudience(createInterpretation(), '주민', '큰 글씨 설명표');
for (const id of state.siteIds) {
  state = recordConsent(state, id, true);
  state = writePanel(state, id, { title: '자료', body: '설명', source: '등록 자료' });
}
state = recordFeedback(state, state.siteIds[0], '접근성 검토', true);
const score = scoreInterpretation(state);
assert.equal(score.complete, true);
const archive = createInterpretationArchive(state, score);
assert.equal(verifyInterpretationArchive(archive), true);
assert.ok(restoreInterpretationArchive(archive, migrateInterpretation));
assert.equal(verifyInterpretationArchive({ ...archive, topic: '변조' }), false);\nassert.equal(verifyInterpretationArchive({ ...archive, panels: archive.panels.map((panel, i) => i ? panel : { ...panel, body: '변조' }) }), false);
console.log('local heritage interpretation archive: ok');
