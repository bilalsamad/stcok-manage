/* =========================================================
   pages/purchases.js — purchase records and suppliers
   ========================================================= */
(function (w) {
  'use strict';
  const NF = (w.NF = w.NF || {});
  NF.pages = NF.pages || {};
  const U = NF.utils, E = NF.engine, UI = NF.ui;
  const state = { search: '', supplier: '', payment: '', from: '', to: '' };

  function supplierStats(d) {
    const map = {};
    d.purchases.forEach(p => {
      const name = String(p.supplier || 'Unknown Supplier').trim();
      const k = name.toLowerCase();
      if (!map[k]) map[k] = { name, total: 0, paid: 0, due: 0, count: 0 };
      const t = E.purchaseTotals(p);
      map[k].total += t.amount; map[k].paid += t.paid; map[k].due += t.balance; map[k].count++;
    });
    return Object.keys(map).map(k => map[k]).sort((a, b) => b.total - a.total);
  }

  function filtered() {
    const d = NF.store.getData();
    const q = state.search.toLowerCase().trim();
    const rows = d.purchases.filter(p => {
      if (q && ![p.number, p.supplier, p.product, p.category, p.size, p.color, p.notes]
        .some(v => String(v || '').toLowerCase().includes(q))) return false;
      if (state.supplier && String(p.supplier || '') !== state.supplier) return false;
      if (state.payment && p.paymentStatus !== state.payment) return false;
      if (state.from || state.to) {
        if (!U.inRange(p.date, state.from, state.to)) return false;
      }
      return true;
    });
    return rows.sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.number).localeCompare(String(a.number)));
  }

  function tableHtml(rows) {
    const body = rows.map(p => {
      const t = E.purchaseTotals(p);
      return '<tr><td class="strong">' + U.esc(p.number || '—') + '<span class="sub">' + U.fmtDate(p.date) + '</span></td>' +
        '<td>' + U.esc(p.supplier || '—') + '</td>' +
        '<td class="strong">' + U.esc(p.product) + '<span class="sub">' + U.esc([p.category, p.size, p.color].filter(Boolean).join(' · ') || '—') + '</span></td>' +
        '<td>' + U.integer(p.quantity) + ' ' + U.esc(p.unit || '') + '</td>' +
        '<td class="text-right">' + U.money(p.unitPrice) + '</td>' +
        '<td class="text-right strong">' + U.money(t.amount) + '</td>' +
        '<td>' + U.statusBadge(p.paymentStatus) + '</td>' +
        '<td class="text-right">' + U.money(t.paid) + '<span class="sub">Due: ' + U.money(t.balance) + '</span></td>' +
        '<td><div class="row-actions">' +
          '<button class="icon-btn" data-act="edit" data-id="' + p.id + '" title="Edit">' + U.icon('edit') + '</button>' +
          '<button class="icon-btn danger" data-act="delete" data-id="' + p.id + '" title="Delete">' + U.icon('trash') + '</button>' +
        '</div></td></tr>';
    }).join('');
    const totalAmount = rows.reduce((a, p) => a + E.purchaseTotals(p).amount, 0);
    const totalDue = rows.reduce((a, p) => a + E.purchaseTotals(p).balance, 0);
    const foot = '<tr><td colspan="5">' + rows.length + ' record(s)</td><td class="text-right">' + U.money(totalAmount) +
      '</td><td></td><td class="text-right">Due: ' + U.money(totalDue) + '</td><td></td></tr>';
    return UI.table([
      { title: 'Purchase / Date' }, { title: 'Supplier' }, { title: 'Product' }, { title: 'Qty' },
      { title: 'Unit Price', align: 'right' }, { title: 'Amount', align: 'right' }, { title: 'Payment' },
      { title: 'Paid / Balance', align: 'right' }, { title: '', align: 'right' }
    ], body, U.emptyState('No purchases found', 'Record your first purchase to start tracking stock and supplier dues.',
      '<button class="btn btn-primary" id="emptyAddPurchase">' + U.icon('plus') + 'Add Purchase</button>', 'purchase'), foot);
  }

  function formHtml(p) {
    const isEdit = !!p;
    p = p || {
      date: U.todayISO(), supplier: '', product: '', category: '', quantity: 1, unit: 'PCS',
      size: '', color: '', unitPrice: 0, amount: 0, paymentStatus: 'Unpaid', amountPaid: 0,
      sku: '', sellingPrice: 0, addToStock: false, notes: '', number: ''
    };
    const t = E.purchaseTotals(Object.assign({}, p, { quantity: p.quantity, unitPrice: p.unitPrice }));
    return '<form id="purchaseForm" novalidate><div class="form-grid three">' +
      '<div class="form-section-title">Purchase Details</div>' +
      UI.field('Purchase Date', '<input class="input" type="date" name="date" value="' + U.esc(p.date) + '" required>', { required: true }) +
      UI.field('Purchase #', '<input class="input" name="number" value="' + U.esc(p.number || (isEdit ? '' : 'Auto-generated')) + '"' + (isEdit ? '' : ' readonly') + '>', { hint: isEdit ? 'Editable reference' : 'Generated automatically' }) +
      UI.field('Supplier Name', '<input class="input" name="supplier" list="supplierList" value="' + U.esc(p.supplier) + '" placeholder="e.g. Rainbow Traders" required>', { required: true }) +
      UI.field('Product Name', '<input class="input" name="product" value="' + U.esc(p.product) + '" placeholder="e.g. Trousers / Fabric" required>', { required: true }) +
      UI.field('Category', UI.select('category', E.OPTIONS.category, p.category, { placeholder: 'Select category' })) +
      UI.field('Unit', UI.select('unit', E.OPTIONS.unit, p.unit || 'PCS')) +
      UI.field('Quantity', '<input class="input" type="number" step="0.01" min="0.01" name="quantity" value="' + U.esc(p.quantity) + '" required>', { required: true }) +
      UI.field('Size', '<input class="input" name="size" value="' + U.esc(p.size) + '" placeholder="e.g. M, L, 32">') +
      UI.field('Color', '<input class="input" name="color" value="' + U.esc(p.color) + '" placeholder="e.g. Black">') +
      '<div class="form-section-title">Pricing &amp; Payment</div>' +
      UI.field('Purchase Price / Unit', '<input class="input" type="number" step="0.01" min="0" name="unitPrice" value="' + U.esc(p.unitPrice) + '" required>', { required: true }) +
      UI.field('Total Amount', '<input class="input" id="pAmount" value="' + U.money(p.quantity * p.unitPrice) + '" readonly style="font-weight:700;color:#2563eb">', { hint: 'Quantity × purchase price' }) +
      UI.field('Selling Price (optional)', '<input class="input" type="number" step="0.01" min="0" name="sellingPrice" value="' + U.esc(p.sellingPrice) + '" placeholder="Used when added to stock">') +
      UI.field('SKU (optional)', '<input class="input" name="sku" value="' + U.esc(p.sku) + '" placeholder="e.g. NF-TR-32-BLK">') +
      UI.field('Payment Status', UI.select('paymentStatus', E.OPTIONS.payment, p.paymentStatus || 'Unpaid', { id: 'pPayment' })) +
      UI.field('Amount Paid', '<input class="input" type="number" step="0.01" min="0" name="amountPaid" id="pPaid" value="' + U.esc(t.paid) + '">', { hint: 'Use for partial payments' }) +
      '<div class="form-group"><label>Payment Balance</label><div class="calc-box" style="padding:9px 12px"><strong id="pBalance" class="text-danger">' + U.money(t.balance) + '</strong></div></div>' +
      '<div class="form-group full"><label class="switch-line"><input type="checkbox" name="addToStock"' + (p.addToStock === true ? ' checked' : '') + '> Also add this purchase to Stock (optional)</label>' +
      '<span class="hint">Purchases record buying cost and supplier dues. Sale products are managed in the Stock page; tick this only if this purchase should also appear in Stock. Quantities and weighted average cost update when saved, and edits/deletions are reversed automatically.</span></div>' +
      UI.field('Notes', '<textarea class="textarea" name="notes" placeholder="Optional notes">' + U.esc(p.notes) + '</textarea>', { full: true }) +
      '<div id="pFormError" class="form-error" style="grid-column:1/-1"></div>' +
      '</div></form>' +
      '<datalist id="supplierList">' + supplierStats(NF.store.getData()).map(s => '<option value="' + U.esc(s.name) + '"></option>').join('') + '</datalist>';
  }

  function openForm(id) {
    const d = NF.store.getData();
    const existing = id ? d.purchases.find(p => p.id === id) : null;
    const modal = UI.openModal({
      title: existing ? 'Edit Purchase' : 'Add New Purchase',
      subtitle: existing ? 'Update purchase details' : 'Record anything purchased for North Fits',
      size: 'wide',
      body: formHtml(existing),
      footer: '<button class="btn" data-act="cancel">Cancel</button><button class="btn btn-primary" data-act="save">' + U.icon('check') + 'Save Purchase</button>',
      onMount(root) {
        const form = root.querySelector('#purchaseForm');
        const amount = root.querySelector('#pAmount');
        const paid = root.querySelector('#pPaid');
        const balance = root.querySelector('#pBalance');
        const status = root.querySelector('[name=paymentStatus]');
        const qty = root.querySelector('[name=quantity]');
        const price = root.querySelector('[name=unitPrice]');
        const err = root.querySelector('#pFormError');

        function recalc() {
          const total = U.round(U.num(qty.value) * U.num(price.value));
          amount.value = U.money(total);
          if (status.value === 'Paid') { paid.value = total; paid.readOnly = true; }
          else if (status.value === 'Unpaid') { paid.value = 0; paid.readOnly = true; }
          else paid.readOnly = false;
          balance.textContent = U.money(Math.max(0, total - U.num(paid.value)));
        }
        [qty, price, paid, status].forEach(el => el.addEventListener('input', recalc));
        status.addEventListener('change', recalc);
        recalc();

        function save(e) {
          if (e) e.preventDefault();
          const values = {};
          ['date', 'number', 'supplier', 'product', 'category', 'unit', 'size', 'color', 'sku', 'notes', 'paymentStatus'].forEach(n => {
            values[n] = UI.formValue(root, n);
          });
          ['quantity', 'unitPrice', 'sellingPrice', 'amountPaid'].forEach(n => { values[n] = U.num(UI.formValue(root, n)); });
          values.addToStock = root.querySelector('[name=addToStock]').checked;
          values.amount = U.round(values.quantity * values.unitPrice);

          if (!values.date) return (err.textContent = 'Purchase date is required.');
          if (!values.supplier) return (err.textContent = 'Supplier name is required.');
          if (!values.product) return (err.textContent = 'Product name is required.');
          if (values.quantity <= 0) return (err.textContent = 'Quantity must be greater than 0.');
          if (values.unitPrice < 0) return (err.textContent = 'Purchase price cannot be negative.');
          if (values.amountPaid < 0 || values.amountPaid > values.amount) return (err.textContent = 'Amount paid must be between 0 and the total amount.');
          err.textContent = '';

          NF.store.update(draft => {
            if (existing) {
              const old = draft.purchases.find(p => p.id === existing.id);
              E.applyPurchaseDelta(draft, old, -1);
              Object.assign(old, values, { id: old.id, number: values.number || old.number });
              E.applyPurchaseDelta(draft, old, 1);
            } else {
              const record = Object.assign({ id: U.uid('pur'), number: '' }, values);
              record.number = E.nextPurchaseNumber(draft);
              draft.purchases.push(record);
              E.applyPurchaseDelta(draft, record, 1);
            }
          });
          modal.close();
          U.toast(existing ? 'Purchase updated successfully.' : 'Purchase added successfully.', 'success');
        }
        form.addEventListener('submit', save);
        root.querySelector('[data-act="save"]').addEventListener('click', save);
        root.querySelector('[data-act="cancel"]').addEventListener('click', () => modal.close());
      }
    });
  }

  async function remove(id) {
    const p = NF.store.getData().purchases.find(x => x.id === id);
    if (!p) return;
    const ok = await U.confirm('Delete purchase ' + (p.number || '') + ' for ' + p.product + '? Stock will be reversed automatically.', 'Delete purchase', 'Delete');
    if (!ok) return;
    NF.store.update(draft => {
      const old = draft.purchases.find(x => x.id === id);
      if (old) E.applyPurchaseDelta(draft, old, -1);
      draft.purchases = draft.purchases.filter(x => x.id !== id);
    });
    U.toast('Purchase deleted and stock adjusted.', 'success');
  }

  function render(stateFromNav) {
    if (stateFromNav && stateFromNav.search !== undefined) state.search = stateFromNav.search;
    const d = NF.store.getData();
    const suppliers = supplierStats(d);
    const totalDue = suppliers.reduce((a, s) => a + s.due, 0);

    let html = UI.pageHead('Purchases', 'Record buying costs, suppliers and outstanding payments — sale products are managed in Stock',
      '<button class="btn" id="exportPurchases">' + U.icon('download') + 'Export CSV</button>' +
      UI.primaryBtn('Add Purchase', 'plus', 'addPurchase'));

    if (totalDue > 0) {
      html += '<div class="alert-strip info">' + U.icon('alert') + '<span>You have <strong>' + U.money(totalDue) +
        '</strong> outstanding with suppliers.</span></div>';
    }

    html += '<div class="card" style="margin-bottom:18px"><div class="card-head"><div><h2>Supplier Records</h2><p>' +
      suppliers.length + ' supplier(s) · click a supplier to filter purchases</p></div></div><div class="card-body flush">' +
      UI.table([{ title: 'Supplier' }, { title: 'Purchases', align: 'right' }, { title: 'Total Amount', align: 'right' },
        { title: 'Paid', align: 'right' }, { title: 'Outstanding', align: 'right' }],
        suppliers.map(s => '<tr><td><button class="btn btn-ghost btn-sm" data-supplier="' + U.esc(s.name) + '" style="padding:0;font-weight:700">' + U.esc(s.name) + '</button><span class="sub">' + s.count + ' records</span></td>' +
          '<td class="text-right">' + U.integer(s.count) + '</td><td class="text-right">' + U.money(s.total) + '</td>' +
          '<td class="text-right text-success">' + U.money(s.paid) + '</td><td class="text-right text-danger strong">' + U.money(s.due) + '</td></tr>'),
        U.emptyState('No suppliers yet', 'Suppliers appear here when you add a purchase.')) +
      '</div></div>';

    const supplierOptions = suppliers.map(s => s.name);
    html += '<div class="card"><div class="table-tools">' +
      '<div class="search-field">' + U.icon('search') + '<input id="pSearch" type="search" placeholder="Search purchases..." value="' + U.esc(state.search) + '"></div>' +
      UI.select('pSupplierFilter', [].concat([{ value: '', label: 'All suppliers' }], supplierOptions), state.supplier, { id: 'pSupplierFilter' }) +
      UI.select('pPaymentFilter', [{ value: '', label: 'All payments' }].concat(E.OPTIONS.payment), state.payment, { id: 'pPaymentFilter' }) +
      '<input class="date-field" type="date" id="pFrom" value="' + U.esc(state.from) + '" title="From date">' +
      '<input class="date-field" type="date" id="pTo" value="' + U.esc(state.to) + '" title="To date">' +
      '<button class="btn btn-sm" id="pClearFilters">' + U.icon('refresh') + 'Clear</button>' +
      '</div><div id="purchaseTableWrap">' + tableHtml(filtered()) + '</div></div>';

    return {
      html,
      mount() {
        const wrap = document.getElementById('purchaseTableWrap');
        const refresh = () => { wrap.innerHTML = tableHtml(filtered()); };
        const bindEmpty = () => {
          const b = document.getElementById('emptyAddPurchase');
          if (b) b.addEventListener('click', () => openForm());
        };
        bindEmpty();

        const onSearch = U.debounce(e => { state.search = e.target.value; refresh(); bindEmpty(); }, 180);
        document.getElementById('pSearch').addEventListener('input', onSearch);
        document.getElementById('pSupplierFilter').addEventListener('change', e => { state.supplier = e.target.value; refresh(); bindEmpty(); });
        document.getElementById('pPaymentFilter').addEventListener('change', e => { state.payment = e.target.value; refresh(); bindEmpty(); });
        document.getElementById('pFrom').addEventListener('change', e => { state.from = e.target.value; refresh(); bindEmpty(); });
        document.getElementById('pTo').addEventListener('change', e => { state.to = e.target.value; refresh(); bindEmpty(); });
        document.getElementById('pClearFilters').addEventListener('click', () => {
          state.search = state.supplier = state.payment = state.from = state.to = '';
          NF.navigate('purchases');
        });
        document.querySelectorAll('[data-supplier]').forEach(b => b.addEventListener('click', () => {
          state.supplier = b.dataset.supplier;
          document.getElementById('pSupplierFilter').value = state.supplier;
          refresh(); bindEmpty();
          document.getElementById('purchaseTableWrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }));
        wrap.addEventListener('click', e => {
          const btn = e.target.closest('[data-act]');
          if (!btn) return;
          if (btn.dataset.act === 'edit') openForm(btn.dataset.id);
          if (btn.dataset.act === 'delete') remove(btn.dataset.id);
        });
        document.getElementById('addPurchase').addEventListener('click', () => openForm());
        document.getElementById('exportPurchases').addEventListener('click', () => {
          const rows = filtered().map(p => {
            const t = E.purchaseTotals(p);
            return [p.number, p.date, p.supplier, p.product, p.category, p.quantity, p.unit, p.size, p.color,
              p.unitPrice, t.amount, p.paymentStatus, t.paid, t.balance, p.notes];
          });
          U.downloadCSV('north-fits-purchases-' + U.todayISO() + '.csv',
            ['Purchase #', 'Date', 'Supplier', 'Product', 'Category', 'Quantity', 'Unit', 'Size', 'Color', 'Unit Price', 'Amount', 'Payment Status', 'Paid', 'Balance', 'Notes'], rows);
          U.toast('Purchases exported as CSV.');
        });
      }
    };
  }

  NF.pages.purchases = { title: 'Purchases', render, openForm, state };
})(window);
