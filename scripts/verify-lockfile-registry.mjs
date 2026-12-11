#!/usr/bin/env node
// Verify the entire locked registry graph, including optional/platform-specific
// entries, against the exact published versions. Do not resolve floating tags,
// silently replace integrity values, or send private credentials to a registry.
import { readFileSync } from 'node:fs';

const registry = 'https://registry.npmjs.org';
const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
if (lock.lockfileVersion !== 3 || !lock.packages) throw new Error('Expected npm lockfile v3');
const entries = Object.entries(lock.packages).filter(([path]) => path);
if (!entries.length) throw new Error('No locked packages to verify');

const errors = [];
const verified = new Map();
async function metadata(name, version) {
  const key = name + '@' + version;
  if (!verified.has(key)) {
    const url = registry + '/' + encodeURIComponent(name) + '/' + encodeURIComponent(version);
    verified.set(key, (async () => {
      const response = await fetch(url, {
        headers: { accept: 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(30000)
      });
      if (!response.ok) throw new Error('registry HTTP ' + response.status);
      return response.json();
    })());
  }
  return verified.get(key);
}
async function verifyEntry(path, entry) {
  const name = entry.name || path.split('node_modules/').at(-1);
  if (!name || !entry.version || !entry.integrity || !entry.resolved) {
    throw new Error('incomplete lock metadata');
  }
  const expectedTarball = registry + '/' + name + '/-/' + name.split('/').at(-1) + '-' + entry.version + '.tgz';
  if (entry.resolved !== expectedTarball) throw new Error('declared version and registry tarball disagree');
  const published = await metadata(name, entry.version);
  if (published.name !== name || published.version !== entry.version) throw new Error('registry identity differs');
  if (published.dist?.tarball !== entry.resolved) throw new Error('registry tarball differs');
  if (published.dist?.integrity !== entry.integrity) throw new Error('registry integrity differs');
}
let next = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  while (next < entries.length) {
    const [path, entry] = entries[next++];
    try {
      await verifyEntry(path, entry);
    } catch (error) {
      errors.push(path + '@' + entry.version + ': ' + error.message);
    }
  }
}));
if (errors.length) {
  for (const error of errors.sort()) console.error(error);
  console.error('Registry reconciliation failed: ' + errors.length + '/' + entries.length + ' entries.');
  process.exitCode = 1;
} else {
  console.log('Registry reconciliation passed: ' + entries.length + ' locked entries (' + verified.size + ' unique package versions); exact names, versions, tarball URLs and integrity hashes match.');
}
