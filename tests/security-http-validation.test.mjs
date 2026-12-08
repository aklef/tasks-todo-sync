import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../providers.gs', import.meta.url), 'utf8');
test('reject unexpected destinations before accessing credentials', () => {
  const c = vm.createContext({});
  vm.runInContext(source, c);
  for (const url of ['http://graph.microsoft.com/v1.0/me', 'https://graph.microsoft.com.evil.example/x', 'https://graph.microsoft.com@evil.example/x', 'https://graph.microsoft.com:443/x', 'https://evil.example/x', 'https://graph.microsoft.com/\\evil.example']) {
    assert.throws(() => c.fetchJsonWithRetry_(url, {}, 'ms'), /UNTRUSTED_PROVIDER_URL/);
  }
  assert.throws(() => c.fetchJsonWithRetry_('https://graph.microsoft.com/v1.0/me', {}, 'google'), /UNTRUSTED_PROVIDER_URL/);
  assert.doesNotThrow(() => c.assertTrustedProviderUrl_('https://graph.microsoft.com/v1.0/me/todo/lists?$skiptoken=abc', 'ms'));
  assert.doesNotThrow(() => c.assertTrustedProviderUrl_('https://tasks.googleapis.com/tasks/v1/users/@me/lists', 'google'));
});
test('disable redirects and enforce TLS despite caller overrides', () => {
  let opts;
  const c = vm.createContext({HTTP_MAX_RETRIES: 0, RUN_STARTED_AT: 0, ScriptApp: {getOAuthToken: () => 'test'}, recordUrlFetchCall_: () => {}, UrlFetchApp: {fetch: (_, o) => {opts=o; return {getResponseCode: () => 200, getContentText: () => '{}'};}}});
  vm.runInContext(source, c);
  c.fetchJsonWithRetry_('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {followRedirects: true, validateHttpsCertificates: false}, 'google');
  assert.equal(opts.followRedirects, false);
  assert.equal(opts.validateHttpsCertificates, true);
});
