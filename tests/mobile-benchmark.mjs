// Exercise device selection and cleanup without reserving a phone or depending on an Android SDK.
import assert from 'node:assert/strict';
import { connectedDevice, reservationId, withReservation } from '../scripts/lib/mobile-device.mjs';

assert.equal(reservationId('new: dev-2', ['dev-1'], ['dev-1', 'dev-2', 'someone']), 'dev-2');
assert.throws(() => reservationId('dev-1', ['dev-1'], ['dev-1', 'someone']));
assert.throws(() => reservationId('dev-1 dev-2', [], ['dev-1', 'dev-2']));
const serial = 'localhost:12345';
assert.equal(connectedDevice('port: 12345', [serial], [serial]), undefined);
assert.equal(connectedDevice('localhost:12345', [], ['emulator-5554', 'usb', serial]), serial);
assert.throws(() => connectedDevice('12345 23456', [], [serial, '127.0.0.1:23456']));

await assert.rejects(withReservation({
  remote: async cmd => {
    assert.equal(cmd, 'list');
    throw Object.assign(Error('unavailable'), { code: 1, stdout: 'Permission denied' });
  }
}), /unavailable/);

for (const fail of ['', 'connect', 'use', 'interrupt', 'cancel', 'retry']) {
  const controller = new AbortController();
  const commands = [];
  let connected = false, ran = false, attempts = 0;
  async function remote(cmd, id, flag) {
    commands.push(cmd);
    if (cmd === 'list') {
      if (fail === 'cancel') controller.abort();
      if (!fail) throw Object.assign(Error('no reservations'), { code: 1, stdout: 'No reservations found.\n' });
      return 'existing';
    }
    if (cmd === 'create') {
      assert.equal(id, 'tokay/35');
      assert.equal(flag, '--connect=false');
      if (fail === 'interrupt') controller.abort();
      return 'android device remote connect new-id';
    }
    assert.equal(id, 'new-id');
    if (cmd === 'connect') {
      if (fail === cmd) throw Error(cmd);
      connected = true;
      return 'Connected to ' + serial;
    }
    if (cmd === 'remove' && fail === 'retry' && attempts++ === 0) throw Error('temporary');
  }
  const promise = withReservation({
    model: 'tokay/35', remote, signal: controller.signal, log() {},
    devices: async () => connected ? ['usb', serial] : ['usb'],
    use: async s => {
      assert.equal(s, serial);
      ran = true;
      if (fail === 'use') throw Error('use');
    }
  });
  if (fail === '' || fail === 'retry') await promise;
  else await assert.rejects(promise, /connect|use|aborted/);
  assert.equal(ran, ['', 'retry', 'use'].includes(fail));
  if (fail === 'cancel') assert.deepEqual(commands, ['list']);
  else {
    assert.equal(commands.at(-1), 'remove');
    assert.equal(commands.includes('disconnect'), connected);
    assert.equal(commands.filter(c => c === 'remove').length, fail === 'retry' ? 2 : 1);
  }
}
console.log('[PASS] Android reservation ownership, cancellation and cleanup');
