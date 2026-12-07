// Prime Pip — Master Admin Dashboard Logic
// Brand: PrimePepe Sticks
// Zero Emojis | Strict USD ($) | Cloud Firestore Live CRUD

let currentTab = 'users';
let cachedUsers = [];
let cachedWallets = {};
let cachedPlans = [];
let cachedInvestments = [];
let userSearchQuery = '';

// ── Admin Security Hardening & Session Validation (Item 13) ──
const ADMIN_SESSION_TIMEOUT_MS = 2 * 60 * 60 * 1000; // 2 Hours max inactive session

function validateAdminSession() {
  const adminSession = sessionStorage.getItem('pp_admin_auth');
  const sessionTime = Number(sessionStorage.getItem('pp_admin_session_time') || 0);
  const now = Date.now();

  const user = window.auth ? window.auth.currentUser : null;
  const isMaster = adminSession === 'active' || 
    (user && user.email && user.email.toLowerCase() === ADMIN_CONFIG.email.toLowerCase());

  if (!isMaster) {
    App.showToast("Restricted access. Administrator sign-in required.", "error");
    sessionStorage.removeItem('pp_admin_auth');
    sessionStorage.removeItem('pp_admin_session_time');
    setTimeout(() => window.location.replace('../auth.html'), 700);
    return false;
  }

  // Check timeout if sessionTime exists
  if (sessionTime && (now - sessionTime > ADMIN_SESSION_TIMEOUT_MS)) {
    App.showToast("Admin session expired due to inactivity. Please sign in again.", "error");
    sessionStorage.removeItem('pp_admin_auth');
    sessionStorage.removeItem('pp_admin_session_time');
    setTimeout(() => window.location.replace('../auth.html'), 700);
    return false;
  }

  // Refresh active timestamp
  sessionStorage.setItem('pp_admin_session_time', String(now));
  return true;
}

document.addEventListener('DOMContentLoaded', async () => {
  if (!validateAdminSession()) return;

  // Periodic heartbeat session check every 60 seconds
  setInterval(validateAdminSession, 60000);

  loadAdminKPIs();
  loadLiveUsers();
  initLivePlansListener();
  initLiveInvestmentsListener();
});

function switchTab(tabId) {
  currentTab = tabId;
  document.querySelectorAll('.admin-tab-btn').forEach(btn => btn.classList.remove('active'));
  const targetBtn = document.getElementById(`tab-${tabId}-btn`);
  if (targetBtn) targetBtn.classList.add('active');

  document.getElementById('section-users').style.display = tabId === 'users' ? 'block' : 'none';
  document.getElementById('section-plans').style.display = tabId === 'plans' ? 'block' : 'none';
  document.getElementById('section-investments').style.display = tabId === 'investments' ? 'block' : 'none';
}

// ── 1. Real-Time Admin KPI Overview ──
async function loadAdminKPIs() {
  if (!window.db) return;

  try {
    // Total Users
    const usersSnap = await window.db.collection('users').get();
    const statUsers = document.getElementById('stat-total-users');
    if (statUsers) statUsers.textContent = usersSnap.size;

    // Total Capital Locked
    const invSnap = await window.db.collection('investments').where('status', '==', 'active').get();
    let totalLocked = 0;
    invSnap.forEach(doc => {
      const data = doc.data();
      const val = data.amount_invested !== undefined ? data.amount_invested : data.amount;
      totalLocked += (Number(val) || 0);
    });
    const statCap = document.getElementById('stat-total-capital');
    if (statCap) statCap.textContent = App.formatUSD(totalLocked);

    // Active Plans
    const plansSnap = await window.db.collection('plans').where('status', '==', 'active').get();
    const statPlans = document.getElementById('stat-total-plans');
    if (statPlans) statPlans.textContent = plansSnap.size;
  } catch (err) {
    console.warn("KPI fetch notice:", err.message);
  }
}

