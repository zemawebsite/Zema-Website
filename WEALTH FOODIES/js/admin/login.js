/**
 * Admin login controller. Independent of js/pages/auth.js (customer OTP flow).
 * Client checks are UX; firestore.rules enforce the real boundary.
 */
import { waitForAuth, adminSignIn, signOut } from "../core/auth.js";
import { getDoc, doc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db, isFirebaseConfigured } from "../core/firebase.js";

const $ = (s) => document.querySelector(s);
const card = $(".al-card");
const form = $("#adminLoginForm");
const fb = $("#alFeedback");
const submit = $("#alSubmit");

const MAX_ATTEMPTS = 5, LOCK_MS = 60_000, KEY = "wk_admin_lock";

/** Only same-directory admin pages are valid post-login targets. */
function target() {
  const n = new URLSearchParams(location.search).get("next") || "";
  if (!n || n.startsWith("login")) return "index.html";
  const [path, search] = n.split("?");
  const file = path.endsWith(".html") ? path : `${path}.html`;
  const full = search ? `${file}?${search}` : file;
  return /^[a-z0-9-]+\.html(\?[\w=&.%-]*)?$/i.test(full) && file !== "login.html" ? full : "index.html";
}

function show(msg, info = false) {
  fb.textContent = msg; fb.hidden = false; fb.classList.toggle("is-info", info);
  if (!info) { card.classList.remove("is-shake"); void card.offsetWidth; card.classList.add("is-shake"); }
}

function lockState() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || { n: 0, until: 0 }; } catch { return { n: 0, until: 0 }; }
}

async function isAlreadyAdmin() {
  const s = await waitForAuth();
  if (!s.user) return false;
  try {
    const tokenResult = await s.user.getIdTokenResult();
    if (tokenResult?.claims?.role === "admin" || tokenResult?.claims?.admin === true) return true;
    const snap = await getDoc(doc(db, "users", s.user.uid));
    return snap.exists() && snap.data().role === "admin";
  } catch { return false; }
}

(async function init() {
  if (!isFirebaseConfigured) { show("Firebase is not configured. Add keys in js/config.js.", true); submit.disabled = true; return; }
  if (await isAlreadyAdmin()) { location.replace(target()); return; }
})();

const toggleBtn = $("#alToggle");
const passInput = $("#alPassword");
const toggleIcon = $("#alToggleIcon");

if (toggleBtn && passInput) {
  toggleBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    const isPassword = passInput.type === "password";
    passInput.type = isPassword ? "text" : "password";
    if (toggleIcon) {
      toggleIcon.className = isPassword ? "fa-solid fa-eye-slash" : "fa-solid fa-eye";
    } else {
      toggleBtn.innerHTML = `<i class="fa-solid ${isPassword ? "fa-eye-slash" : "fa-eye"}"></i>`;
    }
    const labelText = isPassword ? "Hide password" : "Show password";
    toggleBtn.setAttribute("aria-label", labelText);
    toggleBtn.setAttribute("title", labelText);
    passInput.focus();
  });
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  fb.hidden = true;
  document.querySelectorAll(".al-field").forEach((f) => f.classList.remove("has-error"));

  const email = $("#alEmail").value.trim();
  const password = $("#alPassword").value;
  if (!email || !password) {
    if (!email) $("#alEmail").closest(".al-field").classList.add("has-error");
    if (!password) $("#alPassword").closest(".al-field").classList.add("has-error");
    return show("Enter your admin email and password.");
  }

  const lock = lockState();
  if (Date.now() < lock.until) return show(`Too many attempts. Try again in ${Math.ceil((lock.until - Date.now()) / 1000)}s.`);

  submit.disabled = true;
  submit.classList.add("is-loading");

  try {
    await adminSignIn(email, password);
    sessionStorage.removeItem(KEY);

    submit.classList.remove("is-loading");
    submit.classList.add("is-success");
    submit.innerHTML = `<span>Verified</span> <i class="fa-solid fa-check"></i>`;
    show("Verified. Entering Control Room…", true);

    card.classList.add("is-transitioning");
    const destination = target();
    setTimeout(() => {
      location.replace(destination);
    }, 320);
  } catch (err) {
    submit.disabled = false;
    submit.classList.remove("is-loading");
    const n = (Date.now() > lock.until ? lock.n : 0) + 1;
    sessionStorage.setItem(KEY, JSON.stringify({ n: n >= MAX_ATTEMPTS ? 0 : n, until: n >= MAX_ATTEMPTS ? Date.now() + LOCK_MS : 0 }));
    // Deliberately generic: don't reveal whether the account exists or lacks privileges.
    if (err?.code === "auth/too-many-requests") show("Too many attempts. Please wait before trying again.");
    else if (err?.code === "auth/network-request-failed") show("Network error. Check your connection.");
    else show("Access denied. Invalid credentials or insufficient privileges.");
    $("#alPassword").value = "";
    try { await signOut(); } catch { /* ignore */ }
  }
});
