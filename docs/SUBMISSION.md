# Submitting to the Obsidian Community directory

The current submission flow is at [community.obsidian.md](https://community.obsidian.md), not the old `obsidian-releases` pull request. The directory reads the `manifest.json` at the HEAD of the default branch and installs from the GitHub release whose tag matches `manifest.version`.

Repository: [rcsaquino/obsidian-bases-split-groups](https://github.com/rcsaquino/obsidian-bases-split-groups)

## Ready in the repo

- [x] Public source repository with a `README.md`, `LICENSE`, and `manifest.json` in the root.
- [x] Manifest id `bases-split-groups`. It is unique in the directory and contains only lowercase letters and hyphens.
- [x] Manifest name `Bases Split Groups`. It does not contain "Obsidian" or "Plugin".
- [x] Description is under 250 characters and ends with a period.
- [x] `minAppVersion` is the tested version, `1.15.1`.
- [x] `authorUrl` points to the maintainer's GitHub profile.
- [x] `fundingUrl` points to the maintainer's Ko-fi, which is allowed for financial support.
- [x] `isDesktopOnly` is `false`. The plugin uses no Node.js or Electron APIs.
- [x] `versions.json` maps `1.0.0` to `1.15.1`.
- [x] `styles.css` is a real file. No inline styles.
- [x] CI covers manifest validation, typecheck, unit tests, build, and a current-bundle check.
- [x] Release workflow builds and uploads `main.js`, `manifest.json`, and `styles.css` for the tag.

## Maintainer steps

These need the Obsidian account and cannot be done from the repository.

1. Sign in to [community.obsidian.md](https://community.obsidian.md) with the Obsidian account.
2. Link the GitHub account `rcsaquino` to the Obsidian profile. The directory uses this to verify repository ownership.
3. Add the plugin, point it at `https://github.com/rcsaquino/obsidian-bases-split-groups`, and submit.
4. Address any automated review feedback. Fixes require a new version and a new GitHub release with a matching tag.

Before submitting, confirm the `1.0.0` release is published, not a draft, and has these assets:

- `main.js`
- `manifest.json`
- `styles.css`

## Review notes

Paste this into the submission notes if the form asks for context.

> Bases Split Groups adds a per-view toggle to the Bases Group menu. It is only shown for note properties whose type is List. The plugin uses internal Bases hooks because there is no public group-by API; every hook is guarded and restored on unload, and the plugin falls back to the default grouping when an internal shape is missing. It makes no network requests, collects no telemetry, reads no files outside the vault, and writes only the `.base` view keys `splitListGroups` and `splitListGroupOrder`. The name is qualified and does not use "Obsidian" or "Plugin". Icons and styling come from Obsidian CSS variables and components.

## After publication

- Add the community install link to the README.
- Optionally announce the plugin in the Obsidian forum's Share & showcase and in the Discord `#updates` channel.
- Keep the release tag and manifest version in sync for every update.

## Updating the plugin

The release flow is in `.github/workflows/release.yml`.

```bash
npm version patch
git push --follow-tags
```

`npm version` runs `version-bump.mjs`, which updates `manifest.json` and `versions.json`. The tag must match `manifest.version`. The workflow creates a draft release. Review and publish it.
