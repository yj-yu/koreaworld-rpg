// The API health check must never forward an auth key or print an echoed URL.
import assert from 'node:assert/strict';
import { checkApis } from '../scripts/check-apis.mjs';

const secret = 'private/test-sentinel';
const env = {
  VWORLD_API_KEY: secret, SEOUL_OPEN_API_KEY: secret,
  DATA_GO_KR_API_KEY: encodeURIComponent(secret), VWORLD_DOMAIN: 'https://example.org',
};
const logged = [];
const log = line => logged.push(line);
const seen = new Set();
async function request(url, options) {
  const u = new URL(url);
  assert.equal(u.protocol, 'https:');
  assert.equal(options.redirect, 'error');
  let data;
  if (u.hostname === 'api.vworld.kr') {
    assert.equal(options.headers.Referer, 'https://example.org/');
    assert.equal(u.searchParams.get('key'), secret);
    if (u.pathname === '/req/wfs') {
      assert.equal(u.searchParams.get('typename'), 'lt_l_a2link');
      assert.equal(u.searchParams.get('maxfeatures'), '1');
      data = { type: 'FeatureCollection', features: [] };
    } else data = { response: { status: 'OK' } };
  } else if (u.hostname === 'openapi.seoul.go.kr') {
    assert.equal(u.pathname.split('/')[1], encodeURIComponent(secret));
    data = { [u.pathname.split('/')[3]]: { RESULT: { CODE: 'INFO-000' } } };
  } else {
    assert.ok(['apis.data.go.kr', 'api.data.go.kr'].includes(u.hostname));
    assert.equal(u.searchParams.get('serviceKey'), secret);
    data = u.hostname === 'api.data.go.kr' ?
      { response: { header: { resultCode: '00' } } } : { body: { items: [] } };
  }
  seen.add(u.pathname);
  return Response.json(data);
}
for (const roads of [true, false]) {
  assert.equal(await checkApis({ request, env, log, roads }), true);
  assert.equal(await checkApis({ request, env: {}, log, roads }), false);
  assert.equal(await checkApis({ request: async url => { throw new Error(url); }, env, log, roads }), false);
  assert.equal(await checkApis({ request: async url => new Response(url, { status: 401 }), env, log, roads }), false);
  assert.equal(await checkApis({ request: async url => new Response(url), env, log, roads }), false);
}
assert.equal(seen.size, 6);
assert.doesNotMatch(logged.join(' '), /sentinel|https?:/);
console.log('check-apis OK: HTTPS, fixed origins, no credentials in diagnostics');
