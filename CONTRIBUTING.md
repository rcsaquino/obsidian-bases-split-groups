# Contributing

Thanks for helping improve Bases Split Groups. Bug reports, reproductions, and pull requests are welcome.

## Development setup

Requirements:

- Node.js 22.18 or later. Node 24 is used in CI.
- A desktop Obsidian install for the end-to-end suite.

```bash
git clone https://github.com/rcsaquino/obsidian-bases-split-groups.git
cd obsidian-bases-split-groups
npm ci
npm run typecheck
npm test
npm run build
```

`npm run build` writes a production `main.js` and copies nothing else. `styles.css` is maintained by hand.

## End-to-end checks

```bash
npm run e2e
```

The end-to-end test creates a temporary vault, installs the built plugin, and drives a real Obsidian instance over the DevTools protocol. It needs a desktop session, the `obsidian` launcher, and a free port 9223. It covers the Group menu toggle, list-type gating, all four view types, note edits, manual column order, per-view settings, and plugin unload.

## Code layout

- `src/grouping.ts` is framework-free. It turns entries and their values into groups. Keep it testable without Obsidian.
- `src/internals.ts` is the only place that reaches into internal Bases objects and property metadata.
- `src/main.ts` owns the plugin lifecycle, hooks, and the Group menu row.
- `tests/grouping.test.mjs` asserts observable grouping behavior.
- `scripts/e2e.mjs` asserts the real UI and view behavior.

The plugin relies on internal Bases APIs because the public Bases API does not expose a group-by hook. Every hook must be restored in `onunload`, and every hook should degrade to the default grouping when the expected object is missing.

## Pull requests

- Keep the change focused and explain the user-visible behavior in the PR.
- Run `npm run typecheck`, `npm test`, and `npm run build`. Run `npm run e2e` for UI or grouping changes.
- Add a changelog entry under `Unreleased` when the change is user-visible.
- Do not bump the version in a pull request. Maintainers do that when releasing.

## Releasing

Maintainers release from a clean `main` branch.

```bash
npm version patch
git push --follow-tags
```

The tag matches the version in `manifest.json`. The release workflow runs the checks, builds the plugin, and opens a draft GitHub release with `main.js`, `manifest.json`, and `styles.css`. Publish the draft after reviewing the notes.
