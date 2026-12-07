/**
 * Authentication service (Firebase Auth + `users/{uid}` profile documents).
 *
 * Roles live in Firestore at users/{uid}.role ("customer" | "admin").
 * firestore.rules prevent users from changing their own role, so promoting an
 * admin must be done from the Firebase console (see README → "Create an admin").
 */
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithCustomToken,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  onAuthStateChanged,
  signOut as fbSignOut,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { auth, db, isFirebaseConfigured } from "./firebase.js";

/** @typedef {{ uid:string, name:string, email:string, phone?:string, role:"customer"|"admin", address?:object }} Profile */

let state = { ready: false, user: null, profile: null };
const listeners = new Set();
let readyResolve;
const readyPromise = new Promise((r) => (readyResolve = r));

function emit() { listeners.forEach((fn) => fn(state)); }

/** Ensure a profile document exists for this user and return it. */
async function loadProfile(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  let hasAdminClaim = false;
  try {
    const tokenResult = await user.getIdTokenResult();
    hasAdminClaim = tokenResult?.claims?.role === "admin" || tokenResult?.claims?.admin === true;
  } catch {}

  if (snap.exists()) {
    const data = snap.data();
    if (hasAdminClaim && data.role !== "admin") {
      data.role = "admin";
    }
    return { uid: user.uid, ...data };
  }
  const profile = {
    name: user.displayName || user.email.split("@")[0],
    email: user.email,
    phone: "",
    role: hasAdminClaim ? "admin" : "customer",
    createdAt: serverTimestamp(),
  };
  await setDoc(ref, profile);
  return { uid: user.uid, ...profile };
}

/** Set during signUp so the auth listener doesn't race to create the profile doc. */
let pendingSignup = null;

if (isFirebaseConfigured) {
  onAuthStateChanged(auth, async (user) => {
    let profile = null;
    if (user) {
      try {
        if (pendingSignup) await pendingSignup.catch(() => {});
        profile = await loadProfile(user);
      } catch (err) { console.error("Profile load failed", err); }
    }
    state = { ready: true, user, profile };
    readyResolve(state);
    emit();
  });
} else {
  state = { ready: true, user: null, profile: null };
  readyResolve(state);
}

/** Subscribe to auth changes. Fires immediately if state is already known. */
export function onAuth(fn) {
  listeners.add(fn);
  if (state.ready) fn(state);
  return () => listeners.delete(fn);
}

export const waitForAuth = () => readyPromise;
export const currentState = () => state;
export const isAdmin = (s = state) => s.profile?.role === "admin";

function assertConfigured() {
  if (!isFirebaseConfigured) throw Object.assign(new Error("Firebase is not configured yet. Add your keys to js/config.js."), { code: "app/not-configured" });
}

export async function signUp({ name, email, password, phone = "" }) {
  assertConfigured();
  let release;
  pendingSignup = new Promise((r) => (release = r));
  try {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(user, { displayName: name });
    await setDoc(doc(db, "users", user.uid), {
      name, email: user.email, phone, role: "customer", createdAt: serverTimestamp(),
    });
    sendEmailVerification(user).catch(() => {}); // non-blocking
    return user;
  } finally {
    release();
    pendingSignup = null;
  }
}

export async function signIn(email, password, remember = true) {
  assertConfigured();
  await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  return user;
}

/**
 * ADMIN-ONLY sign-in. Fully separate from the customer flow (OTP / Google /
 * password on login.html). Uses tab-scoped session persistence and verifies the
 * role against a fresh Firestore read; non-admins are signed out immediately so
 * no customer session can leak into the admin area.
 * Firestore rules remain the real security boundary.
 */
export async function adminSignIn(email, password) {
  assertConfigured();
  await setPersistence(auth, browserSessionPersistence);
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  let hasAdminClaim = false;
  try {
    const tokenResult = await user.getIdTokenResult(true);
    hasAdminClaim = tokenResult?.claims?.role === "admin" || tokenResult?.claims?.admin === true;
  } catch {}
  let role = null;
  try {
    const snap = await getDoc(doc(db, "users", user.uid));
    role = snap.exists() ? snap.data().role : null;
  } catch { role = null; }
  if (!hasAdminClaim && role !== "admin") {
    await fbSignOut(auth);
    throw Object.assign(new Error("Access denied"), { code: "admin/forbidden" });
  }
  return user;
}

