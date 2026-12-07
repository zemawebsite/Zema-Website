/**
 * Auth pages controller:
 * 1. Primary: Passwordless Multi-Step Auth Flow (CREME-inspired SPA layer transitions)
 *    - Layer 1: Email entry
 *    - Layer 2: 6-digit OTP code verification & resend countdown
 *    - Layer 3: Profile details completion for new users ("Tell us about yourself")
 * 2. Secondary fallback: Password login / Google / Forgot password
 */
import {
  signIn,
  signUp,
  signInWithGoogle,
  signInWithToken,
  resetPassword,
  waitForAuth,
  nextUrl,
  isAdmin,
  currentState,
} from "../core/auth.js";
import { bindThemeToggles } from "../core/layout.js";
import { setButtonState, validateForm, showFormMessage, shake, bindPasswordToggles, hideLoader, toast } from "../core/ui.js";
import { $, validators, authErrorMessage, param, sleep } from "../core/utils.js";
import { isFirebaseConfigured } from "../config.js";

bindThemeToggles();
bindPasswordToggles();
hideLoader();

// Customer flow is isolated from the admin portal: never redirect into /admin.
const destination = () => {
  const n = nextUrl("account.html");
  return /^admin(\/|$)/i.test(n) ? "account.html" : n;
};

// Carry ?next= across relevant links
if (param("next")) {
  ["#toSignup", "#toLogin"].forEach((sel) => {
    const a = $(sel);
    if (a) a.href += `?next=${encodeURIComponent(param("next"))}`;
  });
}

// Redirect if already authenticated (except forgot-password page)
const forgotForm = $("#forgotForm");
if (!forgotForm) {
  waitForAuth().then((s) => {
    if (s.user) location.replace(destination());
  });
}

/* ==========================================================================
   PASSWORDLESS MULTI-STEP CREME ONBOARDING SYSTEM
   ========================================================================== */
const cremeBox = $("#cremeAuthBox");

