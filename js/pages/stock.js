/* =========================================================
   pages/stock.js — inventory, alerts and movement history
   ========================================================= */
(function (w) {
  'use strict';
  const NF = (w.NF = w.NF || {});
  NF.pages = NF.pages || {};
  const U = NF.utils, E = NF.engine, UI = NF.ui;
  const state = { search: '', size: '', color: '', category: '', movSearch: '', movType: '' };

  function filtered() {
    const d = NF.store.getData();
    const q = state.search.toLowerCase().trim();
    return d.stock.filter(s => {
      if (q && ![s.product, s.sku, s.category].some(v => String(v || '').toLowerCase().includes(q))) return false;
      if (state.size && String(s.size || '') !== state.size) return false;
      if (state.color && String(s.color || '') !== state.color) return false;
      if (state.category && String(s.category || '') !== state.category) return false;
      return true;
    }).sort((a, b) => String(a.product).localeCompare(String(b.product)) ||
      String(a.size || '').localeCompare(String(b.size || '')));
  }

  function statusOf(s, threshold) {
    const q = U.num(s.quantity);
    if (q <= 0) return '<span class="badge danger">Out of stock</span>';
    if (q < threshold) return '<span class="badge warning">Low stock</span>';
    return '<span class="badge success">In stock</span>';
  }

  function tableHtml(rows, threshold) {
    const body = rows.map(s => {
      const value = U.num(s.quantity) * U.num(s.purchaseCost);
      return '<tr><td class="strong">' + U.esc(s.product) + '<span class="sub">' + U.esc(s.sku || 'No SKU') + '</span></td>' +
        '<td>' + U.esc(s.category || '—') + '</td>' +
        '<td>' + U.esc(s.size || '—') + '</td><td>' + U.esc(s.color || '—') + '</td>' +
        '<td class="text-right strong ' + (U.num(s.quantity) <= 0 ? 'text-danger' : '') + '">' + U.integer(s.quantity) + '</td>' +
        '<td class="text-right">' + U.money(s.purchaseCost) + '</td>' +
        '<td class="text-right">' + U.money(s.sellingPrice) + '</td>' +
        '<td class="text-right strong">' + U.money(value) + '</td>' +
        '<td>' + statusOf(s, threshold) + '</td>' +
        '<td><div class="row-actions">' +
          '<button class="icon-btn" data-act="edit" data-id="' + s.id + '" title="Edit">' + U.icon('edit') + '</button>' +
          '<button class="icon-btn danger" data-act="delete" data-id="' + s.id + '" title="Delete">' + U.icon('trash') + '</button>' +
        '</div></td></tr>';
    }).join('');
    const totalQty = rows.reduce((a, s) => a + U.num(s.quantity), 0);
    const totalValue = rows.reduce((a, s) => a + U.num(s.quantity) * U.num(s.purchaseCost), 0);
    const foot = '<tr><td colspan="4">' + rows.length + ' item(s)</td><td class="text-right">' + U.integer(totalQty) +
      '</td><td colspan="2"></td><td class="text-right">' + U.money(totalValue) + '</td><td colspan="2"></td></tr>';
    return UI.table([
      { title: 'Product / SKU' }, { title: 'Category' }, { title: 'Size' }, { title: 'Color' },
      { title: 'Quantity', align: 'right' }, { title: 'Cost', align: 'right' }, { title: 'Selling Price', align: 'right' },
      { title: 'Stock Value', align: 'right' }, { title: 'Status' }, { title: '', align: 'right' }
    ], body, U.emptyState('No stock items', 'Add stock manually or add a purchase with "Add to stock" enabled.',
      '<button class="btn btn-primary" id="emptyAddStock">' + U.icon('plus') + 'Add Stock</button>', 'stock'), foot);
  }

  function movementHtml() {
    const d = NF.store.getData();
    const q = state.movSearch.toLowerCase().trim();
    const types = Array.from(new Set(d.movements.map(m => m.type).filter(Boolean)));
    const rows = d.movements.filter(m => {
      if (q && ![m.product, m.ref, m.note, m.size, m.color].some(v => String(v || '').toLowerCase().includes(q))) return false;
      if (state.movType && m.type !== state.movType) return false;
      return true;
    }).slice(0, 300);
    const body = rows.map(m => {
      const positive = U.num(m.delta) > 0;
      const typeClass = m.type.indexOf('purchase') === 0 ? 'info' : m.type.indexOf('sale') === 0 ? 'success' : 'purple';
      return '<tr><td>' + U.fmtDate(m.date) + '<span class="sub">' + U.esc(m.ref || '—') + '</span></td>' +
        '<td><span class="badge ' + typeClass + '">' + U.esc(m.type.replace('-', ' ')) + '</span></td>' +
        '<td class="strong">' + U.esc(m.product) + '<span class="sub">' + U.esc([m.size, m.color].filter(Boolean).join(' · ') || '—') + '</span></td>' +
        '<td class="text-right">' + U.integer(m.qtyBefore) + '</td>' +
        '<td class="text-right strong ' + (positive ? 'text-success' : 'text-danger') + '">' + (positive ? '+' : '') + U.integer(m.delta) + '</td>' +
        '<td class="text-right">' + U.integer(m.qtyAfter) + '</td>' +
        '<td>' + U.esc(m.note || '—') + '</td></tr>';
    }).join('');
    return UI.table([{ title: 'Date / Reference' }, { title: 'Type' }, { title: 'Product' },
      { title: 'Before', align: 'right' }, { title: 'Change', align: 'right' }, { title: 'After', align: 'right' }, { title: 'Note' }],
      body, U.emptyState('No stock movements', 'Purchases, sales and manual adjustments will be logged here.', null, 'refresh'), null,
      '<div class="table-footer"><span>Showing latest 300 movements · ' + d.movements.length + ' total records</span></div>');
  }

  function slug(value) {
    return String(value || '').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function variantRowHtml(v) {
    v = v || {};
    return '<div class="variant-row" data-variant>' +
      '<input type="hidden" name="vId" value="' + U.esc(v.id || '') + '">' +
      '<div class="form-group"><label>Color <span class="req">*</span></label>' +
        '<input class="input" name="vColor" value="' + U.esc(v.color || '') + '" placeholder="e.g. Navy Blue" required></div>' +
      '<div class="form-group"><label>Size <span class="req">*</span></label>' +
        '<input class="input" name="vSize" value="' + U.esc(v.size || '') + '" placeholder="e.g. XL" required></div>' +
      '<div class="form-group"><label>Quantity</label>' +
        '<input class="input" type="number" step="0.01" min="0" name="vQty" value="' + U.esc(v.quantity == null ? 0 : v.quantity) + '"></div>' +
      '<div class="form-group"><label>Cost / Unit</label>' +
        '<input class="input" type="number" step="0.01" min="0" name="vCost" value="' + U.esc(v.purchaseCost == null ? 0 : v.purchaseCost) + '"></div>' +
      '<div class="form-group"><label>Selling Price</label>' +
        '<input class="input" type="number" step="0.01" min="0" name="vPrice" value="' + U.esc(v.sellingPrice == null ? 0 : v.sellingPrice) + '"></div>' +
      '<div class="variant-line-value" data-vvalue>' + U.money(U.num(v.quantity) * U.num(v.purchaseCost)) + '</div>' +
      '<button type="button" class="icon-btn danger" data-remove-variant title="Remove variant" style="margin-bottom:2px">' + U.icon('trash') + '</button>' +
      '</div>';
  }

  function formHtml(s) {
    const isEdit = !!s;
    s = s || { product: '', sku: '', category: '', variants: [{}] };
    const variants = isEdit ? [s] : (s.variants && s.variants.length ? s.variants : [{}]);
    return '<form id="stockForm" novalidate><div class="form-grid">' +
      '<div class="form-section-title">Product Information</div>' +
      UI.field('Product Name', '<input class="input" name="product" value="' + U.esc(s.product) + '" placeholder="e.g. North Fits Trouser" required>', { required: true, full: true }) +
      UI.field('Base SKU (optional)', '<input class="input" name="sku" value="' + U.esc(s.sku) + '" placeholder="e.g. NF-TROUSER">', { hint: 'Each variant gets SKU-SIZE-COLOR automatically' }) +
      UI.field('Category', UI.select('category', E.OPTIONS.category, s.category, { placeholder: 'Select category' })) +

      '<div class="form-section-title" style="display:flex;justify-content:space-between;align-items:center">' +
        '<span>Size &amp; Color Variants</span>' +
        '<button type="button" class="btn btn-sm" id="addVariant">' + U.icon('plus') + 'Add Variant</button>' +
      '</div>' +
      '<div class="full"><div class="variant-head">' +
        '<span>Color <span class="req">*</span></span><span>Size <span class="req">*</span></span><span>Qty</span>' +
        '<span>Purchase Cost</span><span>Selling Price</span><span style="text-align:right">Value</span><span></span>' +
      '</div><div class="variant-rows" id="variantRows">' + variants.map(variantRowHtml).join('') + '</div>' +
      '<div class="calc-box" style="margin-top:14px;display:flex;justify-content:space-between;align-items:center">' +
        '<span>Combined Stock Value</span><strong id="stockValue" class="text-primary">' +
        U.money(variants.reduce((a, v) => a + U.num(v.quantity) * U.num(v.purchaseCost), 0)) + '</strong></div>' +
      '<span class="hint">Each color + size combination is stored, priced, deducted and reported independently.</span>' +
      '</div>' +
      '<div id="stockFormError" class="form-error" style="grid-column:1/-1"></div>' +
      '</div></form>';
  }

  function openForm(id) {
    const d = NF.store.getData();
    const existing = id ? d.stock.find(s => s.id === id) : null;
    const modal = UI.openModal({
      title: existing ? 'Manage Stock Variants' : 'Add Stock — Multiple Variants',
      subtitle: 'Add or edit any number of size and color combinations for one product',
      size: 'wide',
      body: formHtml(existing),
      footer: '<button class="btn" data-act="cancel">Cancel</button><button class="btn btn-primary" data-act="save">' + U.icon('check') + 'Save Stock</button>',
      onMount(root) {
        const form = root.querySelector('#stockForm');
        const err = root.querySelector('#stockFormError');
        const rowsWrap = root.querySelector('#variantRows');

        function collectVariants() {
          return Array.from(root.querySelectorAll('[data-variant]')).map(row => ({
            id: UI.formValue(row, 'vId'),
            color: UI.formValue(row, 'vColor'),
            size: UI.formValue(row, 'vSize'),
            quantity: U.num(UI.formValue(row, 'vQty')),
            purchaseCost: U.num(UI.formValue(row, 'vCost')),
            sellingPrice: U.num(UI.formValue(row, 'vPrice'))
          }));
        }

        function recalc() {
          root.querySelectorAll('[data-variant]').forEach(row => {
            const qty = U.num(UI.formValue(row, 'vQty'));
            const cost = U.num(UI.formValue(row, 'vCost'));
            row.querySelector('[data-vvalue]').textContent = U.money(U.round(qty * cost));
          });
          const total = collectVariants().reduce((a, v) => a + U.round(v.quantity * v.purchaseCost), 0);
          root.querySelector('#stockValue').textContent = U.money(total);
        }

        function wireRow(row) {
          row.querySelectorAll('input').forEach(el => el.addEventListener('input', recalc));
          row.querySelector('[data-remove-variant]').addEventListener('click', () => {
            row.remove();
            if (!root.querySelector('[data-variant]')) addVariant();
            recalc();
          });
        }
        function addVariant() {
          const div = document.createElement('div');
          div.innerHTML = variantRowHtml({});
          const row = div.firstElementChild;
          rowsWrap.appendChild(row);
          wireRow(row);
          recalc();
        }
        root.querySelectorAll('[data-variant]').forEach(wireRow);
        root.querySelector('#addVariant').addEventListener('click', addVariant);
        recalc();

        function save(e) {
          if (e) e.preventDefault();
          const product = UI.formValue(root, 'product');
          const baseSku = UI.formValue(root, 'sku');
          const category = UI.formValue(root, 'category');
          const variants = collectVariants();
          if (!product) return (err.textContent = 'Product name is required.');
          if (!variants.length) return (err.textContent = 'Add at least one size / color variant.');

          const seen = {};
          const prepared = [];
          for (let i = 0; i < variants.length; i++) {
            const v = variants[i];
            if (!v.color || !v.size) return (err.textContent = 'Color and size are required for every variant (row ' + (i + 1) + ').');
            if (v.quantity < 0) return (err.textContent = 'Quantity cannot be negative (row ' + (i + 1) + ').');
            if (v.purchaseCost < 0 || v.sellingPrice < 0) return (err.textContent = 'Cost and selling price cannot be negative (row ' + (i + 1) + ').');
            const oldItem = v.id ? d.stock.find(s => s.id === v.id) : null;
            const item = Object.assign({}, v, {
              product, category,
              sku: oldItem ? (oldItem.sku || '') : (baseSku ? baseSku + '-' + slug(v.size) + '-' + slug(v.color) : '')
            });
            const key = E.keyOf(item);
            if (seen[key]) return (err.textContent = 'Duplicate variant: ' + v.color + ' / ' + v.size + ' appears twice.');
            seen[key] = true;
            prepared.push(item);
          }

          const editableIds = prepared.filter(v => v.id).map(v => v.id);
          const duplicate = NF.store.getData().stock.find(s =>
            seen[E.keyOf(s)] && editableIds.indexOf(s.id) === -1);
          if (duplicate) return (err.textContent = 'This product / size / color already exists. Edit that variant instead.');

          NF.store.update(draft => {
            prepared.forEach(v => {
              if (v.id) {
                const old = draft.stock.find(s => s.id === v.id);
                if (!old) return;
                const before = U.num(old.quantity);
                const delta = U.round(v.quantity - before);
                if (delta) E.logMovement(draft, {
                  type: 'adjustment', ref: 'Variant edit', date: U.todayISO(),
                  product: v.product, size: v.size, color: v.color,
                  qtyBefore: before, delta: delta, qtyAfter: v.quantity,
                  cost: v.purchaseCost, note: 'Variant updated manually'
                });
                Object.assign(old, {
                  product: v.product, sku: v.sku, category: v.category, size: v.size, color: v.color,
                  quantity: v.quantity, purchaseCost: v.purchaseCost, sellingPrice: v.sellingPrice
                });
              } else {
                const item = Object.assign({ id: U.uid('stk'), createdAt: new Date().toISOString() }, v);
                draft.stock.push(item);
                E.logMovement(draft, {
                  type: 'stock-added', ref: 'Manual entry', product: item.product, size: item.size, color: item.color,
                  qtyBefore: 0, delta: item.quantity, qtyAfter: item.quantity, cost: item.purchaseCost,
                  note: 'Variant added manually'
                });
              }
            });
          });
          modal.close();
          U.toast(existing ? 'Stock variants updated.' : (prepared.length + ' variant(s) added to stock.'), 'success');
        }
        form.addEventListener('submit', save);
        root.querySelector('[data-act="save"]').addEventListener('click', save);
        root.querySelector('[data-act="cancel"]').addEventListener('click', () => modal.close());
      }
    });
  }

  async function remove(id) {
    const s = NF.store.getData().stock.find(x => x.id === id);
    if (!s) return;
    const ok = await U.confirm('Delete stock item ' + s.product + ' (' + (s.size || '-') + ' / ' + (s.color || '-') + ')? This also records a stock removal in history.', 'Delete stock item', 'Delete');
    if (!ok) return;
    NF.store.update(draft => {
      const old = draft.stock.find(x => x.id === id);
      if (old) {
        E.logMovement(draft, {
          type: 'stock-deleted', ref: 'Manual delete', product: old.product, size: old.size, color: old.color,
          qtyBefore: U.num(old.quantity), delta: -U.num(old.quantity), qtyAfter: 0,
          cost: U.num(old.purchaseCost), note: 'Stock record deleted'
        });
        draft.stock = draft.stock.filter(x => x.id !== id);
      }
    });
    U.toast('Stock item deleted.', 'success');
  }

  function render(stateFromNav) {
    if (stateFromNav && stateFromNav.search !== undefined) state.search = stateFromNav.search;
    const d = NF.store.getData();
    const threshold = U.num(d.settings.lowStockThreshold);
    const alerts = E.stockAlerts(d);
    const rows = filtered();
    const sizes = Array.from(new Set(d.stock.map(s => s.size).filter(Boolean)));
    const colors = Array.from(new Set(d.stock.map(s => s.color).filter(Boolean)));
    const categories = Array.from(new Set(d.stock.map(s => s.category).filter(Boolean)));

    let html = UI.pageHead('Stock / Inventory', 'Add products with multiple colors and sizes — orders use this stock only',
      '<button class="btn" id="exportStock">' + U.icon('download') + 'Export CSV</button>' +
      UI.primaryBtn('Add Stock', 'plus', 'addStock'));

    if (alerts.out.length) html += '<div class="alert-strip danger">' + U.icon('alert') + '<span><strong>' + alerts.out.length + ' item(s) out of stock:</strong> ' +
      U.esc(alerts.out.slice(0, 4).map(s => s.product).join(', ')) + (alerts.out.length > 4 ? '…' : '') + '</span></div>';
    if (alerts.low.length) html += '<div class="alert-strip warn">' + U.icon('alert') + '<span><strong>' + alerts.low.length + ' item(s) low in stock:</strong> ' +
      U.esc(alerts.low.slice(0, 4).map(s => s.product).join(', ')) + (alerts.low.length > 4 ? '…' : '') + '</span></div>';

    html += '<div class="stat-grid" style="grid-template-columns:repeat(4,1fr)' + '">' +
      UI.statCard({ label: 'Total Products', value: U.integer(d.stock.length), icon: 'stock', tone: 'blue', foot: 'Distinct variants' }) +
      UI.statCard({ label: 'Total Quantity', value: U.integer(d.stock.reduce((a, s) => a + U.num(s.quantity), 0)), icon: 'truck', tone: 'cyan', foot: 'Units available' }) +
      UI.statCard({ label: 'Stock Value', value: U.money(d.stock.reduce((a, s) => a + U.num(s.quantity) * U.num(s.purchaseCost), 0)), icon: 'reports', tone: 'green', foot: 'At purchase cost' }) +
      UI.statCard({ label: 'Alerts', value: U.integer(alerts.total), icon: 'alert', tone: 'amber', foot: 'Low + out of stock' }) +
      '</div>';

    html += '<div class="card" style="margin-bottom:18px"><div class="table-tools">' +
      '<div class="search-field">' + U.icon('search') + '<input id="sSearch" type="search" placeholder="Search product or SKU..." value="' + U.esc(state.search) + '"></div>' +
      UI.select('sSize', sizes, state.size, { id: 'sSize', placeholder: 'All sizes' }) +
      UI.select('sColor', colors, state.color, { id: 'sColor', placeholder: 'All colors' }) +
      UI.select('sCategory', categories, state.category, { id: 'sCategory', placeholder: 'All categories' }) +
      '<div style="display:flex;align-items:center;gap:8px"><label for="lowThreshold" class="muted" style="font-size:11.5px;white-space:nowrap">Low-stock below</label>' +
      '<input class="input" id="lowThreshold" type="number" min="0" step="1" value="' + threshold + '" style="width:74px"></div>' +
      '<button class="btn btn-sm" id="sClear">' + U.icon('refresh') + 'Clear</button>' +
      '</div><div id="stockTableWrap">' + tableHtml(rows, threshold) + '</div></div>';

    html += '<div class="card"><div class="card-head"><div><h2>Stock Movement History</h2><p>Every quantity change is recorded automatically</p></div>' +
      '<button class="btn btn-sm" id="exportMovements">' + U.icon('download') + 'Export</button></div>' +
      '<div class="table-tools"><div class="search-field">' + U.icon('search') +
      '<input id="mSearch" type="search" placeholder="Search movements..." value="' + U.esc(state.movSearch) + '"></div>' +
      UI.select('mType', Array.from(new Set(d.movements.map(m => m.type).filter(Boolean))), state.movType, { id: 'mType', placeholder: 'All types' }) +
      '</div><div id="movementWrap">' + movementHtml() + '</div></div>';

    return {
      html,
      mount() {
        const wrap = document.getElementById('stockTableWrap');
        const mWrap = document.getElementById('movementWrap');
        const bindEmpty = () => {
          const b = document.getElementById('emptyAddStock');
          if (b) b.addEventListener('click', () => openForm());
        };
        bindEmpty();
        const refresh = () => { wrap.innerHTML = tableHtml(filtered(), U.num(NF.store.getData().settings.lowStockThreshold)); bindEmpty(); };
        const refreshMov = () => { mWrap.innerHTML = movementHtml(); };

        document.getElementById('sSearch').addEventListener('input', U.debounce(e => { state.search = e.target.value; refresh(); }, 180));
        ['Size', 'Color', 'Category'].forEach(n => {
          document.getElementById('s' + n).addEventListener('change', e => { state[n.toLowerCase()] = e.target.value; refresh(); });
        });
        document.getElementById('sClear').addEventListener('click', () => {
          state.search = state.size = state.color = state.category = '';
          NF.navigate('stock');
        });
        document.getElementById('lowThreshold').addEventListener('change', e => {
          const value = Math.max(0, U.num(e.target.value));
          NF.store.update(draft => { draft.settings.lowStockThreshold = value; });
          U.toast('Low-stock threshold updated.', 'success');
        });
        document.getElementById('mSearch').addEventListener('input', U.debounce(e => { state.movSearch = e.target.value; refreshMov(); }, 180));
        document.getElementById('mType').addEventListener('change', e => { state.movType = e.target.value; refreshMov(); });

        wrap.addEventListener('click', e => {
          const btn = e.target.closest('[data-act]');
          if (!btn) return;
          if (btn.dataset.act === 'edit') openForm(btn.dataset.id);
          if (btn.dataset.act === 'delete') remove(btn.dataset.id);
        });
        document.getElementById('addStock').addEventListener('click', () => openForm());
        document.getElementById('exportStock').addEventListener('click', () => {
          const rows = filtered().map(s => [s.product, s.sku, s.category, s.size, s.color, s.quantity,
            s.purchaseCost, s.sellingPrice, U.round(U.num(s.quantity) * U.num(s.purchaseCost))]);
          U.downloadCSV('north-fits-stock-' + U.todayISO() + '.csv',
            ['Product', 'SKU', 'Category', 'Size', 'Color', 'Quantity', 'Purchase Cost', 'Selling Price', 'Stock Value'], rows);
          U.toast('Stock exported as CSV.');
        });
        document.getElementById('exportMovements').addEventListener('click', () => {
          const rows = NF.store.getData().movements.map(m => [m.date, m.type, m.ref, m.product, m.size, m.color,
            m.qtyBefore, m.delta, m.qtyAfter, m.cost, m.note]);
          U.downloadCSV('north-fits-stock-movements-' + U.todayISO() + '.csv',
            ['Date', 'Type', 'Reference', 'Product', 'Size', 'Color', 'Before', 'Change', 'After', 'Cost', 'Note'], rows);
          U.toast('Movement history exported as CSV.');
        });
      }
    };
  }

  NF.pages.stock = { title: 'Stock / Inventory', render, openForm, state };
})(window);
