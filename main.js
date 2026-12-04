"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => BasesSplitGroupsPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");

// src/grouping.ts
var SPLIT_CONFIG_KEY = "splitListGroups";
var collator = new Intl.Collator(void 0, { usage: "sort", sensitivity: "base", numeric: true });
function isListValue(value) {
  if (value === null || typeof value !== "object") return false;
  const candidate = value;
  return typeof candidate.length === "function" && typeof candidate.get === "function";
}
function buildSplitGroups(args) {
  var _a, _b;
  const groups = [];
  let sawList = false;
  const isKeyless = (_a = args.isKeyless) != null ? _a : ((key) => key === null);
  const addItem = (entry, rawKey, entryKeys) => {
    const key = isKeyless(rawKey) ? null : rawKey;
    if (entryKeys.some((existing) => sameValue(existing, key))) return;
    entryKeys.push(key);
    let group = groups.find((candidate) => sameValue(candidate.key, key));
    if (!group) {
      group = { key, entries: [] };
      groups.push(group);
    }
    group.entries.push(entry);
  };
  for (const entry of args.entries) {
    const value = entry.getValue(args.property);
    const entryKeys = [];
    if (isListValue(value)) {
      sawList = true;
      const length = value.length();
      if (length === 0) addItem(entry, null, entryKeys);
      for (let index = 0; index < length; index += 1) addItem(entry, (_b = value.get(index)) != null ? _b : null, entryKeys);
    } else {
      addItem(entry, value != null ? value : null, entryKeys);
    }
  }
  if (!sawList) return null;
  if (args.groupOrder) {
    if (args.groupOrder.length === 0) return [];
    const ordered = [];
    for (const raw of args.groupOrder) {
      const group = groups.find((candidate) => !ordered.includes(candidate) && orderMatches(raw, candidate.key));
      if (group) ordered.push(group);
    }
    if (ordered.length > 0) return ordered.map((group) => args.makeGroup(group.entries, group.key));
  }
  const direction = args.direction === "DESC" ? -1 : 1;
  const sorted = groups.slice().sort((left, right) => {
    if (left.key === null || right.key === null) {
      if (left.key === right.key) return 0;
      return left.key === null ? 1 : -1;
    }
    return collator.compare(left.key.toString(), right.key.toString()) * direction;
  });
  return sorted.map((group) => args.makeGroup(group.entries, group.key));
}
function sameValue(left, right) {
  var _a, _b;
  if (left === null || right === null) return left === right;
  if (left === right) return true;
  try {
    if (((_a = left.looseEquals) == null ? void 0 : _a.call(left, right)) === true || ((_b = right.looseEquals) == null ? void 0 : _b.call(right, left)) === true) return true;
  } catch (e) {
  }
  return left.toString().toLowerCase() === right.toString().toLowerCase();
}
function orderMatches(raw, key) {
  if (raw === null || raw === void 0) return key === null;
  if (key === null) return false;
  if (typeof raw !== "string" && typeof raw !== "number" && typeof raw !== "boolean") return false;
  return String(raw).toLowerCase() === key.toString().toLowerCase();
}

