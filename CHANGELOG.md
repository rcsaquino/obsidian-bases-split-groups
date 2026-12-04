# Changelog

All notable changes to Bases Split Groups are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/).

## [1.0.2] - 2026-12-05

### Fixed

- The List view renders a row in every group a note belongs to. A note split across several groups no longer drops out of the first group or leaves a gap.

## [1.0.1] - 2026-12-03

### Changed

- Release workflow attests build provenance for `main.js`, `manifest.json`, and `styles.css`.
- CI rejects a manifest description that contains "Obsidian".

### Fixed

- Manifest description no longer includes the word "Obsidian", as the community directory requires.
- Type-aware lint findings in the internals adapter: unsafe `any` prototype reads, aliased `this`, an unbound method reference, an unnecessary assertion, and an unused variable.
- Group order entries that are not primitives no longer stringify to `[object Object]`.

## [1.0.0] - 2026-12-03

Initial public release.

### Added

- Per-view **One group per list item** toggle in the Bases Group menu.
- Splits a list property into one group per list value, so a note can appear in multiple groups.
- Shows the toggle only for note properties whose type is List.
- Supports Table, Cards, List, and Kanban views.
- Separate `splitListGroupOrder` key for manual column order in split mode, leaving the original `groupOrder` untouched.
- Unit tests and a real-Obsidian end-to-end test.
