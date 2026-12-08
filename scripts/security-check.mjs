import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('appsscript.json', root), 'utf8'));
assert.equal(manifest.webapp.access, 'MYSELF', 'Public web app access forbidden');
assert.equal(manifest.webapp.executeAs, 'USER_DEPLOYING');
assert.ok(manifest.dependencies.libraries.every(x => x.developmentMode === false && /^\d+$/.test(x.version)), 'Pin Apps Script libraries');
const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
for (const [name, version] of Object.entries(pkg.dependencies || {})) {
  assert.match(version, /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, name + ' must be pinned');
}
// Focused source-tree credential guard. Not a substitute for full secret scanning.
const rules = [
  /-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/,
  /\bgh[pousr]_[A-Za-z0-9]{36,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{50,}\b/,
  /\bAIza[0-9A-Za-z_-]{35}\b/
];
function scan(dir, prefix = '') {
  for (const e of readdirSync(dir, {withFileTypes:true})) {
    const path = join(dir,e.name);
    const name = join(prefix,e.name);
    if (e.isDirectory()) {
      if (!['node_modules','.git'].includes(e.name)) scan(path,name);
    } else if (e.isFile()) {
      assert.ok(!/(?:^|[\\/])(?:\.clasprc\.json|\.env|client_secret[^\\/]*\.json)$/.test(name), 'Credential file present: ' + name);
      if (!/\.(?:gs|mjs|js|json|ya?ml|html|md|sh)$/.test(name) || name === join('scripts','security-check.mjs')) continue;
      const data = readFileSync(path,'utf8');
      for (const rule of rules) assert.ok(!rule.test(data), 'Possible secret in ' + name);
    }
  }
}
scan(fileURLToPath(root));
console.log('Security configuration and focused source credential checks passed.');
