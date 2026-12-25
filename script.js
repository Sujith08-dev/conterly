(() => {
  'use strict';

  const STORAGE_KEY = 'counterly_data_v1';

  const state = {
    data: null,
    currentView: 'desk',
    selectedCustomerId: null,
    customerFilter: 'all',
    customerSearch: '',
    activityFilter: 'all',
    activitySearch: '',
  };

  /* ---------------------------
     Utilities & Formatting
  --------------------------- */
  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function daysAgoISO(days) {
    const dt = new Date();
    dt.setDate(dt.getDate() - days);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatINR(value) {
    const num = Number(value) || 0;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: num % 1 === 0 ? 0 : 2,
    }).format(num);
  }

  function formatIndianDate(isoDate) {
    if (!isoDate) return '';
    const parts = isoDate.split('-').map(Number);
    if (parts.length !== 3) return isoDate;
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    return dt.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  function formatRelativeDateLabel(isoDate) {
    const today = getTodayISO();
    const yesterday = daysAgoISO(1);
    if (isoDate === today) return 'Today';
    if (isoDate === yesterday) return 'Yesterday';
    return formatIndianDate(isoDate);
  }

  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getInitials(name) {
    return (name || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => (p[0] ? p[0].toUpperCase() : ''))
      .join('');
  }

  function uid(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function refreshIcons() {
    try {
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }
    } catch {
      // Ignore icon library errors so app logic never stops
    }
  }

  /* ---------------------------
     Sample Data & Safe Storage
  --------------------------- */
  function createSampleData() {
    return {
      customers: [
        { id: 'c1', name: 'Ramesh Sharma', phone: '98765 43210', address: 'Flat 204, Sai Residency', createdAt: daysAgoISO(40) },
        { id: 'c2', name: 'Sunita Devi', phone: '98480 22109', address: 'Lane 3, Gandhi Nagar', createdAt: daysAgoISO(35) },
        { id: 'c3', name: 'Rajesh Verma', phone: '94401 77654', address: 'Near Hanuman Temple', createdAt: daysAgoISO(28) },
        { id: 'c4', name: 'Priya Nair', phone: '99890 11234', address: 'Plot 12, Shanti Colony', createdAt: daysAgoISO(22) },
        { id: 'c5', name: 'Amit Patel', phone: '97012 88321', address: 'Shop 4, Main Road', createdAt: daysAgoISO(19) },
        { id: 'c6', name: 'Kavita Joshi', phone: '96523 55410', address: 'House 8-2, Subhash Nagar', createdAt: daysAgoISO(15) },
      ],
      transactions: [
        { id: 't1', customerId: 'c1', type: 'credit', amount: 1250, description: 'Aashirvaad Atta 10kg, Sunflower Oil 2L, Toor Dal', date: daysAgoISO(8), createdAt: 1700000001000 },
        { id: 't2', customerId: 'c1', type: 'payment', amount: 600, method: 'UPI', description: 'Partial payment via PhonePe', date: daysAgoISO(4), createdAt: 1700000002000 },
        { id: 't3', customerId: 'c1', type: 'credit', amount: 480, description: 'Sugar 5kg, Tea Powder 500g, Amul Milk', date: getTodayISO(), createdAt: 1700000009000 },
        { id: 't4', customerId: 'c2', type: 'credit', amount: 2150, description: 'Monthly grocery — Rice 25kg, Dal, Spices', date: daysAgoISO(6), createdAt: 1700000003000 },
        { id: 't5', customerId: 'c2', type: 'payment', amount: 500, method: 'Cash', description: 'Cash received at counter', date: getTodayISO(), createdAt: 1700000008000 },
        { id: 't6', customerId: 'c3', type: 'credit', amount: 740, description: 'Cooking Oil 1L, Poha, Biscuits, Detergents', date: daysAgoISO(3), createdAt: 1700000004000 },
        { id: 't7', customerId: 'c4', type: 'credit', amount: 900, description: 'Basmati Rice 5kg, Ghee 500ml', date: daysAgoISO(10), createdAt: 1700000005000 },
        { id: 't8', customerId: 'c4', type: 'payment', amount: 900, method: 'UPI', description: 'Settled via Google Pay', date: daysAgoISO(2), createdAt: 1700000006000 },
        { id: 't9', customerId: 'c5', type: 'credit', amount: 560, description: 'Cold drinks, Snacks, Bread', date: daysAgoISO(1), createdAt: 1700000007000 },
        { id: 't10', customerId: 'c5', type: 'payment', amount: 560, method: 'Cash', description: 'Full cash settlement', date: getTodayISO(), createdAt: 1700000010000 },
        { id: 't11', customerId: 'c6', type: 'credit', amount: 320, description: 'Milk packets, Eggs, Curd', date: getTodayISO(), createdAt: 1700000011000 },
      ],
    };
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.customers) && Array.isArray(parsed.transactions)) {
          return parsed;
        }
      }
    } catch {
      // Safe fallback
    }
    const sample = createSampleData();
    saveData(sample);
    return sample;
  }

  function saveData(dataObj = state.data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataObj));
    } catch {
      // Ignore if localStorage is restricted in private/file mode
    }
  }

  /* ---------------------------
     Ledger Calculations
  --------------------------- */
  function roundMoney(num) {
    return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
  }

  function getCustomerSummary(customerId) {
    const txs = state.data.transactions
      .filter((t) => t.customerId === customerId)
      .sort((a, b) => (b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0)));

    let totalCredit = 0;
    let totalPaid = 0;
    let lastCredit = null;
    let lastPayment = null;

    for (const tx of txs) {
      if (tx.type === 'credit') {
        totalCredit += Number(tx.amount) || 0;
        if (!lastCredit) lastCredit = tx;
      } else if (tx.type === 'payment') {
        totalPaid += Number(tx.amount) || 0;
        if (!lastPayment) lastPayment = tx;
      }
    }

    const balance = roundMoney(Math.max(0, totalCredit - totalPaid));
    return {
      totalCredit: roundMoney(totalCredit),
      totalPaid: roundMoney(totalPaid),
      balance,
      txCount: txs.length,
      lastCredit,
      lastPayment,
      lastActivity: txs[0] || null,
      transactions: txs,
    };
  }

  function getCustomerById(id) {
    return state.data.customers.find((c) => c.id === id) || null;
  }

  /* ---------------------------
     Toast Notifications
  --------------------------- */
  function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  /* ---------------------------
     Navigation & Views
  --------------------------- */
  function switchView(viewName, customerId = null) {
    state.currentView = viewName;
    if (viewName === 'customer-detail' && customerId) {
      state.selectedCustomerId = customerId;
    }

    document.querySelectorAll('.view').forEach((el) => {
      el.classList.toggle('active', el.id === `view-${viewName}`);
    });

    const activeNavKey = viewName === 'customer-detail' ? 'customers' : viewName;
    document.querySelectorAll('.nav-item, .mobile-nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === activeNavKey);
    });

    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderCurrentView() {
    if (state.currentView === 'desk') renderDesk();
    if (state.currentView === 'customers') renderCustomers();
    if (state.currentView === 'customer-detail') renderCustomerDetail();
    if (state.currentView === 'activity') renderActivity();
    refreshIcons();
  }

  /* ---------------------------
     Render: Shop Desk
  --------------------------- */
  function renderDesk() {
    const today = getTodayISO();
    const todayLabel = document.getElementById('todayDateLabel');
    if (todayLabel) {
      todayLabel.textContent = `Today, ${formatIndianDate(today)} · Clear picture of your counter`;
    }

    let totalPending = 0;
    let pendingCustomersCount = 0;
    let totalCreditAll = 0;
    let totalPaidAll = 0;
    const attentionCustomers = [];

    for (const c of state.data.customers) {
      const s = getCustomerSummary(c.id);
      totalCreditAll += s.totalCredit;
      totalPaidAll += s.totalPaid;
      if (s.balance > 0) {
        totalPending += s.balance;
        pendingCustomersCount += 1;
        attentionCustomers.push({ customer: c, summary: s });
      }
    }

    let collectedToday = 0;
    let creditToday = 0;
    for (const tx of state.data.transactions) {
      if (tx.date === today) {
        if (tx.type === 'payment') collectedToday += Number(tx.amount) || 0;
        if (tx.type === 'credit') creditToday += Number(tx.amount) || 0;
      }
    }

    const statsEl = document.getElementById('deskStats');
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="stat-card accent">
          <div class="stat-label">Total to Collect</div>
          <div class="stat-value">${formatINR(totalPending)}</div>
          <div class="stat-note">Pending across all tabs</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Pending Customers</div>
          <div class="stat-value">${pendingCustomersCount}</div>
          <div class="stat-note">of ${state.data.customers.length} total customers</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Collected Today</div>
          <div class="stat-value positive">${formatINR(collectedToday)}</div>
          <div class="stat-note">Cash & UPI received</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">New Credit Today</div>
          <div class="stat-value">${formatINR(creditToday)}</div>
          <div class="stat-note">Added to customer tabs</div>
        </div>
      `;
    }

    attentionCustomers.sort((a, b) => b.summary.balance - a.summary.balance);
    const attentionEl = document.getElementById('attentionList');
    if (attentionEl) {
      if (attentionCustomers.length === 0) {
        attentionEl.innerHTML = `
          <div class="empty-state">
            <i data-lucide="check-circle-2"></i>
            <h3>All accounts are settled</h3>
            <p>No pending balances right now.</p>
          </div>
        `;
      } else {
        attentionEl.innerHTML = attentionCustomers
          .slice(0, 6)
          .map(({ customer, summary }) => {
            const lastText = summary.lastCredit
              ? `Last credit: ${formatRelativeDateLabel(summary.lastCredit.date)} · ${escapeHTML(summary.lastCredit.description)}`
              : 'Pending balance';
            return `
              <div class="attention-row">
                <div class="attention-info" data-open-customer="${customer.id}">
                  <div class="attention-name">${escapeHTML(customer.name)}</div>
                  <div class="attention-meta">${lastText}</div>
                </div>
                <div class="attention-right">
                  <span class="balance-due">${formatINR(summary.balance)}</span>
                  <button class="btn btn-secondary btn-sm" data-quick-collect="${customer.id}" type="button">Collect</button>
                </div>
              </div>
            `;
          })
          .join('');
      }
    }

    const overviewEl = document.getElementById('collectionOverview');
    if (overviewEl) {
      const pct = totalCreditAll > 0 ? Math.min(100, Math.round((totalPaidAll / totalCreditAll) * 100)) : 100;
      overviewEl.innerHTML = `
        <div class="overview-body">
          <div class="overview-numbers">
            <span class="overview-rate">${pct}%</span>
            <span class="overview-rate-label">of total credit collected</span>
          </div>
          <div class="progress-track" aria-hidden="true">
            <div class="progress-fill" style="width: ${pct}%"></div>
          </div>
          <div class="overview-legend">
            <span class="legend-item"><span class="dot dot-green"></span>Collected: <strong>${formatINR(totalPaidAll)}</strong></span>
            <span class="legend-item"><span class="dot dot-amber"></span>Pending: <strong>${formatINR(totalPending)}</strong></span>
          </div>
        </div>
      `;
    }

    const recentEl = document.getElementById('recentActivityList');
    if (recentEl) {
      const recentTxs = [...state.data.transactions]
        .sort((a, b) => (b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0)))
        .slice(0, 5);

      if (recentTxs.length === 0) {
        recentEl.innerHTML = `<div class="empty-state"><p>No activity recorded yet.</p></div>`;
      } else {
        recentEl.innerHTML = recentTxs
          .map((tx) => {
            const customer = getCustomerById(tx.customerId);
            const name = customer ? customer.name : 'Unknown';
            const isCredit = tx.type === 'credit';
            const sign = isCredit ? '+' : '−';
            const methodPart = !isCredit && tx.method ? ` · ${tx.method}` : '';
            return `
              <div class="compact-item">
                <div class="compact-left">
                  <div class="compact-title">${escapeHTML(name)}</div>
                  <div class="compact-sub">${formatRelativeDateLabel(tx.date)}${methodPart} · ${escapeHTML(tx.description)}</div>
                </div>
                <div class="compact-amount ${isCredit ? 'amt-credit' : 'amt-payment'}">
                  ${sign}${formatINR(tx.amount)}
                </div>
              </div>
            `;
          })
          .join('');
      }
    }
  }

  /* ---------------------------
     Render: Customer Book
  --------------------------- */
  function renderCustomers() {
    const query = state.customerSearch.trim().toLowerCase();
    const listEl = document.getElementById('customerList');
    if (!listEl) return;

    const rows = state.data.customers
      .map((c) => ({ customer: c, summary: getCustomerSummary(c.id) }))
      .filter(({ customer, summary }) => {
        if (state.customerFilter === 'pending' && summary.balance <= 0) return false;
        if (state.customerFilter === 'settled' && summary.balance > 0) return false;
        if (query) {
          const hay = `${customer.name} ${customer.phone || ''} ${customer.address || ''}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => b.summary.balance - a.summary.balance || a.customer.name.localeCompare(b.customer.name));

    if (rows.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <i data-lucide="users"></i>
          <h3>No customers found</h3>
          <p>${query ? 'Try a different name or phone number.' : 'Add your first customer to start tracking tabs.'}</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = rows
      .map(({ customer, summary }) => {
        const isSettled = summary.balance === 0;
        const lastInfo = summary.lastActivity
          ? `Last activity: ${formatRelativeDateLabel(summary.lastActivity.date)}`
          : 'No transactions yet';
        const phonePart = customer.phone ? `${escapeHTML(customer.phone)} · ` : '';

        return `
          <div class="customer-row" data-open-customer="${customer.id}">
            <div class="customer-main">
              <div class="avatar" aria-hidden="true">${escapeHTML(getInitials(customer.name))}</div>
              <div>
                <div class="customer-name">${escapeHTML(customer.name)}</div>
                <div class="customer-sub">${phonePart}${lastInfo}</div>
              </div>
            </div>
            <div class="customer-right">
              <div class="customer-balance ${isSettled ? 'amt-payment' : 'amt-credit'}">${formatINR(summary.balance)}</div>
              <span class="badge ${isSettled ? 'badge-settled' : 'badge-pending'}">
                ${isSettled ? 'Settled' : 'Pending'}
              </span>
            </div>
          </div>
        `;
      })
      .join('');
  }

  /* ---------------------------
     Render: Customer Detail
  --------------------------- */
  function renderCustomerDetail() {
    const customer = getCustomerById(state.selectedCustomerId);
    const container = document.getElementById('customerDetailContent');
    if (!container) return;

    if (!customer) {
      container.innerHTML = `<div class="empty-state"><h3>Customer not found</h3></div>`;
      return;
    }

    const s = getCustomerSummary(customer.id);
    const isSettled = s.balance === 0;

    const lastPurchaseVal = s.lastCredit ? formatINR(s.lastCredit.amount) : 'None yet';
    const lastPurchaseSub = s.lastCredit ? formatRelativeDateLabel(s.lastCredit.date) : 'No purchases recorded';
    const lastPaymentVal = s.lastPayment ? formatINR(s.lastPayment.amount) : 'None yet';
    const lastPaymentSub = s.lastPayment
      ? `${formatRelativeDateLabel(s.lastPayment.date)} · ${s.lastPayment.method}`
      : 'No payments recorded';

    const contactParts = [];
    if (customer.phone) contactParts.push(escapeHTML(customer.phone));
    if (customer.address) contactParts.push(escapeHTML(customer.address));

    const historyHTML =
      s.transactions.length === 0
        ? `
          <div class="empty-state">
            <i data-lucide="file-text"></i>
            <h3>No entries yet</h3>
            <p>Add a purchase to this customer's tab to begin tracking.</p>
          </div>
        `
        : s.transactions
            .map((tx) => {
              const isCredit = tx.type === 'credit';
              return `
                <div class="tx-row">
                  <div class="tx-left">
                    <div class="tx-icon ${isCredit ? 'credit' : 'payment'}" aria-hidden="true">
                      <i data-lucide="${isCredit ? 'arrow-up-right' : 'arrow-down-left'}"></i>
                    </div>
                    <div>
                      <div class="tx-title">${isCredit ? 'Credit Added' : 'Payment Received'}</div>
                      <div class="tx-desc">${escapeHTML(tx.description)}</div>
                      <div class="tx-meta">
                        <span>${formatIndianDate(tx.date)}</span>
                        ${!isCredit && tx.method ? `<span class="badge badge-method">${escapeHTML(tx.method)}</span>` : ''}
                      </div>
                    </div>
                  </div>
                  <div class="tx-right">
                    <div class="tx-amount ${isCredit ? 'amt-credit' : 'amt-payment'}">
                      ${isCredit ? '+' : '−'}${formatINR(tx.amount)}
                    </div>
                    <div class="tx-type-label">${isCredit ? 'Added to tab' : 'Received'}</div>
                  </div>
                </div>
              `;
            })
            .join('');

    container.innerHTML = `
      <div class="detail-hero">
        <div class="detail-identity">
          <h1>${escapeHTML(customer.name)}</h1>
          <div class="detail-contact">${contactParts.length ? contactParts.join(' · ') : 'No phone or address added'}</div>
          <div style="margin-top: 8px;">
            <span class="badge ${isSettled ? 'badge-settled' : 'badge-pending'}">
              ${isSettled ? 'Account Settled' : 'Balance Pending'}
            </span>
          </div>
        </div>
        <div class="detail-balance-box">
          <div class="detail-balance-label">Current Outstanding Balance</div>
          <div class="detail-balance-amount ${isSettled ? 'amt-payment' : 'amt-credit'}">${formatINR(s.balance)}</div>
          <div class="detail-actions">
            <button class="btn btn-primary btn-sm" data-detail-credit="${customer.id}" type="button">
              <i data-lucide="plus"></i>
              <span>Add to Tab</span>
            </button>
            <button class="btn btn-secondary btn-sm" data-detail-collect="${customer.id}" type="button" ${isSettled ? 'disabled' : ''}>
              <i data-lucide="indian-rupee"></i>
              <span>Record Collection</span>
            </button>
          </div>
        </div>
      </div>

      <div class="memory-card">
        <div class="memory-header">
          <i data-lucide="bookmark-check"></i>
          <span>Customer Memory</span>
        </div>
        <div class="memory-grid">
          <div>
            <div class="memory-item-label">Last purchase recorded</div>
            <div class="memory-item-val">${lastPurchaseVal}</div>
            <div class="memory-item-sub">${lastPurchaseSub}</div>
          </div>
          <div>
            <div class="memory-item-label">Last payment recorded</div>
            <div class="memory-item-val">${lastPaymentVal}</div>
            <div class="memory-item-sub">${lastPaymentSub}</div>
          </div>
          <div>
            <div class="memory-item-label">Current balance</div>
            <div class="memory-item-val ${isSettled ? 'amt-payment' : 'amt-credit'}">${formatINR(s.balance)}</div>
            <div class="memory-item-sub">${isSettled ? 'Nothing pending' : 'Ready to collect'}</div>
          </div>
          <div>
            <div class="memory-item-label">Recorded transactions</div>
            <div class="memory-item-val">${s.txCount}</div>
            <div class="memory-item-sub">${s.txCount === 1 ? 'entry in history' : 'entries in history'}</div>
          </div>
        </div>
      </div>

      <div class="summary-pair">
        <div class="stat-card">
          <div class="stat-label">Total Credit Added</div>
          <div class="stat-value">${formatINR(s.totalCredit)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Total Payments Received</div>
          <div class="stat-value positive">${formatINR(s.totalPaid)}</div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Transaction History</h2>
            <p class="panel-subtitle">Complete account ledger for ${escapeHTML(customer.name)}</p>
          </div>
        </div>
        <div>${historyHTML}</div>
      </div>
    `;
  }

  /* ---------------------------
     Render: Activity
  --------------------------- */
  function renderActivity() {
    const query = state.activitySearch.trim().toLowerCase();
    const feedEl = document.getElementById('activityFeed');
    if (!feedEl) return;

    const filtered = state.data.transactions
      .filter((tx) => {
        if (state.activityFilter === 'credit' && tx.type !== 'credit') return false;
        if (state.activityFilter === 'payment' && tx.type !== 'payment') return false;
        if ((state.activityFilter === 'Cash' || state.activityFilter === 'UPI') && tx.method !== state.activityFilter) {
          return false;
        }
        if (query) {
          const customer = getCustomerById(tx.customerId);
          const hay = `${customer ? customer.name : ''} ${tx.description} ${tx.method || ''}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0)));

    if (filtered.length === 0) {
      feedEl.innerHTML = `
        <div class="panel">
          <div class="empty-state">
            <i data-lucide="clock"></i>
            <h3>No activity matches your filter</h3>
            <p>Try clearing the search or choosing another filter.</p>
          </div>
        </div>
      `;
      return;
    }

    const groups = new Map();
    for (const tx of filtered) {
      if (!groups.has(tx.date)) groups.set(tx.date, []);
      groups.get(tx.date).push(tx);
    }

    feedEl.innerHTML = Array.from(groups.entries())
      .map(([date, txs]) => {
        const rows = txs
          .map((tx) => {
            const customer = getCustomerById(tx.customerId);
            const name = customer ? customer.name : 'Unknown';
            const isCredit = tx.type === 'credit';
            return `
              <div class="tx-row">
                <div class="tx-left">
                  <div class="tx-icon ${isCredit ? 'credit' : 'payment'}" aria-hidden="true">
                    <i data-lucide="${isCredit ? 'arrow-up-right' : 'arrow-down-left'}"></i>
                  </div>
                  <div>
                    <div class="tx-title">${escapeHTML(name)}</div>
                    <div class="tx-desc">${escapeHTML(tx.description)}</div>
                    <div class="tx-meta">
                      <span>${isCredit ? 'Credit Added' : 'Payment Received'}</span>
                      ${!isCredit && tx.method ? `<span class="badge badge-method">${escapeHTML(tx.method)}</span>` : ''}
                    </div>
                  </div>
                </div>
                <div class="tx-right">
                  <div class="tx-amount ${isCredit ? 'amt-credit' : 'amt-payment'}">
                    ${isCredit ? '+' : '−'}${formatINR(tx.amount)}
                  </div>
                  <div class="tx-type-label">${formatIndianDate(tx.date)}</div>
                </div>
              </div>
            `;
          })
          .join('');

        return `
          <div>
            <div class="activity-group-label">${formatRelativeDateLabel(date)}</div>
            <div class="activity-group-card">${rows}</div>
          </div>
        `;
      })
      .join('');
  }

  /* ---------------------------
     Modals & Forms
  --------------------------- */
  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.hidden = false;
    refreshIcons();
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.hidden = true;
  }

  function populateCustomerSelect(selectEl, selectedId = null, onlyPending = false) {
    if (!selectEl) return;
    const list = state.data.customers
      .map((c) => ({ customer: c, balance: getCustomerSummary(c.id).balance }))
      .filter((item) => (!onlyPending ? true : item.balance > 0))
      .sort((a, b) => a.customer.name.localeCompare(b.customer.name));

    if (list.length === 0) {
      selectEl.innerHTML = `<option value="">${onlyPending ? 'No customers with pending balance' : 'No customers yet'}</option>`;
      return;
    }

    selectEl.innerHTML = list
      .map(({ customer, balance }) => {
        const suffix = onlyPending ? ` — Due ${formatINR(balance)}` : '';
        return `<option value="${customer.id}">${escapeHTML(customer.name)}${suffix}</option>`;
      })
      .join('');

    if (selectedId && list.some((i) => i.customer.id === selectedId)) {
      selectEl.value = selectedId;
    }
  }

  function updatePaymentBalanceHint() {
    const select = document.getElementById('paymentCustomer');
    const hint = document.getElementById('paymentBalanceHint');
    const payFullBtn = document.getElementById('payFullBtn');
    if (!select || !hint || !payFullBtn) return;

    const customerId = select.value;
    if (!customerId) {
      hint.textContent = '';
      payFullBtn.hidden = true;
      return;
    }

    const { balance } = getCustomerSummary(customerId);
    hint.textContent = `Current pending balance: ${formatINR(balance)}`;
    payFullBtn.hidden = balance <= 0;
    payFullBtn.dataset.amount = String(balance);
  }

  function openCreditModal(preselectId = null) {
    if (state.data.customers.length === 0) {
      showToast('Add a customer first before recording credit.', 'error');
      openCustomerModal();
      return;
    }
    const form = document.getElementById('creditForm');
    if (form) form.reset();
    const err = document.getElementById('creditFormError');
    if (err) err.hidden = true;
    const dateInput = document.getElementById('creditDate');
    if (dateInput) dateInput.value = getTodayISO();
    populateCustomerSelect(document.getElementById('creditCustomer'), preselectId, false);
    openModal('creditModal');
    setTimeout(() => document.getElementById('creditAmount')?.focus(), 40);
  }

  function openPaymentModal(preselectId = null) {
    const pendingExists = state.data.customers.some((c) => getCustomerSummary(c.id).balance > 0);
    if (!pendingExists) {
      showToast('All customer accounts are already settled.');
      return;
    }
    const form = document.getElementById('paymentForm');
    if (form) form.reset();
    const err = document.getElementById('paymentFormError');
    if (err) err.hidden = true;
    const dateInput = document.getElementById('paymentDate');
    if (dateInput) dateInput.value = getTodayISO();
    populateCustomerSelect(document.getElementById('paymentCustomer'), preselectId, true);
    updatePaymentBalanceHint();
    openModal('paymentModal');
    setTimeout(() => document.getElementById('paymentAmount')?.focus(), 40);
  }

  function openCustomerModal(customer = null) {
    const form = document.getElementById('customerForm');
    if (form) form.reset();
    const err = document.getElementById('customerFormError');
    if (err) err.hidden = true;

    const title = document.getElementById('customerModalTitle');
    const submitBtn = document.getElementById('customerSubmitBtn');
    const editId = document.getElementById('customerEditId');

    if (customer) {
      if (title) title.textContent = 'Edit Customer';
      if (submitBtn) submitBtn.textContent = 'Save Changes';
      if (editId) editId.value = customer.id;
      document.getElementById('customerName').value = customer.name;
      document.getElementById('customerPhone').value = customer.phone || '';
      document.getElementById('customerAddress').value = customer.address || '';
    } else {
      if (title) title.textContent = 'Add Customer';
      if (submitBtn) submitBtn.textContent = 'Add Customer';
      if (editId) editId.value = '';
    }

    openModal('customerModal');
    setTimeout(() => document.getElementById('customerName')?.focus(), 40);
  }

  function showFormError(elId, message) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
  }

  /* ---------------------------
     Bulletproof Event Delegation
  --------------------------- */
  function bindEvents() {
    document.addEventListener('click', (e) => {
      const target = e.target;

      // Close modal on backdrop click
      if (target.classList && target.classList.contains('modal-backdrop')) {
        closeModal(target.id);
        return;
      }

      // Close modal buttons
      const closeBtn = target.closest('[data-close-modal]');
      if (closeBtn) {
        closeModal(closeBtn.dataset.closeModal);
        return;
      }

      // Navigation buttons (sidebar + mobile bottom nav)
      const viewBtn = target.closest('[data-view]');
      if (viewBtn) {
        switchView(viewBtn.dataset.view);
        return;
      }

      // Quick nav links ("View all", "Full log")
      const navLink = target.closest('[data-nav]');
      if (navLink) {
        switchView(navLink.dataset.nav);
        return;
      }

      // Customer filter pills
      const cPill = target.closest('[data-customer-filter]');
      if (cPill) {
        document.querySelectorAll('[data-customer-filter]').forEach((p) => p.classList.remove('active'));
        cPill.classList.add('active');
        state.customerFilter = cPill.dataset.customerFilter;
        renderCustomers();
        refreshIcons();
        return;
      }

      // Activity filter pills
      const aPill = target.closest('[data-activity-filter]');
      if (aPill) {
        document.querySelectorAll('[data-activity-filter]').forEach((p) => p.classList.remove('active'));
        aPill.classList.add('active');
        state.activityFilter = aPill.dataset.activityFilter;
        renderActivity();
        refreshIcons();
        return;
      }

      // Static action buttons by ID
      const btn = target.closest('button');
      if (btn) {
        if (btn.id === 'backFromDetailBtn') return switchView('customers');
        if (btn.id === 'editCustomerBtn') {
          const customer = getCustomerById(state.selectedCustomerId);
          if (customer) openCustomerModal(customer);
          return;
        }
        if (['sidebarCreditBtn', 'mobileCreditBtn', 'deskCreditBtn'].includes(btn.id)) {
          return openCreditModal();
        }
        if (['sidebarPaymentBtn', 'mobilePaymentBtn', 'deskPaymentBtn'].includes(btn.id)) {
          return openPaymentModal();
        }
        if (['deskAddCustomerBtn', 'customersAddBtn'].includes(btn.id)) {
          return openCustomerModal();
        }
        if (btn.id === 'payFullBtn') {
          const amt = btn.dataset.amount;
          if (amt) document.getElementById('paymentAmount').value = amt;
          return;
        }
      }

      // Dynamic detail buttons
      const detailCreditBtn = target.closest('[data-detail-credit]');
      if (detailCreditBtn) return openCreditModal(detailCreditBtn.dataset.detailCredit);

      const detailCollectBtn = target.closest('[data-detail-collect]');
      if (detailCollectBtn && !detailCollectBtn.disabled) {
        return openPaymentModal(detailCollectBtn.dataset.detailCollect);
      }

      // Quick collect from Shop Desk
      const collectBtn = target.closest('[data-quick-collect]');
      if (collectBtn) {
        e.stopPropagation();
        return openPaymentModal(collectBtn.dataset.quickCollect);
      }

      // Open customer account detail
      const openCustomerEl = target.closest('[data-open-customer]');
      if (openCustomerEl) {
        switchView('customer-detail', openCustomerEl.dataset.openCustomer);
      }
    });

    // Escape key closes open modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop:not([hidden])').forEach((m) => (m.hidden = true));
      }
    });

    // Input & change listeners
    document.getElementById('paymentCustomer')?.addEventListener('change', updatePaymentBalanceHint);

    document.getElementById('customerSearchInput')?.addEventListener('input', (e) => {
      state.customerSearch = e.target.value;
      renderCustomers();
      refreshIcons();
    });

    document.getElementById('activitySearchInput')?.addEventListener('input', (e) => {
      state.activitySearch = e.target.value;
      renderActivity();
      refreshIcons();
    });

    // Form submit: Credit
    document.getElementById('creditForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const customerId = document.getElementById('creditCustomer').value;
      const amount = roundMoney(parseFloat(document.getElementById('creditAmount').value));
      const date = document.getElementById('creditDate').value;
      const description = document.getElementById('creditDescription').value.trim();

      if (!customerId) return showFormError('creditFormError', 'Please select a customer.');
      if (!Number.isFinite(amount) || amount <= 0) {
        return showFormError('creditFormError', 'Enter a valid amount greater than ₹0.');
      }
      if (!date) return showFormError('creditFormError', 'Please choose a date.');
      if (!description) return showFormError('creditFormError', 'Add a short item or purchase description.');

      state.data.transactions.push({
        id: uid('tx'),
        customerId,
        type: 'credit',
        amount,
        description,
        date,
        createdAt: Date.now(),
      });
      saveData();
      closeModal('creditModal');
      const customer = getCustomerById(customerId);
      showToast(`${formatINR(amount)} added to ${customer ? customer.name : 'customer'}'s tab.`);
      renderCurrentView();
    });

    // Form submit: Payment
    document.getElementById('paymentForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const customerId = document.getElementById('paymentCustomer').value;
      const amount = roundMoney(parseFloat(document.getElementById('paymentAmount').value));
      const date = document.getElementById('paymentDate').value;
      const methodEl = document.querySelector('input[name="paymentMethod"]:checked');
      const method = methodEl ? methodEl.value : 'Cash';
      const note = document.getElementById('paymentNote').value.trim();

      if (!customerId) return showFormError('paymentFormError', 'Please select a customer.');
      if (!Number.isFinite(amount) || amount <= 0) {
        return showFormError('paymentFormError', 'Enter a valid payment amount greater than ₹0.');
      }

      const { balance } = getCustomerSummary(customerId);
      if (amount > balance) {
        return showFormError(
          'paymentFormError',
          `Amount exceeds the pending balance of ${formatINR(balance)}. Please enter ${formatINR(balance)} or less.`
        );
      }
      if (!date) return showFormError('paymentFormError', 'Please choose a date.');

      state.data.transactions.push({
        id: uid('tx'),
        customerId,
        type: 'payment',
        amount,
        method,
        description: note || `Payment received (${method})`,
        date,
        createdAt: Date.now(),
      });
      saveData();
      closeModal('paymentModal');
      const remaining = roundMoney(balance - amount);
      const customer = getCustomerById(customerId);
      const name = customer ? customer.name : 'Customer';
      showToast(
        remaining === 0
          ? `${name}'s account is now settled!`
          : `Collected ${formatINR(amount)}. Remaining: ${formatINR(remaining)}.`
      );
      renderCurrentView();
    });

    // Form submit: Add / Edit Customer
    document.getElementById('customerForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const editId = document.getElementById('customerEditId').value;
      const name = document.getElementById('customerName').value.trim();
      const phone = document.getElementById('customerPhone').value.trim();
      const address = document.getElementById('customerAddress').value.trim();

      if (!name) return showFormError('customerFormError', 'Customer name is required.');

      if (editId) {
        const customer = getCustomerById(editId);
        if (customer) {
          customer.name = name;
          customer.phone = phone;
          customer.address = address;
          saveData();
          closeModal('customerModal');
          showToast(`Updated details for ${name}.`);
        }
      } else {
        state.data.customers.push({
          id: uid('c'),
          name,
          phone,
          address,
          createdAt: getTodayISO(),
        });
        saveData();
        closeModal('customerModal');
        showToast(`${name} added to Customer Book.`);
      }
      renderCurrentView();
    });
  }

  /* ---------------------------
     Init
  --------------------------- */
  function init() {
    state.data = loadData();
    bindEvents();
    renderCurrentView();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();