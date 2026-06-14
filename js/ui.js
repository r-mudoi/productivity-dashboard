/* ui.js — shared DOM helpers: el(), modal, toast, fields, date formatting */
window.PD = window.PD || {};
(function (PD) {
  'use strict';

  function appendChildren(node, children) {
    if (children == null || children === false) return;
    if (Array.isArray(children)) {
      children.forEach(function (c) { appendChildren(node, c); });
    } else if (children instanceof Node) {
      node.appendChild(children);
    } else {
      node.appendChild(document.createTextNode(String(children)));
    }
  }

  // el('div', {class:'x', onclick:fn, dataset:{id:1}}, [childNodes | 'text'])
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'html') node.innerHTML = v;
        else if (k === 'dataset') Object.assign(node.dataset, v);
        else if (k.indexOf('on') === 0 && typeof v === 'function') {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else {
          node.setAttribute(k, v);
        }
      });
    }
    appendChildren(node, children);
    return node;
  }

  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  function toast(msg, type) {
    var host = document.getElementById('toast-host');
    if (!host) {
      host = el('div', { id: 'toast-host', class: 'toast-host' });
      document.body.appendChild(host);
    }
    var t = el('div', { class: 'toast ' + (type || ''), text: msg });
    host.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 10);
    setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { t.remove(); }, 300);
    }, 2600);
  }

  // modal({title, body, onSubmit, submitLabel}). onSubmit returning false keeps it open.
  function modal(opts) {
    var overlay = el('div', { class: 'modal-overlay' });
    function close() { document.removeEventListener('keydown', onKey); overlay.remove(); }
    function onKey(e) { if (e.key === 'Escape') close(); }

    var form = el('form', { class: 'modal', onsubmit: function (e) {
      e.preventDefault();
      if (opts.onSubmit && opts.onSubmit() === false) return;
      close();
    }});

    form.appendChild(el('div', { class: 'modal-header' }, [
      el('h3', { text: opts.title }),
      el('button', { type: 'button', class: 'icon-btn', html: '&times;', onclick: close })
    ]));
    var body = el('div', { class: 'modal-body' });
    appendChildren(body, opts.body);
    form.appendChild(body);
    form.appendChild(el('div', { class: 'modal-footer' }, [
      el('button', { type: 'button', class: 'btn ghost', text: 'Cancel', onclick: close }),
      el('button', { type: 'submit', class: 'btn primary', text: opts.submitLabel || 'Save' })
    ]));

    overlay.appendChild(form);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);

    var first = form.querySelector('input, textarea, select');
    if (first) first.focus();
    return { close: close, form: form };
  }

  function field(label, inputNode, hint) {
    return el('label', { class: 'field' }, [
      el('span', { class: 'field-label', text: label }),
      inputNode,
      hint ? el('span', { class: 'field-hint', text: hint }) : null
    ]);
  }

  function confirmDialog(message, onYes) {
    modal({
      title: 'Please confirm',
      body: el('p', { text: message }),
      submitLabel: 'Yes, continue',
      onSubmit: function () { onYes(); }
    });
  }

  function fmtDate(ts) {
    if (!ts) return '';
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function todayStr() {
    var d = new Date();
    // Local-date YYYY-MM-DD (avoids UTC off-by-one from toISOString()).
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function dateInputValue(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function dateToTs(str) {
    if (!str) return null;
    return new Date(str + 'T00:00:00').getTime();
  }

  function relative(ts) {
    if (!ts) return '';
    var DAY = 86400000;
    var startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
    var days = Math.round((ts - startOfToday.getTime()) / DAY);
    if (days === 0) return 'today';
    if (days === 1) return 'tomorrow';
    if (days === -1) return 'yesterday';
    if (days < 0) return Math.abs(days) + ' days overdue';
    return 'in ' + days + ' days';
  }

  function emptyState(msg) {
    return el('div', { class: 'empty' }, [
      el('div', { class: 'empty-mark', text: '◇' }),
      el('div', { text: msg })
    ]);
  }

  PD.ui = {
    el: el, clear: clear, appendChildren: appendChildren,
    toast: toast, modal: modal, field: field, confirmDialog: confirmDialog,
    fmtDate: fmtDate, todayStr: todayStr, dateInputValue: dateInputValue,
    dateToTs: dateToTs, relative: relative, emptyState: emptyState
  };
})(window.PD);
