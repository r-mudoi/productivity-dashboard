/* habits.js — daily check-off habits with streaks and a 7-day grid */
window.PD = window.PD || {};
(function (PD) {
  'use strict';
  var ui = PD.ui, el = ui.el;
  var DAY = 86400000;

  function dayStr(date) {
    var m = String(date.getMonth() + 1).padStart(2, '0');
    var d = String(date.getDate()).padStart(2, '0');
    return date.getFullYear() + '-' + m + '-' + d;
  }

  function last7() {
    var days = [];
    for (var i = 6; i >= 0; i--) days.push(dayStr(new Date(Date.now() - i * DAY)));
    return days;
  }

  // Count consecutive days ending today (or yesterday if today not yet done).
  function computeStreak(history) {
    var set = {};
    (history || []).forEach(function (d) { set[d] = true; });
    var cursor = new Date();
    if (!set[dayStr(cursor)]) cursor = new Date(Date.now() - DAY);
    var streak = 0;
    while (set[dayStr(cursor)]) {
      streak++;
      cursor = new Date(cursor.getTime() - DAY);
    }
    return streak;
  }

  function toggleDay(h, day) {
    var set = {};
    (h.history || []).forEach(function (d) { set[d] = true; });
    if (set[day]) delete set[day]; else set[day] = true;
    var history = Object.keys(set).sort();
    var streak = computeStreak(history);
    var best = Math.max(h.best || 0, streak);
    PD.store.update('habits', h.id, { history: history, streak: streak, best: best });
    PD.app.rerender();
  }

  function habitForm(existing) {
    var name = el('input', { type: 'text', required: 'required', value: existing ? existing.name : '', placeholder: 'e.g. Read 20 minutes' });
    ui.modal({
      title: existing ? 'Edit habit' : 'New habit',
      submitLabel: existing ? 'Save changes' : 'Add habit',
      body: [ui.field('Habit', name)],
      onSubmit: function () {
        var v = name.value.trim();
        if (!v) { ui.toast('Name is required', 'error'); return false; }
        if (existing) { PD.store.update('habits', existing.id, { name: v }); ui.toast('Habit updated'); }
        else { PD.store.add('habits', { name: v, history: [], streak: 0, best: 0 }); ui.toast('Habit added'); }
        PD.app.rerender();
      }
    });
  }

  function card(h) {
    var today = ui.todayStr();
    var grid = el('div', { class: 'habit-week' }, last7().map(function (d) {
      var on = (h.history || []).indexOf(d) !== -1;
      var label = new Date(d + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short' }).charAt(0);
      return el('button', {
        class: 'habit-day' + (on ? ' on' : '') + (d === today ? ' today' : ''),
        title: d, onclick: function () { toggleDay(h, d); }
      }, label);
    }));
    return el('div', { class: 'card habit-card' }, [
      el('div', { class: 'habit-top' }, [
        el('div', {}, [
          el('h3', { text: h.name }),
          el('span', { class: 'muted small', text: '🔥 ' + (h.streak || 0) + '-day streak · best ' + (h.best || 0) })
        ]),
        el('div', { class: 'row-actions' }, [
          el('button', { class: 'icon-btn', title: 'Edit', text: '✎', onclick: function () { habitForm(h); } }),
          el('button', { class: 'icon-btn', title: 'Delete', text: '🗑', onclick: function () {
            ui.confirmDialog('Delete this habit?', function () { PD.store.remove('habits', h.id); PD.app.rerender(); });
          }})
        ])
      ]),
      grid
    ]);
  }

  function render(container) {
    container.appendChild(el('div', { class: 'section-head' }, [
      el('div', {}, [el('h2', { text: 'Habits' }), el('p', { class: 'muted', text: PD.state.habits.length + ' habits' })]),
      el('button', { class: 'btn primary', text: '+ New habit', onclick: function () { habitForm(); } })
    ]));
    if (!PD.state.habits.length) { container.appendChild(ui.emptyState('No habits yet — start small, pick one.')); return; }
    var grid = el('div', { class: 'grid' });
    PD.state.habits.forEach(function (h) { grid.appendChild(card(h)); });
    container.appendChild(grid);
  }

  PD.habits = { render: render, habitForm: habitForm, computeStreak: computeStreak };
})(window.PD);
