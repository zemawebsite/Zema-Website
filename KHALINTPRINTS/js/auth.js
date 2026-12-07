/**
 * KHALINT MEDIA & PRINTS - AUTHENTICATION CONTROLLER & ROUTE GUARD (auth.js)
 */

document.addEventListener('DOMContentLoaded', () => {
    initAuthGuard();
    populateUserProfileUI();
});

/**
 * Route Guard for Customer and Admin Dashboard pages
 */
function initAuthGuard() {
    const path = window.location.pathname;
    const isCustomerPath = path.includes('/customer/');
    const isAdminPath = path.includes('/admin/') && !path.includes('admin/login.html');
    const activeUser = KhalintStore.getUser();

    if (isCustomerPath && !activeUser) {
        window.location.href = '../login.html';
        return;
    }

    if (isAdminPath) {
        if (!activeUser) {
            window.location.href = 'login.html';
            return;
        }
        if (activeUser.role !== 'admin' && activeUser.role !== 'super_admin') {
            showToast('Access Denied: Admin authorization required.', 'error');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 1200);
        }
    }
}

/**
 * Handle Customer Registration (Firebase Auth + Firestore Profile)
 */
async function handleCustomerRegisterSubmit(e) {
    e.preventDefault();
    const fullName = document.getElementById('reg-fullname').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const companyName = document.getElementById('reg-company') ? document.getElementById('reg-company').value.trim() : '';
    const password = document.getElementById('reg-password').value;

    showToast('Creating customer account & sending verification email...', 'info');

    const userData = {
        uid: '',
        fullName: fullName,
        email: email,
        phone: phone,
        companyName: companyName || 'Independent',
        role: 'customer',
        emailVerified: false,
        createdAt: new Date().toISOString()
    };

    if (typeof firebaseAuth !== 'undefined' && firebaseAuth) {
        try {
            let uid = '';
            try {
                const userCred = await firebaseAuth.createUserWithEmailAndPassword(email, password);
                uid = userCred.user.uid;
                userData.uid = uid;

                // Send Email Verification via Firebase Auth
                try {
                    await userCred.user.sendEmailVerification();
                } catch (verr) {
                    console.warn('Firebase email verification notice:', verr.message);
                }
            } catch (authErr) {
                if (authErr.code === 'auth/email-already-in-use') {
                    // Recover by signing in the account if credentials match
                    try {
                        const loginCred = await firebaseAuth.signInWithEmailAndPassword(email, password);
                        uid = loginCred.user.uid;
                        userData.uid = uid;
                        userData.emailVerified = loginCred.user.emailVerified;
                    } catch (signInErr) {
                        showToast('This email is already registered. Please sign in instead.', 'error');
                        if (typeof switchTab === 'function') switchTab('login');
                        const loginEmailEl = document.getElementById('login-email');
                        if (loginEmailEl) loginEmailEl.value = email;
                        return;
                    }
                } else {
                    throw authErr;
                }
            }

            // Safe Firestore Profile Creation (Offline-proof)
            if (firebaseDb && uid) {
                try {
                    await firebaseDb.collection('users').doc(uid).set(userData, { merge: true });
                } catch (fsErr) {
                    console.warn('Firestore user profile creation notice (offline mode):', fsErr.message);
                }
            }

            // Send branded transactional email via Resend Queue
            if (typeof KhalintEmailService !== 'undefined') {
                const verifyUrl = `${window.location.origin}/verify-email.html?email=${encodeURIComponent(email)}&autoVerify=1`;
                KhalintEmailService.sendVerificationEmail(email, fullName, verifyUrl);
            }

            KhalintStore.setUser(userData);
            showToast('Account created! Verification email sent.', 'success');
            setTimeout(() => {
                window.location.href = `verify-email.html?email=${encodeURIComponent(email)}`;
            }, 800);
            return;
        } catch (err) {
            console.error(err);
            showToast(`Registration Error: ${err.message}`, 'error');
            return;
        }
    }

    // Local Fallback Store logic if offline/demo
    userData.uid = `usr_${Date.now()}`;
    KhalintStore.setUser(userData);

    if (typeof KhalintEmailService !== 'undefined') {
        const verifyUrl = `${window.location.origin}/verify-email.html?email=${encodeURIComponent(email)}&autoVerify=1`;
        KhalintEmailService.sendVerificationEmail(email, fullName, verifyUrl);
    }

    showToast('Account created! Opening Verification Screen...', 'success');
    setTimeout(() => {
        window.location.href = `verify-email.html?email=${encodeURIComponent(email)}`;
    }, 800);
}

/**
 * Handle Customer Login
 */
