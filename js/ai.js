/* ai.js — heuristic prioritization + optional Claude API ("bring your own key") */
window.PD = window.PD || {};
(function (PD) {
  'use strict';

  var DAY = 86400000;

  // Higher score = more important to do soon.
  function scoreTask(task) {
    var score = 0;
    var priorityWeight = { high: 40, med: 20, low: 8 };
    score += priorityWeight[task.priority] != null ? priorityWeight[task.priority] : 20;

    if (task.dueDate) {
      var startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
      var days = Math.round((task.dueDate - startOfToday.getTime()) / DAY);
      if (days < 0) score += 60 + Math.min(40, Math.abs(days) * 5); // overdue climbs
      else if (days === 0) score += 55;
      else if (days === 1) score += 40;
      else if (days <= 3) score += 28;
      else if (days <= 7) score += 15;
      else score += 5;
    }

    if (task.createdAt) {
      var age = Math.floor((Date.now() - task.createdAt) / DAY);
      score += Math.min(15, age); // stale tasks bubble up slowly
    }

    if (task.goalId) score += 10; // goal-linked work matters more
    return score;
  }

  function rankedTasks() {
    return PD.state.tasks
      .filter(function (t) { return t.status !== 'done'; })
      .map(function (t) { return { task: t, score: scoreTask(t) }; })
      .sort(function (a, b) { return b.score - a.score; });
  }

  function habitsDueToday() {
    var today = PD.ui.todayStr();
    return PD.state.habits.filter(function (h) {
      return (h.history || []).indexOf(today) === -1;
    });
  }

  function buildDailyPlan(limit) {
    limit = limit || 6;
    return {
      tasks: rankedTasks().slice(0, limit),
      habits: habitsDueToday()
    };
  }

  // ---------- Optional Claude API ----------
  function hasKey() {
    return !!(PD.state.settings && PD.state.settings.apiKey);
  }

  function buildPrompt() {
    var open = PD.state.tasks.filter(function (t) { return t.status !== 'done'; });
    var lines = [];
    lines.push('You are a focused, practical productivity coach. Using my data below, produce:');
    lines.push('1. A prioritized list of what to do today (most important first), each with a one-line reason.');
    lines.push('2. A simple time-blocked plan for the day.');
    lines.push('Be concise and realistic. Plain text with clear headings.');
    lines.push('');
    lines.push('## Open tasks');
    if (!open.length) lines.push('(none)');
    open.forEach(function (t) {
      lines.push('- ' + t.title + ' [priority: ' + (t.priority || 'med') + ']'
        + (t.dueDate ? ' (due ' + PD.ui.fmtDate(t.dueDate) + ')' : '')
        + (t.notes ? ' — ' + t.notes : ''));
    });
    lines.push('');
    lines.push('## Goals');
    if (!PD.state.goals.length) lines.push('(none)');
    PD.state.goals.forEach(function (g) {
      lines.push('- ' + g.title + (g.targetDate ? ' (target ' + PD.ui.fmtDate(g.targetDate) + ')' : ''));
    });
    lines.push('');
    lines.push('## Habits still to do today');
    var due = habitsDueToday();
    if (!due.length) lines.push('(all done or none)');
    due.forEach(function (h) { lines.push('- ' + h.name + ' (current streak ' + (h.streak || 0) + ')'); });
    return lines.join('\n');
  }

  function callClaude() {
    var s = PD.state.settings;
    return fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': s.apiKey,
        'anthropic-version': '2023-06-01',
        // Required to call the API directly from a browser.
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: s.model || 'claude-sonnet-4-6',
        max_tokens: 1024,
        messages: [{ role: 'user', content: buildPrompt() }]
      })
    }).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (t) {
          throw new Error('API ' + res.status + ': ' + t.slice(0, 300));
        });
      }
      return res.json();
    }).then(function (data) {
      return (data.content || []).map(function (b) { return b.text || ''; }).join('\n').trim();
    });
  }

  PD.ai = {
    scoreTask: scoreTask,
    rankedTasks: rankedTasks,
    habitsDueToday: habitsDueToday,
    buildDailyPlan: buildDailyPlan,
    hasKey: hasKey,
    buildPrompt: buildPrompt,
    callClaude: callClaude
  };
})(window.PD);
