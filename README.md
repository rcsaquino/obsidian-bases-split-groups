# Bases Split Groups

**One group per list item for Obsidian Bases.** A note can appear in every group named by its list values, instead of one joined group.

[![Release](https://img.shields.io/github/v/release/rcsaquino/obsidian-bases-split-groups?display_name=tag&sort=semver)](https://github.com/rcsaquino/obsidian-bases-split-groups/releases)
[![CI](https://github.com/rcsaquino/obsidian-bases-split-groups/actions/workflows/ci.yml/badge.svg)](https://github.com/rcsaquino/obsidian-bases-split-groups/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/rcsaquino/obsidian-bases-split-groups)](./LICENSE)

![The Obsidian Bases Group menu with the One group per list item toggle](./assets/group-menu.png)

Bases Split Groups is a community plugin for [Obsidian Bases](https://help.obsidian.md/bases). It adds a per-view toggle to the Group menu. With the toggle on, a list property groups by each list value. It addresses the [Bases feature request for notes in multiple groups](https://forum.obsidian.md/t/bases-group-by-sorting-improvement-make-a-note-fall-into-multiple-groups/107097).

## What it does

Bases groups a list property by the whole value. A note with two categories appears in one joined group. That group appears only when the list matches exactly, and the note cannot appear in two groups at once.

Bases Split Groups changes that behavior for List properties. With the toggle on, each list item becomes a group. The note appears in every group it names.

For a note with `category: [Finance, Business]`:

| Default Bases | With Bases Split Groups |
| --- | --- |
| One group, `Finance, Business` | Two groups, `Finance` and `Business` |

A note with one category appears in one group.

## Features

- Each list item becomes a group, and the note appears in every matching group.
- The toggle is in the Group menu and applies to one view.
- The toggle appears only for note properties typed as List.
- Table, Cards, List, and Kanban views support split grouping.
- The plugin keeps Bases sorting and puts the group for notes with no value last.
- Turning the toggle off restores the default grouping and the original manual order.
- The plugin stores split-mode Kanban order separately, so dragging columns does not overwrite the original order.
- The plugin makes no network requests, collects no telemetry, and does not change note content.

## Install

### Community plugins

After the directory listing is live, open Settings, select Community plugins, then Browse, and search for Bases Split Groups.

### BRAT

Add `rcsaquino/obsidian-bases-split-groups` in [BRAT](https://github.com/TfTHacker/obsidian42-brat).

### Manual

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/rcsaquino/obsidian-bases-split-groups/releases/latest).
2. Copy them into `<vault>/.obsidian/plugins/bases-split-groups/`.
3. Open Settings, select Community plugins, then enable Bases Split Groups.

Requires Obsidian 1.15.1 or later.

## Use

1. Open a base view with a group-by property.
2. Open the Group menu in the Bases toolbar, next to Sort.
3. Turn on One group per list item.

The plugin stores the setting per view in the `.base` file:

```yaml
views:
  - type: table
    name: Projects
    groupBy:
      property: note.category
      direction: ASC
    splitListGroups: true
```

Turn the toggle off to return to the default joined-list grouping.

### List properties only

The toggle appears when the grouped property's type is List. If a property stores YAML arrays but its type is Text, set the type to List in the property menu first. Tags, aliases, text, numbers, dates, formulas, and file properties have other types, so the toggle is hidden.

### Per view

The toggle applies to one view. One base can keep the default grouping in one view and split values in another. The `.base` file stores each view's choice.

### Kanban

Kanban views split list values too. While split mode is on, the plugin writes a separate `splitListGroupOrder` key when you drag or hide columns. The plugin leaves the original `groupOrder` alone, so turning the toggle off restores the original column order.

## Privacy

Bases Split Groups makes no network requests and collects no telemetry. It reads only the current vault and does not touch files outside it. It writes only the view settings `splitListGroups` and `splitListGroupOrder` in `.base` files when you use the toggle or reorder a split Kanban column. Note content and frontmatter never change.

## Compatibility

Requires Obsidian 1.15.1 or later. Tested on Obsidian 1.15.1 for desktop. Mobile is untested.

Bases has no public API for group-by. The plugin hooks internal Bases behavior and restores every hook when it unloads. An Obsidian update can change those internals. The plugin falls back to default grouping when an internal shape is missing, but a future change may require an update. Open an issue if a release breaks it.

## How it works

The plugin wraps the Bases query result's `groupedData` getter and the Group page's `renderGroupBy` method. For List properties, it creates one group per list value and reuses the built-in Bases group class. The List view also renders each group against its own row cache, because Bases otherwise reuses one row element for a note. Headings, links, sorting, and collapse behavior keep working. The plugin does not register a custom view or copy vault data.

The grouping code has no Obsidian dependency. A small adapter isolates internal API access. `src/main.ts` contains the plugin lifecycle.

## FAQ

### How do I make a note appear in multiple groups in Obsidian Bases?

Set the grouped property's type to List, open the Group menu, and turn on One group per list item. The note appears in every group that matches one of its list values.

### Why does Bases create one group from my list?

Bases groups by the whole list value by default. A note with two categories appears in one joined group. The plugin changes the grouping to one group per item.

### Does this work with tags or aliases?

Tags and aliases have their own property types, not List, so the toggle is hidden. A custom List property works.

### Does it change my notes or frontmatter?

No. The plugin writes only view settings to the `.base` file.

### What happens when I turn the toggle off?

The view uses the default joined-list grouping again. The plugin restores the original column order in Kanban.

### Does it work in Kanban?

Yes. Split mode uses a separate `splitListGroupOrder` key, so dragging columns does not overwrite the original `groupOrder`.

### Will an Obsidian update break it?

Yes. An Obsidian update can break it because the plugin uses internal Bases APIs. The plugin guards every hook and falls back to default grouping when a shape is missing. Version 1.0.0 was tested on Obsidian 1.15.1.

## Development

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run e2e
```

`npm run build` writes a production `main.js`. `npm run e2e` drives a real Obsidian install through the DevTools protocol. It covers the Group menu, List-only gating, all view types, note edits, manual order, and unload. It needs a desktop session, the `obsidian` launcher, and a free port 9223.

## Support

If Bases Split Groups is useful to you, you can support its development on [Ko-fi](https://ko-fi.com/rcsaquino).

<a href='https://ko-fi.com/rcsaquino' target='_blank'><img height='72' style='border:0px;height:72px;' src='https://storage.ko-fi.com/cdn/kofi2.png?v=3' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>

## Contributing

Bug reports and pull requests are welcome. Read [CONTRIBUTING.md](./CONTRIBUTING.md) before you open a pull request. Changelog entries go in [CHANGELOG.md](./CHANGELOG.md).

## License

[MIT](./LICENSE). Bases Split Groups is a community plugin and is not affiliated with or endorsed by Obsidian.
