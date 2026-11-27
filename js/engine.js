/* =========================================================
   engine.js — calculations, stock effects and financial logic
   ========================================================= */
(function (w) {
  'use strict';
  const NF = (w.NF = w.NF || {});
  const U = NF.utils;

  const OPTIONS = {
    payment: ['Paid', 'Unpaid', 'Partial'],
    orderStatus: ['Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled', 'Returned'],
    expense: ['Petrol / Fuel', 'Transportation', 'Packaging', 'Electricity', 'Internet', 'Office Expenses', 'Salaries', 'Marketing', 'Other Expenses'],
    category: ['Fabric & Raw Material', 'Finished Products', 'Packaging Material', 'Branding & Printing', 'Marketing Material', 'Other Purchases'],
    unit: ['PCS', 'Meters', 'Yards', 'KG', 'Box', 'Pair', 'Dozen', 'Other'],
    stockReducing: ['Confirmed', 'Dispatched', 'Delivered']
  };

  function keyOf(item) {
    return [item && item.product, item && item.size, item && item.color]
      .map(v => String(v == null ? '' : v).trim().toLowerCase()).join('|');
  }

  function findStock(d, item) {
    const k = keyOf(item);
    return d.stock.find(s => keyOf(s) === k) || null;
  }

  function ensureStock(d, item) {
    let s = findStock(d, item);
    if (!s) {
      s = {
        id: U.uid('stk'),
        product: String(item.product || '').trim(),
        sku: String(item.sku || '').trim(),
        category: String(item.category || '').trim(),
        size: String(item.size || '').trim(),
        color: String(item.color || '').trim(),
        quantity: 0,
        purchaseCost: U.num(item.purchaseCost || item.cost),
        sellingPrice: U.num(item.sellingPrice),
        createdAt: new Date().toISOString()
      };
      d.stock.push(s);
    }
    return s;
  }

  function logMovement(d, entry) {
    d.movements.unshift(Object.assign({
      id: U.uid('mov'), date: U.todayISO(), type: 'adjustment', ref: '',
      product: '', size: '', color: '', qtyBefore: 0, delta: 0, qtyAfter: 0, cost: 0, note: ''
    }, entry));
    if (d.movements.length > 5000) d.movements.length = 5000;
  }

  function changeStock(d, attrs, delta, meta) {
    delta = U.round(delta);
    if (!delta) return null;
    const s = ensureStock(d, attrs);
    const before = U.num(s.quantity);
    if (delta > 0) {
      const cost = U.num(meta && meta.cost);
      s.purchaseCost = before > 0 ? U.round((before * U.num(s.purchaseCost) + delta * cost) / (before + delta)) : cost;
    }
    s.quantity = U.round(Math.max(0, before + delta));
    if (attrs.category && !s.category) s.category = String(attrs.category).trim();
    if (attrs.sku && !s.sku) s.sku = String(attrs.sku).trim();
    if (U.num(attrs.sellingPrice) > 0) s.sellingPrice = U.num(attrs.sellingPrice);
    logMovement(d, {
      date: (meta && meta.date) || U.todayISO(),
      type: (meta && meta.type) || 'adjustment',
      ref: (meta && meta.ref) || '',
      product: s.product, size: s.size, color: s.color,
      qtyBefore: before, delta: delta, qtyAfter: s.quantity,
      cost: U.num(s.purchaseCost), note: (meta && meta.note) || ''
    });
    return s;
  }

  function applyPurchaseDelta(d, p, sign) {
    if (!p || !p.addToStock) return;
    const delta = U.num(p.quantity) * (sign > 0 ? 1 : -1);
    if (!delta) return;
    changeStock(d, {
      product: p.product, sku: p.sku, category: p.category, size: p.size, color: p.color,
      sellingPrice: p.sellingPrice, purchaseCost: p.unitPrice
    }, delta, {
      type: sign > 0 ? 'purchase' : 'purchase-reversal',
      ref: p.number || p.id,
      date: sign > 0 ? p.date : U.todayISO(),
      cost: U.num(p.unitPrice),
      note: sign > 0 ? ('Purchase from ' + (p.supplier || 'supplier')) : 'Purchase record removed/edited'
    });
  }

  function applyOrderDelta(d, o, sign) {
    if (!o || !Array.isArray(o.items)) return;
    o.items.forEach(item => {
      const attrs = {
        product: item.product, sku: item.sku, category: item.category,
        size: item.size, color: item.color, sellingPrice: item.sellingPrice,
        purchaseCost: item.cost
      };
      let cost = U.num(item.cost);
      if (!cost) {
        const st = findStock(d, attrs);
        cost = st ? U.num(st.purchaseCost) : 0;
      }
      const delta = U.num(item.quantity) * (sign > 0 ? -1 : 1);
      changeStock(d, attrs, delta, {
        type: sign > 0 ? 'sale' : 'sale-reversal',
        ref: o.number || o.id,
        date: sign > 0 ? o.date : U.todayISO(),
        cost: cost,
        note: sign > 0 ? ('Order ' + (o.number || '') + ' — ' + (o.customer || '')) : 'Order cancelled / returned / edited'
      });
      if (sign > 0) item.cost = cost;
    });
  }

  function isStockReducing(status) { return OPTIONS.stockReducing.indexOf(status) !== -1; }

  function canFulfill(d, items, ignoreOrderId) {
    const projected = {};
    d.stock.forEach(s => { projected[keyOf(s)] = U.num(s.quantity); });
    if (ignoreOrderId) {
      const old = d.orders.find(o => o.id === ignoreOrderId);
      if (old && old.stockApplied) (old.items || []).forEach(i => {
        const k = keyOf(i); projected[k] = (projected[k] || 0) + U.num(i.quantity);
      });
    }
    const errors = [];
    (items || []).forEach((item, idx) => {
      const q = U.num(item.quantity);
      if (!String(item.product || '').trim()) errors.push('Line ' + (idx + 1) + ': product name is required.');
      if (q <= 0) errors.push('Line ' + (idx + 1) + ': quantity must be greater than 0.');
      const k = keyOf(item);
      const avail = projected[k] || 0;
      projected[k] = avail - q;
      if (projected[k] < -0.0001) {
        const variant = (item.product || 'product') +
          (item.color ? ' / ' + item.color : '') + (item.size ? ' / ' + item.size : '');
        errors.push((avail <= 0 ? 'Unavailable in Stock' : 'Insufficient Stock') +
          ': ' + variant + '. Available: ' + U.integer(Math.max(0, avail)) + '.');
      }
    });
    return { ok: errors.length === 0, errors: errors };
  }

  function purchaseTotals(p) {
    const amount = U.round(U.num(p.quantity) * U.num(p.unitPrice));
    const status = p.paymentStatus || 'Unpaid';
    let paid = 0;
    if (status === 'Paid') paid = amount;
    else if (status === 'Partial') paid = Math.min(amount, U.num(p.amountPaid));
    paid = U.round(paid);
    return { amount, paid, balance: U.round(amount - paid) };
  }

  function lineTotal(item) {
    const gross = U.round(U.num(item.quantity) * U.num(item.sellingPrice));
    const disc = U.round(gross * U.num(item.discount) / 100);
    return { gross, discount: disc, net: U.round(gross - disc) };
  }

  function orderTotals(o) {
    let subtotal = 0, discount = 0;
    (o.items || []).forEach(i => {
      const l = lineTotal(i); subtotal += l.gross; discount += l.discount;
    });
    subtotal = U.round(subtotal); discount = U.round(discount);
    const delivery = U.num(o.deliveryCharges);
    const total = U.round(subtotal - discount + delivery);
    const received = U.num(o.amountReceived);
    return { subtotal, discount, delivery, total, received, balance: U.round(total - received) };
  }

  function inRange(date, from, to) { return U.inRange(date, from, to); }

  function financials(d, from, to) {
    const purchases = d.purchases.filter(p => inRange(p.date, from, to));
    const allOrders = d.orders.filter(o => inRange(o.date, from, to));
    const orders = allOrders.filter(o => o.status !== 'Cancelled' && o.status !== 'Returned');
    const expenses = d.expenses.filter(e => inRange(e.date, from, to));

    const purchaseAmount = purchases.reduce((a, p) => a + purchaseTotals(p).amount, 0);
    let sales = 0, delivery = 0, cogs = 0, received = 0, outstanding = 0;
    orders.forEach(o => {
      const t = orderTotals(o);
      sales += t.total; delivery += t.delivery;
      received += t.received;
      if (t.balance > 0 && o.paymentStatus !== 'Paid') outstanding += t.balance;
      (o.items || []).forEach(i => {
        let cost = U.num(i.cost);
        if (!cost) { const st = findStock(d, i); cost = st ? U.num(st.purchaseCost) : 0; }
        cogs += cost * U.num(i.quantity);
      });
    });
    sales = U.round(sales); cogs = U.round(cogs); delivery = U.round(delivery);
    const expenseTotal = expenses.reduce((a, e) => a + U.num(e.amount), 0);
    const supplierDue = purchases.reduce((a, p) => { const t = purchaseTotals(p); return a + (p.paymentStatus === 'Paid' ? 0 : t.balance); }, 0);
    const inventoryValue = d.stock.reduce((a, s) => a + U.num(s.quantity) * U.num(s.purchaseCost), 0);
    const gross = U.round(sales - cogs);

    return {
      purchaseAmount: U.round(purchaseAmount),
      salesRevenue: sales,
      cogs,
      delivery: U.round(delivery),
      grossProfit: gross,
      expenseTotal: U.round(expenseTotal),
      netProfit: U.round(gross - expenseTotal),
      cashReceived: U.round(received),
      outstandingCustomer: U.round(outstanding),
      outstandingSupplier: U.round(supplierDue),
      inventoryValue: U.round(inventoryValue),
      counts: { purchases: purchases.length, orders: orders.length, expenses: expenses.length }
    };
  }

  function monthlySeries(d, months) {
    const n = months || 12;
    const now = new Date();
    const labels = [], keys = [];
    for (let i = n - 1; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      keys.push(dt.getFullYear() + '-' + U.pad(dt.getMonth() + 1, 2));
      labels.push(dt.toLocaleString('en-US', { month: 'short' }));
    }
    const sales = keys.map(() => 0), purchases = keys.map(() => 0), expenses = keys.map(() => 0), profit = keys.map(() => 0);
    d.orders.forEach(o => {
      if (o.status === 'Cancelled' || o.status === 'Returned') return;
      const idx = keys.indexOf(U.monthKey(o.date));
      if (idx === -1) return;
      const t = orderTotals(o);
      let c = 0;
      (o.items || []).forEach(i => {
        let cost = U.num(i.cost);
        if (!cost) { const st = findStock(d, i); cost = st ? U.num(st.purchaseCost) : 0; }
        c += cost * U.num(i.quantity);
      });
      sales[idx] += t.total; profit[idx] += t.total - c;
    });
    d.purchases.forEach(p => { const idx = keys.indexOf(U.monthKey(p.date)); if (idx !== -1) purchases[idx] += purchaseTotals(p).amount; });
    d.expenses.forEach(e => { const idx = keys.indexOf(U.monthKey(e.date)); if (idx !== -1) { expenses[idx] += U.num(e.amount); profit[idx] -= U.num(e.amount); } });
    return { labels, sales: sales.map(U.round), purchases: purchases.map(U.round), expenses: expenses.map(U.round), profit: profit.map(U.round) };
  }

  function stockAlerts(d) {
    const threshold = U.num(d.settings.lowStockThreshold);
    const out = [], low = [];
    d.stock.forEach(s => {
      const q = U.num(s.quantity);
      if (q <= 0) out.push(s);
      else if (q < threshold) low.push(s);
    });
    return { out, low, total: out.length + low.length };
  }

  function nextOrderNumber(d) {
    d.meta.orderSeq = U.num(d.meta.orderSeq) + 1;
    return 'NF-' + new Date().getFullYear() + '-' + U.pad(d.meta.orderSeq, 4);
  }

  function nextPurchaseNumber(d) {
    d.meta.purchaseSeq = U.num(d.meta.purchaseSeq) + 1;
    return 'PUR-' + new Date().getFullYear() + '-' + U.pad(d.meta.purchaseSeq, 4);
  }

  NF.engine = {
    OPTIONS, keyOf, findStock, ensureStock, logMovement, changeStock,
    applyPurchaseDelta, applyOrderDelta, isStockReducing, canFulfill,
    purchaseTotals, orderTotals, lineTotal, financials, monthlySeries,
    stockAlerts, nextOrderNumber, nextPurchaseNumber, inRange
  };
})(window);
