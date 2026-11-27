/* =========================================================
   pages/reports.js — accounts and financial reports
   ========================================================= */
(function (w) {
  'use strict';
  const NF = (w.NF = w.NF || {});
  NF.pages = NF.pages || {};
  const U = NF.utils, E = NF.engine, UI = NF.ui;
  const state = { period: 'all', from: '', to: '' };

  function range() {
    if (state.period === 'custom') return { from: state.from, to: state.to };
    return U.periodRange(state.period);
  }

  function ledger(from, to) {
    const rows = [];
    NF.store.getData().purchases.forEach(p => {
      if (U.inRange(p.date, from, to)) rows.push({ date: p.date, type: 'Purchase', party: p.supplier || '—', detail: p.product, amount: E.purchaseTotals(p).amount, status: p.paymentStatus });
    });
    NF.store.getData().orders.forEach(o => {
      if (U.inRange(o.date, from, to) && o.status !== 'Cancelled' && o.status !== 'Returned') {
        rows.push({ date: o.date, type: 'Sale', party: o.customer, detail: o.number, amount: E.orderTotals(o).total, status: o.paymentStatus });
      }
    });
    NF.store.getData().expenses.forEach(e => {
      if (U.inRange(e.date, from, to)) rows.push({ date: e.date, type: 'Expense', party: e.category, detail: e.description || '—', amount: U.num(e.amount), status: e.paymentMethod || '—' });
    });
    return rows.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }

  function groupSum(rows, key) {
    const m = {};
    rows.forEach(r => { const k = String(r[key] || '—'); m[k] = (m[k] || 0) + U.num(r.amount); });
    return Object.keys(m).map(k => ({ label: k, value: U.round(m[k]) })).sort((a, b) => b.value - a.value);
  }

  function render(stateFromNav) {
    if (stateFromNav && stateFromNav.period) state.period = stateFromNav.period;
    const d = NF.store.getData();
    const r = range();
    const f = E.financials(d, r.from, r.to);
    const series = NF.charts.monthlySeries(d, 12);
    const rows = ledger(r.from, r.to);
    const periodLabel = { daily: 'Today', weekly: 'Last 7 days', monthly: 'This month', yearly: 'This year', all: 'All time', custom: 'Custom range' }[state.period];

    const kpis = [
      { label: 'Total Purchases', value: U.money(f.purchaseAmount), icon: 'purchase', tone: 'blue', foot: f.counts.purchases + ' purchases' },
      { label: 'Sales Revenue', value: U.money(f.salesRevenue), icon: 'orders', tone: 'green', foot: f.counts.orders + ' orders' },
      { label: 'Net Profit', value: U.money(f.netProfit), icon: 'reports', tone: 'purple', foot: 'After all expenses' },
      { label: 'Total Expenses', value: U.money(f.expenseTotal), icon: 'expense', tone: 'red', foot: f.counts.expenses + ' expenses' },
      { label: 'Inventory Value', value: U.money(f.inventoryValue), icon: 'stock', tone: 'cyan', foot: 'Current stock value' }
    ];

    const metrics = [
      ['Total Purchase Amount', f.purchaseAmount, ''],
      ['Total Sales Revenue', f.salesRevenue, 'text-success'],
      ['Cost of Goods Sold (COGS)', f.cogs, 'text-danger'],
      ['Gross Profit', f.grossProfit, 'text-success'],
      ['Total Expenses', f.expenseTotal, 'text-danger'],
      ['Net Profit', f.netProfit, f.netProfit >= 0 ? 'text-success' : 'text-danger'],
      ['Cash Received', f.cashReceived, 'text-success'],
      ['Outstanding Customer Payments', f.outstandingCustomer, 'text-warning'],
      ['Outstanding Supplier Payments', f.outstandingSupplier, 'text-warning'],
      ['Current Inventory Value', f.inventoryValue, '']
    ];

    const ledgerRows = rows.slice(0, 120).map(x =>
      '<tr><td>' + U.fmtDate(x.date) + '</td><td><span class="badge ' + (x.type === 'Sale' ? 'success' : x.type === 'Purchase' ? 'info' : 'danger') + '">' + x.type + '</span></td>' +
      '<td class="strong">' + U.esc(x.party) + '</td><td>' + U.esc(x.detail) + '</td>' +
      '<td class="text-right">' + U.money(x.amount) + '</td><td>' + U.esc(x.status) + '</td></tr>').join('');

    const salesByStatus = E.OPTIONS.orderStatus.map(st => {
      const list = d.orders.filter(o => o.date >= (r.from || '0000-00-00') && o.date <= (r.to || '9999-99-99') && o.status === st);
      return { label: st, value: list.reduce((a, o) => a + E.orderTotals(o).total, 0), count: list.length };
    }).filter(x => x.count);
    const purchaseByStatus = E.OPTIONS.payment.map(st => {
      const list = d.purchases.filter(p => p.date >= (r.from || '0000-00-00') && p.date <= (r.to || '9999-99-99') && p.paymentStatus === st);
      return { label: st, value: list.reduce((a, p) => a + E.purchaseTotals(p).amount, 0), count: list.length };
    }).filter(x => x.count);

    let html = UI.pageHead('Accounts & Financial Reports', 'Profit, cash flow and outstanding balances across your business',
      '<button class="btn" id="printReport">' + U.icon('print') + 'Print Report</button>' +
      '<button class="btn" id="exportReport">' + U.icon('download') + 'Export CSV</button>');

    html += '<div class="card" style="margin-bottom:18px"><div class="filter-bar">' +
      '<div class="form-group"><label for="rPeriod">Period</label>' +
      UI.select('rPeriod', [{ value: 'all', label: 'All time' }, { value: 'daily', label: 'Today' },
        { value: 'weekly', label: 'Last 7 days' }, { value: 'monthly', label: 'This month' },
        { value: 'yearly', label: 'This year' }, { value: 'custom', label: 'Custom range' }], state.period, { id: 'rPeriod' }) + '</div>' +
      '<div class="form-group"><label for="rFrom">From</label><input class="date-field" type="date" id="rFrom" value="' + U.esc(state.from) + '"></div>' +
      '<div class="form-group"><label for="rTo">To</label><input class="date-field" type="date" id="rTo" value="' + U.esc(state.to) + '"></div>' +
      '<div class="form-group"><label>&nbsp;</label><button class="btn btn-sm btn-primary" id="rApply">' + U.icon('filter') + 'Apply</button></div>' +
      '<div style="margin-left:auto;align-self:center;color:#64748b;font-size:12px">Showing: <strong>' + periodLabel + '</strong>' +
      (r.from || r.to ? ' (' + (r.from || 'start') + ' → ' + (r.to || 'today') + ')' : '') + '</div>' +
      '</div></div>';

    html += '<div class="kpi-strip">' + kpis.map(k =>
      '<div class="kpi-cell"><span>' + U.esc(k.label) + '</span><strong class="' + (k.label === 'Net Profit' ? (f.netProfit >= 0 ? 'text-success' : 'text-danger') : '') + '">' + U.esc(k.value) + '</strong></div>'
    ).join('') + '</div>';

    html += '<div class="grid-2">' +
      '<div class="card"><div class="card-head"><div><h2>Financial Statement</h2><p>' + U.esc(periodLabel) + ' · calculated using actual product cost</p></div></div>' +
        '<div class="card-body"><div class="finance-list">' + metrics.map(m =>
          '<div class="finance-row' + (m[0] === 'Net Profit' ? ' net' : '') + '"><span>' + U.esc(m[0]) + '</span><strong class="' + m[2] + '">' + U.money(m[1]) + '</strong></div>'
        ).join('') + '</div></div></div>' +
      '<div class="card"><div class="card-head"><div><h2>Performance Chart</h2><p>Last 12 months comparison</p></div></div><div class="card-body">' +
        '<div class="chart-wrap">' + NF.charts.groupedBars([
          { name: 'Sales', color: '#2563eb', data: series.sales },
          { name: 'Purchases', color: '#06b6d4', data: series.purchases },
          { name: 'Expenses', color: '#ef4444', data: series.expenses }
        ], series.labels) + '</div>' +
        NF.charts.legend([{ name: 'Sales', color: '#2563eb' }, { name: 'Purchases', color: '#06b6d4' }, { name: 'Expenses', color: '#ef4444' }]) +
      '</div></div></div>';

    html += '<div class="grid-3">' +
      '<div class="card"><div class="card-head"><h2>Sales by Status</h2></div><div class="card-body">' +
        NF.charts.miniBars(salesByStatus.map(s => ({ label: s.label + ' (' + s.count + ')', value: s.value, color: '#10b981' })), 'No sales in this period.') + '</div></div>' +
      '<div class="card"><div class="card-head"><h2>Purchases by Payment</h2></div><div class="card-body">' +
        NF.charts.miniBars(purchaseByStatus.map(s => ({ label: s.label + ' (' + s.count + ')', value: s.value, color: '#2563eb' })), 'No purchases in this period.') + '</div></div>' +
      '<div class="card"><div class="card-head"><h2>Expenses by Category</h2></div><div class="card-body">' +
        NF.charts.miniBars(groupSum(d.expenses.filter(e => U.inRange(e.date, r.from, r.to)), 'category')
          .map((s, i) => ({ label: s.label, value: s.value, color: ['#ef4444', '#f59e0b', '#7c3aed', '#06b6d4'][i % 4] })), 'No expenses in this period.') + '</div></div>' +
      '</div>';

    html += '<div class="card"><div class="card-head"><div><h2>Transaction Ledger</h2><p>' + rows.length + ' records in selected period</p></div></div>' +
      '<div class="card-body flush">' + UI.table([
        { title: 'Date' }, { title: 'Type' }, { title: 'Party / Category' }, { title: 'Detail' },
        { title: 'Amount', align: 'right' }, { title: 'Status / Method' }
      ], ledgerRows, U.emptyState('No transactions in this period', 'Change the period filter or add records to see them here.')) + '</div></div>';

    function exportReport() {
      const out = [
        ['NORTH FITS FINANCIAL REPORT'],
        ['Period', periodLabel, 'From', r.from || '—', 'To', r.to || '—'],
        [], ['Metric', 'Amount']
      ].concat(metrics.map(m => [m[0], m[1]]));
      out.push([], ['Date', 'Type', 'Party', 'Detail', 'Amount', 'Status']);
      rows.forEach(x => out.push([x.date, x.type, x.party, x.detail, x.amount, x.status]));
      U.downloadCSV('north-fits-report-' + state.period + '-' + U.todayISO() + '.csv', ['North Fits Financial Report'], out);
      U.toast('Financial report exported as CSV.');
    }

    function printReport() {
      const rowsHtml = metrics.map(m => '<tr><td>' + U.esc(m[0]) + '</td><td class="right"><strong>' + U.money(m[1]) + '</strong></td></tr>').join('');
      const html2 = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>North Fits Report</title><style>' +
        'body{font-family:Segoe UI,Arial,sans-serif;padding:32px;color:#0f172a} h1{font-size:26px;letter-spacing:2px;margin:0}' +
        '.sub{color:#64748b;font-size:12px;margin-bottom:24px} table{width:100%;border-collapse:collapse;max-width:700px}' +
        'td{padding:10px;border-bottom:1px solid #e2e8f0} .right{text-align:right} tr.net td{background:#f1f5f9;font-size:16px;font-weight:800}' +
        '.foot{margin-top:36px;color:#64748b;font-size:11px}</style></head><body>' +
        '<h1>NORTH FITS</h1><div class="sub">Financial Report · ' + U.esc(periodLabel) + ' · Generated ' + U.fmtDate(U.todayISO()) + '</div>' +
        '<table>' + rowsHtml + '</table><div class="foot">Calculated using actual product purchase cost (COGS). All figures in PKR.</div>' +
        '</body></html>';
      const frame = document.createElement('iframe');
      frame.style.cssText = 'position:fixed;left:-9999px;width:800px;height:1000px;border:0';
      frame.onload = () => setTimeout(() => {
        try { frame.contentWindow.focus(); frame.contentWindow.print(); } catch (e) { U.toast('Use Ctrl+P to print.', 'warning'); }
        setTimeout(() => frame.remove(), 1500);
      }, 350);
      frame.srcdoc = html2;
      document.body.appendChild(frame);
      U.toast('Report opened for printing.', 'info', 'Print');
    }

    return {
      html,
      mount() {
        const apply = () => {
          state.period = document.getElementById('rPeriod').value;
          state.from = document.getElementById('rFrom').value;
          state.to = document.getElementById('rTo').value;
          if (state.period !== 'custom') { const rr = U.periodRange(state.period); state.from = rr.from; state.to = rr.to; }
          NF.navigate('reports');
        };
        document.getElementById('rPeriod').addEventListener('change', apply);
        document.getElementById('rApply').addEventListener('click', apply);
        const dateChanged = () => {
          document.getElementById('rPeriod').value = 'custom';
          apply();
        };
        document.getElementById('rFrom').addEventListener('change', dateChanged);
        document.getElementById('rTo').addEventListener('change', dateChanged);
        document.getElementById('exportReport').addEventListener('click', exportReport);
        document.getElementById('printReport').addEventListener('click', printReport);
      }
    };
  }

  NF.pages.reports = { title: 'Accounts & Financial Reports', render, state };
})(window);