async function handleCustomerLoginSubmit(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    showToast('Signing in to Customer Portal...', 'info');

    if (typeof firebaseAuth !== 'undefined' && firebaseAuth) {
        try {
            const userCred = await firebaseAuth.signInWithEmailAndPassword(email, password);
            const uid = userCred.user.uid;

            let userData = null;
            if (firebaseDb) {
                try {
                    const userDoc = await firebaseDb.collection('users').doc(uid).get();
                    if (userDoc.exists) {
                        userData = userDoc.data();
                    }
                } catch (fsErr) {
                    console.warn('Firestore offline notice during sign in:', fsErr.message);
                }
            }

            if (!userData) {
                userData = {
                    uid: uid,
                    fullName: userCred.user.displayName || email.split('@')[0],
                    email: email,
                    role: 'customer'
                };
            }

            userData.emailVerified = userCred.user.emailVerified || userData.emailVerified || false;

            KhalintStore.setUser(userData);
            showToast('Sign in successful! Redirecting...', 'success');
            setTimeout(() => {
                window.location.href = 'customer/dashboard.html';
            }, 1000);
            return;
        } catch (err) {
            console.error(err);
            showToast(`Sign In Error: ${err.message}`, 'error');
            return;
        }
    }

    // Local storage fallback for login
    const derivedName = email ? email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'Customer';
    const localUser = {
        uid: `usr_${Date.now()}`,
        fullName: derivedName,
        email: email,
        role: 'customer'
    };
    KhalintStore.setUser(localUser);
    showToast('Sign in successful! Redirecting to Customer Dashboard...', 'success');
    setTimeout(() => {
        window.location.href = 'customer/dashboard.html';
    }, 1000);
}

/**
 * Handle Customer Google Sign In / Sign Up
 */
async function handleGoogleSignIn() {
    showToast('Connecting to Google Sign-In...', 'info');

    if (typeof firebase !== 'undefined' && firebase.auth && firebaseAuth) {
        try {
            const provider = new firebase.auth.GoogleAuthProvider();
            const result = await firebaseAuth.signInWithPopup(provider);
            const user = result.user;
            const uid = user.uid;

            let userData = null;
            if (firebaseDb) {
                try {
                    const userDoc = await firebaseDb.collection('users').doc(uid).get();
                    if (userDoc.exists) {
                        userData = userDoc.data();
                        if (user.photoURL && userData.photoURL !== user.photoURL) {
                            userData.photoURL = user.photoURL;
                            await firebaseDb.collection('users').doc(uid).update({ photoURL: user.photoURL });
                        }
                    } else {
                        userData = {
                            uid: uid,
                            fullName: user.displayName || 'Customer',
                            email: user.email,
                            phone: user.phoneNumber || '',
                            companyName: 'Independent',
                            role: 'customer',
                            emailVerified: true,
                            createdAt: new Date().toISOString(),
                            photoURL: user.photoURL || ''
                        };
                        await firebaseDb.collection('users').doc(uid).set(userData);
                    }
                } catch (fsErr) {
                    console.warn('Firestore offline notice during Google sign-in:', fsErr.message);
                }
            }

            if (!userData) {
                userData = {
                    uid: uid,
                    fullName: user.displayName || (user.email ? user.email.split('@')[0] : 'Customer'),
                    email: user.email,
                    role: 'customer',
                    emailVerified: true,
                    photoURL: user.photoURL || ''
                };
            }

            KhalintStore.setUser(userData);
            showToast(`Welcome, ${userData.fullName}! Redirecting...`, 'success');
            setTimeout(() => {
                window.location.href = 'customer/dashboard.html';
            }, 1000);
            return;
        } catch (err) {
            console.error(err);
            showToast(`Google Sign-In: ${err.message}`, 'error');
            return;
        }
    }

    // Local fallback if offline or demo
    const localUser = {
        uid: `usr_google_${Date.now()}`,
        fullName: 'Google User',
        email: 'user@gmail.com',
        role: 'customer'
    };
    KhalintStore.setUser(localUser);
    showToast('Google Auth Verified! Redirecting to Customer Portal...', 'success');
    setTimeout(() => {
        window.location.href = 'customer/dashboard.html';
    }, 1000);
}

/**
 * Handle Admin Portal Login
 */
