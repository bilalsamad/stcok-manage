/* =========================================================
   utils.js — shared helpers (global NF namespace, no modules)
   ========================================================= */
(function (w) {
  'use strict';
  const NF = (w.NF = w.NF || {});
  const nfmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const ifmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

  const U = {
    esc(value) {
      return String(value == null ? '' : value)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },
    num(value) {
      const n = parseFloat(String(value == null ? '' : value).replace(/,/g, ''));
      return Number.isFinite(n) ? n : 0;
    },
    round(n) { return Math.round((U.num(n) + Number.EPSILON) * 100) / 100; },
    money(value) { return 'Rs ' + nfmt.format(U.num(value)); },
    integer(value) { return ifmt.format(U.num(value)); },
    pad(n, len) { return String(n).padStart(len, '0'); },
    uid(prefix) {
      return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    },
    todayISO() {
      const d = new Date();
      return d.getFullYear() + '-' + U.pad(d.getMonth() + 1, 2) + '-' + U.pad(d.getDate(), 2);
    },
    dateISO(d) {
      const x = d instanceof Date ? d : new Date(d);
      if (isNaN(x.getTime())) return U.todayISO();
      return x.getFullYear() + '-' + U.pad(x.getMonth() + 1, 2) + '-' + U.pad(x.getDate(), 2);
    },
    fmtDate(value, withYear) {
      if (!value) return '—';
      const parts = String(value).slice(0, 10).split('-');
      if (parts.length !== 3) return String(value);
      const d = new Date(+parts[0], +parts[1] - 1, +parts[2]);
      if (isNaN(d.getTime())) return String(value);
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return U.pad(d.getDate(), 2) + ' ' + months[d.getMonth()] + (withYear === false ? '' : ' ' + d.getFullYear());
    },
    monthKey(value) { return String(value || '').slice(0, 7); },
    clone(obj) { return JSON.parse(JSON.stringify(obj)); },
    debounce(fn, ms) {
      let t;
      return function () {
        const args = arguments, ctx = this;
        clearTimeout(t);
        t = setTimeout(() => fn.apply(ctx, args), ms || 200);
      };
    },
    download(filename, content, mime) {
      const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    downloadCSV(filename, headers, rows) {
      const cell = (v) => {
        const s = String(v == null ? '' : v);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      };
      const lines = [headers.map(cell).join(',')].concat(rows.map(r => r.map(cell).join(',')));
      U.download(filename, '\ufeff' + lines.join('\r\n'), 'text/csv;charset=utf-8;');
    },
    icon(name, cls) {
      return '<svg class="ic ' + (cls || '') + '"><use href="#i-' + U.esc(name) + '"/></svg>';
    },
    toast(message, type, title) {
      const root = document.getElementById('toastRoot');
      if (!root) return;
      const t = type || 'success';
      const iconName = t === 'error' ? 'alert' : t === 'warning' ? 'alert' : 'check';
      const el = document.createElement('div');
      el.className = 'toast ' + t;
      el.innerHTML = U.icon(iconName) + '<div class="toast-div"><div class="toast-title">' +
        U.esc(title || (t === 'error' ? 'Error' : t === 'warning' ? 'Warning' : 'Success')) +
        '</div><div class="toast-msg">' + U.esc(message) + '</div></div>' +
        '<button class="toast-close" aria-label="Close">' + U.icon('close') + '</button>';
      root.appendChild(el);
      const remove = () => { el.style.opacity = '0'; el.style.transform = 'translateX(20px)'; setTimeout(() => el.remove(), 220); };
      el.querySelector('.toast-close').addEventListener('click', remove);
      setTimeout(remove, 4200);
    },
    confirm(message, title, okLabel) {
      return new Promise(resolve => {
        if (!NF.ui || !NF.ui.openModal) { resolve(w.confirm(message)); return; }
        let settled = false;
        const finish = (value) => { if (!settled) { settled = true; NF.ui.closeModal(); resolve(value); } };
        NF.ui.openModal({
          title: title || 'Please confirm',
          size: 'small',
          body: '<div class="confirm-text">' + U.esc(message) + '</div>',
          footer: '<button class="btn" data-act="cancel">Cancel</button>' +
                  '<button class="btn btn-danger" data-act="ok">' + U.esc(okLabel || 'Delete') + '</button>',
          onMount(root) {
            root.querySelector('[data-act="cancel"]').addEventListener('click', () => finish(false));
            root.querySelector('[data-act="ok"]').addEventListener('click', () => finish(true));
          },
          onClose() { finish(false); }
        });
      });
    },
    emptyState(title, text, actionHtml, icon) {
      return '<div class="empty-state"><div class="empty-icon">' + U.icon(icon || 'stock') + '</div>' +
        '<h3>' + U.esc(title) + '</h3><p>' + U.esc(text) + '</p>' + (actionHtml || '') + '</div>';
    },
    statusBadge(status) {
      const map = {
        'Paid': 'success', 'Unpaid': 'danger', 'Partial': 'warning',
        'Pending': 'warning', 'Confirmed': 'info', 'Dispatched': 'purple',
        'Delivered': 'success', 'Cancelled': 'danger', 'Returned': 'danger'
      };
      return '<span class="badge ' + (map[status] || '') + '">' + U.esc(status || '—') + '</span>';
    },
    inRange(date, from, to) {
      const d = String(date || '').slice(0, 10);
      if (!d) return false;
      if (from && d < from) return false;
      if (to && d > to) return false;
      return true;
    },
    periodRange(period) {
      const now = new Date();
      const iso = (d) => U.dateISO(d);
      if (period === 'daily') return { from: U.todayISO(), to: U.todayISO() };
      if (period === 'weekly') { const d = new Date(now); d.setDate(d.getDate() - 6); return { from: iso(d), to: iso(now) }; }
      if (period === 'monthly') return { from: iso(new Date(now.getFullYear(), now.getMonth(), 1)), to: iso(now) };
      if (period === 'yearly') return { from: iso(new Date(now.getFullYear(), 0, 1)), to: iso(now) };
      return { from: '', to: '' };
    }
  };

  NF.utils = U;
})(window);