// ── 2. Live User Management (View, Balance Adjustment, Permanent Delete) ──
async function loadLiveUsers() {
  const tbody = document.getElementById('users-tbody');
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">Querying live user records from Cloud Firestore…</td></tr>`;

  if (!window.db) return;

  try {
    const userSnapshot = await window.db.collection('users').get();
    if (userSnapshot.empty) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">No user profiles found in database.</td></tr>`;
      return;
    }

    cachedUsers = [];
    userSnapshot.forEach(doc => {
      cachedUsers.push({ id: doc.id, ...doc.data() });
    });

    // Fetch matching wallets
    const walletSnapshot = await window.db.collection('wallets').get();
    cachedWallets = {};
    walletSnapshot.forEach(doc => {
      cachedWallets[doc.id] = doc.data();
    });

    renderUsersTbody();

    const statUsers = document.getElementById('stat-total-users');
    if (statUsers) statUsers.textContent = cachedUsers.length;
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--danger);">Error loading users: ${err.message}</td></tr>`;
  }
}

function filterUsers(query) {
  userSearchQuery = (query || '').toLowerCase().trim();
  renderUsersTbody();
}

function renderUsersTbody() {
  const tbody = document.getElementById('users-tbody');
  if (!tbody) return;

  const filtered = userSearchQuery ? cachedUsers.filter(u => {
    const name = (u.name || u.displayName || '').toLowerCase();
    const email = (u.email || '').toLowerCase();
    const uid = (u.uid || u.id || '').toLowerCase();
    return name.includes(userSearchQuery) || email.includes(userSearchQuery) || uid.includes(userSearchQuery);
  }) : cachedUsers;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">No matching investor profiles found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(u => {
    const w = cachedWallets[u.uid || u.id] || { wallet_balance: 0, invested_balance: 0 };
    const isMasterAdmin = (u.email || '').toLowerCase() === ADMIN_CONFIG.email.toLowerCase();
    const displayName = u.name || u.displayName || 'Investor';

    return `
      <tr>
        <td>
          <div style="font-weight:700;">${displayName}</div>
          <span style="font-size:0.7rem; color:var(--text-muted); font-family:monospace;">${u.uid || u.id}</span>
        </td>
        <td>${u.email}</td>
        <td style="color:#fff; font-weight:700;">${App.formatUSD(w.wallet_balance || 0)}</td>
        <td style="color:var(--accent-light-blue); font-weight:700;">${App.formatUSD(w.invested_balance || 0)}</td>
        <td>
          <span class="badge ${u.role === 'admin' ? 'badge-warning' : 'badge-cyan'}">${u.role || 'user'}</span>
        </td>
        <td style="color:var(--text-secondary);">${App.formatDate(u.created_at)}</td>
        <td>
          <div style="display:flex; gap:6px;">
            <button class="btn-secondary" style="padding:5px 8px; font-size:0.72rem;" onclick="openBalanceEditModal('${u.uid || u.id}', '${displayName.replace(/'/g, "\\'")}')">Edit Wallet</button>
            ${!isMasterAdmin ? `<button class="btn-danger" style="padding:5px 8px; font-size:0.72rem;" onclick="confirmDeleteUser('${u.uid || u.id}')">Delete</button>` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openAddUserModal() {
  App.openModal('Register User Account', `
    <form onsubmit="handleAdminCreateUser(event)" style="display:flex; flex-direction:column; gap:12px;">
      <div class="form-group" style="margin-bottom:0;">
        <label class="form-label">Full Name</label>
        <input type="text" id="nu-name" class="form-input" placeholder="Investor Name" required />
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label class="form-label">Email Address</label>
        <input type="email" id="nu-email" class="form-input" placeholder="investor@domain.com" required />
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label class="form-label">Starting Liquid Balance (USD)</label>
        <input type="number" id="nu-balance" class="form-input" value="1000" min="0" step="50" required />
      </div>
      <button type="submit" class="btn-primary btn-block" style="margin-top:6px;">Provision Account</button>
    </form>
  `);
}

async function handleAdminCreateUser(e) {
  e.preventDefault();
  const name = document.getElementById('nu-name').value.trim();
  const email = document.getElementById('nu-email').value.trim();
  const balance = Number(document.getElementById('nu-balance').value) || 0;

  try {
    const docRef = window.db.collection('users').doc();
    const uid = docRef.id;

    await docRef.set({
      uid: uid,
      name: name,
      displayName: name,
      email: email,
      role: 'user',
      profile_picture_url: null,
      created_at: firebase.firestore.FieldValue.serverTimestamp()
    });

    await window.db.collection('wallets').doc(uid).set({
      uid: uid,
      user_id: uid,
      user_email: email,
      wallet_balance: balance,
      invested_balance: 0.00,
      profit_balance: 0.00,
      updated_at: firebase.firestore.FieldValue.serverTimestamp()
    });

    App.showToast("User successfully created.", "success");
    App.closeModal();
    loadLiveUsers();
    loadAdminKPIs();
  } catch (err) {
    App.showToast("Failed to create user: " + err.message, "error");
  }
}

async function openBalanceEditModal(uid, name) {
  try {
    const walletDoc = await window.db.collection('wallets').doc(uid).get();
    const w = walletDoc.exists ? walletDoc.data() : { wallet_balance: 0, invested_balance: 0, profit_balance: 0 };

    App.openModal(`Adjust Wallet — ${name}`, `
      <form onsubmit="handleBalanceUpdate(event, '${uid}')" style="display:flex; flex-direction:column; gap:12px;">
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Liquid Balance (USD)</label>
          <input type="number" id="ew-liquid" class="form-input" value="${w.wallet_balance || 0}" step="50" required />
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Active Invested Capital (USD)</label>
          <input type="number" id="ew-invested" class="form-input" value="${w.invested_balance || 0}" step="50" required />
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Accrued Profit (USD)</label>
          <input type="number" id="ew-profit" class="form-input" value="${w.profit_balance || 0}" step="10" required />
        </div>
        <button type="submit" class="btn-primary btn-block" style="margin-top:6px;">Update Firestore Wallet</button>
      </form>
    `);
  } catch (err) {
    App.showToast("Could not fetch wallet: " + err.message, "error");
  }
}

async function handleBalanceUpdate(e, uid) {
  e.preventDefault();
  const liquid = Number(document.getElementById('ew-liquid').value);
  const invested = Number(document.getElementById('ew-invested').value);
  const profit = Number(document.getElementById('ew-profit').value);

  try {
    await window.db.collection('wallets').doc(uid).set({
      uid: uid,
      wallet_balance: liquid,
      invested_balance: invested,
      profit_balance: profit,
      updated_at: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    App.showToast("Wallet balances updated.", "success");
    App.closeModal();
    loadLiveUsers();
    loadAdminKPIs();
  } catch (err) {
    App.showToast("Failed to update wallet: " + err.message, "error");
  }
}

function confirmDeleteUser(uid) {
  App.confirmDialog({
    title: 'Delete User Confirmation',
    message: `Confirm permanent deletion of account [${uid}] from Cloud Firestore? This will remove all associated user and wallet records.`,
    confirmText: 'Delete User',
    isDanger: true,
    onConfirm: async () => {
      try {
        await window.db.collection('users').doc(uid).delete();
        await window.db.collection('wallets').doc(uid).delete();

        App.showToast("User document removed from system.", "success");
        loadLiveUsers();
        loadAdminKPIs();
      } catch (err) {
        App.showToast("Delete operation failed: " + err.message, "error");
      }
    }
  });
}

// ── 3. Plan Management (Real-Time Cloud Firestore CRUD) ──
function initLivePlansListener() {
  if (!window.db) return;

  window.db.collection('plans').onSnapshot((snapshot) => {
    cachedPlans = [];
    snapshot.forEach(doc => {
      cachedPlans.push({ id: doc.id, ...doc.data() });
    });

    renderPlansTable();
    loadAdminKPIs();
  }, (err) => {
    console.warn("Admin plans listener error:", err.message);
  });
}

function renderPlansTable() {
  const tbody = document.getElementById('plans-tbody');
  if (!tbody) return;

  if (cachedPlans.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:24px; color:var(--text-muted);">No investment plans found. Click Create New Tier to publish one.</td></tr>`;
    return;
  }

  tbody.innerHTML = cachedPlans.map(p => {
    const title = p.title || p.name || 'Tier';
    const roi = p.roi_percentage !== undefined ? p.roi_percentage : p.daily_roi;

    return `
      <tr>
        <td>
          <div style="font-weight:700;">${title}</div>
          <span style="font-size:0.7rem; color:var(--text-muted); font-family:monospace;">${p.id}</span>
        </td>
        <td><span class="badge badge-cyan">${p.category || 'Trading'}</span></td>
        <td style="color:var(--success); font-weight:800;">+${roi}% / day</td>
        <td>${p.duration_days} Days</td>
        <td>${App.formatUSD(p.min_amount)}</td>
        <td>${p.max_amount ? App.formatUSD(p.max_amount) : 'Unlimited'}</td>
        <td><span class="badge ${p.status === 'active' ? 'badge-success' : 'badge-danger'}">${p.status || 'active'}</span></td>
        <td>
          <div style="display:flex; gap:6px;">
            <button class="btn-secondary" style="padding:5px 8px; font-size:0.72rem;" onclick="openEditPlanModal('${p.id}')">Edit</button>
            <button class="btn-danger" style="padding:5px 8px; font-size:0.72rem;" onclick="deletePlan('${p.id}')">Delete</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openCreatePlanModal() {
  App.openModal('Create Investment Plan', `
    <form onsubmit="handleCreatePlanSubmit(event)" style="display:flex; flex-direction:column; gap:12px;">
      <div class="form-group" style="margin-bottom:0;">
        <label class="form-label">Plan Title</label>
        <input type="text" id="np-name" class="form-input" placeholder="e.g. Quantitative High Yield" required />
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Asset Category</label>
          <select id="np-category" class="form-input">
            <option value="Cryptocurrency">Cryptocurrency</option>
            <option value="Forex">Forex</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Fixed Yield">Fixed Yield</option>
          </select>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Daily Yield (%)</label>
          <input type="number" id="np-roi" class="form-input" step="0.1" placeholder="2.5" required />
        </div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Contract Term (Days)</label>
          <input type="number" id="np-days" class="form-input" placeholder="30" required />
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Min. Deposit (USD)</label>
          <input type="number" id="np-min" class="form-input" placeholder="1000" required />
        </div>
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label class="form-label">Max. Deposit (USD)</label>
        <input type="number" id="np-max" class="form-input" placeholder="50000" required />
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label class="form-label">Strategy Overview</label>
        <textarea id="np-desc" class="form-input" rows="2" placeholder="Describe asset thesis..." required></textarea>
      </div>
      <button type="submit" class="btn-primary btn-block" style="margin-top:6px;">Publish Live to Cloud Firestore</button>
    </form>
  `);
}

async function handleCreatePlanSubmit(e) {
  e.preventDefault();
  const planName = document.getElementById('np-name').value.trim();
  const roi = Number(document.getElementById('np-roi').value);

  const newPlan = {
    title: planName,
    name: planName,
    category: document.getElementById('np-category').value,
    roi_percentage: roi,
    daily_roi: roi,
    duration_days: Number(document.getElementById('np-days').value),
    min_amount: Number(document.getElementById('np-min').value),
    max_amount: Number(document.getElementById('np-max').value),
    description: document.getElementById('np-desc').value.trim(),
    featured: false,
    status: 'active',
    created_at: firebase.firestore.FieldValue.serverTimestamp()
  };

  try {
    await window.db.collection('plans').add(newPlan);
    App.showToast(`Plan "${planName}" published live to platform.`, "success");
    App.closeModal();
  } catch (err) {
    App.showToast("Failed to create plan: " + err.message, "error");
  }
}

function openEditPlanModal(planId) {
  const p = cachedPlans.find(item => item.id === planId);
  if (!p) return;

  const title = p.title || p.name || '';
  const roi = p.roi_percentage !== undefined ? p.roi_percentage : p.daily_roi;

  App.openModal(`Edit Tier — ${title}`, `
    <form onsubmit="handleEditPlanSubmit(event, '${planId}')" style="display:flex; flex-direction:column; gap:12px;">
      <div class="form-group" style="margin-bottom:0;">
        <label class="form-label">Plan Title</label>
        <input type="text" id="ep-name" class="form-input" value="${title}" required />
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Daily Yield (%)</label>
          <input type="number" id="ep-roi" class="form-input" step="0.1" value="${roi}" required />
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Contract Term (Days)</label>
          <input type="number" id="ep-days" class="form-input" value="${p.duration_days}" required />
        </div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Min. Deposit (USD)</label>
          <input type="number" id="ep-min" class="form-input" value="${p.min_amount}" required />
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Max. Deposit (USD)</label>
          <input type="number" id="ep-max" class="form-input" value="${p.max_amount || 100000}" required />
        </div>
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label class="form-label">Strategy Overview</label>
        <textarea id="ep-desc" class="form-input" rows="2" required>${p.description || ''}</textarea>
      </div>
      <button type="submit" class="btn-primary btn-block" style="margin-top:6px;">Update Live Plan</button>
    </form>
  `);
}

async function handleEditPlanSubmit(e, planId) {
  e.preventDefault();
  const planName = document.getElementById('ep-name').value.trim();
  const roi = Number(document.getElementById('ep-roi').value);

  const updateData = {
    title: planName,
    name: planName,
    roi_percentage: roi,
    daily_roi: roi,
    duration_days: Number(document.getElementById('ep-days').value),
    min_amount: Number(document.getElementById('ep-min').value),
    max_amount: Number(document.getElementById('ep-max').value),
    description: document.getElementById('ep-desc').value.trim(),
    updated_at: firebase.firestore.FieldValue.serverTimestamp()
  };

  try {
    await window.db.collection('plans').doc(planId).update(updateData);
    App.showToast("Plan updated successfully.", "success");
    App.closeModal();
  } catch (err) {
    App.showToast("Failed to update plan: " + err.message, "error");
  }
}

function deletePlan(planId) {
  App.confirmDialog({
    title: 'Delete Market Plan',
    message: `Are you sure you want to delete investment plan [${planId}]? Existing investor contracts will remain recorded in history.`,
    confirmText: 'Delete Plan',
    isDanger: true,
    onConfirm: async () => {
      try {
        await window.db.collection('plans').doc(planId).delete();
        App.showToast("Plan removed from database.", "success");
      } catch (err) {
        App.showToast("Delete failed: " + err.message, "error");
      }
    }
  });
}

// ── 4. Live Investment Oversight ──
function initLiveInvestmentsListener() {
  if (!window.db) return;

  window.db.collection('investments').onSnapshot((snapshot) => {
    cachedInvestments = [];
    snapshot.forEach(doc => {
      cachedInvestments.push({ id: doc.id, ...doc.data() });
    });

    renderInvestmentsTable();
    loadAdminKPIs();
  }, (err) => {
    console.warn("Investments oversight error:", err.message);
  });
}

function renderInvestmentsTable() {
  const tbody = document.getElementById('investments-tbody');
  if (!tbody) return;

  if (cachedInvestments.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">No investor contracts currently registered.</td></tr>`;
    return;
  }

  tbody.innerHTML = cachedInvestments.map(inv => {
    const amountVal = inv.amount_invested !== undefined ? inv.amount_invested : inv.amount;
    const roiVal = inv.daily_roi !== undefined ? inv.daily_roi : inv.roi_percentage;
    const planTitle = inv.plan_name || 'Active Contract';
    const emailDisplay = inv.user_email || inv.uid || inv.user_id || 'Investor';

    return `
      <tr>
        <td>
          <div style="font-weight:700;">${emailDisplay}</div>
          <span style="font-size:0.7rem; color:var(--text-muted); font-family:monospace;">${inv.id}</span>
        </td>
        <td><span style="font-weight:700;">${planTitle}</span></td>
        <td style="color:var(--accent-light-blue); font-weight:800;">${App.formatUSD(amountVal)}</td>
        <td style="color:var(--success); font-weight:700;">+${roiVal}% / day</td>
        <td>${inv.duration_days || 30} Days</td>
        <td style="color:var(--text-secondary);">${App.formatDate(inv.start_date)}</td>
        <td><span class="badge ${inv.status === 'active' ? 'badge-success' : 'badge-danger'}">${inv.status || 'active'}</span></td>
      </tr>
    `;
  }).join('');
}

