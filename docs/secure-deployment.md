# Secure deployment of the hardened fork

This guide describes the intended configuration after the related security PRs have been reviewed, tested and merged. Do not assume that the upstream npm package or Windows installer contains these changes.

## Threat model and trust boundaries

- Google Apps Script executes under the deploying account and stores runtime state and Microsoft authorization in User Properties. The project, Google account, collaborators, dependencies and every deployed code revision are trusted. User Properties are not a vault against executing code with the same identity; encryption with a key in the same project would not remove that risk.
- The Microsoft access/refresh tokens authorize task access; a refresh token may remain usable until invalidated by Microsoft. No Google or Microsoft password should be stored. Keep all token files, task data, provider identifiers, and recovery artifacts private.
- The project sends task information directly to Google and Microsoft. Logs and script properties remain on Google infrastructure, not solely on your computer. Never place credentials or personal task information in public GitHub issues, logs or PRs.
- The fork is public. Code changes are public; do not commit account-specific values. The optional companion and installer run with local OS permissions.

## Installation and upgrades

1. Review the exact fork commit and record its full SHA. Review all changed code and GitHub Actions workflows. Do not pipe remote scripts to a shell or run an unversioned package. The upstream registry package is not the hardened fork.
2. For a reviewed checkout, use `npm ci --ignore-scripts`, `npm audit --omit=dev`, `npm audit signatures`, `npm run check` and `npm test`. Inspect scripts before executing them. Verify any packaged artifact against the source and independently review upgrades.
3. Prefer manual deployment to a dedicated Google Apps Script project. Use a separate Google account if practical; do not share project edit access. Keep the web app manifest access `MYSELF`, execution identity `USER_DEPLOYING`. Do not enable public deployment.
4. Use a dedicated owner-managed Microsoft application registration. For personal device flow, configure `MS_PERSONAL_CLIENT_ID` with the public client application ID (personal accounts supported, public client flow enabled). No client secret is needed for device flow. The optional Advanced Entra mode uses `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, and `MS_TENANT_ID`; set these only in Script Properties. Changing registration requires disconnecting and reconnecting. Revoke old app grants.
5. Ensure the project time zone agrees with the account's task authoring time zone. `MailboxSettings.Read` is unnecessary for task access; opt in with `MS_INCLUDE_MAILBOX_SETTINGS=true` only if needed for due-date fidelity. Previously granted permissions must be revoked separately.

## Google authorization and optional features

Review the manifest and the consent screen. Google Tasks read/write/delete and outbound requests are required for bidirectional synchronization. Triggers require script management. Calendar projection should use only `calendar.app.created` and the dedicated calendar. Legacy cached calendar IDs may require a controlled migration; verify that task state and existing events remain intact before migration. Never adopt a calendar by display name alone.

For task-only deployments, select `--calendar-access none` on the fork CLI to remove Calendar scopes and service, or make the equivalent change manually. Disable calendar projection and intake before running sync. Disable email functionality before removing `script.send_mail` and `userinfo.email`; the full-feature manifest and validators retain these optional capabilities. Removing email scopes still requires manual customization and end-to-end testing; the CLI supports the Calendar access profiles. Revoking old Google authorization and reauthorizing the reduced manifest is necessary to remove old grants.

## Initial synchronization

Set the following Script Properties before running a trigger:

| Property | Value |
|---|---|
| SYNC_LIST_DISCOVERY_MODE | explicit |
| SYNC_GOOGLE_LIST_IDS | Only the intended Google list IDs |
| SYNC_ALLOW_DELETIONS | false |
| SYNC_ALLOW_LIST_DELETIONS | false |
| SYNC_ALLOW_TASK_MOVES | false |
| SYNC_CALENDAR_PROJECTION | false if not needed |
| SYNC_CALENDAR_INTAKE | false if not needed |

Run `dryRunReport()` and review the pairing and creation plan using disposable lists first. Do not enable scheduled synchronization until both directions are verified. These settings constrain application behavior, not the OAuth provider authorization. Existing explicitly stored settings are preserved by setup and must be reviewed separately.

## Desktop companion

Avoid the optional companion if you do not need it. If using it, supply an explicit dedicated credential path using `TASKSTODOSYNC_CLASP_CREDENTIALS`. The CLI passes that same file to clasp via `--auth`, including login; the web client also reads only the selected file. Store credentials outside the project in a directory accessible only to your OS account; on Windows review ACLs, on Unix use owner-only permissions. Do not copy your general-purpose developer refresh token into a new file as a substitute for a separately authorized grant. Revoke deployment-only authorization once it is no longer necessary.

## Disconnect and incident response

1. Stop scheduled sync with `deleteSyncTriggers()`. Preserve state and private recovery artifacts using the private setup page's maintenance download if needed, without publishing them.
2. Clear local Microsoft authorization and any pending device session with the private wizard; for Advanced mode, reset the active OAuth service separately. Local deletion is not server-side revocation.
3. Remove the corresponding Microsoft application consent in the Microsoft account application permissions page (personal accounts: https://account.live.com/consent/Manage; work/school: https://myapps.microsoft.com/ or your administrator). Review active sessions and contact your administrator if needed.
4. Remove Google project and installer OAuth grants as applicable via https://myaccount.google.com/connections. Delete local credential copies you no longer need. Inspect deployed versions and triggers for unauthorized modifications.
5. Reauthorize only reviewed code using fresh grants after the incident is contained. Review task lists, calendars, and sync mappings before restarting.

## Validation and maintenance

Enable repository security features, secret scanning and dependency alerts where available. Verify CI on every PR, review dependency signatures and vulnerability results, and run integration smoke tests against disposable accounts. Do not interpret a green test suite as proof of complete security. Test app-created Calendar scopes, browser request isolation, OAuth reauthorization, credential isolation, and safe onboarding against the actual deployed environment before production use.

Report security issues privately and use synthetic test data.
