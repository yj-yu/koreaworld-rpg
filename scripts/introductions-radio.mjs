import assert from 'node:assert/strict';

export async function radioPlay({ p, press, find, check, reload }) {
  async function enter() {
    await press('city');
    await press('cityField');
    await press('fieldPair');
    await find('frameReveal').waitFor();
  }
  await enter();
  const initial = await find('frameCode').inputValue();
  await press('frameReveal');
  assert.equal(await find('frameCode').count(),0);
  await press('fieldSolo');
  await press('fieldPair');
  await find('frameReveal').waitFor();
  assert.equal(await find('frameAdvice').count(),0);
  async function radio() {
    await press('frameReveal');
    await press('frameAdvice');
    await check();
    await p.locator('[data-advice="yes"]').click();
    assert.equal(await find('frameCover').count(),0);
  }
  await radio();
  const packet = await find('frameCode').inputValue();
  assert.notEqual(packet,initial);
  await reload();
  await enter();
  await find('frameInput').fill(packet+'!');
  await press('frameRead');
  await find('frameInvalid').waitFor();
  await find('frameInput').fill(packet);
  await press('frameRead');
  assert.equal(await find('frameCode').inputValue(),initial);
  await press('frameApply');
  assert.equal(await find('frameCode').inputValue(),packet);
  await find('frameInput').fill(initial);
  await press('frameRead');
  assert.equal(await find('frameApply').count(),0);
  await press('frameDismiss');
  for (let n = 0; n < 6 && await find('frameReveal').count(); n++) await radio();
  await find('frameSolve').waitFor();
  await press('framePick1');
  await press('framePick2');
  await press('frameVerify');
  assert.ok(await find('frameVerify').isDisabled());
  await press('frameBack');
  await press('frameBack');
  await press('framePick2');
  await press('framePick5');
  await press('frameVerify');
  await find('frameDone').waitFor();
  await check();
  await press('frameRetry');
  await press('frameReset');
  assert.equal(await find('frameCode').inputValue(),initial);
  await find('frameLevel').selectOption('2');
  await find('frameArea').selectOption('24');
  await find('frameEdition').selectOption('2');
  await radio();
  await press('fieldSolo');
  assert.equal(await find('fieldDone').count(),0);
  assert.equal(await find('fieldIndex').count(),0);
}

export async function cupPlay({ press,find,check }) {
  await press('city');
  await press('cityField');
  await press('fieldPair');
  await press('cupEnter');
  await find('cupInput').fill('CUP1/invalid');
  await press('cupRead');
  await find('cupInvalid').waitFor();
  await press('cupStart');
  await check();
  const sequence = [[0,[2,3,5],[2,5]],[2,[0,3,2,4],[1,4]],[2,[2,3,4],[1,2]],
    [0,[2,4,5],[5,2]],[2,[0,3,2,4],[2,5]]];
  for (const [i,[mode,ids,answer]] of sequence.entries()) {
    if (i === 0) {
      await find('cupPlan').locator('summary').click();
      for (const j of [0,1,2,4]) await find('cupChoice'+j).selectOption('2');
      assert.ok(await find('cupApply').isDisabled());
      await find('cupChoice0').selectOption('0');
      assert.ok(await find('cupApply').isEnabled());
      await check();
      await press('cupApply');
    } else await press('cupTune'+mode);
    for (const id of ids) {
      await press('frameReveal');
      assert.equal(await find('frameAdvice').count(),0);
      await press('frameSend'+id);
    }
    if (i === 0) {
      await press('cupPause');
      await find('frameReveal').waitFor();
      await press('cupEnter');
      await find('frameSolve').waitFor();
    }
    for (const n of answer) await press('framePick'+n);
    await press('frameVerify');
    await press('cupAdvance');
  }
  await find('cupDone').waitFor();
  const code = await find('cupCode').inputValue();
  assert.match(code,/^CUP1\//);
  await press('cupStage1');
  await press('cupForward');
  await press('cupLast');
  await check();
  await press('cupList');
  await find('cupRaceBest').waitFor();
  await find('cupInput').fill(code);
  await press('cupRead');
  await find('cupPreview').waitFor();
  await press('cupRace');
  await find('cupSplit').waitFor();
  await press('cupAbandon');
  await press('cupQuit');
  await press('cupPause');
  await find('frameReveal').waitFor();
  await check();
}
