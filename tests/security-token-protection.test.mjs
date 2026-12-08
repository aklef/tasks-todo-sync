import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
function fixture(values) {
  const properties = {getProperty: key => values[key] ?? null, deleteProperty: key => {delete values[key];}};
  const c = vm.createContext({PropertiesService:{getUserProperties: () => properties, getScriptProperties: () => ({getProperty: () => null})}, LockService:{getUserLock: () => ({waitLock(){},releaseLock(){}})}});
  vm.runInContext(src('globals.gs'),c);
  vm.runInContext(src('auth.gs'),c);
  return c;
}
test('orphaned access token cannot authorize a request', () => {
  const values = {MS_PERSONAL_ACCESS_TOKEN:'access',MS_PERSONAL_ACCESS_EXPIRES_AT:String(Date.now()+3600000)};
  const c = fixture(values);
  assert.throws(() => c.getPersonalMicrosoftAccessToken_(), /REAUTH_REQUIRED/);
  assert.equal(values.MS_PERSONAL_ACCESS_TOKEN,undefined);
});
test('transient refresh failure removes stale access token but retains refresh authorization', () => {
  const values = {MS_PERSONAL_REFRESH_TOKEN:'refresh',MS_PERSONAL_ACCESS_TOKEN:'access',MS_PERSONAL_ACCESS_EXPIRES_AT:'0'};
  const c = fixture(values);
  c.microsoftOAuthPost_ = () => { throw new Error('network'); };
  assert.throws(() => c.refreshPersonalMicrosoftAccessToken_(), /network/);
  assert.equal(values.MS_PERSONAL_ACCESS_TOKEN,undefined);
  assert.equal(values.MS_PERSONAL_ACCESS_EXPIRES_AT,undefined);
  assert.equal(values.MS_PERSONAL_REFRESH_TOKEN,'refresh');
});
