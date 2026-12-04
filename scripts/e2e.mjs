#!/usr/bin/env node
// End-to-end check against a real Obsidian install over the DevTools protocol.
// Requires the `obsidian` launcher, a desktop session, port 9223 free, and `npm run build`.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";

const repo = path.resolve(process.argv[2] ?? process.cwd());
const root = "/tmp/bases-split-e2e";
const vault = path.join(root, "vault");
const userData = path.join(root, "user-data");
const port = 9223;
const pluginId = "bases-split-groups";
const toggleLabel = "One group per list item";

const notes = {
  "Note1.md": "---\narea:\n  - Red\n  - Blue\n---\n# Note 1\n",
  "Note2.md": "---\narea:\n  - Red\n---\n# Note 2\n",
  "Note3.md": "---\narea:\n  - Blue\n---\n# Note 3\n",
  "Note4.md": "---\ntitle: No area\n---\n# Note 4\n",
};
const base = `filters:
  and:
    - file.ext == "md"
views:
  - type: table
    name: Table
    groupBy:
      property: note.area
      direction: ASC
    order:
      - file.name
      - note.area
  - type: cards
    name: Cards
    groupBy:
      property: note.area
      direction: ASC
    order:
      - file.name
  - type: list
    name: List
    groupBy:
      property: note.area
      direction: ASC
    order:
      - file.name
  - type: kanban
    name: Kanban
    groupBy:
      property: note.area
      direction: ASC
    order:
      - file.name
`;

const joinedKeys = ["Blue", "Red", "Red, Blue", null];
const splitKeys = ["Blue", "Red", null];

function log(msg) {
  console.log(msg);
}

async function sleep(ms) {
  await new Promise((r) => setTimeout(r, ms));
}

async function waitForFetch(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await sleep(250);
  }
  throw new Error(`timeout waiting for ${url}`);
}

async function waitFor(predicate, timeoutMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await predicate()) return;
    await sleep(250);
  }
  throw new Error("timeout waiting for file/config write");
}

