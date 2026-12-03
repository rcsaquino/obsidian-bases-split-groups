# Bases Split Groups

An Obsidian plugin for [this Bases feature request](https://forum.obsidian.md/t/bases-group-by-sorting-improvement-make-a-note-fall-into-multiple-groups/107097). A per-view toggle decides how Bases groups a list property.

| Toggle | Groups for a note with `category: [Finance, Business]` |
| --- | --- |
| Off | One group named `Finance, Business` (Obsidian's default) |
| On | `Finance` and `Business`, with the note listed in both |

## Install

Copy `main.js` and `manifest.json` into `<vault>/.obsidian/plugins/bases-split-groups/`, then enable **Bases Split Groups** in Settings → Community plugins.

Requires Obsidian 1.10.2 or later. Tested against 1.15.1.

## Use

1. Open a base and select a view.
2. Open the **Group** menu in the Bases toolbar, next to Sort.
3. Turn on **One group per list item**.

The toggle only appears when the grouped property's type is List. If a property holds YAML arrays but its type is Text, set the property type to List in the property menu. The setting is stored per view in the `.base` file:

```yaml
views:
  - type: table
    name: Projects
    groupBy: {property: note.category, direction: ASC}
    splitListGroups: true
```

With the toggle off, Bases behaves as before. With it on, each list item becomes a group, a note appears once in every group it names, and groups sort the same way Bases sorts them. Missing values and empty lists share the keyless group, which sorts last.

The toggle is per view. Table, List and Cards split list values. Kanban splits too. While split mode is on, kanban column order is stored in a separate `splitListGroupOrder` key, so dragging or hiding columns leaves the original manual order intact for when you turn the toggle off.

## Compatibility

The plugin hooks internal Bases behavior: the query result's `groupedData` getter, view registrations, view factories, the Group page's `renderGroupBy`, the controller's `notifyView` and its debounced `requestNotifyView`, the view config's `setGroupOrder`, the kanban `isManualSort` getter, and the metadata type manager's property types. An Obsidian update can change those internals and make the plugin fall back to the default grouping.

## Development

```bash
npm install
npm run typecheck
npm test
npm run build
```

`npm run build` writes a production `main.js`. Use `node esbuild.config.mjs --watch` while developing.

`npm run e2e` drives a real Obsidian install over the DevTools protocol. It creates a temporary vault, enables the built plugin, and checks Group menu visibility, text-property gating, table, cards, list and kanban behavior, note edits, manual column order, per-view toggles, and plugin unload. It needs a desktop session, the `obsidian` launcher, and a free port 9223.

## License

MIT