if (cremeBox) {
  const steps = [$("#cremeStep1"), $("#cremeStep2"), $("#cremeStep3")];
  const fab = $("#cremeFab");
  const backBtn = $("#cremeBackBtn");
  const emailInput = $("#cremeEmail");
  const displayEmail = $("#cremeDisplayEmail");
  const profileEmail = $("#cremeProfileEmail");
  const nameInput = $("#cremeName");
  const usernameInput = $("#cremeUsername");
  const resendBtn = $("#cremeResendBtn");
  const timerSpan = $("#cremeTimer");
  const changeEmailBtn = $("#cremeChangeEmailBtn");
  const helpBtn = $("#cremeHelpBtn");
  const avatarInput = $("#cremeAvatarInput");
  const avatarPreview = $("#cremeAvatarPreview");
  const otpInputs = Array.from($(".creme-otp-input") || []);

  const togglePasswordMode = $("#togglePasswordMode");
  const backToPasswordless = $("#backToPasswordless");
  const classicCard = $("#classicAuthCard");

  let currentStep = 1;
  let userEmail = "";
  let verifiedCode = "";
  let resendCountdown = 0;
  let timerInterval = null;

  function showCremeMessage(stepIdx, msg, type = "error") {
    const el = $(`#cremeMsg${stepIdx}`);
    if (!el) return;
    if (!msg) {
      el.textContent = "";
      el.className = "creme-feedback";
      el.style.display = "none";
      return;
    }
    el.textContent = msg;
    el.className = `creme-feedback is-${type}`;
    el.style.display = "block";
  }

  function setFabLoading(loading) {
    if (loading) {
      fab.classList.add("is-loading");
      fab.disabled = true;
    } else {
      fab.classList.remove("is-loading");
      fab.disabled = false;
    }
  }

  /**
   * 60fps Sliding Layer Transition System
   * @param {number} targetStep 1 | 2 | 3
   * @param {"forward"|"back"} direction
   */
  function goToStep(targetStep, direction = "forward") {
    if (targetStep === currentStep) return;

    steps.forEach((step, idx) => {
      const stepNum = idx + 1;
      step.classList.remove("is-active", "is-prev", "is-next");

      if (stepNum === targetStep) {
        step.classList.add("is-active");
      } else if (stepNum < targetStep) {
        step.classList.add("is-prev");
      } else {
        step.classList.add("is-next");
      }
    });

    currentStep = targetStep;

    // Auto-focus input for the active layer
    setTimeout(() => {
      if (currentStep === 1) {
        emailInput?.focus();
      } else if (currentStep === 2) {
        otpInputs[0]?.focus();
      } else if (currentStep === 3) {
        nameInput?.focus();
      }
    }, 280);
  }

  function startCountdown(seconds = 45) {
    resendCountdown = seconds;
    if (resendBtn) resendBtn.disabled = true;
    if (timerSpan) timerSpan.textContent = `${resendCountdown}s`;

    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      resendCountdown--;
      if (resendCountdown <= 0) {
        clearInterval(timerInterval);
        if (resendBtn) {
          resendBtn.disabled = false;
          resendBtn.innerHTML = "Resend code";
        }
      } else {
        if (timerSpan) timerSpan.textContent = `${resendCountdown}s`;
        if (resendBtn) resendBtn.innerHTML = `Resend in <span id="cremeTimer">${resendCountdown}s</span>`;
      }
    }, 1000);
  }

  /* --- STEP 1: SEND OTP --- */
  async function submitStep1() {
    showCremeMessage(1, "");
    const email = emailInput.value.trim();

    if (!email) {
      showCremeMessage(1, "Please enter your email address.");
      shake(emailInput);
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showCremeMessage(1, "Please enter a valid email address.");
      shake(emailInput);
      return;
    }

    setFabLoading(true);
    try {
      const res = await fetch("api/auth-send-otp.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Could not send verification code. Please try again.");
      }

      userEmail = email;
      if (displayEmail) displayEmail.textContent = email;
      if (profileEmail) profileEmail.value = email;

      // Notice for demo mode if Brevo key is not yet added
      if (data.debug_code) {
        toast(`Verification code: ${data.debug_code}`, "info", 9000);
      } else {
        toast("Verification code emailed to you!", "success", 4000);
      }

      startCountdown(data.cooldown || 45);
      goToStep(2, "forward");
    } catch (err) {
      showCremeMessage(1, err.message);
      shake(emailInput);
    } finally {
      setFabLoading(false);
    }
  }

  /* --- STEP 2: VERIFY OTP --- */
  function getEnteredOtp() {
    return otpInputs.map((i) => i.value.trim()).join("");
  }

  async function submitStep2() {
    showCremeMessage(2, "");
    const code = getEnteredOtp();

    if (code.length < 6) {
      showCremeMessage(2, "Please enter all 6 digits of your verification code.");
      shake($("#cremeOtpBoxes"));
      return;
    }

    setFabLoading(true);
    try {
      const res = await fetch("api/auth-verify-otp.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail, code }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Incorrect code. Please try again.");
      }

      verifiedCode = code;

      // New user? Slide smoothly to Layer 3 ("Tell us about yourself")
      if (data.isNewUser) {
        const usernameSuggestion = userEmail.split("@")[0].replace(/[^a-z0-9_]/gi, "").toLowerCase();
        if (usernameInput) usernameInput.value = usernameSuggestion;
        goToStep(3, "forward");
        return;
      }

      // Existing user: log in immediately
      await completeAuthSession(data.customToken, data.user);
    } catch (err) {
      showCremeMessage(2, err.message);
      shake($("#cremeOtpBoxes"));
    } finally {
      setFabLoading(false);
    }
  }

  /* --- STEP 3: PROFILE COMPLETION --- */
  async function submitStep3() {
    showCremeMessage(3, "");
    const name = nameInput.value.trim();
    const username = usernameInput.value.trim();

    if (!name) {
      showCremeMessage(3, "Please enter your name.");
      shake(nameInput);
      return;
    }
    if (!username) {
      showCremeMessage(3, "Please choose a username.");
      shake(usernameInput);
      return;
    }

    setFabLoading(true);
    try {
      const res = await fetch("api/auth-verify-otp.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: userEmail,
          code: verifiedCode,
          name,
          username,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Could not complete account creation.");
      }

      await completeAuthSession(data.customToken, data.user);
    } catch (err) {
      showCremeMessage(3, err.message);
      shake(nameInput);
    } finally {
      setFabLoading(false);
    }
  }

  async function completeAuthSession(customToken, userData) {
    try {
      await signInWithToken(customToken, userData);
      toast(`Welcome, ${userData?.name || "foodie"}!`, "success", 2500);

      // Micro checkmark on FAB
      fab.innerHTML = '<i class="fa-solid fa-check"></i>';
      fab.style.background = "#1f9d6b";
      fab.style.color = "#ffffff";

      await sleep(650);
      location.replace(destination());
    } catch (err) {
      console.warn("Auth session establishment fallback", err);
      location.replace(destination());
    }
  }

  /* --- INTERACTIVE 6-DIGIT OTP BOXES --- */
  otpInputs.forEach((input, index) => {
    input.addEventListener("input", (e) => {
      const val = e.target.value.replace(/\D/g, "");
      e.target.value = val ? val[0] : "";
      if (val) {
        input.classList.add("is-filled");
        if (index < 5) otpInputs[index + 1].focus();
        if (getEnteredOtp().length === 6) submitStep2();
      } else {
        input.classList.remove("is-filled");
      }
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !input.value && index > 0) {
        otpInputs[index - 1].focus();
      } else if (e.key === "Enter") {
        submitStep2();
      }
    });

    input.addEventListener("paste", (e) => {
      e.preventDefault();
      const pasteData = (e.clipboardData || window.clipboardData).getData("text").replace(/\D/g, "").slice(0, 6);
      if (!pasteData) return;

      pasteData.split("").forEach((char, idx) => {
        if (otpInputs[idx]) {
          otpInputs[idx].value = char;
          otpInputs[idx].classList.add("is-filled");
        }
      });
      const nextFocus = Math.min(pasteData.length, 5);
      otpInputs[nextFocus]?.focus();
      if (pasteData.length === 6) submitStep2();
    });
  });

  /* --- EVENT LISTENERS --- */
  fab?.addEventListener("click", () => {
    if (currentStep === 1) submitStep1();
    else if (currentStep === 2) submitStep2();
    else if (currentStep === 3) submitStep3();
  });

  backBtn?.addEventListener("click", () => {
    if (currentStep === 1) {
      location.href = "index.html";
    } else if (currentStep === 2) {
      goToStep(1, "back");
    } else if (currentStep === 3) {
      goToStep(2, "back");
    }
  });

  changeEmailBtn?.addEventListener("click", () => goToStep(1, "back"));

  resendBtn?.addEventListener("click", () => {
    if (resendCountdown <= 0) submitStep1();
  });

  emailInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitStep1();
  });

  nameInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") usernameInput?.focus();
  });

  usernameInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitStep3();
  });

  helpBtn?.addEventListener("click", () => {
    toast("Need help signing in? Email hello@foodies.ng or call our kitchen.", "info", 5000);
  });

  // Avatar upload preview in Step 3
  avatarInput?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file && avatarPreview) {
      const reader = new FileReader();
      reader.onload = (event) => {
        avatarPreview.src = event.target.result;
        avatarPreview.style.display = "block";
      };
      reader.readAsDataURL(file);
    }
  });

  // Toggle between modern passwordless flow & traditional password
  togglePasswordMode?.addEventListener("click", () => {
    cremeBox.style.display = "none";
    if (classicCard) classicCard.style.display = "block";
  });

  backToPasswordless?.addEventListener("click", () => {
    if (classicCard) classicCard.style.display = "none";
    cremeBox.style.display = "flex";
  });
}

