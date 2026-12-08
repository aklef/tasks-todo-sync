import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
test('owner client ID is validated and mailbox scope is opt-in', () => {
  const values = {};
  const c = vm.createContext({PropertiesService:{getScriptProperties: () => ({getProperty: k => values[k] || null})}});
  for (const file of ['globals.gs','auth.gs']) vm.runInContext(readFileSync(new URL('../'+file,import.meta.url),'utf8'),c);
  assert.equal(c.personalMicrosoftScope_(),'Tasks.ReadWrite offline_access');
  values.MS_INCLUDE_MAILBOX_SETTINGS='true';
  assert.match(c.personalMicrosoftScope_(),/MailboxSettings.Read/);
  values.MS_PERSONAL_CLIENT_ID='invalid';
  assert.throws(()=>c.personalMicrosoftClientId_(),/CLIENT_ID_INVALID/);
  values.MS_PERSONAL_CLIENT_ID='12345678-1234-1234-1234-123456789abc';
  assert.equal(c.personalMicrosoftClientId_(),values.MS_PERSONAL_CLIENT_ID);
});
