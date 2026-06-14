/* notes.js — quick notes with pin + newest-first ordering */
window.PD = window.PD || {};
(function (PD) {
  'use strict';
  var ui = PD.ui, el = ui.el;

  function noteForm(existing) {
    var title = el('input', { type: 'text', value: existing ? existing.title : '', placeholder: 'Title' });
    var body = el('textarea', { rows: 6, placeholder: 'Write something…' }, existing && existing.body ? existing.body : '');
    ui.modal({
      title: existing ? 'Edit note' : 'New note',
      submitLabel: existing ? 'Save changes' : 'Add note',
      body: [ui.field('Title', title), ui.field('Body', body)],
      onSubmit: function () {
        var data = { title: title.value.trim(), body: body.value.trim() };
        if (!data.title && !data.body) { ui.toast('Note is empty', 'error'); return false; }
        if (existing) { PD.store.update('notes', existing.id, data); ui.toast('Note updated'); }
        else { data.pinned = false; PD.store.add('notes', data); ui.toast('Note added'); }
        PD.app.rerender();
      }
    });
  }

  function card(n) {
    return el('div', { class: 'card note-card' + (n.pinned ? ' pinned' : '') }, [
      el('div', { class: 'note-top' }, [
        el('h3', { text: n.title || 'Untitled' }),
        el('div', { class: 'row-actions' }, [
          el('button', { class: 'icon-btn', title: n.pinned ? 'Unpin' : 'Pin', text: n.pinned ? '📌' : '📍', onclick: function () {
            PD.store.update('notes', n.id, { pinned: !n.pinned }); PD.app.rerender();
          }}),
          el('button', { class: 'icon-btn', title: 'Edit', text: '✎', onclick: function () { noteForm(n); } }),
          el('button', { class: 'icon-btn', title: 'Delete', text: '🗑', onclick: function () {
            ui.confirmDialog('Delete this note?', function () { PD.store.remove('notes', n.id); PD.app.rerender(); });
          }})
        ])
      ]),
      n.body ? el('p', { class: 'note-body', text: n.body }) : null,
      el('span', { class: 'muted small', text: ui.fmtDate(n.updatedAt || n.createdAt) })
    ]);
  }

  function render(container) {
    container.appendChild(el('div', { class: 'section-head' }, [
      el('div', {}, [el('h2', { text: 'Notes' }), el('p', { class: 'muted', text: PD.state.notes.length + ' notes' })]),
      el('button', { class: 'btn primary', text: '+ New note', onclick: function () { noteForm(); } })
    ]));
    if (!PD.state.notes.length) { container.appendChild(ui.emptyState('No notes yet.')); return; }
    var sorted = PD.state.notes.slice().sort(function (a, b) {
      return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.updatedAt || 0) - (a.updatedAt || 0);
    });
    var grid = el('div', { class: 'grid' });
    sorted.forEach(function (n) { grid.appendChild(card(n)); });
    container.appendChild(grid);
  }

  PD.notes = { render: render, noteForm: noteForm };
})(window.PD);
