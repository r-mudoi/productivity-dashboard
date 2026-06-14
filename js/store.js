/* store.js — localStorage persistence + CRUD. Single source of truth: PD.state */
window.PD = window.PD || {};
(function (PD) {
  'use strict';

  var KEY = 'pd_state_v1';
  var VERSION = 1;

  function defaultState() {
    return {
      version: VERSION,
      tasks: [],
      goals: [],
      habits: [],
      notes: [],
      settings: { theme: 'light', apiKey: '', model: 'claude-sonnet-4-6' }
    };
  }

  // Hook for forward-compatible schema migrations, keyed off state.version.
  function migrate(state) {
    if (!state.settings) state.settings = defaultState().settings;
    if (!state.settings.model) state.settings.model = 'claude-sonnet-4-6';
    ['tasks', 'goals', 'habits', 'notes'].forEach(function (c) {
      if (!Array.isArray(state[c])) state[c] = [];
    });
    state.version = VERSION;
    return state;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      return migrate(Object.assign(defaultState(), JSON.parse(raw)));
    } catch (e) {
      console.error('Failed to load state — starting fresh.', e);
      return defaultState();
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(PD.state));
    } catch (e) {
      console.error('Failed to save state.', e);
    }
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function add(coll, item) {
    item.id = uid();
    item.createdAt = Date.now();
    item.updatedAt = Date.now();
    PD.state[coll].push(item);
    save();
    return item;
  }

  function update(coll, id, patch) {
    var item = PD.state[coll].find(function (x) { return x.id === id; });
    if (!item) return null;
    Object.assign(item, patch, { updatedAt: Date.now() });
    save();
    return item;
  }

  function remove(coll, id) {
    PD.state[coll] = PD.state[coll].filter(function (x) { return x.id !== id; });
    // If a goal is removed, unlink its tasks so they don't dangle.
    if (coll === 'goals') {
      PD.state.tasks.forEach(function (t) { if (t.goalId === id) t.goalId = null; });
    }
    save();
  }

  function get(coll, id) {
    return PD.state[coll].find(function (x) { return x.id === id; }) || null;
  }

  function exportJSON() {
    return JSON.stringify(PD.state, null, 2);
  }

  function importJSON(text) {
    var parsed = JSON.parse(text);
    PD.state = migrate(Object.assign(defaultState(), parsed));
    save();
  }

  function clearAll() {
    var keepSettings = PD.state.settings;
    PD.state = defaultState();
    PD.state.settings = keepSettings; // keep theme/key on a data wipe
    save();
  }

  PD.state = load();
  PD.store = {
    save: save, load: load, uid: uid,
    add: add, update: update, remove: remove, get: get,
    exportJSON: exportJSON, importJSON: importJSON, clearAll: clearAll,
    defaultState: defaultState
  };
})(window.PD);
