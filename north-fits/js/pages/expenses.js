/* =========================================================
   pages/expenses.js — expense tracking and reports
   ========================================================= */
(function (w) {
  'use strict';
  const NF = (w.NF = w.NF || {});
  NF.pages = NF.pages || {};
  const U = NF.utils, E = NF.engine, UI = NF.ui;
  const METHODS = ['Cash', 'Bank Transfer', 'Easypaisa / JazzCash', 'Card', 'Cheque', 'Other'];
  const state = { search: '', category: '', from: '', to: '' };

  function filtered() {
    const q = state.search.toLowerCase().trim();
    return NF.store.getData().expenses.filter(e => {
      if (q && ![e.category, e.description, e.paymentMethod, e.notes]
        .some(v => String(v || '').toLowerCase().includes(q))) return false;
      if (state.category && e.category !== state.category) return false;
      if (state.from || state.to) { if (!U.inRange(e.date, state.from, state.to)) return false; }
      return true;
    }).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }

  function tableHtml(rows) {
    const body = rows.map(e => '<tr><td class="strong">' + U.fmtDate(e.date) + '</td>' +
      '<td>' + U.esc(e.category) + '</td><td>' + U.esc(e.description || '—') + '<span class="sub">' + U.esc(e.notes || '') + '</span></td>' +
      '<td class="text-right strong text-danger">' + U.money(e.amount) + '</td>' +
      '<td>' + U.esc(e.paymentMethod || '—') + '</td>' +
      '<td><div class="row-actions">' +
        '<button class="icon-btn" data-act="edit" data-id="' + e.id + '" title="Edit">' + U.icon('edit') + '</button>' +
        '<button class="icon-btn danger" data-act="delete" data-id="' + e.id + '" title="Delete">' + U.icon('trash') + '</button>' +
      '</div></td></tr>').join('');
    const total = rows.reduce((a, e) => a + U.num(e.amount), 0);
    const foot = '<tr><td colspan="3">' + rows.length + ' expense(s)</td><td class="text-right">' + U.money(total) + '</td><td colspan="2"></td></tr>';
    return UI.table([{ title: 'Date' }, { title: 'Category' }, { title: 'Description' },
      { title: 'Amount', align: 'right' }, { title: 'Payment Method' }, { title: '', align: 'right' }],
      body, U.emptyState('No expenses found', 'Record your business expenses to track profitability.',
        '<button class="btn btn-primary" id="emptyAddExpense">' + U.icon('plus') + 'Add Expense</button>', 'expense'), foot);
  }

  function formHtml(e) {
    e = e || { date: U.todayISO(), category: E.OPTIONS.expense[0], description: '', amount: 0, paymentMethod: 'Cash', notes: '' };
    return '<form id="expenseForm" novalidate><div class="form-grid">' +
      UI.field('Expense Date', '<input class="input" type="date" name="date" value="' + U.esc(e.date) + '" required>', { required: true }) +
      UI.field('Expense Category', UI.select('category', E.OPTIONS.expense, e.category, { required: true }), { required: true }) +
      UI.field('Description', '<input class="input" name="description" value="' + U.esc(e.description) + '" placeholder="e.g. Fuel for delivery">', { full: true }) +
      UI.field('Amount', '<input class="input" type="number" step="0.01" min="0" name="amount" value="' + U.esc(e.amount) + '" required>', { required: true }) +
      UI.field('Payment Method', UI.select('paymentMethod', METHODS, e.paymentMethod || 'Cash')) +
      UI.field('Notes', '<textarea class="textarea" name="notes" placeholder="Optional notes">' + U.esc(e.notes) + '</textarea>', { full: true }) +
      '<div id="expenseFormError" class="form-error" style="grid-column:1/-1"></div>' +
      '</div></form>';
  }

  function openForm(id) {
    const existing = id ? NF.store.getData().expenses.find(e => e.id === id) : null;
    const modal = UI.openModal({
      title: existing ? 'Edit Expense' : 'Add Expense',
      subtitle: 'Track every business cost accurately',
      body: formHtml(existing),
      footer: '<button class="btn" data-act="cancel">Cancel</button><button class="btn btn-primary" data-act="save">' + U.icon('check') + 'Save Expense</button>',
      onMount(root) {
        const form = root.querySelector('#expenseForm');
        const err = root.querySelector('#expenseFormError');
        function save(ev) {
          if (ev) ev.preventDefault();
          const v = {};
          ['date', 'category', 'description', 'paymentMethod', 'notes'].forEach(n => { v[n] = UI.formValue(root, n); });
          v.amount = U.num(UI.formValue(root, 'amount'));
          if (!v.date) return (err.textContent = 'Expense date is required.');
          if (!v.category) return (err.textContent = 'Category is required.');
          if (v.amount <= 0) return (err.textContent = 'Amount must be greater than 0.');
          NF.store.update(draft => {
            if (existing) {
              const old = draft.expenses.find(e => e.id === existing.id);
              Object.assign(old, v);
            } else {
              draft.expenses.push(Object.assign({ id: U.uid('exp') }, v));
            }
          });
          modal.close();
          U.toast(existing ? 'Expense updated.' : 'Expense added.', 'success');
        }
        form.addEventListener('submit', save);
        root.querySelector('[data-act="save"]').addEventListener('click', save);
        root.querySelector('[data-act="cancel"]').addEventListener('click', () => modal.close());
      }
    });
  }

  async function remove(id) {
    const e = NF.store.getData().expenses.find(x => x.id === id);
    if (!e) return;
    const ok = await U.confirm('Delete expense ' + e.category + ' of ' + U.money(e.amount) + '?', 'Delete expense', 'Delete');
    if (!ok) return;
    NF.store.update(draft => { draft.expenses = draft.expenses.filter(x => x.id !== id); });
    U.toast('Expense deleted.', 'success');
  }

  function render(stateFromNav) {
    if (stateFromNav && stateFromNav.search !== undefined) state.search = stateFromNav.search;
    const d = NF.store.getData();
    const now = new Date();
    const monthKey = now.getFullYear() + '-' + U.pad(now.getMonth() + 1, 2);
    const yearKey = String(now.getFullYear());
    const monthTotal = d.expenses.filter(e => U.monthKey(e.date) === monthKey).reduce((a, e) => a + U.num(e.amount), 0);
    const yearTotal = d.expenses.filter(e => String(e.date).slice(0, 4) === yearKey).reduce((a, e) => a + U.num(e.amount), 0);
    const byCategory = E.OPTIONS.expense.map(cat => ({
      label: cat, value: d.expenses.filter(e => e.category === cat).reduce((a, e) => a + U.num(e.amount), 0),
      color: ['#2563eb', '#06b6d4', '#10b981', '#f59e0b', '#7c3aed', '#ef4444'][E.OPTIONS.expense.indexOf(cat) % 6]
    })).filter(x => x.value > 0).sort((a, b) => b.value - a.value);
    const series = NF.charts.monthlySeries(d, 12);

    let html = UI.pageHead('Expenses', 'Track and report every expense for North Fits',
      '<button class="btn" id="exportExpenses">' + U.icon('download') + 'Export CSV</button>' +
      UI.primaryBtn('Add Expense', 'plus', 'addExpense'));

    html += '<div class="stat-grid" style="grid-template-columns:repeat(4,1fr)">' +
      UI.statCard({ label: 'This Month', value: U.money(monthTotal), icon: 'calendar', tone: 'amber', foot: 'Current month expenses' }) +
      UI.statCard({ label: 'This Year', value: U.money(yearTotal), icon: 'reports', tone: 'purple', foot: yearKey + ' total' }) +
      UI.statCard({ label: 'All Time', value: U.money(d.expenses.reduce((a, e) => a + U.num(e.amount), 0)), icon: 'expense', tone: 'red', foot: d.expenses.length + ' records' }) +
      UI.statCard({ label: 'Top Category', value: byCategory.length ? byCategory[0].label : '—', icon: 'filter', tone: 'blue', foot: byCategory.length ? U.money(byCategory[0].value) : 'No data' }) +
      '</div>';

    html += '<div class="grid-2 equal">' +
      '<div class="card"><div class="card-head"><div><h2>Monthly Expense Trend</h2><p>Last 12 months</p></div></div><div class="card-body">' +
        '<div class="chart-wrap">' + NF.charts.groupedBars([{ name: 'Expenses', color: '#ef4444', data: series.expenses }], series.labels) + '</div>' +
      '</div></div>' +
      '<div class="card"><div class="card-head"><div><h2>Expenses by Category</h2><p>All-time breakdown</p></div></div><div class="card-body">' +
        NF.charts.miniBars(byCategory, 'No expenses recorded yet.') +
      '</div></div></div>';

    html += '<div class="card"><div class="table-tools">' +
      '<div class="search-field">' + U.icon('search') + '<input id="eSearch" type="search" placeholder="Search expenses..." value="' + U.esc(state.search) + '"></div>' +
      UI.select('eCategory', E.OPTIONS.expense, state.category, { id: 'eCategory', placeholder: 'All categories' }) +
      '<input class="date-field" type="date" id="eFrom" value="' + U.esc(state.from) + '" title="From date">' +
      '<input class="date-field" type="date" id="eTo" value="' + U.esc(state.to) + '" title="To date">' +
      '<button class="btn btn-sm" id="eClear">' + U.icon('refresh') + 'Clear</button>' +
      '</div><div id="expenseTableWrap">' + tableHtml(filtered()) + '</div></div>';

    return {
      html,
      mount() {
        const wrap = document.getElementById('expenseTableWrap');
        const refresh = () => {
          wrap.innerHTML = tableHtml(filtered());
          const b = document.getElementById('emptyAddExpense');
          if (b) b.addEventListener('click', () => openForm());
        };
        refresh();
        document.getElementById('eSearch').addEventListener('input', U.debounce(e => { state.search = e.target.value; refresh(); }, 180));
        document.getElementById('eCategory').addEventListener('change', e => { state.category = e.target.value; refresh(); });
        document.getElementById('eFrom').addEventListener('change', e => { state.from = e.target.value; refresh(); });
        document.getElementById('eTo').addEventListener('change', e => { state.to = e.target.value; refresh(); });
        document.getElementById('eClear').addEventListener('click', () => {
          state.search = state.category = state.from = state.to = '';
          NF.navigate('expenses');
        });
        wrap.addEventListener('click', e => {
          const btn = e.target.closest('[data-act]');
          if (!btn) return;
          if (btn.dataset.act === 'edit') openForm(btn.dataset.id);
          if (btn.dataset.act === 'delete') remove(btn.dataset.id);
        });
        document.getElementById('addExpense').addEventListener('click', () => openForm());
        document.getElementById('exportExpenses').addEventListener('click', () => {
          const rows = filtered().map(e => [e.date, e.category, e.description, e.amount, e.paymentMethod, e.notes]);
          U.downloadCSV('north-fits-expenses-' + U.todayISO() + '.csv',
            ['Date', 'Category', 'Description', 'Amount', 'Payment Method', 'Notes'], rows);
          U.toast('Expenses exported as CSV.');
        });
      }
    };
  }

  NF.pages.expenses = { title: 'Expenses', render, openForm, state };
})(window);