async function connect() {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t) => t.type === "page");
  if (!page) throw new Error("no page target");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  let id = 0;
  const pending = new Map();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    }
  });
  const send = (method, params) =>
    new Promise((resolve) => {
      const i = ++id;
      pending.set(i, resolve);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  return {
    async eval(expr) {
      const r = await send("Runtime.evaluate", {
        expression: expr,
        awaitPromise: true,
        returnByValue: true,
        userGesture: true,
      });
      if (r.result?.exceptionDetails) {
        const d = r.result.exceptionDetails;
        throw new Error(`page exception: ${d.exception?.description ?? d.text}`);
      }
      return r.result?.result?.value;
    },
    async click(selector) {
      const ok = await this.eval(`(() => {
        const found = document.querySelector(${JSON.stringify(selector)});
        if (!found) return false;
        const el = found.querySelector(".text-icon-button") ?? found;
        el.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
        el.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, button: 0 }));
        el.click();
        return true;
      })()`);
      if (!ok) throw new Error(`not clickable: ${selector}`);
      await sleep(500);
    },
    async clickGroupToggle() {
      const ok = await this.eval(`(() => {
        const row = Array.from(document.querySelectorAll(".bases-group-page .bases-toolbar-menu-item"))
          .find((r) => r.querySelector(".bases-toolbar-menu-item-name")?.textContent === ${JSON.stringify(toggleLabel)});
        const el = row?.querySelector(".checkbox-container");
        if (!el) return false;
        el.click();
        return true;
      })()`);
      if (!ok) throw new Error("group toggle not clickable");
      await sleep(500);
    },
    async groupToggleEnabled() {
      return this.eval(`(() => {
        const row = Array.from(document.querySelectorAll(".bases-group-page .bases-toolbar-menu-item"))
          .find((r) => r.querySelector(".bases-toolbar-menu-item-name")?.textContent === ${JSON.stringify(toggleLabel)});
        if (!row) return null;
        return row.querySelector(".checkbox-container").classList.contains("is-enabled");
      })()`);
    },
    close() {
      ws.close();
    },
  };
}

async function groups(cdp) {
  return cdp.eval(`(() => {
    const view = app.workspace.getLeavesOfType("bases")[0].view.controller.view;
    return view.data.groupedData.map((g) => ({
      key: g.hasKey() ? String(g.key) : null,
      files: g.entries.map((e) => e.file.name).sort(),
    }));
  })()`);
}

async function headings(cdp) {
  return cdp.eval(
    `Array.from(document.querySelectorAll(".bases-group-heading .bases-group-value")).map((e) => e.textContent.trim())`,
  );
}

async function renderedGroups(cdp, groupSelector, itemSelector) {
  return cdp.eval(`(() => {
    const leafEl = app.workspace.getLeavesOfType("bases")[0].view.containerEl;
    return Array.from(leafEl.querySelectorAll(${JSON.stringify(groupSelector)})).map((group) => ({
      key: group.querySelector(".bases-group-value")?.textContent.trim() ?? null,
      files: Array.from(group.querySelectorAll(${JSON.stringify(itemSelector)})).map(
        (item) => item.querySelector("[data-href]")?.getAttribute("data-href") ?? item.textContent.trim(),
      ),
    }));
  })()`);
}

async function visibleKanbanColumns(cdp) {
  return cdp.eval(`Array.from(document.querySelectorAll(".bases-kanban-column"))
    .filter((e) => getComputedStyle(e).pointerEvents !== "none")
    .map((e) => e.querySelector(".bases-group-value")?.textContent.trim())`);
}

async function selectView(cdp, name) {
  await cdp.eval(
    `(() => {
      const c = app.workspace.getLeavesOfType("bases")[0].view.controller;
      c.selectView(${JSON.stringify(name)});
      return true;
    })()`,
  );
  await sleep(1200);
}

async function setSplit(cdp, on) {
  await cdp.eval(
    `(() => {
      const v = app.workspace.getLeavesOfType("bases")[0].view.controller.view;
      v.config.set("splitListGroups", ${on});
      return true;
    })()`,
  );
  await sleep(1200);
}

async function openConfig(cdp) {
  await cdp.click(".bases-toolbar-views-menu");
  await cdp.click(".menu .bases-toolbar-menu-item .clickable-icon");
}

async function openGroup(cdp) {
  const open = await cdp.eval(`!!document.querySelector(".bases-group-page")`);
  if (!open) await cdp.click(".bases-toolbar-group-menu");
}

async function closeMenu(cdp) {
  const closed = await cdp.eval(`(() => {
    const close = document.querySelector(".menu .close-icon")
      ?? document.querySelector(".menu .bases-toolbar-menu-header-end .clickable-icon");
    if (!close) return false;
    close.click();
    return true;
  })()`);
  if (!closed) {
    await cdp.eval(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })), true`);
  }
  await sleep(300);
}

async function assertGroupToggleVisible(cdp) {
  await openGroup(cdp);
  const enabled = await cdp.groupToggleEnabled();
  assert.notEqual(enabled, null, "toggle appears in the Group menu");
  return enabled;
}

async function assertGroupToggleAbsent(cdp) {
  await openGroup(cdp);
  assert.equal(await cdp.groupToggleEnabled(), null, "toggle is hidden for a non-list property");
}

async function assertNotInViewOptions(cdp) {
  await openConfig(cdp);
  const found = await cdp.eval(
    `Array.from(document.querySelectorAll(".view-config-menu .input-row-label")).some((e) => e.textContent === ${JSON.stringify(toggleLabel)})`,
  );
  assert.equal(found, false, "toggle is not in Configure view");
  await closeMenu(cdp);
}

async function main() {
  await fs.rm(root, { recursive: true, force: true });
  await fs.mkdir(path.join(vault, ".obsidian", "plugins", pluginId), { recursive: true });
  await fs.mkdir(userData, { recursive: true });

  for (const [name, content] of Object.entries(notes)) {
    await fs.writeFile(path.join(vault, name), content);
  }
  await fs.writeFile(path.join(vault, "Test.base"), base);
  await fs.writeFile(path.join(vault, ".obsidian", "community-plugins.json"), JSON.stringify([pluginId], null, 2));
  await fs.writeFile(path.join(vault, ".obsidian", "app.json"), JSON.stringify({ legacyEditor: false }, null, 2));
  for (const file of ["main.js", "manifest.json", "styles.css"]) {
    await fs.copyFile(path.join(repo, file), path.join(vault, ".obsidian", "plugins", pluginId, file));
  }
  await fs.writeFile(
    path.join(userData, "obsidian.json"),
    JSON.stringify({ vaults: { splitgroups: { path: vault, ts: Date.now(), open: true } }, frame: "hidden" }),
  );

  const env = { ...process.env };
  delete env.NIXOS_OZONE_WL;
  const app = spawn(
    "obsidian",
    [`--user-data-dir=${userData}`, `--remote-debugging-port=${port}`, "--no-sandbox", "--disable-gpu"],
    { detached: true, stdio: "ignore", env },
  );

  let cdp;
  try {
    await waitForFetch(`http://127.0.0.1:${port}/json/version`);
    cdp = await connect();
    await cdp.eval(`new Promise((r) => setTimeout(r, 2500))`);

    assert.equal(await cdp.eval(`app.vault.getName()`), "vault", "test vault opened");
    await cdp.eval(`localStorage.setItem("enable-plugin-" + app.appId, "true")`);
    await cdp.eval(`app.plugins.enablePlugin(${JSON.stringify(pluginId)})`);
    await cdp.eval(`new Promise((r) => setTimeout(r, 1500))`);
    assert.equal(await cdp.eval(`!!app.plugins.plugins[${JSON.stringify(pluginId)}]`), true, "plugin loaded");
    log("PASS plugin loads in the test vault");

    await cdp.eval(`app.workspace.getLeaf().openFile(app.vault.getAbstractFileByPath("Test.base"))`);
    await cdp.eval(`new Promise((r) => setTimeout(r, 2500))`);
    assert.equal(await cdp.eval(`document.querySelectorAll(".bases-group-heading").length > 0`), true, "base rendered");

    const original = await groups(cdp);
    assert.deepEqual(original.map((g) => g.key), joinedKeys, "off keeps Obsidian's joined list group");
    assert.deepEqual(original[0].files, ["Note3.md"]);
    assert.deepEqual(original[1].files, ["Note2.md"]);
    assert.deepEqual(original[2].files, ["Note1.md"]);
    assert.deepEqual(original[3].files, ["Note4.md"]);
    log("PASS default behavior is unchanged (joined list group present)");

    await assertNotInViewOptions(cdp);
    log("PASS the old Configure view option is gone");
    await assertGroupToggleVisible(cdp);
    assert.equal(await cdp.groupToggleEnabled(), false, "toggle starts off");
    await cdp.clickGroupToggle();
    await sleep(1200);

    const split = await groups(cdp);
    assert.deepEqual(split.map((g) => g.key), splitKeys, "on splits list values into groups");
    assert.deepEqual(split[0].files, ["Note1.md", "Note3.md"], "shared note appears in Blue");
    assert.deepEqual(split[1].files, ["Note1.md", "Note2.md"], "shared note appears in Red");
    assert.deepEqual(split[2].files, ["Note4.md"], "keyless group still last");
    const splitHeadings = await headings(cdp);
    assert.equal(splitHeadings.length, 3, "rendered group headings");
    assert.deepEqual(splitHeadings.slice(0, 2), ["Blue", "Red"]);
    assert.equal(await cdp.eval(`document.querySelectorAll(".bases-group-heading").length`), 3, "three headings rendered");
    log("PASS UI toggle splits a note into multiple groups and renders them");

    const savedInMemory = await cdp.eval(
      `app.workspace.getLeavesOfType("bases")[0].view.controller.query.toString()`,
    );
    assert.match(savedInMemory, /splitListGroups: true/, "toggle is part of the view config");
    await waitFor(
      async () => /splitListGroups: true/.test(await fs.readFile(path.join(vault, "Test.base"), "utf8").catch(() => "")),
      6000,
    );
    log("PASS toggle persists in the .base view config");

    await cdp.eval(
      `(() => { const page = app.workspace.getLeavesOfType("bases")[0].view.controller.groupMenu.page; page.setGroupBy("note.title", "ASC"); return true; })()`,
    );
    await sleep(1000);
    assert.equal(await cdp.groupToggleEnabled(), null, "toggle hides when the property becomes text");
    await closeMenu(cdp);
    const titleGroups = await groups(cdp);
    assert.ok(
      titleGroups.every((g) => g.key === "No area" || g.key === null),
      "text property grouping is not split",
    );
    await assertGroupToggleAbsent(cdp);
    await cdp.eval(
      `(() => { const page = app.workspace.getLeavesOfType("bases")[0].view.controller.groupMenu.page; page.setGroupBy("note.area", "ASC"); return true; })()`,
    );
    await sleep(1000);
    assert.equal(await cdp.groupToggleEnabled(), true, "toggle returns when the property becomes a list");
    await closeMenu(cdp);
    assert.deepEqual((await groups(cdp)).map((g) => g.key), splitKeys, "split resumes for the list property");
    log("PASS the toggle only appears for List properties and split follows that gate");

    for (const view of ["Cards", "List"]) {
      await selectView(cdp, view);
      let g = await groups(cdp);
      assert.deepEqual(g.map((x) => x.key), joinedKeys, `${view} starts with joined groups`);
      await assertGroupToggleVisible(cdp);
      await closeMenu(cdp);
      await setSplit(cdp, true);
      g = await groups(cdp);
      assert.deepEqual(g.map((x) => x.key), splitKeys, `${view} splits`);
      assert.deepEqual(g[1].files, ["Note1.md", "Note2.md"], `${view} shared note`);
      if (view === "List") {
        const shown = await renderedGroups(cdp, ".bases-list-group", ".bases-list-item");
        assert.deepEqual(
          shown,
          [
            { key: "Blue", files: ["Note1.md", "Note3.md"] },
            { key: "Red", files: ["Note1.md", "Note2.md"] },
            { key: "None", files: ["Note4.md"] },
          ],
          "list view renders the shared note in every group",
        );
        const renderedRows = await cdp.eval(
          `document.querySelectorAll(".bases-list-container .bases-list-item").length`,
        );
        assert.equal(renderedRows, 5, "list view renders one row per group entry");
      }
      log(`PASS ${view} view splits`);
    }

    await selectView(cdp, "Kanban");
    assert.deepEqual((await groups(cdp)).map((x) => x.key), joinedKeys, "kanban starts with joined groups");
    await assertGroupToggleVisible(cdp);
    await closeMenu(cdp);
    await cdp.eval(
      `(() => { const v = app.workspace.getLeavesOfType("bases")[0].view.controller.view; v.config.setGroupOrder(["Blue", "Red"]); return true; })()`,
    );
    await sleep(1500);
    let manual = await groups(cdp);
    assert.deepEqual(manual.map((x) => x.key), ["Blue", "Red"], "original manual order filters groups");
    assert.deepEqual(manual[0].files, ["Note3.md"], "original manual order drops the unlisted joined value");
    await setSplit(cdp, true);
    let splitWithOriginalOrder = await groups(cdp);
    assert.deepEqual(splitWithOriginalOrder.map((x) => x.key), splitKeys, "split recovers every note under a pre-existing manual order");
    assert.deepEqual(splitWithOriginalOrder[1].files, ["Note1.md", "Note2.md"], "pre-existing manual order keeps the shared note");
    assert.deepEqual(
      await cdp.eval(`app.workspace.getLeavesOfType("bases")[0].view.controller.view.config.groupOrder`),
      ["Blue", "Red"],
      "pre-existing manual order survives split mode",
    );
    await setSplit(cdp, false);
    manual = await groups(cdp);
    assert.deepEqual(manual.map((x) => x.key), ["Blue", "Red"], "turning split off restores the pre-existing manual order");
    await cdp.eval(
      `(() => { const v = app.workspace.getLeavesOfType("bases")[0].view.controller.view; v.config.setGroupOrder(null); return true; })()`,
    );
    await sleep(1200);
    await setSplit(cdp, true);
    assert.deepEqual((await groups(cdp)).map((x) => x.key), splitKeys, "kanban splits after clearing the manual order");
    log("PASS Kanban survives a pre-existing manual order and restores it when split is turned off");

    let kanbanHeads = await visibleKanbanColumns(cdp);
    assert.equal(kanbanHeads.length, 3, "kanban renders split columns");
    assert.deepEqual(kanbanHeads.slice(1), ["Blue", "Red"]);

    await cdp.eval(
      `app.vault.modify(app.vault.getAbstractFileByPath("Note2.md"), "---\\narea:\\n  - Red\\n  - Yellow\\n---\\n# Note 2\\n")`,
    );
    await waitFor(async () => {
      const g = await groups(cdp);
      return g.some((x) => x.key === "Yellow" && x.files.includes("Note2.md"));
    }, 6000);
    const edited = await groups(cdp);
    assert.deepEqual(edited.map((x) => x.key), ["Blue", "Red", "Yellow", null], "note edit adds a group");
    assert.deepEqual(edited[1].files, ["Note1.md", "Note2.md"], "edited note stays in Red");
    log("PASS editing a note while split is on updates every group");

    await cdp.eval(
      `app.vault.modify(app.vault.getAbstractFileByPath("Note2.md"), "---\\narea:\\n  - Red\\n---\\n# Note 2\\n")`,
    );
    await waitFor(async () => {
      const g = await groups(cdp);
      return g.length === 3 && g[1]?.files.length === 2;
    }, 6000);
    log("PASS reverting the note edit restores the split groups");
    await cdp.eval(
      `(() => { const v = app.workspace.getLeavesOfType("bases")[0].view.controller.view; v.config.setGroupOrder(["Red", "Blue"]); return true; })()`,
    );
    await sleep(1500);
    let k = await groups(cdp);
    assert.deepEqual(k.map((x) => x.key), ["Red", "Blue"], "split column order applies");
    assert.deepEqual(k[0].files, ["Note1.md", "Note2.md"], "ordered Red column keeps every note");
    assert.deepEqual(k[1].files, ["Note1.md", "Note3.md"], "ordered Blue column keeps every note");
    const originalOrder = await cdp.eval(
      `app.workspace.getLeavesOfType("bases")[0].view.controller.view.config.groupOrder`,
    );
    assert.ok(originalOrder === null || originalOrder === undefined, "original manual group order is untouched while split is on");
    assert.deepEqual(
      await cdp.eval(
        `app.workspace.getLeavesOfType("bases")[0].view.controller.view.config.get("splitListGroupOrder")`,
      ),
      ["Red", "Blue"],
      "split order is stored separately",
    );
    assert.deepEqual(await visibleKanbanColumns(cdp), ["Red", "Blue"], "kanban renders the split order");
    log("PASS Kanban column order works in split mode without dropping notes");

    await cdp.eval(
      `(() => { const v = app.workspace.getLeavesOfType("bases")[0].view.controller.view; v.config.setGroupOrder(null); return true; })()`,
    );
    await sleep(1200);
    k = await groups(cdp);
    assert.deepEqual(k.map((x) => x.key), splitKeys, "clearing the split order restores every group");
    log("PASS clearing the split column order restores every group");

    await selectView(cdp, "Table");
    await openGroup(cdp);
    assert.equal(await cdp.groupToggleEnabled(), true, "table toggle is on");
    await cdp.clickGroupToggle();
    await closeMenu(cdp);
    await sleep(1200);
    const off = await groups(cdp);
    assert.deepEqual(off.map((g) => g.key), joinedKeys, "off restores Obsidian's grouping");
    log("PASS turning the toggle off restores the original grouping");

    await selectView(cdp, "Cards");
    assert.deepEqual((await groups(cdp)).map((g) => g.key), splitKeys, "other views keep their own toggle");
    log("PASS the toggle is per view");

    await selectView(cdp, "Table");
    await setSplit(cdp, true);
    assert.deepEqual((await groups(cdp)).map((g) => g.key), splitKeys, "table is split again");
    await cdp.eval(`app.plugins.disablePlugin(${JSON.stringify(pluginId)})`);
    await sleep(1500);
    assert.equal(await cdp.eval(`!!app.plugins.plugins[${JSON.stringify(pluginId)}]`), false, "plugin unloaded");
    assert.deepEqual((await groups(cdp)).map((g) => g.key), joinedKeys, "disable restores the original grouping");
    log("PASS disabling the plugin restores the original grouping");

    log("ALL E2E CHECKS PASSED");
  } finally {
    cdp?.close();
    try {
      process.kill(-app.pid, "SIGTERM");
    } catch {}
    await sleep(1000);
  }
}

main().catch((err) => {
  console.error(err.stack ?? err);
  process.exitCode = 1;
});
