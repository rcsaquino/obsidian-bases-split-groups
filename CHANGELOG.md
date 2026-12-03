# Changelog

All notable changes to Bases Split Groups are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-03

Initial public release.

### Added

- Per-view **One group per list item** toggle in the Bases Group menu.
- Splits a list property into one group per list value, so a note can appear in multiple groups.
- Shows the toggle only for note properties whose type is List.
- Supports Table, Cards, List, and Kanban views.
- Separate `splitListGroupOrder` key for manual column order in split mode, leaving the original `groupOrder` untouched.
- Unit tests and a real-Obsidian end-to-end harness.
