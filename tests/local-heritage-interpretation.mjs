import assert from 'node:assert/strict';
import { audiences, formats, createInterpretation, setAudience, recordConsent, writePanel, recordFeedback, scoreInterpretation, migrateInterpretation } from '../public/journey/local-heritage/interpretation-model.js';

let state = createInterpretation(['seoul-bukchon', 'suwon-hwaseong', 'jeonju-hyanggyo']);
state = setAudience(state, audiences[0], formats[1]);
for (const id of state.siteIds) {
  state = recordConsent(state, id, true);
  state = writePanel(state, id, { title: '자료 제목', body: '등록 자료와 가상 대사를 구분한 설명', source: '등록 자료' });
}
state = recordFeedback(state, 'seoul-bukchon', '접근성 검토', true);
assert.equal(scoreInterpretation(state).complete, true);
assert.equal(scoreInterpretation(state).score, 100);
assert.equal(migrateInterpretation({ siteIds: ['bad'] }).siteIds.length, 3);
console.log('local heritage interpretation: ok');
