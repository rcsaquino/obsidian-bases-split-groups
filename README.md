# Bases Split Groups

**One group per list item for Obsidian Bases.** A note with `category: [Finance, Business]` can appear under both **Finance** and **Business**, instead of a single joined group called `Finance, Business`.

[![Release](https://img.shields.io/github/v/release/rcsaquino/obsidian-bases-split-groups?display_name=tag&sort=semver)](https://github.com/rcsaquino/obsidian-bases-split-groups/releases)
[![CI](https://github.com/rcsaquino/obsidian-bases-split-groups/actions/workflows/ci.yml/badge.svg)](https://github.com/rcsaquino/obsidian-bases-split-groups/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/rcsaquino/obsidian-bases-split-groups)](./LICENSE)

![The Obsidian Bases Group menu showing the One group per list item toggle](./assets/group-menu.png)

Bases Split Groups is a community plugin for [Obsidian Bases](https://help.obsidian.md/bases). It adds a per-view toggle to the **Group** menu so a list property groups by each list value. It was built for the [Bases multiple-groups feature request](https://forum.obsidian.md/t/bases-group-by-sorting-improvement-make-a-note-fall-into-multiple-groups/107097).

## Why this plugin exists

Bases treats a list property as one value. Group by a property named `category`, and a note with two categories lands in a group called `Finance, Business`. That group only matches the exact list, and a note can never sit in two groups at once.

Bases Split Groups changes that for list-typed properties. Group by each item and a note appears in every group it names.

| `category` value | Default Bases | With Bases Split Groups |
| --- | --- | --- |
| `[Finance, Business]` | `Finance, Business` | `Finance` and `Business` |
| `[Finance]` | `Finance` | `Finance` |
| `[Business]` | `Business` | `Business` |

## Features

- One group per list item, with the note listed in every matching group.
- A per-view toggle in the Group menu, next to Sort.
- The toggle only appears when the grouped property's type is List.
- Works in Table, Cards, List, and Kanban views.
- Keeps Bases group sorting, keeps the keyless group last, and respects the original manual order when the toggle is off.
- Stores split-mode kanban column order separately, so turning the toggle off restores your original order.
- No network requests, no telemetry, and no changes to note content.

## Install

### Community plugins

Once the plugin is published, open **Settings → Community plugins → Browse** and search for **Bases Split Groups**.

### BRAT

Add `rcsaquino/obsidian-bases-split-groups` as a beta plugin in [BRAT](https://github.com/TfTHacker/obsidian42-brat).

### Manual

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/rcsaquino/obsidian-bases-split-groups/releases/latest).
2. Copy them into `<vault>/.obsidian/plugins/bases-split-groups/`.
3. Enable **Bases Split Groups** in **Settings → Community plugins**.

Requires Obsidian **1.15.1** or later.

## Use

1. Open a Base view with a group-by property.
2. Open the **Group** menu in the Bases toolbar, next to Sort.
3. Turn on **One group per list item**.

The setting is stored per view in the `.base` file:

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

The toggle appears when the grouped property's type is List. If a property stores YAML arrays but its type is Text, set the property type to List in the property menu first. Tags, aliases, text, numbers, dates, formulas, and file properties use other types and are not split.

### Per view

The toggle is per view. One Base can keep the default grouping in one view and split list values in another. The `.base` file stores each view's choice separately.

### Kanban

Kanban views split list values too. While split mode is on, dragging or hiding columns writes a separate `splitListGroupOrder` key. The original `groupOrder` stays untouched, so turning the toggle off restores the original column order.

## Privacy

Bases Split Groups makes no network requests, collects no telemetry, and does not read files outside the current vault. It only writes the view configuration keys `splitListGroups` and `splitListGroupOrder` to `.base` files when you use the toggle or reorder a split kanban column. It does not change note content or frontmatter.

## Compatibility

Requires Obsidian 1.15.1 or later. Built and tested on Obsidian 1.15.1 for desktop. The plugin uses web APIs only, so it should work on mobile, but mobile has not been tested.

Bases does not currently expose a public API for group-by. The plugin hooks internal Bases behavior and restores every hook when it unloads. An Obsidian update can change those internals. The plugin is written to fall back to the default grouping instead of throwing, but a future Bases change may require an update. Please [open an issue](https://github.com/rcsaquino/obsidian-bases-split-groups/issues) if a new Obsidian release breaks it.

## How it works

The plugin wraps the Bases query result's `groupedData` getter and the Group page's `renderGroupBy` method. For list-typed properties it creates one group per list value, reusing the built-in Bases group class so headings, links, sorting, and collapse behavior keep working. It does not register a custom view or copy vault data.

The source is split into a framework-free grouping module, a small internal API adapter, and the plugin lifecycle. See `CONTRIBUTING.md` for the layout.

## FAQ

### How do I make a note appear in multiple groups in Obsidian Bases?

Set the grouped property's type to List, open the Group menu, and turn on **One group per list item**. The note will appear in every group named by its list values.

### Why does Bases create a group called "Finance, Business"?

Bases groups a list property by the whole list value by default. `[Finance, Business]` becomes a single group named after the joined list. This plugin changes the grouping to one group per list item.

### Does this work with tags or aliases?

Tags and aliases are separate property types, not List properties, so the toggle stays hidden for them. A custom list property with the same values works.

### Does it change my notes or frontmatter?

No. It only writes view configuration to the `.base` file. Note content and frontmatter are untouched.

### What happens when I turn the toggle off?

The view returns to Obsidian's default joined-list grouping. In Kanban, the original manual column order is restored.

### Does it work in Kanban?

Yes. Split mode uses a separate `splitListGroupOrder` key so column drags in split mode do not overwrite the original `groupOrder`.

### Will an Obsidian update break it?

The plugin uses internal Bases APIs, so an update can break it. Every hook is guarded and the plugin falls back to default grouping when an internal shape is missing. Updates are tested against the latest Obsidian release.

## Development

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run e2e
```

`npm run build` writes a production `main.js`. `npm run e2e` drives a real Obsidian install over the DevTools protocol and covers the Group menu, list-type gating, all view types, note edits, manual order, and unload. It needs a desktop session, the `obsidian` launcher, and a free port 9223.

## Support

If Bases Split Groups is useful to you, you can support its development on [Ko-fi](https://ko-fi.com/rcsaquino).

<a href='https://ko-fi.com/rcsaquino' target='_blank'><img height='72' style='border:0px;height:72px;' src='https://storage.ko-fi.com/cdn/kofi2.png?v=3' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>

## Contributing

Bug reports and pull requests are welcome. Read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a PR. Changelog entries go in [CHANGELOG.md](./CHANGELOG.md).

## License

[MIT](./LICENSE). Bases Split Groups is a community plugin and is not affiliated with or endorsed by Obsidian.