/* ==========================================================================
   LEGACY / PASSWORDS & FORGOT PASSWORD FALLBACKS
   ========================================================================== */
const loginForm = $("#loginForm");
const signupForm = $("#signupForm");

async function runAuth(form, btn, msgBox, action) {
  setButtonState(btn, "loading");
  showFormMessage(msgBox, "");
  try {
    await action();
    setButtonState(btn, "success");
    await sleep(650);
    await waitForAuth();
    for (let i = 0; i < 20 && !currentState().profile; i++) await sleep(100);
    location.replace(destination());
  } catch (err) {
    console.warn(err);
    setButtonState(btn, "idle");
    showFormMessage(msgBox, authErrorMessage(err));
    shake(form);
  }
}

if (loginForm) {
  if (param("reset")) showFormMessage($("#loginMsg"), "Password updated — sign in with your new password.", "success");

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateForm(loginForm, { loginEmail: [validators.required, validators.email], loginPassword: [validators.required] })) return;
    runAuth(loginForm, $("#loginBtn"), $("#loginMsg"), () =>
      signIn($("#loginEmail").value.trim(), $("#loginPassword").value, true)
    );
  });
}

if (signupForm && !cremeBox) {
  signupForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = validateForm(signupForm, {
      signupName: [validators.required],
      signupEmail: [validators.required, validators.email],
      signupPassword: [validators.password],
    });
    if (!ok) return;
    runAuth(signupForm, $("#signupBtn"), $("#signupMsg"), async () => {
      await signUp({
        name: $("#signupName").value.trim(),
        email: $("#signupEmail").value.trim(),
        password: $("#signupPassword").value,
      });
      toast("Welcome to WEALTHY KITCHEN!", "success", 3500);
    });
  });
}

const googleBtn = $("#googleBtn");
if (googleBtn) {
  googleBtn.addEventListener("click", () => {
    const form = loginForm || signupForm || cremeBox;
    const msgBox = $("#loginMsg") || $("#cremeMsg1");
    runAuth(form, googleBtn, msgBox, signInWithGoogle);
  });
}

if (forgotForm) {
  forgotForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validateForm(forgotForm, { forgotEmail: [validators.required, validators.email] })) return;
    const btn = $("#forgotBtn");
    setButtonState(btn, "loading");
    try {
      await resetPassword($("#forgotEmail").value.trim());
    } catch (err) {
      if (["auth/too-many-requests", "auth/network-request-failed", "app/not-configured", "auth/invalid-email"].includes(err.code)) {
        setButtonState(btn, "idle");
        showFormMessage($("#forgotMsg"), authErrorMessage(err));
        shake(forgotForm);
        return;
      }
    }
    setButtonState(btn, "success");
    showFormMessage(
      $("#forgotMsg"),
      "If an account exists for that email, a reset link is on its way. Check your inbox (and spam).",
      "success"
    );
  });
}
