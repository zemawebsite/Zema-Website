/**
 * Immediate check for persistent sidebar state to prevent FOUC
 */
(function checkSidebarStateEarly() {
    if (localStorage.getItem('khalint_sidebar_collapsed') === 'true') {
        document.documentElement.classList.add('sidebar-collapsed');
    }
})();

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initNavbar();
    initMobileNav();
    initDashboardSidebarCollapse();
    initSidebarTooltipSystem();
    initScrollToTop();
    syncGlobalUserAvatar();
});

/**
 * Auto-Sync User Avatar & Google Profile Picture Across App
 */
function syncGlobalUserAvatar() {
    if (typeof KhalintStore === 'undefined') return;
    const user = KhalintStore.getUser();
    if (!user) return;

    const avatarEls = document.querySelectorAll('.user-avatar, #sidebar-user-avatar, #header-user-avatar, .profile-avatar-box');
    avatarEls.forEach(el => {
        if (user.photoURL && user.photoURL.trim() !== '') {
            el.innerHTML = `<img src="${user.photoURL}" alt="${user.fullName || 'User'}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`;
        } else {
            const initials = user.fullName
                ? user.fullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
                : 'CU';
            el.textContent = initials;
        }
    });

    const userNameEls = document.querySelectorAll('.user-name, #sidebar-user-name, #header-user-name');
    userNameEls.forEach(el => {
        if (user.fullName) el.textContent = user.fullName;
    });

    const userEmailEls = document.querySelectorAll('.user-email, #sidebar-user-email');
    userEmailEls.forEach(el => {
        if (user.email) el.textContent = user.email;
    });
}

/**
 * Initialize Light / Dark Mode System
 */
function initTheme() {
    const savedTheme = localStorage.getItem('khalint_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);

    const themeToggleBtns = document.querySelectorAll('.theme-toggle');
    themeToggleBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            
            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('khalint_theme', newTheme);
            updateThemeIcon(newTheme);
        });
    });
}

function updateThemeIcon(theme) {
    const themeToggleBtns = document.querySelectorAll('.theme-toggle');
    themeToggleBtns.forEach(btn => {
        if (theme === 'light') {
            btn.innerHTML = `<svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg>`;
        } else {
            btn.innerHTML = `<svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>`;
        }
    });
}

/**
 * Sticky Navbar Blur Effect on Scroll
 */
function initNavbar() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    window.addEventListener('scroll', () => {
        if (window.scrollY > 20) {
            navbar.style.background = 'var(--bg-glass)';
            navbar.style.boxShadow = '0 4px 20px rgba(0,0,0,0.3)';
        } else {
            navbar.style.boxShadow = 'none';
        }
    });
}

/**
 * Mobile Navigation Drawer Controller
 */
function initMobileNav() {
    const mobileBtn = document.querySelector('.mobile-menu-btn');
    let drawer = document.querySelector('.mobile-nav-drawer');

    // Auto-create drawer if missing on any public page
    if (mobileBtn && !drawer) {
        drawer = document.createElement('div');
        drawer.className = 'mobile-nav-drawer';
        drawer.innerHTML = `
            <a href="index.html" class="nav-link">Home</a>
            <a href="services.html" class="nav-link">Services & Catalogue</a>
            <a href="estimator.html" class="nav-link">Instant Price Estimator</a>
            <a href="portfolio.html" class="nav-link">Work Portfolio</a>
            <a href="about.html" class="nav-link">About Us</a>
            <a href="contact.html" class="nav-link">Contact Us</a>
            <div style="margin-top:auto; display:flex; flex-direction:column; gap:1rem;">
                <a href="login.html" class="btn btn-outline" style="border-color:var(--primary); color:var(--primary);"><i class="fa-solid fa-user"></i> Customer Sign In</a>
                <a href="estimator.html" class="btn btn-primary"><i class="fa-solid fa-calculator"></i> Calculate Instant Price</a>
            </div>
        `;
        document.body.appendChild(drawer);
    }

    if (mobileBtn && drawer) {
        // Overlay backdrop for public mobile nav
        let publicBackdrop = document.querySelector('.public-nav-backdrop');
        if (!publicBackdrop) {
            publicBackdrop = document.createElement('div');
            publicBackdrop.className = 'sidebar-backdrop public-nav-backdrop';
            document.body.appendChild(publicBackdrop);
        }

        const toggleMenu = () => {
            const isOpen = drawer.classList.toggle('open');
            publicBackdrop.classList.toggle('active', isOpen);
            mobileBtn.innerHTML = isOpen 
                ? `<i class="fa-solid fa-xmark"></i>`
                : `<i class="fa-solid fa-bars"></i>`;
        };

        mobileBtn.addEventListener('click', toggleMenu);
        publicBackdrop.addEventListener('click', () => {
            drawer.classList.remove('open');
            publicBackdrop.classList.remove('active');
            mobileBtn.innerHTML = `<i class="fa-solid fa-bars"></i>`;
        });
    }

    initDashboardMobileSidebar();
}

