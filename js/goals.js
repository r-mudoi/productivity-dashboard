/* goals.js — goals with progress derived from linked tasks (or manual override) */
window.PD = window.PD || {};
(function (PD) {
  'use strict';
  var ui = PD.ui, el = ui.el;

  function progressFor(goal) {
    if (typeof goal.manualProgress === 'number') return goal.manualProgress;
    var linked = PD.state.tasks.filter(function (t) { return t.goalId === goal.id; });
    if (!linked.length) return 0;
    var done = linked.filter(function (t) { return t.status === 'done'; }).length;
    return Math.round((done / linked.length) * 100);
  }

  function goalForm(existing) {
    var title = el('input', { type: 'text', required: 'required', value: existing ? existing.title : '', placeholder: 'e.g. Launch portfolio site' });
    var desc = el('textarea', { rows: 3, placeholder: 'Why does this matter? (optional)' }, existing && existing.description ? existing.description : '');
    var target = el('input', { type: 'date', value: existing ? ui.dateInputValue(existing.targetDate) : '' });
    var manual = el('input', {
      type: 'number', min: 0, max: 100, placeholder: 'auto from tasks',
      value: (existing && typeof existing.manualProgress === 'number') ? existing.manualProgress : ''
    });

    ui.modal({
      title: existing ? 'Edit goal' : 'New goal',
      submitLabel: existing ? 'Save changes' : 'Add goal',
      body: [
        ui.field('Title', title),
        ui.field('Description', desc),
        ui.field('Target date', target),
        ui.field('Manual progress %', manual, 'Leave blank to auto-calculate from linked tasks.')
      ],
      onSubmit: function () {
        var data = {
          title: title.value.trim(),
          description: desc.value.trim(),
          targetDate: ui.dateToTs(target.value),
          manualProgress: manual.value === '' ? null : Math.max(0, Math.min(100, Number(manual.value)))
        };
        if (!data.title) { ui.toast('Title is required', 'error'); return false; }
        if (existing) { PD.store.update('goals', existing.id, data); ui.toast('Goal updated'); }
        else { PD.store.add('goals', data); ui.toast('Goal added'); }
        PD.app.rerender();
      }
    });
  }

  function card(g) {
    var pct = progressFor(g);
    var linked = PD.state.tasks.filter(function (t) { return t.goalId === g.id; });
    var done = linked.filter(function (t) { return t.status === 'done'; }).length;
    return el('div', { class: 'card goal-card' }, [
      el('div', { class: 'goal-top' }, [
        el('div', {}, [
          el('h3', { text: g.title }),
          g.targetDate ? el('span', { class: 'muted small', text: 'Target ' + ui.fmtDate(g.targetDate) }) : null
        ]),
        el('div', { class: 'row-actions' }, [
          el('button', { class: 'icon-btn', title: 'Edit', text: '✎', onclick: function () { goalForm(g); } }),
          el('button', { class: 'icon-btn', title: 'Delete', text: '🗑', onclick: function () {
            ui.confirmDialog('Delete this goal? Linked tasks will be unlinked.', function () { PD.store.remove('goals', g.id); PD.app.rerender(); });
          }})
        ])
      ]),
      g.description ? el('p', { class: 'muted', text: g.description }) : null,
      el('div', { class: 'progress' }, [el('div', { class: 'progress-bar', style: 'width:' + pct + '%' })]),
      el('div', { class: 'goal-foot muted small', text: pct + '%' + (typeof g.manualProgress === 'number' ? ' (manual)' : ' · ' + done + '/' + linked.length + ' tasks done') })
    ]);
  }

  function render(container) {
    container.appendChild(el('div', { class: 'section-head' }, [
      el('div', {}, [el('h2', { text: 'Goals' }), el('p', { class: 'muted', text: PD.state.goals.length + ' goals' })]),
      el('button', { class: 'btn primary', text: '+ New goal', onclick: function () { goalForm(); } })
    ]));
    if (!PD.state.goals.length) { container.appendChild(ui.emptyState('No goals yet — what are you working toward?')); return; }
    var grid = el('div', { class: 'grid' });
    PD.state.goals.forEach(function (g) { grid.appendChild(card(g)); });
    container.appendChild(grid);
  }

  PD.goals = { render: render, goalForm: goalForm, progressFor: progressFor };
})(window.PD);
