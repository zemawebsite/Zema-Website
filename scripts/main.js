document.addEventListener('DOMContentLoaded', () => {
    // Preloader
    const preloader = document.getElementById('preloader');
    if (preloader) {
        window.addEventListener('load', () => {
            setTimeout(() => {
                preloader.style.opacity = '0';
                preloader.style.visibility = 'hidden';
            }, 500);
        });
    }

    // Theme Toggle
    const themeToggle = document.getElementById('theme-toggle');
    const body = document.body;
    const icon = themeToggle.querySelector('i');

    // Check for saved theme preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        body.setAttribute('data-theme', 'dark');
        icon.classList.remove('fa-moon');
        icon.classList.add('fa-sun');
    }

    themeToggle.addEventListener('click', () => {
        if (body.getAttribute('data-theme') === 'dark') {
            body.removeAttribute('data-theme');
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
            localStorage.setItem('theme', 'light');
        } else {
            body.setAttribute('data-theme', 'dark');
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
            localStorage.setItem('theme', 'dark');
        }
    });

    // --- Authentication Check ---
    const isLoggedIn = localStorage.getItem('zema_logged_in') === 'true';
    const currentPath = window.location.pathname;
    const isProtectedPage = currentPath.includes('courses.html') || currentPath.includes('/courses/');



    if (isProtectedPage && !isLoggedIn) {
        alert("Please Login or Sign Up to access our courses.");
        // Adjust path based on where we are
        const loginPath = currentPath.includes('/courses/') ? '../login.html' : 'login.html';
        window.location.href = loginPath;
    }

    // Update Login/Logout Button
    const authButtons = document.querySelectorAll('.btn-login');
    authButtons.forEach(btn => {
        if (isLoggedIn) {
            btn.textContent = 'Logout';
            btn.href = '#';

            // Wrap button in a container
            if (!btn.parentNode.classList.contains('auth-btn-wrapper')) {
                const wrapper = document.createElement('div');
                wrapper.className = 'auth-btn-wrapper';
                wrapper.style.display = 'flex';
                wrapper.style.alignItems = 'center';
                wrapper.style.gap = '15px'; // Space between Logout and Profile

                // Create a container for the Logout Button and Email (Left Side)
                const logoutContainer = document.createElement('div');
                logoutContainer.style.display = 'flex';
                logoutContainer.style.flexDirection = 'column';
                logoutContainer.style.alignItems = 'center';

                // Insert wrapper before btn, then move btn into logoutContainer
                btn.parentNode.insertBefore(wrapper, btn);
                logoutContainer.appendChild(btn);
                wrapper.appendChild(logoutContainer);

                // --- Regular User View ---
                const userEmail = localStorage.getItem('zema_user_email');
                const userName = localStorage.getItem('zema_user_name') || (userEmail ? userEmail.split('@')[0] : 'Student');
                const userPhoto = localStorage.getItem('zema_user_photo');
                const photoSrc = userPhoto || (currentPath.includes('/courses/') ? '../Image/Director.png' : 'Image/Director.png');

                // 1. Name below Logout Button
                const nameDisplay = document.createElement('div');
                nameDisplay.textContent = userName;
                nameDisplay.style.fontSize = '0.7rem';
                nameDisplay.style.color = 'var(--accent-color)';
                nameDisplay.style.marginTop = '4px';
                nameDisplay.style.fontWeight = '500';
                logoutContainer.appendChild(nameDisplay);

                // 2. Profile Icon (Right Side)
                const profileContainer = document.createElement('div');
                profileContainer.style.display = 'flex';
                profileContainer.style.flexDirection = 'column';
                profileContainer.style.alignItems = 'center';
                profileContainer.style.cursor = 'default';

                profileContainer.innerHTML = `
                    <div style="position: relative;">
                        <img src="${photoSrc}" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover; border: 2px solid var(--accent-color); box-shadow: 0 2px 5px rgba(0,0,0,0.2);">
                    </div>
                    <span style="font-size: 0.7rem; font-weight: 800; color: var(--accent-color); margin-top: 2px; text-transform: uppercase; letter-spacing: 0.5px;">STUDENT</span>
                `;

                wrapper.appendChild(profileContainer);
            }

            btn.addEventListener('click', (e) => {
                e.preventDefault();
                // Clear all sessions
                localStorage.removeItem('zema_logged_in');
                localStorage.removeItem('zema_user_email');
                localStorage.removeItem('zema_user_photo');
                localStorage.removeItem('zema_user_name');

                alert("You have been logged out.");
                window.location.href = currentPath.includes('/courses/') ? '../index.html' : 'index.html';
            });
        }
    });

    // Mobile Menu
    const hamburger = document.querySelector('.hamburger');
    const mobileMenu = document.querySelector('.mobile-menu-overlay');
    const mobileLinks = mobileMenu.querySelectorAll('a');

    // Create a clone of the nav menu for mobile if it doesn't exist inside overlay
    // In our HTML structure, nav-menu is outside. Let's clone it into the overlay.
    const navMenu = document.querySelector('.nav-menu');
    const navClone = navMenu.cloneNode(true);
    mobileMenu.appendChild(navClone);

    // Clone Login Button (or Logout wrapper) for Mobile
    const authBtn = document.querySelector('.auth-btn-wrapper') || document.querySelector('.btn-login');
    if (authBtn) {
        const authBtnClone = authBtn.cloneNode(true);
        // If it's the logout wrapper, we need to re-attach the event listener to the button inside
        if (isLoggedIn) {
            const logoutBtn = authBtnClone.querySelector('.btn-login') || authBtnClone;
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                localStorage.removeItem('zema_logged_in');
                localStorage.removeItem('zema_user_email');
                alert("You have been logged out.");
                window.location.href = currentPath.includes('/courses/') ? '../index.html' : 'index.html';
            });
        }

        // Add to the cloned nav menu's list
        const mobileNavUl = navClone.querySelector('ul');
        const loginLi = document.createElement('li');
        loginLi.style.width = '100%';
        loginLi.style.textAlign = 'center';
        loginLi.appendChild(authBtnClone);
        mobileNavUl.appendChild(loginLi);
    }
    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        mobileMenu.classList.toggle('active');
    });

    // Close mobile menu when a link is clicked
    mobileMenu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            hamburger.classList.remove('active');
            mobileMenu.classList.remove('active');
        });
    });

    // Sticky Header
    const header = document.getElementById('header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    // Scroll to Top
    const scrollTopBtn = document.getElementById('scroll-top');
    if (scrollTopBtn) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 300) {
                scrollTopBtn.classList.add('visible');
            } else {
                scrollTopBtn.classList.remove('visible');
            }
        });

        scrollTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }

    // Scroll Animations (Intersection Observer)
    const observerOptions = {
        threshold: 0.1,
        rootMargin: "0px 0px -50px 0px"
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target); // Only animate once
            }
        });
    }, observerOptions);

    const animatedElements = document.querySelectorAll('.fade-in-up, .scroll-trigger');
    animatedElements.forEach(el => observer.observe(el));

    // Contact Form Submission Handler
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const submitBtn = document.getElementById('submitBtn');
            const btnText = submitBtn.querySelector('.btn-text');
            const btnLoader = submitBtn.querySelector('.btn-loader');
            const formStatus = document.getElementById('formStatus');

            // Get form data
            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;
            const message = document.getElementById('message').value;

            // Disable button and show loading
            submitBtn.disabled = true;
            btnText.style.display = 'none';
            btnLoader.style.display = 'inline';

            try {
                // Send to Email via Web3Forms
                const formData = new FormData(contactForm);
                const emailResponse = await fetch('https://api.web3forms.com/submit', {
                    method: 'POST',
                    body: formData
                });

                const emailResult = await emailResponse.json();

                if (emailResult.success) {
                    // Send to WhatsApp
                    const whatsappNumber = '2347043850950'; // Your WhatsApp number
                    const whatsappMessage = `*New Contact Form Message*%0A%0A*Name:* ${encodeURIComponent(name)}%0A*Email:* ${encodeURIComponent(email)}%0A*Message:* ${encodeURIComponent(message)}`;
                    const whatsappURL = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;

                    // Open WhatsApp in new tab
                    window.open(whatsappURL, '_blank');

                    // Show success modal
                    showModal();

                    // Reset form
                    contactForm.reset();
                } else {
                    throw new Error('Email submission failed');
                }
            } catch (error) {
                console.error('Error:', error);
                formStatus.innerHTML = '<p class="error-message">❌ Something went wrong. Please try again or contact us directly.</p>';
                formStatus.style.display = 'block';

                setTimeout(() => {
                    formStatus.style.display = 'none';
                }, 5000);
            } finally {
                // Re-enable button
                submitBtn.disabled = false;
                btnText.style.display = 'inline';
                btnLoader.style.display = 'none';
            }
        });
    }
    // Curriculum Accordion
    const accordionHeaders = document.querySelectorAll('.accordion-header');
    accordionHeaders.forEach(header => {
        header.addEventListener('click', () => {
            const item = header.parentElement;
            const isActive = item.classList.contains('active');

            // Close all other items
            document.querySelectorAll('.accordion-item').forEach(otherItem => {
                otherItem.classList.remove('active');
            });

            // Toggle current item
            if (!isActive) {
                item.classList.add('active');
            }
        });
    });
});

// Modal Functions
function showModal() {
    const modal = document.getElementById('successModal');
    modal.classList.add('show');
}

function closeModal() {
    const modal = document.getElementById('successModal');
    modal.classList.remove('show');
}

// Close modal when clicking outside
window.onclick = function (event) {
    const modal = document.getElementById('successModal');
    if (event.target === modal) {
        closeModal();
    }
}