/**
 * Dashboard Sidebar Mobile Drawer Toggle
 */
function initDashboardMobileSidebar() {
    const sidebar = document.querySelector('.dashboard-sidebar');
    const topbar = document.querySelector('.dashboard-topbar');

    if (!sidebar || !topbar) return;

    // Create Mobile Hamburger Button in Topbar if not present
    let toggleBtn = topbar.querySelector('.dashboard-mobile-toggle');
    if (!toggleBtn) {
        toggleBtn = document.createElement('button');
        toggleBtn.className = 'dashboard-mobile-toggle';
        toggleBtn.setAttribute('aria-label', 'Toggle Sidebar');
        toggleBtn.innerHTML = `<i class="fa-solid fa-bars"></i>`;
        topbar.prepend(toggleBtn);
    }

    // Create Sidebar Backdrop Overlay
    let backdrop = document.querySelector('.sidebar-backdrop');
    if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.className = 'sidebar-backdrop';
        document.body.appendChild(backdrop);
    }

    toggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
        backdrop.classList.toggle('active');
    });

    backdrop.addEventListener('click', () => {
        sidebar.classList.remove('open');
        backdrop.classList.remove('active');
    });
}

/**
 * Collapsible Sidebar Controller (Gemini Style)
 */
function initDashboardSidebarCollapse() {
    const sidebar = document.querySelector('.dashboard-sidebar');
    const wrapper = document.querySelector('.dashboard-wrapper') || document.body;
    const header = document.querySelector('.sidebar-header');

    if (!sidebar || !header) return;

    // Ensure sidebar state is synchronized on wrapper and html element
    const isCollapsed = localStorage.getItem('khalint_sidebar_collapsed') === 'true';
    if (isCollapsed) {
        wrapper.classList.add('sidebar-collapsed');
        document.documentElement.classList.add('sidebar-collapsed');
    }

    // Create or retrieve Collapse Toggle Button inside sidebar header
    let collapseBtn = header.querySelector('.sidebar-collapse-btn');
    if (!collapseBtn) {
        collapseBtn = document.createElement('button');
        collapseBtn.className = 'sidebar-collapse-btn';
        collapseBtn.setAttribute('type', 'button');
        collapseBtn.setAttribute('aria-label', 'Toggle Sidebar Width');
        collapseBtn.setAttribute('title', isCollapsed ? 'Expand sidebar' : 'Collapse sidebar');
        collapseBtn.setAttribute('data-tooltip', isCollapsed ? 'Expand sidebar' : 'Collapse sidebar');
        collapseBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="9" y1="3" x2="9" y2="21"></line>
            </svg>
        `;
        header.appendChild(collapseBtn);
    }

    const toggleSidebar = () => {
        const currentlyCollapsed = wrapper.classList.contains('sidebar-collapsed') || document.documentElement.classList.contains('sidebar-collapsed');
        const nextState = !currentlyCollapsed;

        wrapper.classList.toggle('sidebar-collapsed', nextState);
        document.documentElement.classList.toggle('sidebar-collapsed', nextState);
        localStorage.setItem('khalint_sidebar_collapsed', nextState ? 'true' : 'false');

        const titleText = nextState ? 'Expand sidebar' : 'Collapse sidebar';
        collapseBtn.setAttribute('title', titleText);
        collapseBtn.setAttribute('data-tooltip', titleText);
    };

    collapseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleSidebar();
    });

    // Populate title & data-tooltip for all nav links & user profile widget
    const navLinks = sidebar.querySelectorAll('.sidebar-link');
    navLinks.forEach(link => {
        const linkText = link.textContent.trim();
        if (linkText) {
            if (!link.getAttribute('data-tooltip')) link.setAttribute('data-tooltip', linkText);
            if (!link.getAttribute('title')) link.setAttribute('title', linkText);
        }
    });

    const userProfile = sidebar.querySelector('.user-profile-widget');
    if (userProfile) {
        const userName = sidebar.querySelector('.user-name')?.textContent.trim() || 'User Account';
        if (!userProfile.getAttribute('data-tooltip')) userProfile.setAttribute('data-tooltip', userName);
        if (!userProfile.getAttribute('title')) userProfile.setAttribute('title', userName);
    }
}

/**
 * Global Fixed Hover Tooltip System for Collapsed Sidebar
 */
function initSidebarTooltipSystem() {
    let tooltipEl = document.getElementById('sidebar-floating-tooltip');
    if (!tooltipEl) {
        tooltipEl = document.createElement('div');
        tooltipEl.id = 'sidebar-floating-tooltip';
        tooltipEl.className = 'sidebar-floating-tooltip';
        document.body.appendChild(tooltipEl);
    }

    const showTooltip = (target) => {
        const isCollapsed = document.documentElement.classList.contains('sidebar-collapsed') || 
                            document.querySelector('.dashboard-wrapper')?.classList.contains('sidebar-collapsed');
        if (!isCollapsed) {
            tooltipEl.classList.remove('visible');
            return;
        }

        const text = target.getAttribute('data-tooltip') || target.getAttribute('title');
        if (!text) return;

        const rect = target.getBoundingClientRect();
        tooltipEl.textContent = text;
        tooltipEl.style.top = `${rect.top + (rect.height / 2)}px`;
        tooltipEl.style.left = `${rect.right + 12}px`;
        tooltipEl.classList.add('visible');
    };

    const hideTooltip = () => {
        tooltipEl.classList.remove('visible');
    };

    document.addEventListener('mouseover', (e) => {
        const target = e.target.closest('.sidebar-collapsed .sidebar-link, .sidebar-collapsed .user-profile-widget, .sidebar-collapsed .sidebar-collapse-btn');
        if (target) {
            showTooltip(target);
        }
    });

    document.addEventListener('mouseout', (e) => {
        const target = e.target.closest('.sidebar-collapsed .sidebar-link, .sidebar-collapsed .user-profile-widget, .sidebar-collapsed .sidebar-collapse-btn');
        if (target) {
            hideTooltip();
        }
    });

    window.addEventListener('scroll', hideTooltip, { passive: true });
}

/**
 * Toast Notification Utility
 */
function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.style.cssText = `
            position: fixed;
            bottom: 2rem;
            right: 2rem;
            z-index: 9999;
            display: flex;
            flex-direction: column;
            gap: 0.75rem;
        `;
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    const bgColor = type === 'success' ? '#10B981' : type === 'error' ? '#EF4444' : '#F59E0B';
    toast.style.cssText = `
        background: ${bgColor};
        color: #0B0F17;
        font-weight: 600;
        padding: 0.85rem 1.35rem;
        border-radius: 10px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.4);
        font-size: 0.9rem;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        animation: slideIn 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    `;
    toast.innerText = message;

    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

/**
 * Return to Top Controller
 */
function initScrollToTop() {
    let btn = document.querySelector('.scroll-to-top');
    if (!btn) {
        btn = document.createElement('button');
        btn.className = 'scroll-to-top';
        btn.setAttribute('aria-label', 'Return to top');
        btn.innerHTML = `<i class="fa-solid fa-arrow-up"></i>`;
        document.body.appendChild(btn);
    }

    window.addEventListener('scroll', () => {
        if (window.scrollY > 300) {
            btn.classList.add('show');
        } else {
            btn.classList.remove('show');
        }
    });

    btn.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

/**
 * Toggle Password Input Visibility (Eye Icon)
 */
function togglePasswordVisibility(inputId, btnEl) {
    const input = document.getElementById(inputId);
    if (!input) return;

    const icon = btnEl.querySelector('i');
    if (input.type === 'password') {
        input.type = 'text';
        if (icon) {
            icon.className = 'fa-solid fa-eye-slash';
        }
    } else {
        input.type = 'password';
        if (icon) {
            icon.className = 'fa-solid fa-eye';
        }
    }
}
