/* =========================================================
   pages/orders.js — customer orders, stock deduction, invoices
   ========================================================= */
(function (w) {
  'use strict';
  const NF = (w.NF = w.NF || {});
  NF.pages = NF.pages || {};
  const U = NF.utils, E = NF.engine, UI = NF.ui;
  const state = { search: '', status: '', payment: '', from: '', to: '' };

  function filtered() {
    const q = state.search.toLowerCase().trim();
    return NF.store.getData().orders.filter(o => {
      if (q && ![o.number, o.customer, o.contact, o.whatsapp, o.address]
        .some(v => String(v || '').toLowerCase().includes(q))) return false;
      if (state.status && o.status !== state.status) return false;
      if (state.payment && o.paymentStatus !== state.payment) return false;
      if (state.from || state.to) { if (!U.inRange(o.date, state.from, state.to)) return false; }
      return true;
    }).sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.number).localeCompare(String(a.number)));
  }

  function tableHtml(rows) {
    const body = rows.map(o => {
      const t = E.orderTotals(o);
      const items = (o.items || []).map(i => i.quantity + ' × ' + i.product).join(', ');
      return '<tr><td class="strong">' + U.esc(o.number) + '<span class="sub">' + U.fmtDate(o.date) + '</span></td>' +
        '<td>' + U.esc(o.customer) + '<span class="sub">' + U.esc(o.contact || o.whatsapp || '—') + '</span></td>' +
        '<td><span title="' + U.esc(items) + '">' + (o.items || []).length + ' item(s)</span><span class="sub">' + U.esc(items.slice(0, 36) || '—') + '</span></td>' +
        '<td class="text-right strong">' + U.money(t.total) + '</td>' +
        '<td class="text-right text-success">' + U.money(t.received) + '</td>' +
        '<td class="text-right ' + (t.balance > 0 ? 'text-danger' : '') + '">' + U.money(t.balance) + '</td>' +
        '<td>' + U.statusBadge(o.status) + '</td><td>' + U.statusBadge(o.paymentStatus) + '</td>' +
        '<td><div class="row-actions">' +
          '<button class="icon-btn" data-act="print" data-id="' + o.id + '" title="Print invoice">' + U.icon('print') + '</button>' +
          '<button class="icon-btn" data-act="edit" data-id="' + o.id + '" title="Edit">' + U.icon('edit') + '</button>' +
          '<button class="icon-btn danger" data-act="delete" data-id="' + o.id + '" title="Delete">' + U.icon('trash') + '</button>' +
        '</div></td></tr>';
    }).join('');
    const total = rows.reduce((a, o) => a + E.orderTotals(o).total, 0);
    const due = rows.reduce((a, o) => a + E.orderTotals(o).balance, 0);
    const foot = '<tr><td colspan="3">' + rows.length + ' order(s)</td><td class="text-right">' + U.money(total) +
      '</td><td colspan="2" class="text-right">Balance: ' + U.money(due) + '</td><td colspan="3"></td></tr>';
    return UI.table([
      { title: 'Order / Date' }, { title: 'Customer' }, { title: 'Items' }, { title: 'Total', align: 'right' },
      { title: 'Received', align: 'right' }, { title: 'Balance', align: 'right' }, { title: 'Status' },
      { title: 'Payment' }, { title: '', align: 'right' }
    ], body, U.emptyState('No orders found', 'Create a customer order to start tracking sales and stock deductions.',
      '<button class="btn btn-primary" id="emptyAddOrder">' + U.icon('plus') + 'New Order</button>', 'orders'), foot);
  }

  function unique(values) {
    return values.filter((v, i) => v && values.indexOf(v) === i);
  }

  function availableProducts(stock, selected) {
    return unique(stock.filter(s => U.num(s.quantity) > 0 || s.product === selected).map(s => s.product));
  }

  function colorsFor(stock, product, selected) {
    return unique(stock.filter(s => s.product === product && (U.num(s.quantity) > 0 || s.color === selected)).map(s => s.color));
  }

  function sizesFor(stock, product, color, selected) {
    return unique(stock.filter(s => s.product === product && s.color === color && (U.num(s.quantity) > 0 || s.size === selected)).map(s => s.size));
  }

  function variantFor(stock, product, color, size) {
    const key = E.keyOf({ product, color, size });
    return stock.find(s => E.keyOf(s) === key) || null;
  }

  function optionList(values, selected) {
    return values.map(v => '<option value="' + U.esc(v) + '"' + (v === selected ? ' selected' : '') + '>' + U.esc(v) + '</option>').join('');
  }

  function lineRowHtml(stock, line) {
    line = line || {};
    const products = availableProducts(stock, line.product);
    const product = line.product || products[0] || '';
    const colors = colorsFor(stock, product, line.color);
    const color = line.color || colors[0] || '';
    const sizes = sizesFor(stock, product, color, line.size);
    const size = line.size || sizes[0] || '';
    const variant = variantFor(stock, product, color, size);
    const avail = variant ? U.num(variant.quantity) : 0;
    const qty = line.quantity == null ? 1 : line.quantity;
    const price = line.sellingPrice != null ? line.sellingPrice : (variant ? U.num(variant.sellingPrice) : 0);
    const discount = line.discount == null ? 0 : line.discount;
    const lineTotal = E.lineTotal({ quantity: qty, sellingPrice: price, discount }).net;
    return '<div class="line-row order-line" data-line>' +
      '<div class="order-line-top">' +
        '<div class="form-group"><label>Product <span class="req">*</span></label>' +
          '<select class="select-field" name="itemProduct">' + optionList(products, product) + '</select></div>' +
        '<div class="form-group"><label>Color</label>' +
          '<select class="select-field" name="itemColor">' + optionList(colors, color) + '</select></div>' +
        '<div class="form-group"><label>Size</label>' +
          '<select class="select-field" name="itemSize">' + optionList(sizes, size) + '</select></div>' +
        '<div class="form-group"><label>Qty</label><input class="input" type="number" name="itemQty" min="0.01" step="0.01" value="' + U.esc(qty) + '"></div>' +
      '</div>' +
      '<div class="order-line-bottom">' +
        '<div class="form-group"><label>Price / Unit</label><input class="input" type="number" name="itemPrice" min="0" step="0.01" value="' + U.esc(price) + '"></div>' +
        '<div class="form-group"><label>Discount %</label><input class="input" type="number" name="itemDiscount" min="0" max="100" step="0.01" value="' + U.esc(discount) + '"></div>' +
        '<div class="line-total-box"><small>Line Total</small><strong data-linetotal>' + U.money(lineTotal) + '</strong></div>' +
        '<button type="button" class="icon-btn danger" data-remove-line title="Remove item">' + U.icon('trash') + '</button>' +
      '</div>' +
      '<div class="order-line-meta">' +
        '<span class="stock-hint" data-stockinfo>' + (variant ? 'Available: ' + U.integer(avail) + ' · Cost: ' + U.money(variant.purchaseCost) : 'Unavailable in Stock') + '</span>' +
        '<span class="stock-error" data-stock-error></span>' +
      '</div>' +
      '</div>';
  }

  function formHtml(o) {
    const d = NF.store.getData();
    const isEdit = !!o;
    o = o || {
      customer: '', number: '', contact: '', whatsapp: '', address: '', date: U.todayISO(),
      status: 'Pending', paymentStatus: 'Unpaid', amountReceived: 0, deliveryCharges: 0, notes: '',
      items: []
    };
    const stock = d.stock;
    const initialLines = (o.items && o.items.length) ? o.items : [{}];
    const linesHtml = availableProducts(stock).length ? initialLines.map(l => lineRowHtml(stock, l)).join('')
      : U.emptyState('No stock available', 'Add stock or a purchase before creating an order.', null, 'stock');

    return '<form id="orderForm" novalidate><div class="form-grid three">' +
      '<div class="form-section-title">Customer Information</div>' +
      UI.field('Customer Name', '<input class="input" name="customer" value="' + U.esc(o.customer) + '" placeholder="Customer name" required>', { required: true }) +
      UI.field('Order Number', '<input class="input" name="number" value="' + U.esc(o.number || (isEdit ? '' : 'Auto-generated')) + '"' + (isEdit ? '' : ' readonly') + '>', { hint: isEdit ? 'Editable' : 'Generated automatically' }) +
      UI.field('Contact Number', '<input class="input" name="contact" value="' + U.esc(o.contact) + '" placeholder="0300 0000000">') +
      UI.field('WhatsApp Number', '<input class="input" name="whatsapp" value="' + U.esc(o.whatsapp) + '" placeholder="Optional">') +
      UI.field('Address', '<input class="input" name="address" value="' + U.esc(o.address) + '" placeholder="Delivery address">', { full: true }) +

      '<div class="form-section-title">Order Information</div>' +
      UI.field('Order Date', '<input class="input" type="date" name="date" value="' + U.esc(o.date) + '" required>', { required: true }) +
      UI.field('Order Status', UI.select('status', E.OPTIONS.orderStatus, o.status || 'Pending', { id: 'oStatus' }), { hint: 'Stock is deducted when Confirmed, Dispatched or Delivered' }) +
      UI.field('Payment Status', UI.select('paymentStatus', E.OPTIONS.payment, o.paymentStatus || 'Unpaid', { id: 'oPayment' })) +
      UI.field('Amount Received', '<input class="input" type="number" step="0.01" min="0" name="amountReceived" id="oReceived" value="' + U.esc(o.amountReceived) + '">') +
      UI.field('DC / Delivery Charges', '<input class="input" type="number" step="0.01" min="0" name="deliveryCharges" id="oDelivery" value="' + U.esc(o.deliveryCharges) + '">') +

      '<div class="form-section-title" style="display:flex;justify-content:space-between;align-items:center">' +
        '<span>Products in this Order</span>' +
        (availableProducts(stock).length ? '<button type="button" class="btn btn-sm" id="addLine">' + U.icon('plus') + 'Add Product</button>' : '') +
      '</div>' +
      '<p class="muted" style="grid-column:1/-1;margin:-4px 0 12px;font-size:12px">' +
        'Products, colors and sizes shown here come only from <strong>Stock</strong>. Add products in the Stock page first; purchases are only for recording buying costs.' +
      '</p>' +
      '<div class="full"><div class="line-items" id="lineItems">' + linesHtml + '</div></div>' +

      '<div class="form-section-title">Summary &amp; Notes</div>' +
      '<div class="full order-summary-grid"><div class="summary-panel">' +
        '<div class="calc-row"><span>Subtotal</span><strong id="oSubtotal">Rs 0.00</strong></div>' +
        '<div class="calc-row"><span>Discount</span><strong id="oDiscount" class="text-danger">- Rs 0.00</strong></div>' +
        '<div class="calc-row"><span>Delivery Charges</span><strong id="oDeliveryDisplay">Rs 0.00</strong></div>' +
        '<div class="calc-row total"><span>Total</span><strong id="oTotal">Rs 0.00</strong></div>' +
        '<div class="calc-row"><span>Amount Received</span><strong id="oReceivedDisplay">Rs 0.00</strong></div>' +
        '<div class="calc-row due"><span>Balance</span><strong id="oBalance">Rs 0.00</strong></div>' +
      '</div><div class="summary-panel">' +
        '<div class="calc-row"><span>Order Status</span><strong>' + U.esc(o.status || 'Pending') + '</strong></div>' +
        '<div class="calc-row"><span>Stock Effect</span><strong class="text-warning">Deducts on confirm</strong></div>' +
        UI.field('Notes', '<textarea class="textarea" name="notes" placeholder="Optional notes">' + U.esc(o.notes) + '</textarea>') +
      '</div></div>' +
      '<div id="orderFormError" class="form-error" style="grid-column:1/-1"></div>' +
      '</div></form>';
  }

  function openForm(id) {
    const d = NF.store.getData();
    const existing = id ? d.orders.find(o => o.id === id) : null;
    const stock = d.stock;
    const modal = UI.openModal({
      title: existing ? 'Edit Order' : 'New Customer Order',
      subtitle: 'Add multiple products, calculate totals and update stock automatically',
      size: 'wide',
      body: formHtml(existing),
      footer: '<button class="btn" data-act="cancel">Cancel</button>' +
        (existing ? '<button class="btn" data-act="printFooter">' + U.icon('print') + 'Print Invoice</button>' : '') +
        '<button class="btn btn-primary" data-act="save">' + U.icon('check') + 'Save Order</button>',
      onMount(root) {
        const form = root.querySelector('#orderForm');
        const err = root.querySelector('#orderFormError');
        const itemsWrap = root.querySelector('#lineItems');

        const hasStock = availableProducts(stock).length > 0;

        function rowVariant(row) {
          return variantFor(stock, UI.formValue(row, 'itemProduct'),
            UI.formValue(row, 'itemColor'), UI.formValue(row, 'itemSize'));
        }

        function validateRow(row) {
          const variant = rowVariant(row);
          const avail = variant ? U.num(variant.quantity) : 0;
          const qty = U.num(UI.formValue(row, 'itemQty'));
          let message = '';
          if (!variant || avail <= 0) message = 'Unavailable in Stock';
          else if (qty <= 0) message = 'Quantity must be greater than 0.';
          else if (qty > avail) message = 'Insufficient Stock';
          row.querySelector('[data-stockinfo]').textContent = variant
            ? 'Available: ' + U.integer(avail) + ' · Cost: ' + U.money(variant.purchaseCost)
            : 'Unavailable in Stock';
          row.querySelector('[data-stock-error]').textContent = message;
          row.classList.toggle('row-invalid', !!message);
          return !message;
        }

        function firstStockError() {
          const rows = Array.from(root.querySelectorAll('[data-line]'));
          for (let i = 0; i < rows.length; i++) {
            if (!validateRow(rows[i])) return rows[i].querySelector('[data-stock-error]').textContent;
          }
          return '';
        }

        function collectItems() {
          return Array.from(root.querySelectorAll('[data-line]')).map(row => {
            const s = rowVariant(row);
            if (!s) return null;
            return {
              key: E.keyOf(s), product: s.product, sku: s.sku, category: s.category,
              size: s.size, color: s.color, quantity: U.num(UI.formValue(row, 'itemQty')),
              sellingPrice: U.num(UI.formValue(row, 'itemPrice')),
              discount: U.num(UI.formValue(row, 'itemDiscount')),
              cost: U.num(s.purchaseCost)
            };
          }).filter(Boolean);
        }

        function recalc() {
          const items = collectItems();
          const totals = E.orderTotals({ items, deliveryCharges: UI.formValue(root, 'deliveryCharges'), amountReceived: UI.formValue(root, 'amountReceived') });
          root.querySelector('#oSubtotal').textContent = U.money(totals.subtotal);
          root.querySelector('#oDiscount').textContent = '- ' + U.money(totals.discount);
          root.querySelector('#oDeliveryDisplay').textContent = U.money(totals.delivery);
          root.querySelector('#oTotal').textContent = U.money(totals.total);
          root.querySelector('#oReceivedDisplay').textContent = U.money(totals.received);
          root.querySelector('#oBalance').textContent = U.money(totals.balance);
          root.querySelectorAll('[data-line]').forEach(row => {
            const line = {
              quantity: U.num(UI.formValue(row, 'itemQty')),
              sellingPrice: U.num(UI.formValue(row, 'itemPrice')),
              discount: U.num(UI.formValue(row, 'itemDiscount'))
            };
            row.querySelector('[data-linetotal]').textContent = U.money(E.lineTotal(line).net);
            validateRow(row);
          });
        }

        function fillColorOptions(row) {
          const product = UI.formValue(row, 'itemProduct');
          const current = UI.formValue(row, 'itemColor');
          const colors = colorsFor(stock, product, current);
          row.querySelector('[name=itemColor]').innerHTML = optionList(colors, colors.indexOf(current) !== -1 ? current : (colors[0] || ''));
        }
        function fillSizeOptions(row) {
          const product = UI.formValue(row, 'itemProduct');
          const color = UI.formValue(row, 'itemColor');
          const current = UI.formValue(row, 'itemSize');
          const sizes = sizesFor(stock, product, color, current);
          row.querySelector('[name=itemSize]').innerHTML = optionList(sizes, sizes.indexOf(current) !== -1 ? current : (sizes[0] || ''));
        }
        function setDefaultPrice(row) {
          const variant = rowVariant(row);
          if (variant) row.querySelector('[name=itemPrice]').value = U.num(variant.sellingPrice);
        }

        function wireRow(row) {
          const handle = el => {
            if (el.name === 'itemProduct') { fillColorOptions(row); fillSizeOptions(row); setDefaultPrice(row); }
            else if (el.name === 'itemColor') { fillSizeOptions(row); setDefaultPrice(row); }
            else if (el.name === 'itemSize') setDefaultPrice(row);
            recalc();
          };
          row.querySelectorAll('input, select').forEach(el => {
            el.addEventListener('input', () => handle(el));
            el.addEventListener('change', () => handle(el));
          });
          row.querySelector('[data-remove-line]').addEventListener('click', () => {
            row.remove();
            if (!root.querySelector('[data-line]') && hasStock) addLine();
            recalc();
          });
        }
        function addLine() {
          if (!hasStock) return;
          const div = document.createElement('div');
          div.innerHTML = lineRowHtml(stock, {});
          const row = div.firstElementChild;
          itemsWrap.appendChild(row);
          wireRow(row);
          recalc();
        }
        root.querySelectorAll('[data-line]').forEach(wireRow);
        if (root.querySelector('#addLine')) root.querySelector('#addLine').addEventListener('click', addLine);
        ['deliveryCharges', 'amountReceived'].forEach(n => root.querySelector('[name=' + n + ']').addEventListener('input', recalc));
        recalc();

        function save(e) {
          if (e) e.preventDefault();
          const v = {};
          ['customer', 'number', 'contact', 'whatsapp', 'address', 'date', 'status', 'paymentStatus', 'notes'].forEach(n => {
            v[n] = UI.formValue(root, n);
          });
          ['amountReceived', 'deliveryCharges'].forEach(n => { v[n] = U.num(UI.formValue(root, n)); });
          v.items = collectItems();
          const totals = E.orderTotals(v);
          Object.assign(v, totals);

          if (!v.customer) return (err.textContent = 'Customer name is required.');
          if (!v.date) return (err.textContent = 'Order date is required.');
          if (!v.items.length) return (err.textContent = 'Add at least one product to the order.');
          if (v.items.some(i => i.quantity <= 0)) return (err.textContent = 'Each product quantity must be greater than 0.');
          if (v.items.some(i => i.discount < 0 || i.discount > 100)) return (err.textContent = 'Discount must be between 0 and 100.');
          if (v.amountReceived < 0 || v.deliveryCharges < 0) return (err.textContent = 'Received amount and delivery charges cannot be negative.');
          const duplicate = NF.store.getData().orders.find(o => o.number.toLowerCase() === v.number.toLowerCase() && (!existing || o.id !== existing.id));
          if (duplicate && v.number) return (err.textContent = 'Order number already exists. Use a different number.');
          const stockError = firstStockError();
          if (stockError) return (err.textContent = stockError);

          let savedNumber = '';
          try {
            savedNumber = NF.store.update(draft => {
              let target;
              if (existing) {
                target = draft.orders.find(o => o.id === existing.id);
                if (target.stockApplied) E.applyOrderDelta(draft, target, -1);
                Object.assign(target, v, { id: target.id });
              } else {
                target = Object.assign({ id: U.uid('ord'), stockApplied: false }, v);
                draft.orders.push(target);
              }
              target.number = v.number && v.number !== 'Auto-generated' ? v.number : E.nextOrderNumber(draft);
              const check = E.canFulfill(draft, target.items, null);
              if (!check.ok) throw new Error(check.errors.join(' '));
              target.stockApplied = E.isStockReducing(v.status);
              if (target.stockApplied) E.applyOrderDelta(draft, target, 1);
              return target.number;
            });
          } catch (e) {
            err.textContent = e.message || 'Could not save the order.';
            return;
          }
          modal.close();
          U.toast(existing ? 'Order updated successfully.' : 'Order created successfully.', 'success');
          if (savedNumber && !existing) U.toast('Order number: ' + savedNumber, 'info', 'Reference');
        }
        form.addEventListener('submit', save);
        root.querySelector('[data-act="save"]').addEventListener('click', save);
        root.querySelector('[data-act="cancel"]').addEventListener('click', () => modal.close());
        const pf = root.querySelector('[data-act="printFooter"]');
        if (pf) pf.addEventListener('click', () => { if (existing) printInvoice(existing.id); });
      }
    });
  }

  async function remove(id) {
    const o = NF.store.getData().orders.find(x => x.id === id);
    if (!o) return;
    const ok = await U.confirm('Delete order ' + o.number + ' for ' + o.customer + '? Stock will be restored if this order had been confirmed.', 'Delete order', 'Delete');
    if (!ok) return;
    NF.store.update(draft => {
      const old = draft.orders.find(x => x.id === id);
      if (old && old.stockApplied) E.applyOrderDelta(draft, old, -1);
      draft.orders = draft.orders.filter(x => x.id !== id);
    });
    U.toast('Order deleted and stock restored where applicable.', 'success');
  }

  function printInvoice(id) {
    const o = NF.store.getData().orders.find(x => x.id === id);
    if (!o) return;
    const t = E.orderTotals(o);
    const rows = (o.items || []).map((i, n) => {
      const l = E.lineTotal(i);
      return '<tr><td>' + (n + 1) + '</td><td><strong>' + U.esc(i.product) + '</strong><br><small>' +
        U.esc([i.size, i.color].filter(Boolean).join(' / ') || '—') + '</small></td><td>' + U.integer(i.quantity) +
        '</td><td>' + U.money(i.sellingPrice) + '</td><td>' + U.num(i.discount) + '%</td><td class="right">' + U.money(l.net) + '</td></tr>';
    }).join('');
    const html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Invoice ' + U.esc(o.number) + '</title>' +
      '<style>' +
      '*{box-sizing:border-box}body{font-family:Segoe UI,Arial,sans-serif;color:#0f172a;margin:0;padding:32px;font-size:13px}' +
      '.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0b1220;padding-bottom:18px;margin-bottom:24px}' +
      '.brand{font-size:26px;font-weight:800;letter-spacing:3px;color:#0b1220}.brand small{display:block;font-size:10px;letter-spacing:1px;color:#64748b;font-weight:600}' +
      '.invoice-title{text-align:right}.invoice-title h1{margin:0;font-size:20px;letter-spacing:2px;color:#2563eb}.invoice-title p{margin:4px 0;color:#64748b}' +
      '.meta{display:flex;justify-content:space-between;gap:30px;margin-bottom:24px}.box{flex:1;background:#f8fafc;border:1px solid #e5eaf1;border-radius:8px;padding:14px}' +
      '.box h3{margin:0 0 8px;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#64748b}.box p{margin:3px 0}' +
      'table{width:100%;border-collapse:collapse}th{background:#0b1220;color:#fff;text-align:left;padding:10px;font-size:11px;text-transform:uppercase;letter-spacing:.5px}' +
      'td{padding:10px;border-bottom:1px solid #e5eaf1}.right{text-align:right}' +
      '.totals{margin-left:auto;width:320px;margin-top:18px}.totals div{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed #e2e8f0}' +
      '.totals .grand{font-size:17px;font-weight:800;border-bottom:2px solid #0b1220;border-top:2px solid #0b1220;padding:10px 0}' +
      '.due{color:#dc2626;font-weight:700}.foot{margin-top:42px;display:flex;justify-content:space-between;color:#64748b;font-size:11px}' +
      '.sig{border-top:1px solid #94a3b8;width:180px;text-align:center;padding-top:6px}' +
      '@media print{body{padding:0}.no-print{display:none}}' +
      '</style></head><body>' +
      '<div class="top"><div class="brand">NORTH FITS<small>BUSINESS MANAGEMENT SYSTEM</small></div>' +
      '<div class="invoice-title"><h1>INVOICE</h1><p>' + U.esc(o.number) + '</p><p>' + U.fmtDate(o.date) + '</p></div></div>' +
      '<div class="meta"><div class="box"><h3>Bill To</h3><p><strong>' + U.esc(o.customer) + '</strong></p>' +
      '<p>Contact: ' + U.esc(o.contact || '—') + '</p><p>WhatsApp: ' + U.esc(o.whatsapp || '—') + '</p><p>' + U.esc(o.address || '') + '</p></div>' +
      '<div class="box"><h3>Order Details</h3><p>Status: ' + U.esc(o.status) + '</p><p>Payment: ' + U.esc(o.paymentStatus) +
      '</p><p>Received: ' + U.money(t.received) + '</p><p>Balance: ' + U.money(t.balance) + '</p></div></div>' +
      '<table><thead><tr><th>#</th><th>Product</th><th>Qty</th><th>Price</th><th>Discount</th><th class="right">Amount</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="totals"><div><span>Subtotal</span><span>' + U.money(t.subtotal) + '</span></div>' +
      '<div><span>Discount</span><span>- ' + U.money(t.discount) + '</span></div>' +
      '<div><span>Delivery Charges</span><span>' + U.money(t.delivery) + '</span></div>' +
      '<div class="grand"><span>Total</span><span>' + U.money(t.total) + '</span></div>' +
      '<div class="due"><span>Balance Due</span><span>' + U.money(t.balance) + '</span></div></div>' +
      '<div style="margin-top:24px"><strong>Notes:</strong> ' + U.esc(o.notes || '—') + '</div>' +
      '<div class="foot"><div>Thank you for choosing North Fits.</div><div class="sig">Authorized Signature</div></div>' +
      '</body></html>';

    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px;height:1000px;border:0;';
    frame.setAttribute('title', 'Invoice print');
    frame.onload = () => setTimeout(() => {
      try { frame.contentWindow.focus(); frame.contentWindow.print(); } catch (e) { U.toast('Use Ctrl+P to print the invoice.', 'warning'); }
      setTimeout(() => frame.remove(), 1500);
    }, 350);
    frame.srcdoc = html;
    document.body.appendChild(frame);
    U.toast('Invoice opened for printing.', 'info', 'Print');
  }

  function render(stateFromNav) {
    if (stateFromNav && stateFromNav.search !== undefined) state.search = stateFromNav.search;
    const d = NF.store.getData();
    const pending = d.orders.filter(o => o.status === 'Pending').length;
    const due = d.orders.reduce((a, o) => a + E.orderTotals(o).balance, 0);

    let html = UI.pageHead('Orders / Sales', 'Manage customer orders, invoices, payments and stock deduction',
      '<button class="btn" id="exportOrders">' + U.icon('download') + 'Export CSV</button>' +
      UI.primaryBtn('New Order', 'plus', 'addOrder'));
    if (pending) html += '<div class="alert-strip warn">' + U.icon('alert') + '<span><strong>' + pending + ' pending order(s).</strong> Confirm them to deduct stock.</span></div>';
    if (due > 0) html += '<div class="alert-strip info">' + U.icon('alert') + '<span><strong>' + U.money(due) + '</strong> outstanding from customers.</span></div>';

    html += '<div class="card"><div class="table-tools">' +
      '<div class="search-field">' + U.icon('search') + '<input id="oSearch" type="search" placeholder="Search customer, order #, contact..." value="' + U.esc(state.search) + '"></div>' +
      UI.select('oStatusFilter', [{ value: '', label: 'All statuses' }].concat(E.OPTIONS.orderStatus), state.status, { id: 'oStatusFilter' }) +
      UI.select('oPaymentFilter', [{ value: '', label: 'All payments' }].concat(E.OPTIONS.payment), state.payment, { id: 'oPaymentFilter' }) +
      '<input class="date-field" type="date" id="oFrom" value="' + U.esc(state.from) + '" title="From date">' +
      '<input class="date-field" type="date" id="oTo" value="' + U.esc(state.to) + '" title="To date">' +
      '<button class="btn btn-sm" id="oClear">' + U.icon('refresh') + 'Clear</button>' +
      '</div><div id="orderTableWrap">' + tableHtml(filtered()) + '</div></div>';

    return {
      html,
      mount() {
        const wrap = document.getElementById('orderTableWrap');
        const refresh = () => {
          wrap.innerHTML = tableHtml(filtered());
          const b = document.getElementById('emptyAddOrder');
          if (b) b.addEventListener('click', () => openForm());
        };
        refresh();
        document.getElementById('oSearch').addEventListener('input', U.debounce(e => { state.search = e.target.value; refresh(); }, 180));
        document.getElementById('oStatusFilter').addEventListener('change', e => { state.status = e.target.value; refresh(); });
        document.getElementById('oPaymentFilter').addEventListener('change', e => { state.payment = e.target.value; refresh(); });
        document.getElementById('oFrom').addEventListener('change', e => { state.from = e.target.value; refresh(); });
        document.getElementById('oTo').addEventListener('change', e => { state.to = e.target.value; refresh(); });
        document.getElementById('oClear').addEventListener('click', () => {
          state.search = state.status = state.payment = state.from = state.to = '';
          NF.navigate('orders');
        });
        wrap.addEventListener('click', e => {
          const btn = e.target.closest('[data-act]');
          if (!btn) return;
          if (btn.dataset.act === 'edit') openForm(btn.dataset.id);
          if (btn.dataset.act === 'delete') remove(btn.dataset.id);
          if (btn.dataset.act === 'print') printInvoice(btn.dataset.id);
        });
        document.getElementById('addOrder').addEventListener('click', () => openForm());
        document.getElementById('exportOrders').addEventListener('click', () => {
          const rows = filtered().map(o => {
            const t = E.orderTotals(o);
            return [o.number, o.date, o.customer, o.contact, o.whatsapp, o.address,
              (o.items || []).map(i => i.product + ' ' + i.size + '/' + i.color + ' x' + i.quantity).join('; '),
              t.subtotal, t.discount, t.delivery, t.total, t.received, t.balance, o.status, o.paymentStatus, o.notes];
          });
          U.downloadCSV('north-fits-orders-' + U.todayISO() + '.csv',
            ['Order #', 'Date', 'Customer', 'Contact', 'WhatsApp', 'Address', 'Items', 'Subtotal', 'Discount', 'Delivery', 'Total', 'Received', 'Balance', 'Status', 'Payment', 'Notes'], rows);
          U.toast('Orders exported as CSV.');
        });
      }
    };
  }

  NF.pages.orders = { title: 'Orders / Sales', render, openForm, printInvoice, state };
})(window);
