document.addEventListener('DOMContentLoaded', () => {
    // --- Robot Animation Logic ---
    const robot = document.querySelector('.robot');
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    const togglePasswordIcons = document.querySelectorAll('.toggle-password');

    // Handle Password Focus (Robot Reaction)
    passwordInputs.forEach(input => {
        input.addEventListener('focus', () => {
            if (input.type === 'password') {
                // If password is hidden, cover eyes with hands
                robot.classList.add('covering-eyes');
                robot.classList.remove('looking-down');
            } else {
                // If password is visible, just look down at the text
                robot.classList.remove('covering-eyes');
                robot.classList.add('looking-down');
            }
        });

        input.addEventListener('blur', () => {
            robot.classList.remove('looking-down');
            robot.classList.remove('covering-eyes');
        });
    });

    // Handle Password Visibility Toggle
    togglePasswordIcons.forEach(icon => {
        icon.addEventListener('click', () => {
            const targetId = icon.getAttribute('data-target');
            const input = document.getElementById(targetId);

            if (!input) return;

            // Toggle type
            if (input.type === 'password') {
                input.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');

                // Robot reaction: Uncover eyes and look down
                if (document.activeElement === input) {
                    robot.classList.remove('covering-eyes');
                    robot.classList.add('looking-down');
                }
            } else {
                input.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');

                // Robot reaction: Cover eyes
                if (document.activeElement === input) {
                    robot.classList.remove('looking-down');
                    robot.classList.add('covering-eyes');
                }
            }
        });
    });


    // --- Form Toggling Logic ---
    const loginBtn = document.getElementById('loginBtn');
    const signupBtn = document.getElementById('signupBtn');

    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');

    const forgotPasswordForm = document.getElementById('forgotPasswordForm');
    const verificationForm = document.getElementById('verificationForm');
    const newPasswordForm = document.getElementById('newPasswordForm');
    const forgotPasswordLink = document.getElementById('forgotPasswordLink');
    const backToLoginLink = document.getElementById('backToLogin');
    const backToUserLogin = document.getElementById('backToUserLogin');

    function hideAllForms() {
        [loginForm, signupForm, forgotPasswordForm, verificationForm, newPasswordForm].forEach(f => {
            if (f) f.classList.remove('active');
        });
    }

    function showLogin() {
        hideAllForms();
        loginForm.classList.add('active');
        loginBtn.classList.add('active');
        signupBtn.classList.remove('active');

    }

    function showSignup() {
        hideAllForms();
        signupForm.classList.add('active');
        signupBtn.classList.add('active');
        loginBtn.classList.remove('active');

    }



    function showForgotPassword() {
        hideAllForms();
        forgotPasswordForm.classList.add('active');
    }

    function showVerification() {
        hideAllForms();
        verificationForm.classList.add('active');
    }

    function showNewPasswordForm() {
        hideAllForms();
        newPasswordForm.classList.add('active');
    }

    loginBtn.addEventListener('click', showLogin);
    signupBtn.addEventListener('click', showSignup);

    if (backToUserLogin) {
        backToUserLogin.addEventListener('click', (e) => {
            e.preventDefault();
            showLogin();
        });
    }
    forgotPasswordLink.addEventListener('click', (e) => {
        e.preventDefault();
        showForgotPassword();
    });
    backToLoginLink.addEventListener('click', (e) => {
        e.preventDefault();
        showLogin();
    });


    // --- Password Reset Logic ---
    let generatedCode = "";
    let resetEmail = "";

    function generate7DigitCode() {
        const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        let code = "";
        for (let i = 0; i < 7; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    }

    // Forgot Password Submit
    forgotPasswordForm.addEventListener('submit', (e) => {
        e.preventDefault();
        resetEmail = document.getElementById('resetEmail').value;
        const users = getUsers();

        if (users.find(u => u.email === resetEmail)) {
            generatedCode = generate7DigitCode();

            // Show loading state on button
            const submitBtn = forgotPasswordForm.querySelector('button');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = "Sending Code...";
            submitBtn.disabled = true;

            // Send Email via EmailJS
            emailjs.send("service_ityq8qg", "template_q6ei7fg", {
                to_email: resetEmail,
                reset_code: generatedCode,
            }).then(
                function (response) {
                    alert(`A reset code has been sent to ${resetEmail}!`);
                    submitBtn.textContent = originalText;
                    submitBtn.disabled = false;
                    showVerification();
                },
                function (error) {
                    alert("Failed to send email. Please check your EmailJS configuration.");
                    console.error("EmailJS Error:", error);
                    submitBtn.textContent = originalText;
                    submitBtn.disabled = false;

                    // Fallback for testing: still show the code in console if it fails
                    console.log("Fallback Code:", generatedCode);
                }
            );
        } else {
            alert("No account found with this email.");
        }
    });

    // Verification Code Inputs Logic
    const codeInputs = document.querySelectorAll('.code-input');
    codeInputs.forEach((input, index) => {
        // Handle individual input
        input.addEventListener('input', (e) => {
            if (e.target.value.length === 1 && index < codeInputs.length - 1) {
                codeInputs[index + 1].focus();
            }
        });

        // Handle backspace
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && !e.target.value && index > 0) {
                codeInputs[index - 1].focus();
            }
        });

        // Handle paste
        input.addEventListener('paste', (e) => {
            e.preventDefault();
            const pasteData = (e.clipboardData || window.clipboardData).getData('text').toUpperCase().trim();
            const chars = pasteData.split('').slice(0, codeInputs.length);

            chars.forEach((char, i) => {
                if (codeInputs[i]) {
                    codeInputs[i].value = char;
                }
            });

            // Focus the next empty input or the last filled one
            const nextIndex = chars.length < codeInputs.length ? chars.length : codeInputs.length - 1;
            codeInputs[nextIndex].focus();
        });
    });

    // Verification Form Submit
    verificationForm.addEventListener('submit', (e) => {
        e.preventDefault();
        let enteredCode = "";
        codeInputs.forEach(input => enteredCode += input.value.toUpperCase());

        if (enteredCode === generatedCode) {
            alert("Code verified successfully!");
            showNewPasswordForm();
        } else {
            alert("Invalid verification code. Please try again.");
        }
    });

    // New Password Form Submit
    newPasswordForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newPass = document.getElementById('newPassword').value;
        const confirmPass = document.getElementById('confirmNewPassword').value;

        if (newPass !== confirmPass) {
            alert("Passwords do not match!");
            return;
        }

        const users = getUsers();
        const userIndex = users.findIndex(u => u.email === resetEmail);

        if (userIndex !== -1) {
            users[userIndex].password = newPass;
            localStorage.setItem('zema_users', JSON.stringify(users));
            alert("Password updated successfully! You can now login with your new password.");
            showLogin();
        } else {
            alert("An error occurred. Please try again.");
            showLogin();
        }
    });


    // --- Mock Authentication Logic ---

    // Helper to get users from localStorage
    function getUsers() {
        const users = localStorage.getItem('zema_users');
        return users ? JSON.parse(users) : [];
    }

    // Helper to save users
    function saveUser(user) {
        const users = getUsers();
        users.push(user);
        localStorage.setItem('zema_users', JSON.stringify(users));
    }

    // Signup Handler
    signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('signupEmail').value;
        const password = document.getElementById('signupPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (password !== confirmPassword) {
            alert("Passwords do not match!");
            return;
        }

        const users = getUsers();
        if (users.find(u => u.email === email)) {
            alert("Account already exists with this email. Please Login.");
            showLogin();
            return;
        }

        const submitBtn = signupForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = "Creating Account...";
        submitBtn.disabled = true;

        // Send Welcome Email via EmailJS
        emailjs.send("service_ityq8qg", "template_welcome_email", {
            to_email: email,
            user_name: email.split('@')[0], // Use email prefix as name
        }).then(
            function (response) {
                console.log("Welcome email sent successfully!", response);
            },
            function (error) {
                console.error("Failed to send welcome email:", error);
                // Continue with signup even if email fails
            }
        );

        // Save user with timestamp and new fields
        const newUser = {
            email,
            password,
            name: email.split('@')[0], // Default name from email
            sex: '', // Empty initially
            photo: '', // Empty initially
            registeredAt: new Date().toISOString(),
            status: 'Active'
        };
        saveUser(newUser);

        localStorage.setItem('zema_logged_in', 'true');
        localStorage.setItem('zema_user_email', email);
        localStorage.setItem('zema_user_name', newUser.name);
        localStorage.setItem('zema_user_photo', newUser.photo);

        submitBtn.textContent = originalText;
        submitBtn.disabled = false;

        alert("Account created successfully! Check your email for a welcome message. Redirecting to Courses...");
        window.location.href = 'courses.html';
    });

    // Login Handler
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        const noAccountError = document.getElementById('noAccountError');

        // Hide error message on new attempt
        if (noAccountError) {
            noAccountError.style.display = 'none';
        }

        const users = getUsers();
        const userWithEmail = users.find(u => u.email === email);
        const user = users.find(u => u.email === email && u.password === password);

        if (user) {
            if (user.status === 'Blocked') {
                alert("Your account has been blocked. Please contact support.");
                return;
            }
            localStorage.setItem('zema_logged_in', 'true');
            localStorage.setItem('zema_user_email', email);
            localStorage.setItem('zema_user_name', user.name || email.split('@')[0]);
            localStorage.setItem('zema_user_photo', user.photo || '');

            // Update last active timestamp
            const usersList = getUsers();
            const idx = usersList.findIndex(u => u.email === email);
            if (idx !== -1) {
                usersList[idx].lastActiveAt = new Date().toISOString();
                localStorage.setItem('zema_users', JSON.stringify(usersList));
            }

            alert("Login Successful! Redirecting to Courses...");
            window.location.href = 'courses.html';
        } else if (!userWithEmail) {
            // No account found with this email
            if (noAccountError) {
                noAccountError.style.display = 'flex';
            }
        } else {
            // Email exists but wrong password
            alert("Invalid Password. Please try again or use 'Forgot Password'.");
        }
    });

    // Switch to Signup from error message
    const switchToSignupBtn = document.getElementById('switchToSignup');
    if (switchToSignupBtn) {
        switchToSignupBtn.addEventListener('click', () => {
            const noAccountError = document.getElementById('noAccountError');
            if (noAccountError) {
                noAccountError.style.display = 'none';
            }
            showSignup();
        });
    }


});
