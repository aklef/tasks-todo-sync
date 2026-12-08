import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const code = readFileSync(new URL('../Code.gs', import.meta.url), 'utf8');
const providers = readFileSync(new URL('../providers.gs', import.meta.url), 'utf8');
test('authorization codes and raw exports are not directly logged', () => {
  assert.doesNotMatch(code, /console\.log\([^\n]*session\.userCode/);
  assert.doesNotMatch(code, /console\.log\([^\n]*service\.getAuthorizationUrl/);
  assert.doesNotMatch(code, /console\.log\(JSON\.stringify\(loaded\.state/);
  const raw = code.slice(code.indexOf('function exportRawSyncState()'), code.indexOf('function restorePreviousSyncState()'));
  assert.doesNotMatch(raw, /console\.log\(JSON\.stringify\(bundle/);
  assert.match(raw, /return bundle/);
});
test('transient URL exceptions do not interpolate raw exception messages', () => {
  assert.doesNotMatch(providers, /console\.warn\([^\n]*fetchErr/);
  assert.doesNotMatch(providers, /throw new Error\([^\n]*fetchErr/);
});
