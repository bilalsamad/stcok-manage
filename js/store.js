/* =========================================================
   store.js — LocalStorage persistence + authentication
   ========================================================= */
(function (w) {
  'use strict';
  const NF = (w.NF = w.NF || {});
  const DATA_KEY = 'northfits_data_v1';
  const SESSION_KEY = 'northfits_session_v1';
  const CREDENTIALS = { username: 'adminbilal123', password: 'bilalnorthfits' };
  let memoryFallback = null;

  function defaults() {
    return {
      purchases: [],
      stock: [],
      orders: [],
      expenses: [],
      movements: [],
      settings: { lowStockThreshold: 10 },
      meta: { orderSeq: 0, purchaseSeq: 0 }
    };
  }

  function normalize(raw) {
    const d = Object.assign(defaults(), raw && typeof raw === 'object' ? raw : {});
    ['purchases', 'stock', 'orders', 'expenses', 'movements'].forEach(k => {
      if (!Array.isArray(d[k])) d[k] = [];
    });
    d.settings = Object.assign({ lowStockThreshold: 10 }, d.settings || {});
    d.settings.lowStockThreshold = NF.utils.num(d.settings.lowStockThreshold);
    if (d.settings.lowStockThreshold < 0) d.settings.lowStockThreshold = 10;
    d.meta = Object.assign({ orderSeq: 0, purchaseSeq: 0 }, d.meta || {});
    d.meta.orderSeq = NF.utils.num(d.meta.orderSeq);
    d.meta.purchaseSeq = NF.utils.num(d.meta.purchaseSeq);
    return d;
  }

  function read() {
    try {
      const raw = w.localStorage.getItem(DATA_KEY);
      memoryFallback = normalize(raw ? JSON.parse(raw) : null);
    } catch (e) {
      memoryFallback = defaults();
      if (NF.utils) NF.utils.toast('Local storage unavailable — data will last only this session.', 'warning', 'Storage warning');
    }
    return memoryFallback;
  }

  function persist(data) {
    memoryFallback = data;
    try { w.localStorage.setItem(DATA_KEY, JSON.stringify(data)); }
    catch (e) { if (NF.utils) NF.utils.toast('Could not save data to this browser.', 'error', 'Storage error'); }
  }

  const store = {
    getData() { return memoryFallback || read(); },
    commit(data) {
      persist(data || store.getData());
      w.dispatchEvent(new CustomEvent('nf:data-changed'));
      return store.getData();
    },
    update(mutator) {
      const draft = NF.utils.clone(store.getData());
      const result = mutator(draft);
      store.commit(draft);
      return result === undefined ? draft : result;
    },
    /* ---------- Auth ---------- */
    login(username, password) {
      if (String(username).trim() === CREDENTIALS.username && String(password) === CREDENTIALS.password) {
        try { w.localStorage.setItem(SESSION_KEY, JSON.stringify({ user: CREDENTIALS.username, at: Date.now() })); }
        catch (e) { /* session still valid in memory */ }
        return true;
      }
      return false;
    },
    isLoggedIn() {
      try {
        const s = JSON.parse(w.localStorage.getItem(SESSION_KEY) || 'null');
        return !!(s && s.user === CREDENTIALS.username);
      } catch (e) { return false; }
    },
    logout() {
      try { w.localStorage.removeItem(SESSION_KEY); } catch (e) { /* no-op */ }
    },
    /* ---------- Backup / restore ---------- */
    exportJSON() {
      return JSON.stringify({
        app: 'North Fits Business Management System',
        version: 1,
        exportedAt: new Date().toISOString(),
        data: store.getData()
      }, null, 2);
    },
    importJSON(text) {
      let parsed;
      try { parsed = JSON.parse(text); }
      catch (e) { throw new Error('The selected file is not valid JSON.'); }
      const payload = parsed && parsed.data ? parsed.data : parsed;
      if (!payload || typeof payload !== 'object' || !Array.isArray(payload.purchases) || !Array.isArray(payload.orders)) {
        throw new Error('This does not look like a North Fits backup file.');
      }
      const incoming = normalize(payload);
      store.commit(incoming);
      return incoming;
    },
    counts() {
      const d = store.getData();
      return {
        purchases: d.purchases.length,
        stock: d.stock.length,
        orders: d.orders.length,
        expenses: d.expenses.length,
        movements: d.movements.length
      };
    }
  };

  NF.store = store;
  read();
})(window);
