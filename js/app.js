/* app.js — boot, navigation/routing, theme, settings. Loaded last. */
window.PD = window.PD || {};
(function (PD) {
  'use strict';
  var ui = PD.ui, el = ui.el;

  var SECTIONS = [
    { id: 'dashboard', label: 'Dashboard', icon: '🏠', render: function () { return PD.dashboard.render; } },
    { id: 'tasks', label: 'Tasks', icon: '✅', render: function () { return PD.tasks.render; } },
    { id: 'goals', label: 'Goals', icon: '🎯', render: function () { return PD.goals.render; } },
    { id: 'habits', label: 'Habits', icon: '🔥', render: function () { return PD.habits.render; } },
    { id: 'notes', label: 'Notes', icon: '📝', render: function () { return PD.notes.render; } },
    { id: 'settings', label: 'Settings', icon: '⚙️', render: function () { return renderSettings; } }
  ];
  var current = 'dashboard';

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', PD.state.settings.theme || 'light');
  }

  function navTo(id) {
    current = id;
    location.hash = id;
    rerender();
  }

  function rerender() {
    applyTheme();
    document.querySelectorAll('.nav-item').forEach(function (n) {
      n.classList.toggle('active', n.dataset.id === current);
    });
    var main = document.getElementById('view');
    ui.clear(main);
    var section = SECTIONS.find(function (s) { return s.id === current; }) || SECTIONS[0];
    section.render()(main);
    main.scrollTop = 0;
  }

  function renderSettings(container) {
    var s = PD.state.settings;
    container.appendChild(el('div', { class: 'section-head' }, [el('h2', { text: 'Settings' })]));

    // Appearance
    var themeBtn = el('button', { class: 'btn', text: s.theme === 'dark' ? '🌙 Dark' : '☀️ Light', onclick: function () {
      PD.state.settings.theme = PD.state.settings.theme === 'dark' ? 'light' : 'dark';
      PD.store.save();
      rerender();
    }});
    container.appendChild(el('div', { class: 'card' }, [
      el('h3', { text: 'Appearance' }),
      ui.field('Theme', themeBtn, 'Click to toggle light / dark. Saved automatically.')
    ]));

    // AI (optional)
    var key = el('input', { type: 'password', value: s.apiKey || '', placeholder: 'sk-ant-…', autocomplete: 'off' });
    var model = el('select', {}, ['claude-sonnet-4-6', 'claude-opus-4-8', 'claude-haiku-4-5-20251001'].map(function (m) {
      return el('option', { value: m, selected: s.model === m }, m);
    }));
    var saveAi = el('button', { class: 'btn primary', text: 'Save AI settings', onclick: function () {
      PD.state.settings.apiKey = key.value.trim();
      PD.state.settings.model = model.value;
      PD.store.save();
      ui.toast('AI settings saved');
    }});
    container.appendChild(el('div', { class: 'card' }, [
      el('h3', { text: 'AI daily planning (optional)' }),
      el('p', { class: 'muted small', text: 'Bring your own Anthropic API key to generate richer daily plans. Your key is stored only in this browser (localStorage) and sent directly to Anthropic from your machine. It is never uploaded to GitHub — never paste it into the source code.' }),
      ui.field('Anthropic API key', key),
      ui.field('Model', model),
      saveAi
    ]));

    // Data
    var exportBtn = el('button', { class: 'btn', text: '⬇ Export JSON', onclick: function () {
      var blob = new Blob([PD.store.exportJSON()], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = el('a', { href: url, download: 'focus-dashboard-backup.json' });
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }});
    var importInput = el('input', { type: 'file', accept: 'application/json', style: 'display:none', onchange: function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try { PD.store.importJSON(reader.result); ui.toast('Data imported'); rerender(); }
        catch (err) { ui.toast('Import failed: ' + err.message, 'error'); }
      };
      reader.readAsText(file);
    }});
    var importBtn = el('button', { class: 'btn', text: '⬆ Import JSON', onclick: function () { importInput.click(); } });
    var clearBtn = el('button', { class: 'btn danger', text: '🗑 Clear all data', onclick: function () {
      ui.confirmDialog('This deletes ALL tasks, goals, habits and notes (settings are kept). Continue?', function () {
        PD.store.clearAll();
        ui.toast('All data cleared');
        rerender();
      });
    }});
    container.appendChild(el('div', { class: 'card' }, [
      el('h3', { text: 'Data' }),
      el('p', { class: 'muted small', text: 'Everything lives in this browser. Export a backup, import it on another device, or wipe it.' }),
      el('div', { class: 'btn-row' }, [exportBtn, importBtn, clearBtn, importInput])
    ]));
  }

  function buildNav() {
    var nav = document.getElementById('nav');
    SECTIONS.forEach(function (s) {
      nav.appendChild(el('button', { class: 'nav-item', dataset: { id: s.id }, onclick: function () { navTo(s.id); } }, [
        el('span', { class: 'nav-icon', text: s.icon }),
        el('span', { class: 'nav-label', text: s.label })
      ]));
    });
  }

  function boot() {
    buildNav();
    var hash = location.hash.replace('#', '');
    if (SECTIONS.find(function (s) { return s.id === hash; })) current = hash;
    window.addEventListener('hashchange', function () {
      var h = location.hash.replace('#', '');
      if (SECTIONS.find(function (s) { return s.id === h; }) && h !== current) {
        current = h;
        rerender();
      }
    });
    applyTheme();
    rerender();
  }

  PD.app = { boot: boot, rerender: rerender, renderSettings: renderSettings };
  document.addEventListener('DOMContentLoaded', boot);
})(window.PD);
