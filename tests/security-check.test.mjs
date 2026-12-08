import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
test('security configuration and credential check passes on checked-out source', () => {
  const output = execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/security-check.mjs',import.meta.url))],{encoding:'utf8'});
  assert.match(output,/checks passed/);
});