// src/internals.ts
var splitCache = /* @__PURE__ */ Symbol("basesSplitGroups");
var listRowCache = /* @__PURE__ */ Symbol("basesSplitGroupsListRowCache");
function getBasesPlugin(app) {
  var _a;
  const internalPlugins = app.internalPlugins;
  const plugin = (_a = internalPlugins == null ? void 0 : internalPlugins.getEnabledPluginById) == null ? void 0 : _a.call(internalPlugins, "bases");
  return typeof plugin === "object" && plugin !== null ? plugin : null;
}
function getOpenControllers(app) {
  const controllers = [];
  for (const leaf of app.workspace.getLeavesOfType("bases")) {
    const controller = leaf.view.controller;
    if (controller) controllers.push(controller);
  }
  return controllers;
}
function asInternalController(controller) {
  return controller;
}
function asInternalView(view) {
  return typeof view === "object" && view !== null ? view : null;
}
function isListProperty(app, propertyId) {
  var _a, _b, _c, _d;
  const dot = propertyId.indexOf(".");
  if (dot < 0) return false;
  const source = propertyId.slice(0, dot);
  const name = propertyId.slice(dot + 1);
  if (source !== "note") return false;
  const manager = app.metadataTypeManager;
  try {
    const info = (_a = manager == null ? void 0 : manager.getTypeInfo) == null ? void 0 : _a.call(manager, name);
    const type = (_d = (_b = info == null ? void 0 : info.expected) == null ? void 0 : _b.type) != null ? _d : (_c = info == null ? void 0 : info.inferred) == null ? void 0 : _c.type;
    return type === "multitext" || type === "list";
  } catch (e) {
    return false;
  }
}
function ownMethod(target, name) {
  const descriptor = Object.getOwnPropertyDescriptor(target, name);
  const value = descriptor == null ? void 0 : descriptor.value;
  if (!descriptor || typeof value !== "function") return null;
  const method = value;
  return { descriptor, call: (self, ...args) => method.call(self, ...args) };
}
function ownGetter(target, name) {
  const descriptor = Object.getOwnPropertyDescriptor(target, name);
  if (!(descriptor == null ? void 0 : descriptor.get)) return null;
  return { descriptor, get: (self) => descriptor.get.call(self) };
}
function prototypeOf(value) {
  return Reflect.getPrototypeOf(value);
}
function wrapMethod(impl) {
  return function(...args) {
    return impl(this, ...args);
  };
}
function groupConstructor(group) {
  if (!group) return null;
  const constructor = group.constructor;
  return typeof constructor === "function" ? constructor : null;
}

