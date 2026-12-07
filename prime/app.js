// Prime Pip — Core Application Engine
// Brand: PrimePepe Sticks
// Zero Emojis | Zero Glow | Strict USD ($) Currency | Live Firebase Sync

const App = {
  // Format numbers strictly as USD ($) with tabular figures
  formatUSD(amount) {
    const val = Number(amount) || 0;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(val);
  },

  formatDate(timestamp) {
    if (!timestamp) return '—';
    try {
      let d;
      if (timestamp.toDate && typeof timestamp.toDate === 'function') {
        d = timestamp.toDate();
      } else if (timestamp.seconds) {
        d = new Date(timestamp.seconds * 1000);
      } else {
        d = new Date(timestamp);
      }
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (_) {
      return String(timestamp);
    }
  },

  // Flat Corporate Toast System (Zero Emojis, Zero Glow)
  showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const iconSvg = type === 'success'
      ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`
      : (type === 'error'
        ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#EF4444" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`
        : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`);

    toast.innerHTML = `<span style="display:flex; flex-shrink:0;">${iconSvg}</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-8px)';
      toast.style.transition = 'all 0.2s var(--ease-ios)';
      setTimeout(() => toast.remove(), 200);
    }, 3400);
  },

  // Modal Dialog Manager
  openModal(title, contentHtml) {
    let overlay = document.getElementById('modal-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'modal-overlay';
      overlay.className = 'modal-overlay';
      overlay.innerHTML = `
        <div class="modal-sheet" id="modal-sheet">
          <div class="modal-handle"></div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px;">
            <h3 id="modal-title" style="font-size:1.15rem; font-weight:700; color:#fff;"></h3>
            <button id="modal-close-btn" style="background:transparent; border:none; color:#94A3B8; cursor:pointer; padding:6px; display:flex;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          <div id="modal-body"></div>
        </div>
      `;
      document.body.appendChild(overlay);

      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) App.closeModal();
      });
      document.getElementById('modal-close-btn').addEventListener('click', App.closeModal);
    }

    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = contentHtml;
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  },

  closeModal() {
    const overlay = document.getElementById('modal-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      document.body.style.overflow = '';
    }
  },

  // Sleek Glassmorphic Confirmation Modal (Replaces native browser confirm)
  confirmDialog({ title = 'Confirm Action', message = 'Are you sure you want to proceed?', confirmText = 'Confirm', cancelText = 'Cancel', isDanger = false, onConfirm }) {
    const html = `
      <div style="display:flex; flex-direction:column; gap:16px;">
        <p style="font-size:0.9rem; color:var(--text-secondary); line-height:1.5;">${message}</p>
        <div style="display:flex; gap:10px; justify-content:flex-end; margin-top:8px;">
          <button type="button" id="confirm-dialog-cancel" class="btn-secondary" style="padding:10px 18px; font-size:0.85rem;">${cancelText}</button>
          <button type="button" id="confirm-dialog-ok" class="${isDanger ? 'btn-danger' : 'btn-primary'}" style="padding:10px 18px; font-size:0.85rem;">${confirmText}</button>
        </div>
      </div>
    `;
    App.openModal(title, html);
    document.getElementById('confirm-dialog-cancel').addEventListener('click', () => {
      App.closeModal();
    });
    document.getElementById('confirm-dialog-ok').addEventListener('click', () => {
      App.closeModal();
      if (typeof onConfirm === 'function') onConfirm();
    });
  },

  // Connectivity Banner (Online / Offline detection)
  initConnectivityBanner() {
    let banner = document.getElementById('connectivity-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'connectivity-banner';
      banner.className = 'connectivity-banner';
      document.body.prepend(banner);
    }

    const updateStatus = () => {
      if (!navigator.onLine) {
        banner.className = 'connectivity-banner offline';
        banner.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="1" y1="1" x2="23" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/><path d="M10.71 5.05A16 16 0 0 1 22.58 9"/><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg> No Internet Connection — Operating in Offline Cache Mode`;
      } else {
        if (banner.classList.contains('offline')) {
          banner.className = 'connectivity-banner online';
          banner.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> Internet Connection Restored`;
          setTimeout(() => {
            banner.className = 'connectivity-banner';
          }, 3000);
        } else {
          banner.className = 'connectivity-banner';
        }
      }
    };

    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);
    if (!navigator.onLine) updateStatus();
  },

  // Password Visibility Eye Toggles
  initPasswordToggles() {
    document.querySelectorAll('.password-toggle-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = btn.getAttribute('data-target');
        const input = document.getElementById(targetId);
        if (!input) return;
        const isPass = input.type === 'password';
        input.type = isPass ? 'text' : 'password';
        btn.innerHTML = isPass
          ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
          : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
      });
    });
  },

  // Auth Guard
  requireAuth(requiredRole = 'user') {
    return new Promise((resolve) => {
      if (!window.auth) {
        console.warn("Firebase Auth uninitialized.");
        resolve(null);
        return;
      }

      const unsubscribe = window.auth.onAuthStateChanged(async (firebaseUser) => {
        unsubscribe();
        if (!firebaseUser) {
          const adminSession = sessionStorage.getItem('pp_admin_auth');
          if (requiredRole === 'admin' && adminSession === 'active') {
            resolve({ email: ADMIN_CONFIG.email, role: 'admin' });
            return;
          }
          window.location.replace(requiredRole === 'admin' ? '/auth.html' : 'auth.html');
          resolve(null);
          return;
        }

        let userDoc = {
          uid: firebaseUser.uid,
          name: firebaseUser.displayName || firebaseUser.email.split('@')[0],
          email: firebaseUser.email,
          profile_picture_url: firebaseUser.photoURL || null,
          role: firebaseUser.email.toLowerCase() === ADMIN_CONFIG.email.toLowerCase() ? 'admin' : 'user'
        };

        if (window.db) {
          try {
            const docSnap = await window.db.collection('users').doc(firebaseUser.uid).get();
            if (docSnap.exists) {
              const data = docSnap.data();
              userDoc = { ...userDoc, ...data, name: data.name || data.displayName || userDoc.name };
            } else {
              await window.db.collection('users').doc(firebaseUser.uid).set({
                uid: firebaseUser.uid,
                name: userDoc.name,
                displayName: userDoc.name,
                email: userDoc.email,
                role: userDoc.role,
                profile_picture_url: userDoc.profile_picture_url,
                created_at: firebase.firestore.FieldValue.serverTimestamp()
              });
            }
          } catch (e) {
            console.warn("User profile fetch note:", e.message);
          }
        }

        if (requiredRole === 'admin' && userDoc.role !== 'admin' && userDoc.email.toLowerCase() !== ADMIN_CONFIG.email.toLowerCase()) {
          App.showToast("Restricted to system administrators.", "error");
          setTimeout(() => window.location.replace('/auth.html'), 700);
          resolve(null);
          return;
        }

        resolve(userDoc);
      });
    });
  },

  // Render Header with High-Contrast Prominent Logo
  renderHeader(title = 'PrimePip') {
    const headerEl = document.getElementById('main-header');
    if (!headerEl) return;

    headerEl.innerHTML = `
      <a href="index.html" class="brand-wrapper">
        <img src="image/primepip.jpeg" alt="PrimePip Logo" class="brand-logo-img" onerror="this.src='https://placehold.co/80x80/0066FF/ffffff?text=PP'" />
        <span class="brand-title">${title}</span>
      </a>
      <div class="header-actions" id="header-user-actions">
        <a href="profile.html" class="avatar-badge" id="header-avatar" title="Account Profile">
          <span id="header-avatar-initials">PP</span>
        </a>
      </div>
    `;

    if (window.auth && window.auth.currentUser) {
      const u = window.auth.currentUser;
      const initials = (u.displayName || u.email || 'PP')
        .split(' ')
        .map(n => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase();
      const initialsEl = document.getElementById('header-avatar-initials');
      if (initialsEl) initialsEl.textContent = initials;
      
      if (u.photoURL) {
        const avatarLink = document.getElementById('header-avatar');
        avatarLink.innerHTML = `<img src="${u.photoURL}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;" onerror="this.style.display='none';" />`;
      }
    }
  },

  // Render Sticky Bottom Navigation (Zero Emojis, Safe Area Aware)
  renderBottomNav(activeTab = 'home') {
    const navEl = document.getElementById('bottom-nav');
    if (!navEl) return;

    navEl.innerHTML = `
      <a href="index.html" class="nav-tab ${activeTab === 'home' ? 'active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
          <polyline points="9 22 9 12 15 12 15 22"/>
        </svg>
        <span>Dashboard</span>
        <div class="nav-tab-dot"></div>
      </a>

      <a href="investments.html" class="nav-tab ${activeTab === 'invest' ? 'active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
          <polyline points="17 6 23 6 23 12"/>
        </svg>
        <span>Markets</span>
        <div class="nav-tab-dot"></div>
      </a>

      <a href="profile.html" class="nav-tab ${activeTab === 'profile' ? 'active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
          <circle cx="12" cy="7" r="4"/>
        </svg>
        <span>Profile</span>
        <div class="nav-tab-dot"></div>
      </a>

      <a href="settings.html" class="nav-tab ${activeTab === 'settings' ? 'active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
        <span>Security</span>
        <div class="nav-tab-dot"></div>
      </a>
    `;
  },

  // Numerical Count-Up Animation (Zero Jitter)
  animateCount(elementId, startVal, endVal, duration = 800) {
    const el = document.getElementById(elementId);
    if (!el) return;
    const start = Number(startVal) || 0;
    const end = Number(endVal) || 0;
    if (start === end) {
      el.textContent = App.formatUSD(end);
      return;
    }
    const startTime = performance.now();
    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = start + (end - start) * ease;
      el.textContent = App.formatUSD(current);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = App.formatUSD(end);
      }
    }
    requestAnimationFrame(step);
  },

  // Web Push & Browser Notifications
  async requestNotificationPermission() {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission !== 'denied') {
      const res = await Notification.requestPermission();
      return res === 'granted';
    }
    return false;
  },

  sendNotification(title, body) {
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body: body,
          icon: 'image/primepip.jpeg'
        });
      } catch (_) {
        App.showToast(`${title}: ${body}`, 'info');
      }
    } else {
      App.showToast(`${title}: ${body}`, 'info');
    }
  },

  // Automated Daily Yield Accrual Engine
  async accrueDailyYields(uid) {
    if (!window.db || !uid) return;
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      const invSnap = await window.db.collection('investments')
        .where('uid', '==', uid)
        .where('status', '==', 'active')
        .get();

      if (invSnap.empty) return;

      let totalAccrued = 0;
      const batch = window.db.batch();

      invSnap.forEach(doc => {
        const inv = doc.data();
        const lastAccrual = inv.last_accrual_date ? inv.last_accrual_date.toDate() : (inv.start_date ? inv.start_date.toDate() : oneDayAgo);
        
        // If 24 hours have elapsed since last accrual
        if (now.getTime() - lastAccrual.getTime() >= 24 * 60 * 60 * 1000) {
          const principal = Number(inv.amount_invested !== undefined ? inv.amount_invested : inv.amount) || 0;
          const roi = Number(inv.daily_roi !== undefined ? inv.daily_roi : inv.roi_percentage) || 0;
          const dividend = principal * (roi / 100);

          if (dividend > 0) {
            totalAccrued += dividend;
            const docRef = window.db.collection('investments').doc(doc.id);
            batch.update(docRef, {
              last_accrual_date: firebase.firestore.FieldValue.serverTimestamp(),
              accrued_profit: firebase.firestore.FieldValue.increment(dividend)
            });

            // Log dividend transaction
            const txRef = window.db.collection('transactions').doc();
            batch.set(txRef, {
              uid: uid,
              type: 'dividend',
              plan_name: inv.plan_name || 'Active Contract',
              amount: dividend,
              reference: 'DIV-' + Date.now(),
              status: 'completed',
              created_at: firebase.firestore.FieldValue.serverTimestamp()
            });
          }
        }
      });

      if (totalAccrued > 0) {
        const walletRef = window.db.collection('wallets').doc(uid);
        batch.update(walletRef, {
          profit_balance: firebase.firestore.FieldValue.increment(totalAccrued),
          updated_at: firebase.firestore.FieldValue.serverTimestamp()
        });

        await batch.commit();
        App.sendNotification("Dividend Accrued", `Credited ${App.formatUSD(totalAccrued)} to your profit balance.`);
      }
    } catch (err) {
      console.info("Yield engine check:", err.message);
    }
  },

  // Login Auditing & Device Security Telemetry
  async recordLoginAudit(uid, email) {
    if (!window.db || !uid) return;
    try {
      await window.db.collection('users').doc(uid).collection('login_history').add({
        email: email,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        user_agent: navigator.userAgent || 'Unknown',
        userAgent: navigator.userAgent || 'Unknown',
        platform: navigator.platform || 'Unknown',
        screen_resolution: `${window.screen.width}x${window.screen.height}`,
        screenResolution: `${window.screen.width}x${window.screen.height}`,
        language: navigator.language || 'en',
        status: 'authorized'
      });
    } catch (e) {
      console.info("Audit log notice:", e.message);
    }
  },

  // Secure Sign-Out Routine with custom confirmation modal
  logout() {
    App.confirmDialog({
      title: 'Sign Out Confirmation',
      message: 'Are you sure you want to terminate your active session on Prime Pip?',
      confirmText: 'Sign Out',
      isDanger: true,
      onConfirm: async () => {
        sessionStorage.removeItem('pp_admin_auth');
        if (window.auth) {
          await window.auth.signOut().catch(() => {});
        }
        window.location.replace('auth.html');
      }
    });
  }
};

window.App = App;

// Automatic Initialization
document.addEventListener('DOMContentLoaded', () => {
  App.initConnectivityBanner();
  App.initPasswordToggles();
});

// Progressive Web App (PWA) Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.info("PWA Service Worker note:", err.message);
    });
  });
}
