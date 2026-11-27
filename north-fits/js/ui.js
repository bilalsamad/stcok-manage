/* =========================================================
   ui.js — modal system and reusable markup helpers
   ========================================================= */
(function (w) {
  'use strict';
  const NF = (w.NF = w.NF || {});
  const U = NF.utils;
  const stack = [];

  function openModal(opts) {
    const root = document.getElementById('modalRoot');
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const size = opts.size === 'wide' ? 'wide' : opts.size === 'small' ? 'small' : '';
    backdrop.innerHTML =
      '<div class="modal ' + size + '" role="dialog" aria-modal="true">' +
        '<div class="modal-head"><div><h2>' + U.esc(opts.title || '') + '</h2>' +
          (opts.subtitle ? '<p>' + U.esc(opts.subtitle) + '</p>' : '') + '</div>' +
          '<button class="icon-btn" data-modal-close aria-label="Close">' + U.icon('close') + '</button></div>' +
        '<div class="modal-body">' + (opts.body || '') + '</div>' +
        (opts.footer ? '<div class="modal-foot">' + opts.footer + '</div>' : '') +
      '</div>';

    const api = { element: backdrop, opts: opts, close: () => closeModal(api) };
    stack.push(api);
    root.appendChild(backdrop);

    backdrop.querySelector('[data-modal-close]').addEventListener('click', () => closeModal(api));
    if (opts.dismissible !== false) {
      backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) closeModal(api); });
    }
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape' && stack[stack.length - 1] === api) { closeModal(api); }
      if (e.key === 'Escape') document.removeEventListener('keydown', esc);
    });
    if (opts.onMount) opts.onMount(backdrop, api);
    const first = backdrop.querySelector('input:not([type=hidden]), select, textarea');
    if (first && opts.autofocus !== false) setTimeout(() => first.focus(), 30);
    return api;
  }

  function closeModal(api) {
    const target = api || stack[stack.length - 1];
    if (!target) return;
    const idx = stack.indexOf(target);
    if (idx === -1) return;
    stack.splice(idx, 1);
    target.element.remove();
    if (target.opts.onClose) target.opts.onClose();
  }

  function pageHead(title, subtitle, actions) {
    return '<div class="page-head"><div><h1>' + U.esc(title) + '</h1><p>' + U.esc(subtitle || '') + '</p></div>' +
      '<div class="page-actions">' + (actions || '') + '</div></div>';
  }

  function statCard(o) {
    const tones = {
      blue: ['#eaf1ff', '#2563eb'], cyan: ['#e4fbfd', '#0891b2'], green: ['#e7f8f2', '#059669'],
      amber: ['#fff5e3', '#d97706'], red: ['#feecec', '#dc2626'], purple: ['#f1ebff', '#7c3aed']
    };
    const c = tones[o.tone] || tones.blue;
    return '<div class="stat-card" style="--tint:' + c[0] + ';--tone:' + c[1] + '">' +
      '<div class="stat-top"><span class="stat-label">' + U.esc(o.label) + '</span>' +
      '<span class="stat-icon">' + U.icon(o.icon || 'reports') + '</span></div>' +
      '<div class="stat-value">' + U.esc(o.value) + '</div>' +
      '<div class="stat-foot">' + (o.foot || '') + '</div></div>';
  }

  function card(title, subtitle, body, tools) {
    return '<div class="card"><div class="card-head"><div><h2>' + U.esc(title) + '</h2>' +
      (subtitle ? '<p>' + U.esc(subtitle) + '</p>' : '') + '</div>' +
      (tools ? '<div class="page-actions">' + tools + '</div>' : '') + '</div>' +
      '<div class="card-body' + (body && body.indexOf('data-table') !== -1 ? ' flush' : '') + '">' + (body || '') + '</div></div>';
  }

  function field(label, control, opts) {
    opts = opts || {};
    return '<div class="form-group' + (opts.full ? ' full' : '') + '">' +
      '<label for="' + U.esc(opts.id || '') + '">' + U.esc(label) + (opts.required ? ' <span class="req">*</span>' : '') + '</label>' +
      control + (opts.hint ? '<span class="hint">' + U.esc(opts.hint) + '</span>' : '') + '</div>';
  }

  function optionsHtml(values, selected, placeholder) {
    let html = placeholder ? '<option value="">' + U.esc(placeholder) + '</option>' : '';
    (values || []).forEach(v => {
      const val = typeof v === 'object' ? v.value : v;
      const label = typeof v === 'object' ? v.label : v;
      html += '<option value="' + U.esc(val) + '"' + (String(val) === String(selected) ? ' selected' : '') + '>' + U.esc(label) + '</option>';
    });
    return html;
  }

  function select(name, values, selected, opts) {
    opts = opts || {};
    return '<select class="' + (opts.cls || 'select-field') + '" name="' + U.esc(name) + '" id="' + U.esc(opts.id || name) + '"' +
      (opts.required ? ' required' : '') + (opts.attrs || '') + '>' +
      optionsHtml(values, selected, opts.placeholder) + '</select>';
  }

  function table(columns, rows, emptyHtml, footHtml) {
    if (!rows || !rows.length) return emptyHtml || U.emptyState('No records found', 'Add a record to get started.');
    let html = '<div class="table-scroll"><table class="data-table"><thead><tr>';
    columns.forEach(c => { html += '<th' + (c.align ? ' style="text-align:' + c.align + '"' : '') + '>' + U.esc(c.title) + '</th>'; });
    const bodyHtml = Array.isArray(rows) ? rows.join('') : String(rows);
    html += '</tr></thead><tbody>' + bodyHtml + '</tbody>';
    if (footHtml) html += '<tfoot>' + footHtml + '</tfoot>';
    html += '</table></div>';
    return html;
  }

  function primaryBtn(label, icon, id) {
    return '<button class="btn btn-primary" id="' + U.esc(id || '') + '">' + U.icon(icon || 'plus') + U.esc(label) + '</button>';
  }

  function toolBtn(label, icon, id, cls) {
    return '<button class="btn ' + (cls || '') + '" id="' + U.esc(id || '') + '">' + U.icon(icon) + U.esc(label) + '</button>';
  }

  function formValue(root, name) {
    const el = root.querySelector('[name="' + name + '"]');
    return el ? el.value.trim() : '';
  }

  NF.ui = { openModal, closeModal, pageHead, statCard, card, field, optionsHtml, select, table, primaryBtn, toolBtn, formValue };
})(window);