/**
 * Admin page guard. Unauthenticated -> admin login; authenticated non-admin ->
 * storefront (never the admin login loop). Re-reads the role from Firestore.
 */
export async function requireAdmin({ loginPath = "login.html", fallback = "../index.html" } = {}) {
  const s = await waitForAuth();
  let file = location.pathname.split("/").pop() || "index.html";
  if (!file.includes(".")) file = `${file}.html`;
  if (!s.user) { location.replace(`${loginPath}?next=${encodeURIComponent(file + location.search)}`); return null; }
  let hasAdminClaim = false;
  try {
    const tokenResult = await s.user.getIdTokenResult();
    hasAdminClaim = tokenResult?.claims?.role === "admin" || tokenResult?.claims?.admin === true;
  } catch {}
  let role = null;
  try {
    const snap = await getDoc(doc(db, "users", s.user.uid));
    role = snap.exists() ? snap.data().role : null;
  } catch { role = null; }
  if (!hasAdminClaim && role !== "admin") { location.replace(fallback); return null; }
  return s;
}

export async function signInWithGoogle() {
  assertConfigured();
  const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
  await loadProfile(user);
  return user;
}

export async function signInWithToken(token, userFallback = null) {
  assertConfigured();
  if (token) {
    const { user } = await signInWithCustomToken(auth, token);
    await loadProfile(user);
    return user;
  }
  if (userFallback) {
    state.user = { uid: userFallback.uid, email: userFallback.email, displayName: userFallback.name };
    state.profile = userFallback;
    state.ready = true;
    emit();
    return state.user;
  }
  throw new Error("Unable to establish authenticated session.");
}

export async function resetPassword(email) {
  assertConfigured();
  // Redirect back to our login page after the user sets a new password.
  const url = new URL("login.html?reset=1", location.href).href;
  await sendPasswordResetEmail(auth, email, { url });
}

export async function signOut() {
  if (isFirebaseConfigured) await fbSignOut(auth);
}

/** Update editable profile fields only (role/email are protected by rules). */
export async function saveProfile(fields) {
  assertConfigured();
  const { user } = state;
  if (!user) throw new Error("Not signed in");
  const allowed = {};
  ["name", "phone", "address"].forEach((k) => { if (k in fields) allowed[k] = fields[k]; });
  allowed.updatedAt = serverTimestamp();
  await updateDoc(doc(db, "users", user.uid), allowed);
  if (allowed.name && allowed.name !== user.displayName) await updateProfile(user, { displayName: allowed.name });
  state = { ...state, profile: { ...state.profile, ...allowed } };
  emit();
}

/**
 * Page guard. Redirects to login (preserving the return URL) when signed out.
 * @param {{ admin?: boolean, loginPath?: string }} opts
 */
export async function requireAuth({ admin = false, loginPath = "login.html" } = {}) {
  const s = await waitForAuth();
  const parts = location.pathname.split("/");
  const file = parts.pop() || "index.html";
  const rel = parts.pop() === "admin" ? `admin/${file}` : file;
  const next = encodeURIComponent(rel + location.search);
  if (!s.user) { location.replace(`${loginPath}?next=${next}`); return null; }
  if (admin && !isAdmin(s)) { location.replace(loginPath.replace("login.html", "index.html")); return null; }
  return s;
}

/** Safe post-login redirect: only allow same-site relative paths. */
export function nextUrl(fallback = "account.html") {
  const next = new URLSearchParams(location.search).get("next");
  if (!next || /^[a-z][a-z0-9+.-]*:/i.test(next) || /^[\\/]/.test(next) || next.includes("//")) return fallback;
  return next.replace(/^(\.\.\/)+/, "");
}
