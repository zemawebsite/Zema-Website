/**
 * Product catalogue service (Firestore `products` collection + Cloud Storage images).
 *
 * Schema: products/{id}
 *   name: string, description: string, price: int (₦), category: string,
 *   image: string (https URL), stock: int, active: bool, featured: bool,
 *   createdAt, updatedAt: timestamp
 *
 * Reads are public; writes are admin-only (enforced by firestore.rules).
 */
import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, onSnapshot,
  serverTimestamp, writeBatch, query, orderBy,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { ref as storageRef, uploadBytesResumable, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";
import { db, storage, isFirebaseConfigured } from "./firebase.js";

const IMG = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

/** Starter menu — shown in demo mode and importable from the admin dashboard. */
export const SEED_PRODUCTS = [
  { id: "seed-alfredo", name: "Creamy Alfredo Pasta", price: 6500, category: "main", stock: 40, featured: true, image: IMG("photo-1551892374-ecf8754cf8b0"), description: "Silky parmesan cream, garlic butter and fresh fettuccine finished with cracked pepper and parsley." },
  { id: "seed-chicken-bowl", name: "Golden Chicken Bowl", price: 7800, category: "main", stock: 35, featured: true, image: IMG("photo-1547592180-85f173990554"), description: "Turmeric-glazed chicken thigh over herbed rice with charred vegetables and a zesty yoghurt drizzle." },
  { id: "seed-fruit-bowl", name: "Tropical Fruit Bowl", price: 4500, category: "snack", stock: 50, featured: true, image: IMG("photo-1490474418585-ba9bad8fd0ea"), description: "Mango, pineapple, berries and passion fruit with toasted coconut and a squeeze of lime." },
  { id: "seed-burger", name: "Crispy Chicken Burger", price: 7200, category: "main", stock: 30, featured: false, image: IMG("photo-1568901346375-23c9450c58cd"), description: "Buttermilk-fried chicken, house slaw and smoky pepper mayo in a toasted brioche bun." },
  { id: "seed-smoothie", name: "Berry Smoothie", price: 3800, category: "drink", stock: 60, featured: false, image: IMG("photo-1553530666-ba11a7da3888"), description: "Strawberry, blueberry and banana blended with Greek yoghurt and a touch of honey." },
  { id: "seed-fries", name: "Loaded French Fries", price: 4200, category: "snack", stock: 45, featured: false, image: IMG("photo-1573080496219-bb080dd4f877"), description: "Double-cooked fries with melted cheddar, crispy onions, jalapeños and our signature sauce." },
  { id: "seed-jollof", name: "Smoky Party Jollof", price: 5500, category: "main", stock: 50, featured: true, image: IMG("photo-1604329760661-e71dc83f8f26"), description: "Firewood-style jollof rice with sweet plantain and peppered grilled chicken." },
  { id: "seed-lava-cake", name: "Chocolate Lava Cake", price: 4000, category: "dessert", stock: 25, featured: false, image: IMG("photo-1606313564200-e75d5e30476c"), description: "Warm dark-chocolate sponge with a molten centre, served with vanilla cream." },
  { id: "seed-zobo", name: "Chilled Zobo Spritz", price: 2500, category: "drink", stock: 80, featured: false, image: IMG("photo-1556679343-c7306c1976bc"), description: "Hibiscus, ginger and pineapple steeped overnight and topped with sparkling water." },
];

const normalize = (id, d) => ({
  id,
  name: d.name || "Untitled",
  description: d.description || "",
  price: Math.max(0, Math.round(Number(d.price) || 0)),
  category: d.category || "main",
  image: d.image || "",
  stock: Math.max(0, Math.floor(Number(d.stock ?? 0))),
  active: d.active !== false,
  featured: Boolean(d.featured),
  createdAt: d.createdAt || null,
  updatedAt: d.updatedAt || null,
});

const demoProducts = () => SEED_PRODUCTS.map((p) => normalize(p.id, { ...p, active: true }));

/**
 * Fetch the catalogue. For small/medium menus we load all products once and
 * filter client-side (instant search). For very large catalogues switch to
 * Firestore queries with `limit()` + cursors.
 */
export async function listProducts({ includeInactive = false } = {}) {
  if (!isFirebaseConfigured) return demoProducts();
  const snap = await getDocs(query(collection(db, "products"), orderBy("createdAt", "desc")));
  const items = snap.docs.map((d) => normalize(d.id, d.data()));
  return includeInactive ? items : items.filter((p) => p.active);
}

export async function getProduct(id) {
  if (!id) return null;
  if (!isFirebaseConfigured) return demoProducts().find((p) => p.id === id) || null;
  const snap = await getDoc(doc(db, "products", id));
  return snap.exists() ? normalize(snap.id, snap.data()) : null;
}

/** Real-time listener (admin). Returns an unsubscribe function. */
export function watchProducts(cb, onError) {
  if (!isFirebaseConfigured) { cb(demoProducts()); return () => {}; }
  return onSnapshot(
    query(collection(db, "products"), orderBy("createdAt", "desc")),
    (snap) => cb(snap.docs.map((d) => normalize(d.id, d.data()))),
    onError,
  );
}

/** Whitelist + coerce fields before writing. */
function clean(data) {
  return {
    name: String(data.name || "").trim().slice(0, 120),
    description: String(data.description || "").trim().slice(0, 1000),
    price: Math.max(0, Math.round(Number(data.price) || 0)),
    category: String(data.category || "main"),
    image: String(data.image || "").trim(),
    stock: Math.max(0, Math.floor(Number(data.stock) || 0)),
    active: Boolean(data.active),
    featured: Boolean(data.featured),
  };
}

export async function saveProduct(data, id = null) {
  const payload = { ...clean(data), updatedAt: serverTimestamp() };
  if (id) { await updateDoc(doc(db, "products", id), payload); return id; }
  const ref = await addDoc(collection(db, "products"), { ...payload, createdAt: serverTimestamp() });
  return ref.id;
}

export const updateProductFields = (id, fields) =>
  updateDoc(doc(db, "products", id), { ...fields, updatedAt: serverTimestamp() });

export const deleteProduct = (id) => deleteDoc(doc(db, "products", id));

/**
 * Upload an image to Storage at products/{timestamp}-{name}.
 * @param {File} file
 * @param {(pct:number)=>void} onProgress
 * @returns {Promise<string>} public download URL
 */
export function uploadProductImage(file, onProgress = () => {}) {
  if (!file.type.startsWith("image/")) return Promise.reject(new Error("Please choose an image file."));
  if (file.size > 5 * 1024 * 1024) return Promise.reject(new Error("Image must be under 5 MB."));
  const safeName = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-60);
  const task = uploadBytesResumable(storageRef(storage, `products/${Date.now()}-${safeName}`), file, { contentType: file.type });
  return new Promise((resolve, reject) => {
    task.on("state_changed",
      (s) => onProgress(Math.round((s.bytesTransferred / s.totalBytes) * 100)),
      reject,
      async () => resolve(await getDownloadURL(task.snapshot.ref)));
  });
}

/** Import the starter menu into an empty Firestore catalogue (admin only). */
export async function importSeedProducts() {
  const batch = writeBatch(db);
  SEED_PRODUCTS.forEach((p) => {
    const { id, ...rest } = p;
    batch.set(doc(collection(db, "products")), { ...clean({ ...rest, active: true }), createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  });
  await batch.commit();
}
