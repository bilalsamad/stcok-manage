/* =========================================================
   pages/dashboard.js — overview
   ========================================================= */
(function (w) {
  'use strict';
  const NF = (w.NF = w.NF || {});
  NF.pages = NF.pages || {};
  const U = NF.utils, E = NF.engine, C = NF.charts;

  function activityType(type) {
    if (type === 'purchase') return { icon: 'purchase', tone: '#eaf1ff', color: '#2563eb', label: 'Purchase' };
    if (type === 'sale') return { icon: 'orders', tone: '#e7f8f2', color: '#059669', label: 'Sale' };
    return { icon: 'expense', tone: '#feecec', color: '#dc2626', label: 'Expense' };
  }

  function buildActivity(d) {
    const items = [];
    d.purchases.forEach(p => items.push({
      date: p.date, type: 'purchase', title: p.product + ' — ' + (p.supplier || 'Supplier'),
      sub: p.number || 'Purchase', amount: E.purchaseTotals(p).amount, id: p.id
    }));
    d.orders.forEach(o => {
      if (o.status === 'Cancelled' || o.status === 'Returned') return;
      items.push({ date: o.date, type: 'sale', title: o.customer || 'Customer', sub: o.number, amount: E.orderTotals(o).total, id: o.id });
    });
    d.expenses.forEach(e => items.push({
      date: e.date, type: 'expense', title: e.category, sub: e.description || 'Expense', amount: U.num(e.amount), id: e.id
    }));
    items.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return items.slice(0, 7);
  }

  function render() {
    const d = NF.store.getData();
    const f = E.financials(d, '', '');
    const alerts = E.stockAlerts(d);
    const s = C.monthlySeries(d, 12);
    const pending = d.orders.filter(o => o.status === 'Pending').length;
    const delivered = d.orders.filter(o => o.status === 'Delivered').length;
    const available = d.stock.filter(x => U.num(x.quantity) > 0).length;

    const stats = [
      { label: 'Total Purchases', value: U.money(f.purchaseAmount), icon: 'purchase', tone: 'blue', foot: d.purchases.length + ' purchase records' },
      { label: 'Total Stock Value', value: U.money(f.inventoryValue), icon: 'stock', tone: 'cyan', foot: d.stock.length + ' product variants' },
      { label: 'Total Sales Amount', value: U.money(f.salesRevenue), icon: 'orders', tone: 'green', foot: d.orders.length + ' total orders' },
      { label: 'Total Expenses', value: U.money(f.expenseTotal), icon: 'expense', tone: 'red', foot: d.expenses.length + ' expense records' },
      { label: 'Total Profit', value: U.money(f.netProfit), icon: 'reports', tone: 'purple', foot: '<span class="pill">Net</span> after expenses' },
      { label: 'Customer Orders', value: U.integer(d.orders.length), icon: 'user', tone: 'blue', foot: 'All time orders' },
      { label: 'Pending Orders', value: U.integer(pending), icon: 'calendar', tone: 'amber', foot: 'Awaiting confirmation' },
      { label: 'Completed Orders', value: U.integer(delivered), icon: 'check', tone: 'green', foot: 'Delivered successfully' },
      { label: 'Available Stock Items', value: U.integer(available), icon: 'truck', tone: 'cyan', foot: (alerts.total ? alerts.total + ' need attention' : 'All levels healthy') }
    ];

    let html = NF.ui.pageHead('Dashboard', 'Complete overview of your North Fits business',
      '<button class="btn" id="dashExport">' + U.icon('download') + 'Export Summary</button>' +
      '<button class="btn btn-primary" id="dashNewOrder">' + U.icon('plus') + 'New Order</button>');

    if (alerts.out.length) {
      html += '<div class="alert-strip danger">' + U.icon('alert') + '<span><strong>' + alerts.out.length +
        ' item(s) out of stock.</strong> Restock now to avoid losing sales.</span>' +
        '<button class="btn btn-sm" data-go="stock" style="margin-left:auto">View Stock</button></div>';
    } else if (alerts.low.length) {
      html += '<div class="alert-strip warn">' + U.icon('alert') + '<span><strong>' + alerts.low.length +
        ' item(s) running low.</strong> Consider purchasing more inventory.</span>' +
        '<button class="btn btn-sm" data-go="stock" style="margin-left:auto">View Stock</button></div>';
    }

    html += '<div class="stat-grid">' + stats.map(NF.ui.statCard).join('') + '</div>';

    html += '<div class="grid-2">' +
      '<div class="card"><div class="card-head"><div><h2>Sales &amp; Purchases</h2><p>Last 12 months performance</p></div></div>' +
        '<div class="card-body"><div class="chart-wrap">' +
          C.groupedBars([{ name: 'Sales', color: '#2563eb', data: s.sales }, { name: 'Purchases', color: '#06b6d4', data: s.purchases }], s.labels) +
        '</div>' + C.legend([{ name: 'Sales', color: '#2563eb' }, { name: 'Purchases', color: '#06b6d4' }]) + '</div></div>' +
      '<div class="card"><div class="card-head"><div><h2>Overall Financial Summary</h2><p>All-time figures</p></div></div>' +
        '<div class="card-body"><div class="finance-list">' +
          '<div class="finance-row"><span>Total Sales Revenue</span><strong class="text-success">' + U.money(f.salesRevenue) + '</strong></div>' +
          '<div class="finance-row"><span>Cost of Goods Sold</span><strong class="text-danger">-' + U.money(f.cogs) + '</strong></div>' +
          '<div class="finance-row"><span>Gross Profit</span><strong>' + U.money(f.grossProfit) + '</strong></div>' +
          '<div class="finance-row"><span>Total Purchases</span><strong>' + U.money(f.purchaseAmount) + '</strong></div>' +
          '<div class="finance-row"><span>Total Expenses</span><strong class="text-danger">-' + U.money(f.expenseTotal) + '</strong></div>' +
          '<div class="finance-row net"><span>Net Profit</span><strong class="text-success">' + U.money(f.netProfit) + '</strong></div>' +
          '<div class="finance-row"><span>Cash Received</span><strong>' + U.money(f.cashReceived) + '</strong></div>' +
          '<div class="finance-row"><span>Customer Dues</span><strong class="text-warning">' + U.money(f.outstandingCustomer) + '</strong></div>' +
          '<div class="finance-row"><span>Supplier Dues</span><strong class="text-warning">' + U.money(f.outstandingSupplier) + '</strong></div>' +
        '</div></div></div></div>';

    const activity = buildActivity(d);
    const activityRows = activity.map(a => {
      const t = activityType(a.type);
      return '<div class="activity-item"><div class="activity-icon" style="background:' + t.tone + ';color:' + t.color + '">' +
        U.icon(t.icon) + '</div><div class="activity-info"><strong>' + U.esc(a.title) + '</strong>' +
        '<span>' + t.label + ' · ' + U.fmtDate(a.date) + ' · ' + U.esc(a.sub) + '</span></div>' +
        '<div class="activity-amount ' + (a.type === 'expense' || a.type === 'purchase' ? 'text-danger' : 'text-success') + '">' +
        (a.type === 'expense' || a.type === 'purchase' ? '-' : '+') + U.money(a.amount) + '</div></div>';
    }).join('');

    const recentOrders = d.orders.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 6);
    const orderRows = recentOrders.map(o => {
      const t = E.orderTotals(o);
      return '<tr><td class="strong">' + U.esc(o.number) + '<span class="sub">' + U.fmtDate(o.date) + '</span></td>' +
        '<td>' + U.esc(o.customer) + '<span class="sub">' + U.esc(o.contact || '—') + '</span></td>' +
        '<td>' + U.statusBadge(o.status) + '</td><td>' + U.statusBadge(o.paymentStatus) + '</td>' +
        '<td class="text-right strong">' + U.money(t.total) + '</td></tr>';
    }).join('');

    html += '<div class="grid-2">' +
      '<div class="card"><div class="card-head"><div><h2>Recent Transactions</h2><p>Latest purchases, sales and expenses</p></div></div>' +
        '<div class="card-body flush"><div class="activity-list">' +
        (activityRows || U.emptyState('No transactions yet', 'Your recent activity will appear here.')) + '</div></div></div>' +
      '<div class="card"><div class="card-head"><div><h2>Recent Orders</h2><p>Latest customer orders</p></div>' +
        '<button class="btn btn-sm" data-go="orders">View all</button></div>' +
        '<div class="card-body flush">' + NF.ui.table(
          [{ title: 'Order' }, { title: 'Customer' }, { title: 'Status' }, { title: 'Payment' }, { title: 'Amount', align: 'right' }],
          orderRows, U.emptyState('No orders yet', 'Create your first customer order to see it here.')
        ) + '</div></div></div>';

    const perf = C.monthlySeries(d, 6);
    const perfRows = perf.labels.map((label, i) => {
      const monthDate = new Date();
      monthDate.setMonth(monthDate.getMonth() - (5 - i));
      const monthLabel = monthDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
      return '<tr><td class="strong">' + U.esc(monthLabel) + '</td><td class="text-right">' + U.money(perf.sales[i]) + '</td>' +
        '<td class="text-right">' + U.money(perf.purchases[i]) + '</td><td class="text-right">' + U.money(perf.expenses[i]) + '</td>' +
        '<td class="text-right strong ' + (perf.profit[i] >= 0 ? 'text-success' : 'text-danger') + '">' + U.money(perf.profit[i]) + '</td></tr>';
    }).join('');

    html += '<div class="card"><div class="card-head"><div><h2>Monthly Business Performance</h2><p>Last 6 months at a glance</p></div>' +
      '<button class="btn btn-sm" data-go="reports">Full Report</button></div><div class="card-body flush">' +
      NF.ui.table([{ title: 'Month' }, { title: 'Sales', align: 'right' }, { title: 'Purchases', align: 'right' },
        { title: 'Expenses', align: 'right' }, { title: 'Profit', align: 'right' }], perfRows,
        U.emptyState('No performance data', 'Add purchases, orders or expenses to see monthly performance.')) +
      '</div></div>';

    return {
      html,
      mount(root) {
        document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => NF.navigate(b.dataset.go)));
        document.getElementById('dashNewOrder').addEventListener('click', () => NF.pages.orders.openForm());
        document.getElementById('dashExport').addEventListener('click', () => {
          U.downloadCSV('north-fits-summary-' + U.todayISO() + '.csv',
            ['Metric', 'Value'],
            [
              ['Total Purchases', f.purchaseAmount], ['Total Stock Value', f.inventoryValue],
              ['Total Sales', f.salesRevenue], ['Total Expenses', f.expenseTotal],
              ['Gross Profit', f.grossProfit], ['Net Profit', f.netProfit],
              ['Total Orders', d.orders.length], ['Pending Orders', pending],
              ['Completed Orders', delivered], ['Available Stock Items', available],
              ['Customer Dues', f.outstandingCustomer], ['Supplier Dues', f.outstandingSupplier]
            ]);
          U.toast('Dashboard summary exported as CSV.');
        });
      }
    };
  }

  NF.pages.dashboard = { title: 'Dashboard', render };
})(window);
