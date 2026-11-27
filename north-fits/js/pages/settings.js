/* =========================================================
   pages/settings.js — backup, restore, export and reset
   ========================================================= */
(function (w) {
  'use strict';
  const NF = (w.NF = w.NF || {});
  NF.pages = NF.pages || {};
  const U = NF.utils, E = NF.engine, UI = NF.ui;

  function seedSample(draft) {
    draft.purchases = []; draft.stock = []; draft.orders = []; draft.expenses = [];
    draft.movements = []; draft.meta = { orderSeq: 0, purchaseSeq: 0 };

    const purchases = [
      { date: U.dateISO(new Date(Date.now() - 20 * 86400000)), supplier: 'Rainbow Traders', product: 'North Fits Trouser', category: 'Finished Products', quantity: 60, unit: 'PCS', size: '32', color: 'Black', unitPrice: 850, sellingPrice: 1450, paymentStatus: 'Paid', amountPaid: 51000, addToStock: true, notes: 'Regular stock' },
      { date: U.dateISO(new Date(Date.now() - 16 * 86400000)), supplier: 'Rainbow Traders', product: 'North Fits Trouser', category: 'Finished Products', quantity: 45, unit: 'PCS', size: '34', color: 'Navy', unitPrice: 900, sellingPrice: 1550, paymentStatus: 'Partial', amountPaid: 20000, addToStock: true, notes: '' },
      { date: U.dateISO(new Date(Date.now() - 12 * 86400000)), supplier: 'City Fabric House', product: 'Denim Fabric', category: 'Fabric & Raw Material', quantity: 120, unit: 'Meters', size: '—', color: 'Blue', unitPrice: 430, sellingPrice: 720, paymentStatus: 'Unpaid', amountPaid: 0, addToStock: true, notes: 'For stitching' },
      { date: U.dateISO(new Date(Date.now() - 6 * 86400000)), supplier: 'Metro Suppliers', product: 'North Fits Trouser', category: 'Finished Products', quantity: 24, unit: 'PCS', size: '36', color: 'Grey', unitPrice: 920, sellingPrice: 1600, paymentStatus: 'Paid', amountPaid: 22080, addToStock: true, notes: '' }
    ];
    purchases.forEach(p => {
      p.id = U.uid('pur'); p.number = E.nextPurchaseNumber(draft);
      p.amount = E.purchaseTotals(p).amount;
      draft.purchases.push(p);
      E.applyPurchaseDelta(draft, p, 1);
    });

    const stock32 = E.findStock(draft, { product: 'North Fits Trouser', size: '32', color: 'Black' });
    const stock34 = E.findStock(draft, { product: 'North Fits Trouser', size: '34', color: 'Navy' });
    const orders = [
      { date: U.dateISO(new Date(Date.now() - 8 * 86400000)), customer: 'Ahmed Raza', contact: '0300-1234567', whatsapp: '0300-1234567', address: 'Gulberg, Lahore', status: 'Delivered', paymentStatus: 'Paid', amountReceived: 0, deliveryCharges: 150, notes: 'Regular customer', items: [{ product: 'North Fits Trouser', size: '32', color: 'Black', quantity: 4, sellingPrice: 1450, discount: 5 }] },
      { date: U.dateISO(new Date(Date.now() - 4 * 86400000)), customer: 'Bilal Store', contact: '0321-9876543', whatsapp: '', address: 'Johar Town, Lahore', status: 'Confirmed', paymentStatus: 'Partial', amountReceived: 3000, deliveryCharges: 200, notes: 'Wholesale order', items: [{ product: 'North Fits Trouser', size: '34', color: 'Navy', quantity: 6, sellingPrice: 1550, discount: 10 }] },
      { date: U.dateISO(new Date(Date.now() - 1 * 86400000)), customer: 'Sana Khan', contact: '0333-5551234', whatsapp: '0333-5551234', address: 'DHA, Lahore', status: 'Pending', paymentStatus: 'Unpaid', amountReceived: 0, deliveryCharges: 100, notes: 'Pending confirmation', items: [{ product: 'North Fits Trouser', size: '32', color: 'Black', quantity: 2, sellingPrice: 1450, discount: 0 }] }
    ];
    orders.forEach(o => {
      o.id = U.uid('ord'); o.number = E.nextOrderNumber(draft);
      o.items.forEach(i => {
        const st = E.findStock(draft, i);
        i.cost = st ? U.num(st.purchaseCost) : 0;
        i.sku = st ? st.sku : '';
        i.category = st ? st.category : '';
      });
      const initial = E.orderTotals(o);
      if (o.paymentStatus === 'Paid') o.amountReceived = initial.total;
      const t = E.orderTotals(o);
      Object.assign(o, t);
      draft.orders.push(o);
      if (E.isStockReducing(o.status)) { o.stockApplied = true; E.applyOrderDelta(draft, o, 1); }
      else o.stockApplied = false;
    });

    const expenses = [
      { date: U.dateISO(new Date(Date.now() - 18 * 86400000)), category: 'Petrol / Fuel', description: 'Delivery bike fuel', amount: 2500, paymentMethod: 'Cash', notes: '' },
      { date: U.dateISO(new Date(Date.now() - 11 * 86400000)), category: 'Packaging', description: 'Poly bags and boxes', amount: 4800, paymentMethod: 'Cash', notes: '' },
      { date: U.dateISO(new Date(Date.now() - 5 * 86400000)), category: 'Internet', description: 'Monthly broadband', amount: 3500, paymentMethod: 'Bank Transfer', notes: '' },
      { date: U.dateISO(new Date(Date.now() - 2 * 86400000)), category: 'Salaries', description: 'Staff salary', amount: 45000, paymentMethod: 'Bank Transfer', notes: '' }
    ];
    expenses.forEach(e => draft.expenses.push(Object.assign({ id: U.uid('exp') }, e)));
    return { stock32: stock32 && stock32.id, stock34: stock34 && stock34.id };
  }

  function render() {
    const d = NF.store.getData();
    const c = NF.store.counts();

    let html = UI.pageHead('Data & Backup', 'Your business data is stored privately on this device',
      '<button class="btn" id="downloadBackup">' + U.icon('download') + 'Download JSON Backup</button>' +
      '<button class="btn" id="exportAllCsv">' + U.icon('download') + 'Export All CSV</button>');

    html += '<div class="card" style="margin-bottom:18px"><div class="card-head"><div><h2>Stored Data</h2><p>Everything is saved automatically in this browser</p></div></div>' +
      '<div class="card-body"><div class="data-stat-row"><span>Purchase records</span><strong>' + c.purchases + '</strong></div>' +
      '<div class="data-stat-row"><span>Stock variants</span><strong>' + c.stock + '</strong></div>' +
      '<div class="data-stat-row"><span>Customer orders</span><strong>' + c.orders + '</strong></div>' +
      '<div class="data-stat-row"><span>Expense records</span><strong>' + c.expenses + '</strong></div>' +
      '<div class="data-stat-row"><span>Stock movements</span><strong>' + c.movements + '</strong></div>' +
      '<div class="data-stat-row"><span>Low-stock threshold</span><strong>' + U.num(d.settings.lowStockThreshold) + '</strong></div>' +
      '</div></div>';

    html += '<div class="backup-grid">' +
      '<div class="card"><div class="card-head"><div><h2>Backup Data</h2><p>Save a complete copy as a JSON file</p></div></div><div class="card-body">' +
        '<p class="muted" style="margin-top:0">Download all purchases, stock, orders, expenses and movement history. Keep this file somewhere safe — you can restore it anytime.</p>' +
        '<button class="btn btn-primary" id="backupCardBtn">' + U.icon('download') + 'Download Backup</button>' +
      '</div></div>' +
      '<div class="card"><div class="card-head"><div><h2>Restore Data</h2><p>Replace current data from a backup file</p></div></div><div class="card-body">' +
        '<div class="drop-zone" id="dropZone">' + U.icon('upload') + '<h3>Drop backup JSON here</h3>' +
        '<p>or choose a .json file from your device</p>' +
        '<button class="btn" id="chooseFile">' + U.icon('upload') + 'Choose File</button>' +
        '<input type="file" id="restoreFile" accept=".json,application/json" class="hidden">' +
        '</div></div></div></div>';

    html += '<div class="card" style="margin-top:18px"><div class="card-head"><div><h2>Tools</h2><p>Optional utilities</p></div></div><div class="card-body">' +
      '<div class="backup-grid">' +
        '<div><h3 style="font-size:14px;margin:0 0 6px">Sample Data</h3><p class="muted" style="margin-top:0">Fill the app with realistic purchases, stock, orders and expenses to explore every feature. This replaces existing data.</p>' +
        '<button class="btn" id="loadSample">' + U.icon('refresh') + 'Load Sample Data</button></div>' +
        '<div><h3 style="font-size:14px;margin:0 0 6px" class="text-danger">Danger Zone</h3><p class="muted" style="margin-top:0">Permanently remove all records from this browser. Take a backup first.</p>' +
        '<button class="btn btn-danger" id="clearAll">' + U.icon('trash') + 'Clear All Data</button></div>' +
      '</div></div></div>';

    function downloadBackup() {
      U.download('north-fits-backup-' + U.todayISO() + '.json', NF.store.exportJSON(), 'application/json;charset=utf-8');
      U.toast('Backup downloaded successfully.', 'success', 'Backup ready');
    }

    function exportAll() {
      const d2 = NF.store.getData();
      U.downloadCSV('north-fits-all-records-' + U.todayISO() + '.csv', ['Module', 'Record #', 'Date', 'Party / Product', 'Details', 'Amount', 'Status'],
        d2.purchases.map(p => ['Purchase', p.number, p.date, p.supplier, p.product + ' ' + p.quantity + ' ' + p.unit, E.purchaseTotals(p).amount, p.paymentStatus])
          .concat(d2.orders.map(o => ['Order', o.number, o.date, o.customer, (o.items || []).map(i => i.product + ' x' + i.quantity).join('; '), E.orderTotals(o).total, o.status + ' / ' + o.paymentStatus]))
          .concat(d2.expenses.map(e => ['Expense', e.id, e.date, e.category, e.description, e.amount, e.paymentMethod]))
          .concat(d2.stock.map(s => ['Stock', s.sku || '', '', s.product + ' ' + s.size + '/' + s.color, 'Cost ' + s.purchaseCost + ' · Price ' + s.sellingPrice, U.num(s.quantity) * U.num(s.purchaseCost), U.num(s.quantity) + ' in stock'])));
      U.toast('All records exported as one CSV file.');
    }

    function restoreFile(file) {
      if (!file) return;
      if (!/\.json$/i.test(file.name) && file.type !== 'application/json') return U.toast('Please select a JSON backup file.', 'error', 'Invalid file');
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const payload = parsed && parsed.data ? parsed.data : parsed;
          const ok = await U.confirm('Restore ' + (payload.purchases || []).length + ' purchases, ' + (payload.orders || []).length +
            ' orders and ' + (payload.stock || []).length + ' stock items? All current data will be replaced.', 'Restore backup', 'Restore');
          if (!ok) return;
          NF.store.importJSON(String(reader.result));
          U.toast('Backup restored successfully.', 'success', 'Restore complete');
        } catch (e) {
          U.toast(e.message || 'Could not restore this backup.', 'error', 'Restore failed');
        }
      };
      reader.onerror = () => U.toast('Could not read the selected file.', 'error');
      reader.readAsText(file);
    }

    return {
      html,
      mount() {
        document.getElementById('downloadBackup').addEventListener('click', downloadBackup);
        document.getElementById('backupCardBtn').addEventListener('click', downloadBackup);
        document.getElementById('exportAllCsv').addEventListener('click', exportAll);
        const input = document.getElementById('restoreFile');
        document.getElementById('chooseFile').addEventListener('click', () => input.click());
        input.addEventListener('change', e => { restoreFile(e.target.files[0]); e.target.value = ''; });
        const zone = document.getElementById('dropZone');
        ['dragenter', 'dragover'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.add('dragover'); }));
        ['dragleave', 'drop'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.remove('dragover'); }));
        zone.addEventListener('drop', e => restoreFile(e.dataTransfer.files[0]));

        document.getElementById('loadSample').addEventListener('click', async () => {
          const ok = await U.confirm('Load sample data? This will replace all current records with demonstration data.', 'Load sample data', 'Load');
          if (!ok) return;
          NF.store.update(draft => seedSample(draft));
          U.toast('Sample data loaded. Explore every page!', 'success');
        });
        document.getElementById('clearAll').addEventListener('click', async () => {
          const ok = await U.confirm('Delete ALL purchases, stock, orders, expenses and history? This cannot be undone.', 'Clear all data', 'Delete everything');
          if (!ok) return;
          const ok2 = await U.confirm('Are you absolutely sure? Download a backup first if you need this data.', 'Final confirmation', 'Yes, clear');
          if (!ok2) return;
          NF.store.update(draft => {
            draft.purchases = []; draft.stock = []; draft.orders = []; draft.expenses = [];
            draft.movements = []; draft.meta = { orderSeq: 0, purchaseSeq: 0 };
          });
          U.toast('All data has been cleared.', 'warning', 'Data cleared');
        });
      }
    };
  }

  NF.pages.settings = { title: 'Data & Backup', render };
})(window);
