/* =========================================================
   app.js — authentication, navigation and global search
   ========================================================= */
(function (w, doc) {
  'use strict';
  const NF = (w.NF = w.NF || {});
  const U = NF.utils;
  const loginPage = doc.getElementById('loginPage');
  const shell = doc.getElementById('appShell');
  const content = doc.getElementById('pageContent');
  const sidebar = doc.getElementById('sidebar');
  const overlay = doc.getElementById('sidebarOverlay');
  const searchInput = doc.getElementById('globalSearch');
  const searchResults = doc.getElementById('searchResults');
  let currentPage = 'dashboard';
  let pageState = {};

  doc.getElementById('todayLabel').textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'short', day: '2-digit', month: 'short', year: 'numeric'
  });

  function showApp() {
    loginPage.classList.add('hidden');
    shell.classList.remove('hidden');
    navigate('dashboard');
  }

  function showLogin() {
    shell.classList.add('hidden');
    loginPage.classList.remove('hidden');
    doc.getElementById('loginPassword').value = '';
    doc.getElementById('loginError').textContent = '';
    searchResults.classList.add('hidden');
  }

  function updateBadges() {
    const d = NF.store.getData();
    const alerts = NF.engine.stockAlerts(d);
    const values = {
      purchases: d.purchases.length,
      orders: d.orders.length,
      stock: alerts.total
    };
    Object.keys(values).forEach(k => {
      const el = doc.querySelector('[data-badge="' + k + '"]');
      if (!el) return;
      el.textContent = values[k];
      el.classList.toggle('show', values[k] > 0);
    });
  }

  function renderCurrent() {
    if (!NF.store.isLoggedIn() || !NF.pages[currentPage]) return;
    const page = NF.pages[currentPage];
    try {
      const result = page.render(pageState);
      content.innerHTML = result.html;
      if (result.mount) result.mount(content);
      doc.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === currentPage));
      doc.title = page.title + ' — North Fits';
    } catch (e) {
      content.innerHTML = '<div class="card"><div class="card-body">' +
        U.emptyState('Page could not load', e.message || 'An unexpected error occurred.', null, 'alert') + '</div></div>';
      if (w.console) console.error(e);
    }
    updateBadges();
  }

  function navigate(page, params) {
    if (!NF.store.isLoggedIn()) return;
    if (!NF.pages[page]) page = 'dashboard';
    currentPage = page;
    pageState = params || {};
    closeSidebar();
    searchResults.classList.add('hidden');
    renderCurrent();
    w.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeSidebar() { sidebar.classList.remove('open'); overlay.classList.remove('show'); }
  function openSidebar() { sidebar.classList.add('open'); overlay.classList.add('show'); }

  function searchHtml(q) {
    const d = NF.store.getData();
    const term = q.toLowerCase().trim();
    if (!term) return '<div class="search-empty">Type to search across all records.</div>';
    const groups = [
      { page: 'orders', title: 'Orders', icon: 'orders', items: d.orders.filter(o => [o.number, o.customer, o.contact, o.whatsapp].some(v => String(v || '').toLowerCase().includes(term))).map(o => ({ label: o.number + ' — ' + o.customer, sub: o.status })) },
      { page: 'purchases', title: 'Purchases', icon: 'purchase', items: d.purchases.filter(p => [p.number, p.supplier, p.product].some(v => String(v || '').toLowerCase().includes(term))).map(p => ({ label: p.number + ' — ' + p.product, sub: p.supplier })) },
      { page: 'stock', title: 'Stock', icon: 'stock', items: d.stock.filter(s => [s.product, s.sku, s.size, s.color].some(v => String(v || '').toLowerCase().includes(term))).map(s => ({ label: s.product + ' · ' + (s.size || '-') + '/' + (s.color || '-'), sub: U.integer(s.quantity) + ' in stock' })) },
      { page: 'expenses', title: 'Expenses', icon: 'expense', items: d.expenses.filter(e => [e.category, e.description, e.notes].some(v => String(v || '').toLowerCase().includes(term))).map(e => ({ label: e.category + ' — ' + (e.description || 'Expense'), sub: U.money(e.amount) })) }
    ];
    let html = '';
    let total = 0;
    groups.forEach(g => {
      if (!g.items.length) return;
      html += '<div class="search-group-title">' + g.title + '</div>';
      g.items.slice(0, 5).forEach(i => {
        total++;
        html += '<button class="search-hit" data-page="' + g.page + '" data-search="' + U.esc(q) + '">' +
          U.icon(g.icon) + '<span>' + U.esc(i.label) + '</span><small>' + U.esc(i.sub) + '</small></button>';
      });
    });
    return total ? html : '<div class="search-empty">No results for “' + U.esc(q) + '”</div>';
  }

  function bindSearch() {
    const update = U.debounce(() => {
      const q = searchInput.value;
      searchResults.innerHTML = searchHtml(q);
      searchResults.classList.toggle('hidden', !q.trim());
    }, 160);
    searchInput.addEventListener('input', update);
    searchInput.addEventListener('focus', update);
    searchInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const first = searchResults.querySelector('.search-hit');
        if (first) first.click();
      }
      if (e.key === 'Escape') searchResults.classList.add('hidden');
    });
    searchResults.addEventListener('click', e => {
      const hit = e.target.closest('[data-page]');
      if (!hit) return;
      navigate(hit.dataset.page, { search: hit.dataset.search });
      searchInput.value = '';
      searchResults.classList.add('hidden');
    });
    doc.addEventListener('click', e => {
      if (!e.target.closest('.global-search')) searchResults.classList.add('hidden');
    });
    doc.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInput.focus();
      }
    });
  }

  doc.getElementById('loginForm').addEventListener('submit', e => {
    e.preventDefault();
    const username = doc.getElementById('loginUsername').value;
    const password = doc.getElementById('loginPassword').value;
    const error = doc.getElementById('loginError');
    if (!username.trim() || !password) { error.textContent = 'Enter both username and password.'; return; }
    if (NF.store.login(username, password)) { error.textContent = ''; showApp(); }
    else { error.textContent = 'Invalid username or password. Please try again.'; }
  });

  doc.getElementById('logoutBtn').addEventListener('click', async () => {
    const ok = await U.confirm('Do you want to sign out of North Fits?', 'Sign out', 'Sign out');
    if (!ok) return;
    NF.store.logout();
    showLogin();
    U.toast('You have been signed out.', 'info', 'Signed out');
  });

  doc.querySelectorAll('.nav-item').forEach(b => b.addEventListener('click', () => navigate(b.dataset.page)));
  doc.getElementById('menuBtn').addEventListener('click', () => {
    sidebar.classList.contains('open') ? closeSidebar() : openSidebar();
  });
  overlay.addEventListener('click', closeSidebar);

  w.addEventListener('nf:data-changed', () => { updateBadges(); renderCurrent(); });

  NF.navigate = navigate;
  NF.rerender = renderCurrent;
  NF.app = {
    get currentPage() { return currentPage; },
    getPageState() { return pageState; },
    navigate, rerender: renderCurrent, showApp, showLogin
  };

  bindSearch();
  if (NF.store.isLoggedIn()) showApp(); else showLogin();
})(window, document);