// src/main.ts
var SPLIT_ORDER_KEY = "splitListGroupOrder";
var SPLIT_TOGGLE_LABEL = "One group per list item";
var GROUP_ROW_CLASS = "bases-split-groups-row";
var NOTIFY_DELAY = 50;
var BasesSplitGroupsPlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.enabled = false;
    this.bases = null;
    this.registerViewRestore = null;
    this.patchedRegistrations = /* @__PURE__ */ new WeakSet();
    this.patchedControllers = /* @__PURE__ */ new WeakSet();
    this.patchedControllerPrototypes = /* @__PURE__ */ new WeakSet();
    this.patchedQueryResultPrototypes = /* @__PURE__ */ new WeakSet();
    this.patchedConfigPrototypes = /* @__PURE__ */ new WeakSet();
    this.patchedKanbanPrototypes = /* @__PURE__ */ new WeakSet();
    this.patchedListPrototypes = /* @__PURE__ */ new WeakSet();
    this.patchedListGroupPrototypes = /* @__PURE__ */ new WeakSet();
    this.patchedGroupMenuPrototypes = /* @__PURE__ */ new WeakSet();
    this.patchedGroupPages = /* @__PURE__ */ new WeakSet();
    this.viewModes = /* @__PURE__ */ new WeakMap();
    this.viewOrders = /* @__PURE__ */ new WeakMap();
    this.groupCtor = null;
    this.originalFactories = /* @__PURE__ */ new Map();
    this.originalRequestNotify = /* @__PURE__ */ new Map();
    this.restoredDescriptors = [];
  }
  onload() {
    this.enabled = true;
    this.patchBases();
    this.app.workspace.onLayoutReady(() => this.onLayout());
    this.registerEvent(this.app.workspace.on("layout-change", () => this.onLayout()));
  }
  onunload() {
    var _a, _b, _c;
    this.enabled = false;
    const controllers = getOpenControllers(this.app);
    const hadPatches = this.restoredDescriptors.length > 0 || this.originalRequestNotify.size > 0;
    for (const controller of controllers) {
      (_b = (_a = controller.groupMenu) == null ? void 0 : _a.page) == null ? void 0 : _b.containerEl.querySelectorAll(`.${GROUP_ROW_CLASS}`).forEach((element) => element.remove());
    }
    this.restoreFactories();
    this.restoreRegisterView();
    for (const { target, name, descriptor } of this.restoredDescriptors) {
      Object.defineProperty(target, name, descriptor);
    }
    this.restoredDescriptors = [];
    for (const [controller, descriptor] of this.originalRequestNotify) {
      if (descriptor) Object.defineProperty(controller, "requestNotifyView", descriptor);
      else delete controller.requestNotifyView;
    }
    this.originalRequestNotify.clear();
    if (hadPatches) {
      for (const controller of controllers) (_c = controller.notifyView) == null ? void 0 : _c.call(controller);
    }
    this.resetPatches();
  }
  onLayout() {
    if (!this.enabled) return;
    if (!this.bases) this.patchBases();
    for (const controller of getOpenControllers(this.app)) {
      this.patchController(controller);
      const view = controller.view;
      if (!view) continue;
      const firstSync = this.patchView(view);
      if (firstSync && view.data && this.isSplitOn(view.config)) view.onDataUpdated();
    }
  }
  patchBases() {
    var _a, _b, _c;
    if (this.bases) return;
    const bases = getBasesPlugin(this.app);
    if (!bases) return;
    this.bases = bases;
    const registerView = (_a = bases.registerView) == null ? void 0 : _a.bind(bases);
    if (registerView) {
      const own = (_b = Object.getOwnPropertyDescriptor(bases, "registerView")) != null ? _b : null;
      bases.registerView = (viewId, registration) => {
        this.patchRegistration(registration);
        registerView(viewId, registration);
      };
      this.registerViewRestore = { hadOwn: own !== null, descriptor: own };
    }
    const registrations = (_c = bases.getRegistrations) == null ? void 0 : _c.call(bases);
    if (registrations) {
      for (const registration of Object.values(registrations)) this.patchRegistration(registration);
    }
  }
  patchRegistration(registration) {
    if (this.patchedRegistrations.has(registration)) return;
    this.patchedRegistrations.add(registration);
    const factory = registration.factory;
    this.originalFactories.set(registration, factory);
    registration.factory = (controller, containerEl) => {
      this.patchController(asInternalController(controller));
      const view = factory(controller, containerEl);
      this.patchView(asInternalView(view));
      return view;
    };
  }
  patchController(controller) {
    this.patchControllerPrototype(controller);
    this.patchGroupMenu(controller.groupMenu);
    this.rebindRequestNotify(controller);
  }
  patchGroupMenu(groupMenu) {
    if (!groupMenu) return;
    const proto = prototypeOf(groupMenu);
    if (proto && !this.patchedGroupMenuPrototypes.has(proto)) {
      const createPage = ownMethod(proto, "createPage");
      if (createPage) {
        this.patchedGroupMenuPrototypes.add(proto);
        Object.defineProperty(proto, "createPage", {
          ...createPage.descriptor,
          value: wrapMethod((self, menu) => {
            const page = createPage.call(self, menu);
            this.patchGroupPage(page);
            return page;
          })
        });
        this.restoredDescriptors.push({ target: proto, name: "createPage", descriptor: createPage.descriptor });
      }
    }
    if (groupMenu.page && this.patchGroupPage(groupMenu.page)) {
      groupMenu.page.renderGroupBy();
    }
  }
  patchGroupPage(page) {
    const proto = prototypeOf(page);
    if (!proto || this.patchedGroupPages.has(proto)) return false;
    const renderGroupBy = ownMethod(proto, "renderGroupBy");
    if (!renderGroupBy) return false;
    this.patchedGroupPages.add(proto);
    Object.defineProperty(proto, "renderGroupBy", {
      ...renderGroupBy.descriptor,
      value: wrapMethod((self) => {
        renderGroupBy.call(self);
        this.renderGroupToggle(self);
      })
    });
    this.restoredDescriptors.push({ target: proto, name: "renderGroupBy", descriptor: renderGroupBy.descriptor });
    return true;
  }
  renderGroupToggle(page) {
    const container = page.containerEl;
    container.querySelectorAll(`.${GROUP_ROW_CLASS}`).forEach((element) => element.remove());
    const config = page.viewConfig;
    const groupBy = config == null ? void 0 : config.groupBy;
    if (!groupBy || !isListProperty(this.app, groupBy.property)) return;
    const content = container.querySelector(
      ".bases-groupby-container .bases-toolbar-section-content"
    );
    if (!content) return;
    const row = content.createDiv({ cls: `bases-toolbar-menu-item ${GROUP_ROW_CLASS}` });
    row.createDiv({ cls: "bases-toolbar-menu-item-info" }).createDiv({ cls: "bases-toolbar-menu-item-name", text: SPLIT_TOGGLE_LABEL });
    const toggle = new import_obsidian.ToggleComponent(row.createDiv());
    toggle.toggleEl.setAttribute("aria-label", SPLIT_TOGGLE_LABEL);
    toggle.setValue(this.isSplitOn(config));
    toggle.onChange((value) => {
      page.viewConfig.set(SPLIT_CONFIG_KEY, value);
    });
  }
  patchControllerPrototype(controller) {
    const proto = prototypeOf(controller);
    if (!proto || this.patchedControllerPrototypes.has(proto)) return;
    const notifyView = ownMethod(proto, "notifyView");
    if (!notifyView) return;
    this.patchedControllerPrototypes.add(proto);
    const original = notifyView.call;
    Object.defineProperty(proto, "notifyView", {
      ...notifyView.descriptor,
      value: wrapMethod((self) => {
        this.handleNotifyView(self, original);
      })
    });
    this.restoredDescriptors.push({ target: proto, name: "notifyView", descriptor: notifyView.descriptor });
  }
  // The controller binds its own debounced `requestNotifyView` in the constructor, so debounced
  // calls never reach a prototype patch installed later. Rebind it to the patched method.
  rebindRequestNotify(controller) {
    var _a;
    if (this.patchedControllers.has(controller)) return;
    this.patchedControllers.add(controller);
    this.originalRequestNotify.set(
      controller,
      (_a = Object.getOwnPropertyDescriptor(controller, "requestNotifyView")) != null ? _a : null
    );
    let timer;
    controller.requestNotifyView = () => {
      if (timer !== void 0) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        var _a2;
        timer = void 0;
        (_a2 = controller.notifyView) == null ? void 0 : _a2.call(controller);
      }, NOTIFY_DELAY);
    };
  }
  patchView(view) {
    if (!view) return false;
    this.patchConfigPrototype(view.config);
    if (view.type === "kanban") this.patchKanbanPrototype(view);
    if (view.type === "list") this.patchListView(view);
    const firstSync = this.syncMode(view);
    this.patchQueryResult(view.data);
    return firstSync;
  }
  patchConfigPrototype(config) {
    if (!config) return;
    const proto = prototypeOf(config);
    if (!proto || this.patchedConfigPrototypes.has(proto)) return;
    const setGroupOrder = ownMethod(proto, "setGroupOrder");
    if (!setGroupOrder) return;
    this.patchedConfigPrototypes.add(proto);
    const original = setGroupOrder.call;
    Object.defineProperty(proto, "setGroupOrder", {
      ...setGroupOrder.descriptor,
      value: wrapMethod((self, keys) => {
        this.handleSetGroupOrder(self, keys, original);
      })
    });
    this.restoredDescriptors.push({ target: proto, name: "setGroupOrder", descriptor: setGroupOrder.descriptor });
  }
  patchKanbanPrototype(view) {
    const proto = prototypeOf(view);
    if (!proto || this.patchedKanbanPrototypes.has(proto)) return;
    const isManualSort = ownGetter(proto, "isManualSort");
    if (!isManualSort) return;
    this.patchedKanbanPrototypes.add(proto);
    const original = isManualSort.get;
    Object.defineProperty(proto, "isManualSort", {
      ...isManualSort.descriptor,
      get: wrapMethod((self) => this.handleIsManualSort(self, original))
    });
    this.restoredDescriptors.push({ target: proto, name: "isManualSort", descriptor: isManualSort.descriptor });
  }
  patchListView(view) {
    this.patchListGroups(view);
    const proto = prototypeOf(view);
    if (!proto || this.patchedListPrototypes.has(proto)) return;
    const invalidateCache = ownMethod(proto, "invalidateCache");
    if (!invalidateCache) return;
    this.patchedListPrototypes.add(proto);
    Object.defineProperty(proto, "invalidateCache", {
      ...invalidateCache.descriptor,
      value: wrapMethod((self) => {
        invalidateCache.call(self);
        this.patchListGroups(self);
      })
    });
    this.restoredDescriptors.push({ target: proto, name: "invalidateCache", descriptor: invalidateCache.descriptor });
  }
  patchListGroups(view) {
    const groups = view.groups;
    if (!Array.isArray(groups)) return;
    for (const group of groups) {
      if (typeof group !== "object" || group === null) continue;
      const proto = prototypeOf(group);
      if (!proto || this.patchedListGroupPrototypes.has(proto)) continue;
      const render = ownMethod(proto, "render");
      if (!render) continue;
      const original = render.call;
      this.patchedListGroupPrototypes.add(proto);
      Object.defineProperty(proto, "render", {
        ...render.descriptor,
        value: wrapMethod(
          (self, viewport, budget) => this.renderListGroup(self, viewport, budget, original)
        )
      });
      this.restoredDescriptors.push({ target: proto, name: "render", descriptor: render.descriptor });
    }
  }
  renderListGroup(group, viewport, budget, render) {
    var _a, _b;
    const view = group.view;
    if (!this.enabled || !view || !this.isSplitOn(view.config)) return render(group, viewport, budget);
    const cache = (_b = group[_a = listRowCache]) != null ? _b : group[_a] = /* @__PURE__ */ new WeakMap();
    const saved = view.rowsMap;
    view.rowsMap = cache;
    try {
      return render(group, viewport, budget);
    } finally {
      view.rowsMap = saved;
    }
  }
  patchQueryResult(data) {
    if (!data) return false;
    const proto = prototypeOf(data);
    if (!proto || this.patchedQueryResultPrototypes.has(proto)) return false;
    const groupedData = ownGetter(proto, "groupedData");
    if (!groupedData) return false;
    this.patchedQueryResultPrototypes.add(proto);
    const original = groupedData.get;
    Object.defineProperty(proto, "groupedData", {
      ...groupedData.descriptor,
      get: wrapMethod((self) => this.splitGroupedData(self, original))
    });
    this.restoredDescriptors.push({ target: proto, name: "groupedData", descriptor: groupedData.descriptor });
    return true;
  }
  handleNotifyView(controller, original) {
    if (!this.enabled) {
      original(controller);
      return;
    }
    const view = controller.view;
    if (view) {
      this.patchConfigPrototype(view.config);
      this.syncMode(view);
    }
    const config = view == null ? void 0 : view.config;
    const savedOrder = config && this.isSplitOn(config) ? config.groupOrder : null;
    if (config && savedOrder != null) config.groupOrder = null;
    try {
      original(controller);
    } finally {
      if (config && savedOrder != null) config.groupOrder = savedOrder;
    }
    if (view) {
      const patchedNow = this.patchQueryResult(view.data);
      if (patchedNow && view.data && this.isSplitOn(view.config)) view.onDataUpdated();
    }
  }
  handleSetGroupOrder(config, keys, original) {
    if (this.enabled && this.isSplitOn(config)) {
      config.set(SPLIT_ORDER_KEY, keys ? keys.slice() : null);
      return;
    }
    original(config, keys);
  }
  handleIsManualSort(view, original) {
    return this.enabled && this.isSplitOn(view.config) ? false : original(view);
  }
  splitGroupedData(result, original) {
    var _a;
    if (!this.enabled) return original(result);
    const config = result.config;
    const groupBy = config.groupBy;
    if (!groupBy || !this.isSplitOn(config) || !isListProperty(this.app, groupBy.property)) return original(result);
    const groupOrder = this.splitOrder(config);
    const cacheKey = `${groupBy.property}|${groupBy.direction}|${JSON.stringify(groupOrder)}`;
    const cached = result[splitCache];
    if (cached && cached.key === cacheKey) return cached.groups;
    const groups = this.groupCtor ? null : this.withOriginalOrder(result, original);
    const Group = (_a = this.groupCtor) != null ? _a : groupConstructor(groups == null ? void 0 : groups[0]);
    if (!Group) return groups != null ? groups : original(result);
    this.groupCtor = Group;
    const split = buildSplitGroups({
      entries: result.data,
      property: groupBy.property,
      direction: groupBy.direction === "DESC" ? "DESC" : "ASC",
      groupOrder,
      isKeyless: (key) => key === null || key === import_obsidian.NullValue.value || key instanceof import_obsidian.NullValue,
      makeGroup: (entries, key) => new Group(entries, key != null ? key : import_obsidian.NullValue.value)
    });
    if (!split) return groups != null ? groups : original(result);
    result[splitCache] = { key: cacheKey, groups: split };
    return split;
  }
  withOriginalOrder(result, original) {
    const config = result.config;
    const saved = config.groupOrder;
    if (saved == null) return original(result);
    config.groupOrder = null;
    try {
      return original(result);
    } finally {
      config.groupOrder = saved;
    }
  }
  syncMode(view) {
    const config = view.config;
    const split = this.isSplitOn(config);
    const order = split && config ? JSON.stringify(this.splitOrder(config)) : "";
    const previous = this.viewModes.get(view);
    const previousOrder = this.viewOrders.get(view);
    this.viewModes.set(view, split);
    this.viewOrders.set(view, order);
    if (previous !== split || previousOrder !== order) {
      if ("cachedGroups" in view) {
        view.cachedGroups = [];
        view.cachedGroupByProperty = null;
        view.cachedGroupByDirection = null;
      }
    }
    return previous === void 0;
  }
  splitOrder(config) {
    const order = config.get(SPLIT_ORDER_KEY);
    return Array.isArray(order) ? order : null;
  }
  isSplitOn(config) {
    return (config == null ? void 0 : config.get(SPLIT_CONFIG_KEY)) === true;
  }
  restoreFactories() {
    for (const [registration, factory] of this.originalFactories) registration.factory = factory;
    this.originalFactories.clear();
  }
  restoreRegisterView() {
    const { bases, registerViewRestore } = this;
    if (!bases || !registerViewRestore) return;
    if (registerViewRestore.hadOwn && registerViewRestore.descriptor) {
      Object.defineProperty(bases, "registerView", registerViewRestore.descriptor);
    } else {
      delete bases.registerView;
    }
    this.registerViewRestore = null;
  }
  resetPatches() {
    this.bases = null;
    this.groupCtor = null;
    this.patchedRegistrations = /* @__PURE__ */ new WeakSet();
    this.patchedControllers = /* @__PURE__ */ new WeakSet();
    this.patchedControllerPrototypes = /* @__PURE__ */ new WeakSet();
    this.patchedQueryResultPrototypes = /* @__PURE__ */ new WeakSet();
    this.patchedConfigPrototypes = /* @__PURE__ */ new WeakSet();
    this.patchedKanbanPrototypes = /* @__PURE__ */ new WeakSet();
    this.patchedListPrototypes = /* @__PURE__ */ new WeakSet();
    this.patchedListGroupPrototypes = /* @__PURE__ */ new WeakSet();
    this.patchedGroupMenuPrototypes = /* @__PURE__ */ new WeakSet();
    this.patchedGroupPages = /* @__PURE__ */ new WeakSet();
    this.viewModes = /* @__PURE__ */ new WeakMap();
    this.viewOrders = /* @__PURE__ */ new WeakMap();
  }
};