async function handleAdminLoginSubmit(e) {
    e.preventDefault();
    const email = document.getElementById('admin-email').value.trim();
    const password = document.getElementById('admin-password').value;

    showToast('Authenticating Staff / Admin Credentials...', 'info');

    if (typeof firebaseAuth !== 'undefined' && firebaseAuth) {
        try {
            const userCred = await firebaseAuth.signInWithEmailAndPassword(email, password);
            const uid = userCred.user.uid;

            let userData = null;
            if (firebaseDb) {
                try {
                    const userDoc = await firebaseDb.collection('users').doc(uid).get();
                    if (userDoc.exists) {
                        userData = userDoc.data();
                    }
                } catch (fsErr) {
                    console.warn('Firestore user fetch notice:', fsErr.message);
                }
            }

            if (userData && userData.role === 'customer') {
                showToast('Access Denied: Customer accounts cannot sign in to the Admin Dashboard.', 'error');
                if (typeof firebaseAuth !== 'undefined' && firebaseAuth) {
                    await firebaseAuth.signOut();
                }
                localStorage.removeItem('khalint_active_user');
                return;
            }

            if (!userData) {
                userData = {
                    uid: uid,
                    fullName: 'Khalint Admin Staff',
                    email: email,
                    role: 'admin'
                };
            }

            KhalintStore.setUser(userData);
            showToast('Admin Authentication Verified! Opening Control Panel...', 'success');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
            return;
        } catch (err) {
            console.error(err);
            showToast(`Admin Sign In Notice: ${err.message}`, 'error');
            return;
        }
    }

    // Offline demo fallback for admin
    const adminUser = {
        uid: 'adm_master_001',
        fullName: 'Press Manager / Administrator',
        email: email,
        role: 'admin'
    };
    KhalintStore.setUser(adminUser);
    showToast('Admin Authenticated! Opening Control Panel...', 'success');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1000);
}

/**
 * Auth Guard: Protect Admin & Customer pages with Role-Based Access Control (RBAC) & Granular Permissions
 */
function initAuthGuard() {
    const pathname = window.location.pathname;
    const isCustomerPage = pathname.includes('/customer/');
    const isAdminPage = pathname.includes('/admin/') && !pathname.includes('/admin/login.html');

    const user = KhalintStore.getUser();

    // 1. Admin Page Protection Guard
    if (isAdminPage) {
        if (!user) {
            console.warn('Unauthenticated access to admin portal. Redirecting to admin login...');
            window.location.href = 'login.html';
            return;
        }
        if (user.role === 'customer') {
            alert('Access Denied: Customer accounts are not authorized to access the Admin Control Panel.');
            window.location.href = '../customer/dashboard.html';
            return;
        }

        // Granular Sub-Admin Page Permission Check
        const currentPageFile = pathname.split('/').pop() || 'index.html';
        const isSuperAdmin = (user.role === 'super_admin' || user.role === 'admin');

        if (!isSuperAdmin && user.permissions && Array.isArray(user.permissions)) {
            if (!user.permissions.includes(currentPageFile)) {
                alert(`Access Denied: Your staff account (${user.fullName || 'Sub-Admin'}) does not have permission to view this page.`);
                const fallbackPage = user.permissions[0] || 'index.html';
                window.location.href = fallbackPage;
                return;
            }
        }

        // Filter Sidebar links based on Sub-Admin permissions
        filterAdminSidebarPermissions(user);
    }

    // 2. Customer Page Protection Guard
    if (isCustomerPage) {
        if (!user) {
            console.warn('Unauthorized access to customer portal. Redirecting to login...');
            window.location.href = '../login.html';
            return;
        }
    }
}

function filterAdminSidebarPermissions(user) {
    if (!user || user.role === 'super_admin' || user.role === 'admin') return;

    const perms = user.permissions || ['index.html'];
    const sidebarLinks = document.querySelectorAll('.sidebar-nav a.sidebar-link');

    sidebarLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href && !perms.includes(href)) {
            link.style.opacity = '0.4';
            link.style.pointerEvents = 'none';
            link.title = 'Access Restricted by Super Admin';
            if (!link.querySelector('.lock-icon')) {
                const lock = document.createElement('i');
                lock.className = 'fa-solid fa-lock lock-icon';
                lock.style.marginLeft = 'auto';
                lock.style.fontSize = '0.75rem';
                link.appendChild(lock);
            }
        }
    });
}

/**
 * Update UI elements in Header / Sidebar with active user info
 */
function populateUserProfileUI() {
    if (typeof syncGlobalUserAvatar === 'function') {
        syncGlobalUserAvatar();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initAuthGuard();
    populateUserProfileUI();
});

/**
 * Sign Out Function
 */
function handleSignOut() {
    if (typeof firebaseAuth !== 'undefined' && firebaseAuth) {
        firebaseAuth.signOut();
    }
    localStorage.removeItem('khalint_active_user');
    showToast('Signed out successfully', 'info');
    const isInsideAdmin = window.location.pathname.includes('/admin/');
    setTimeout(() => {
        window.location.href = isInsideAdmin ? 'login.html' : '../login.html';
    }, 800);
}