// ── 5. Platform Database Backup & Export Engine (Item 20) ──
async function exportDatabaseJSON() {
  if (!window.db) {
    App.showToast("Database not initialized.", "error");
    return;
  }

  App.showToast("Initiating full Firestore database export…", "info");

  try {
    const collectionsToBackup = ['users', 'wallets', 'investments', 'plans', 'transactions'];
    const backupData = {
      export_version: '2.0',
      exported_at: new Date().toISOString(),
      platform: 'Prime Pip (PrimePepe Sticks)',
      currency: 'USD ($)',
      collections: {}
    };

    for (const col of collectionsToBackup) {
      const snap = await window.db.collection(col).get();
      const records = [];
      snap.forEach(doc => {
        records.push({ id: doc.id, ...doc.data() });
      });
      backupData.collections[col] = records;
    }

    const jsonStr = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const timestampStr = new Date().toISOString().replace(/[:.]/g, '-');
    link.href = url;
    link.download = `primepip_db_backup_${timestampStr}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    App.showToast("Platform database successfully exported and downloaded.", "success");
  } catch (err) {
    App.showToast("Database export error: " + err.message, "error");
  }
}

// ── 6. Platform-Wide Daily Dividend Distribution Engine (Item 11 / 20) ──
function triggerPlatformYieldDistribution() {
  App.confirmDialog({
    title: 'Execute Daily Dividend Distribution',
    message: 'Calculate and distribute daily percentage returns across all active investment contracts? Profits will be credited directly to investor wallets.',
    confirmText: 'Distribute Yields',
    isDanger: false,
    onConfirm: async () => {
      if (!window.db) return;

      App.showToast("Calculating platform yields…", "info");

      try {
        const invSnap = await window.db.collection('investments').where('status', '==', 'active').get();
        if (invSnap.empty) {
          App.showToast("No active investment contracts found to distribute.", "info");
          return;
        }

        const todayDateStr = new Date().toISOString().slice(0, 10);
        let processedCount = 0;
        let totalDistributedUSD = 0;

        for (const doc of invSnap.docs) {
          const inv = doc.data();
          const targetUid = inv.uid || inv.user_id;
          if (!targetUid) continue;

          // Check if today was already accrued
          const lastAccrued = inv.last_accrued_date;
          if (lastAccrued === todayDateStr) continue;

          const amount = Number(inv.amount_invested !== undefined ? inv.amount_invested : inv.amount) || 0;
          const roi = Number(inv.daily_roi !== undefined ? inv.daily_roi : inv.roi_percentage) || 0;
          if (amount <= 0 || roi <= 0) continue;

          const dailyYield = Number((amount * (roi / 100)).toFixed(2));
          if (dailyYield <= 0) continue;

          // 1. Credit wallet profit_balance
          const walletRef = window.db.collection('wallets').doc(targetUid);
          await walletRef.set({
            profit_balance: firebase.firestore.FieldValue.increment(dailyYield),
            updated_at: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });

          // 2. Mark investment with today's accrual date
          await window.db.collection('investments').doc(doc.id).update({
            last_accrued_date: todayDateStr,
            total_yield_accrued: firebase.firestore.FieldValue.increment(dailyYield),
            last_updated: firebase.firestore.FieldValue.serverTimestamp()
          });

          // 3. Record dividend transaction
          await window.db.collection('transactions').add({
            uid: targetUid,
            type: 'dividend',
            amount: dailyYield,
            plan_name: inv.plan_name || 'Trading Contract',
            investment_id: doc.id,
            status: 'completed',
            reference: 'DIV-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
            created_at: firebase.firestore.FieldValue.serverTimestamp()
          });

          processedCount++;
          totalDistributedUSD += dailyYield;
        }

        App.showToast(`Distribution complete: ${processedCount} contracts accrued (${App.formatUSD(totalDistributedUSD)} distributed).`, "success");
        loadAdminKPIs();
        loadLiveUsers();
      } catch (err) {
        App.showToast("Distribution failed: " + err.message, "error");
      }
    }
  });
}

function adminLogout() {
  App.confirmDialog({
    title: 'Exit Management Console',
    message: 'Terminate administrative control session and return to authentication gateway?',
    confirmText: 'Sign Out',
    isDanger: true,
    onConfirm: () => {
      sessionStorage.removeItem('pp_admin_auth');
      sessionStorage.removeItem('pp_admin_session_time');
      if (window.auth) window.auth.signOut().catch(() => { });
      window.location.replace('../auth.html');
    }
  });
}

window.switchTab = switchTab;
window.filterUsers = filterUsers;
window.openAddUserModal = openAddUserModal;
window.openBalanceEditModal = openBalanceEditModal;
window.confirmDeleteUser = confirmDeleteUser;
window.openCreatePlanModal = openCreatePlanModal;
window.openEditPlanModal = openEditPlanModal;
window.deletePlan = deletePlan;
window.exportDatabaseJSON = exportDatabaseJSON;
window.triggerPlatformYieldDistribution = triggerPlatformYieldDistribution;
window.adminLogout = adminLogout;
