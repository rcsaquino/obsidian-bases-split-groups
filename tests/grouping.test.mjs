import test from "node:test";
import assert from "node:assert/strict";
import { buildSplitGroups } from "../src/grouping.ts";

const value = (text) => ({
  toString: () => text,
  looseEquals: (other) => String(other) === text,
});

const list = (items) => ({
  toString: () => `[${items.map(String).join(", ")}]`,
  looseEquals: (other) => String(other) === `[${items.map(String).join(", ")}]`,
  length: () => items.length,
  get: (index) => items[index],
});

const entry = (name, values) => ({
  name,
  getValue: (property) => {
    const stored = values[property];
    if (stored === undefined || stored === null) return null;
    return Array.isArray(stored) ? list(stored) : stored;
  },
});

const makeGroup = (entries, key) => ({ key, entries, hasKey: () => key !== null });

const groups = (entries, options = {}) =>
  buildSplitGroups({
    entries,
    property: "note.category",
    direction: "ASC",
    groupOrder: null,
    makeGroup,
    ...options,
  });

const summary = (result) =>
  result?.map((group) => ({
    key: group.key === null ? null : group.key.toString(),
    files: group.entries.map((member) => member.name),
  }));

test("splits list values into one group per item", () => {
  const result = groups([
    entry("Note1", { "note.category": [value("Finance"), value("Business")] }),
    entry("Note2", { "note.category": [value("Finance")] }),
    entry("Note3", { "note.category": [value("Personal")] }),
  ]);

  assert.deepEqual(summary(result), [
    { key: "Business", files: ["Note1"] },
    { key: "Finance", files: ["Note1", "Note2"] },
    { key: "Personal", files: ["Note3"] },
  ]);
});

test("returns null when no entry has a list value", () => {
  const result = groups([
    entry("Note1", { "note.category": value("Finance") }),
    entry("Note2", { "note.category": value("Business") }),
  ]);

  assert.equal(result, null);
});

test("keeps one copy of an entry when a list repeats an item", () => {
  const result = groups([entry("Note1", { "note.category": [value("Finance"), value("Finance")] })]);

  assert.deepEqual(summary(result), [{ key: "Finance", files: ["Note1"] }]);
});

test("groups missing and empty values under the keyless group, sorted last", () => {
  const entries = [
    entry("Note1", { "note.category": [value("Finance")] }),
    entry("Note2", { "note.category": [] }),
    entry("Note3", {}),
  ];

  assert.deepEqual(summary(groups(entries)), [
    { key: "Finance", files: ["Note1"] },
    { key: null, files: ["Note2", "Note3"] },
  ]);
  assert.deepEqual(summary(groups(entries, { direction: "DESC" })), [
    { key: "Finance", files: ["Note1"] },
    { key: null, files: ["Note2", "Note3"] },
  ]);
});

test("DESC reverses keyed groups and keeps the keyless group last", () => {
  const entries = [
    entry("Note1", { "note.category": [value("Alpha")] }),
    entry("Note2", { "note.category": [value("Zulu")] }),
    entry("Note3", {}),
  ];

  assert.deepEqual(summary(groups(entries, { direction: "DESC" })), [
    { key: "Zulu", files: ["Note2"] },
    { key: "Alpha", files: ["Note1"] },
    { key: null, files: ["Note3"] },
  ]);
});

test("treats a NullValue-like item as the keyless group and sorts it last", () => {
  const nullValue = { toString: () => "", looseEquals: (other) => other === nullValue };
  const entries = [
    entry("Note1", { "note.category": [value("Finance")] }),
    entry("Note2", { "note.category": [nullValue] }),
  ];

  const result = groups(entries, {
    direction: "DESC",
    isKeyless: (key) => key === null || key === nullValue,
  });

  assert.deepEqual(summary(result), [
    { key: "Finance", files: ["Note1"] },
    { key: null, files: ["Note2"] },
  ]);
});

test("merges values that differ only by case", () => {
  const result = groups([
    entry("Note1", { "note.category": [value("Finance")] }),
    entry("Note2", { "note.category": [value("finance")] }),
  ]);

  assert.deepEqual(summary(result), [{ key: "Finance", files: ["Note1", "Note2"] }]);
});

test("sorts numeric strings as numbers", () => {
  const result = groups([
    entry("Note1", { "note.category": [value("10")] }),
    entry("Note2", { "note.category": [value("2")] }),
  ]);

  assert.deepEqual(summary(result), [
    { key: "2", files: ["Note2"] },
    { key: "10", files: ["Note1"] },
  ]);
});

test("groupOrder filters and orders groups, with null for the keyless group", () => {
  const entries = [
    entry("Note1", { "note.category": [value("Finance"), value("Business")] }),
    entry("Note2", {}),
    entry("Note3", { "note.category": [value("Personal")] }),
  ];

  const result = groups(entries, { groupOrder: ["business", null, "Finance"] });

  assert.deepEqual(summary(result), [
    { key: "Business", files: ["Note1"] },
    { key: null, files: ["Note2"] },
    { key: "Finance", files: ["Note1"] },
  ]);
});

test("an empty groupOrder hides every group", () => {
  const entries = [
    entry("Note1", { "note.category": [value("Finance")] }),
    entry("Note2", { "note.category": [value("Business")] }),
  ];

  assert.deepEqual(summary(groups(entries, { groupOrder: [] })), []);
});

test("a groupOrder with no matching group does not hide groups", () => {
  const entries = [
    entry("Note1", { "note.category": [value("Finance")] }),
    entry("Note2", { "note.category": [value("Business")] }),
  ];

  assert.deepEqual(summary(groups(entries, { groupOrder: ["Archived", "Old"] })), [
    { key: "Business", files: ["Note2"] },
    { key: "Finance", files: ["Note1"] },
  ]);
});
