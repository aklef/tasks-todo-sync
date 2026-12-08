import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const manifest = JSON.parse(readFileSync(new URL('../appsscript.json', import.meta.url), 'utf8'));
test('Calendar authorization is limited to app-created calendars', () => {
  assert.ok(manifest.oauthScopes.includes('https://www.googleapis.com/auth/calendar.app.created'));
  assert.ok(!manifest.oauthScopes.includes('https://www.googleapis.com/auth/calendar'));
  const bridge = readFileSync(new URL('../time-bridge.gs', import.meta.url), 'utf8');
  assert.doesNotMatch(bridge, /CalendarApp\./);
  assert.match(bridge, /Calendar\.Calendars\.insert/);
});
