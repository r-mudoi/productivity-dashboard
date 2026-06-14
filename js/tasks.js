/* tasks.js — task list, CRUD, filtering & sorting */
window.PD = window.PD || {};
(function (PD) {
  'use strict';
  var ui = PD.ui, el = ui.el;

  var filter = 'open';   // open | all | done
  var sort = 'priority'; // priority | due | created

  function taskForm(existing) {
    var title = el('input', { type: 'text', required: 'required', value: existing ? existing.title : '', placeholder: 'What needs doing?' });
    var notes = el('textarea', { rows: 3, placeholder: 'Notes (optional)' }, existing && existing.notes ? existing.notes : '');
    var due = el('input', { type: 'date', value: existing ? ui.dateInputValue(existing.dueDate) : '' });
    var priority = el('select', {}, ['low', 'med', 'high'].map(function (p) {
      return el('option', { value: p, selected: existing ? existing.priority === p : p === 'med' }, p === 'med' ? 'medium' : p);
    }));
    var goalSel = el('select', {}, [el('option', { value: '' }, '— none —')].concat(
      PD.state.goals.map(function (g) {
        return el('option', { value: g.id, selected: existing && existing.goalId === g.id }, g.title);
      })));

    ui.modal({
      title: existing ? 'Edit task' : 'New task',
      submitLabel: existing ? 'Save changes' : 'Add task',
      body: [
        ui.field('Title', title),
        ui.field('Notes', notes),
        ui.field('Due date', due),
        ui.field('Priority', priority),
        ui.field('Linked goal', goalSel)
      ],
      onSubmit: function () {
        var data = {
          title: title.value.trim(),
          notes: notes.value.trim(),
          dueDate: ui.dateToTs(due.value),
          priority: priority.value,
          goalId: goalSel.value || null
        };
        if (!data.title) { ui.toast('Title is required', 'error'); return false; }
        if (existing) { PD.store.update('tasks', existing.id, data); ui.toast('Task updated'); }
        else { data.status = 'todo'; PD.store.add('tasks', data); ui.toast('Task added'); }
        PD.app.rerender();
      }
    });
  }

  function toggle(t) {
    PD.store.update('tasks', t.id, { status: t.status === 'done' ? 'todo' : 'done' });
    PD.app.rerender();
  }

  function row(t) {
    var goal = t.goalId ? PD.store.get('goals', t.goalId) : null;
    var overdue = t.dueDate && t.status !== 'done' && t.dueDate < Date.now();
    return el('div', { class: 'task-row card' + (t.status === 'done' ? ' done' : '') }, [
      el('button', {
        class: 'check' + (t.status === 'done' ? ' on' : ''),
        title: 'Toggle complete', onclick: function () { toggle(t); }
      }, t.status === 'done' ? '✓' : ''),
      el('div', { class: 'task-main' }, [
        el('div', { class: 'task-title', text: t.title }),
        el('div', { class: 'task-meta' }, [
          el('span', { class: 'pill p-' + (t.priority || 'med'), text: t.priority === 'med' ? 'medium' : (t.priority || 'med') }),
          t.dueDate ? el('span', { class: 'pill due' + (overdue ? ' overdue' : ''), text: ui.relative(t.dueDate) }) : null,
          goal ? el('span', { class: 'pill goal', text: '🎯 ' + goal.title }) : null
        ]),
        t.notes ? el('div', { class: 'task-note muted', text: t.notes }) : null
      ]),
      el('div', { class: 'row-actions' }, [
        el('button', { class: 'icon-btn', title: 'Edit', text: '✎', onclick: function () { taskForm(t); } }),
        el('button', { class: 'icon-btn', title: 'Delete', text: '🗑', onclick: function () {
          ui.confirmDialog('Delete this task?', function () { PD.store.remove('tasks', t.id); PD.app.rerender(); });
        }})
      ])
    ]);
  }

  function getList() {
    var list = PD.state.tasks.slice();
    if (filter === 'open') list = list.filter(function (t) { return t.status !== 'done'; });
    else if (filter === 'done') list = list.filter(function (t) { return t.status === 'done'; });

    if (sort === 'priority') list.sort(function (a, b) { return PD.ai.scoreTask(b) - PD.ai.scoreTask(a); });
    else if (sort === 'due') list.sort(function (a, b) { return (a.dueDate || Infinity) - (b.dueDate || Infinity); });
    else list.sort(function (a, b) { return b.createdAt - a.createdAt; });
    return list;
  }

  function seg(label, opts, current, onPick) {
    return el('div', { class: 'seg' }, [
      el('span', { class: 'seg-label', text: label }),
      el('div', { class: 'seg-btns' }, opts.map(function (o) {
        return el('button', { class: 'seg-btn' + (o === current ? ' active' : ''), text: o, onclick: function () { onPick(o); } });
      }))
    ]);
  }

  function render(container) {
    var list = getList();
    container.appendChild(el('div', { class: 'section-head' }, [
      el('div', {}, [el('h2', { text: 'Tasks' }), el('p', { class: 'muted', text: list.length + ' shown' })]),
      el('button', { class: 'btn primary', text: '+ New task', onclick: function () { taskForm(); } })
    ]));
    container.appendChild(el('div', { class: 'controls' }, [
      seg('Filter', ['open', 'all', 'done'], filter, function (v) { filter = v; PD.app.rerender(); }),
      seg('Sort', ['priority', 'due', 'created'], sort, function (v) { sort = v; PD.app.rerender(); })
    ]));

    if (!list.length) { container.appendChild(ui.emptyState('No tasks here yet — add your first one.')); return; }
    var wrap = el('div', { class: 'stack' });
    list.forEach(function (t) { wrap.appendChild(row(t)); });
    container.appendChild(wrap);
  }

  PD.tasks = { render: render, taskForm: taskForm };
})(window.PD);
