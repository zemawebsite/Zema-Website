// Prime Pip — Firebase Client-Side Architecture
// Brand: PrimePepe Sticks / Prime Pip
// Collections: users, wallets, investments, plans

const firebaseConfig = {
  apiKey: "AIzaSyBc4dIjPdHdd0H93fXHrGawTx8irJTxs8s",
  authDomain: "prime-pip.firebaseapp.com",
  projectId: "prime-pip",
  storageBucket: "prime-pip.firebasestorage.app",
  messagingSenderId: "499846329413",
  appId: "1:499846329413:web:563eb14db63ecf766e5f2c",
  measurementId: "G-SJ9QDM0JYY"
};

let auth = null;
let db = null;
let storage = null;

if (typeof firebase !== 'undefined') {
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    auth = firebase.auth();
    db = firebase.firestore();
    storage = firebase.storage();
    
    // Explicit Local Auth Persistence for seamless page refresh and session recovery
    if (auth && firebase.auth.Auth.Persistence && firebase.auth.Auth.Persistence.LOCAL) {
      auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch((err) => {
        console.info("Auth persistence status:", err.code);
      });
    }

    db.enablePersistence({ synchronizeTabs: true }).catch((err) => {
      console.info("Firestore persistence status:", err.code);
    });

    console.info("PrimePip Firebase connected:", firebaseConfig.projectId);
  } catch (err) {
    console.error("Firebase init error:", err);
  }
}

// Master Admin Access Definition
const ADMIN_CONFIG = {
  email: "admin@primepip.com",
  masterPassword: "AdminPrimePip2026!"
};

// Seed foundational investment plans in Cloud Firestore if collection is empty
async function seedDefaultPlansIfEmpty() {
  if (!db) return;
  try {
    const snap = await db.collection('plans').limit(1).get();
    if (snap.empty) {
      const defaultTiers = [
        {
          title: "Crypto Algorithmic Staking",
          category: "Cryptocurrency",
          roi_percentage: 1.5,
          duration_days: 14,
          min_amount: 500,
          max_amount: 15000,
          description: "Automated liquidity harvesting across premier decentralized protocols with continuous stop-loss risk mitigation.",
          status: "active",
          created_at: firebase.firestore.FieldValue.serverTimestamp()
        },
        {
          title: "Forex Arbitrage Institutional",
          category: "Forex",
          roi_percentage: 2.2,
          duration_days: 30,
          min_amount: 2500,
          max_amount: 75000,
          description: "Spread capture on G10 cross pairs exploiting microsecond cross-exchange price variations.",
          status: "active",
          created_at: firebase.firestore.FieldValue.serverTimestamp()
        },
        {
          title: "PrimePepe Sticks Growth Fund",
          category: "Hybrid",
          roi_percentage: 3.0,
          duration_days: 45,
          min_amount: 10000,
          max_amount: 250000,
          description: "Flagship institutional portfolio deploying quantitative carry trades, delta-neutral hedging, and private liquidity pools.",
          status: "active",
          created_at: firebase.firestore.FieldValue.serverTimestamp()
        },
        {
          title: "Fixed Capital Preservation",
          category: "Fixed Yield",
          roi_percentage: 0.8,
          duration_days: 60,
          min_amount: 1000,
          max_amount: 50000,
          description: "Conservative sovereign bond and short-term treasury backed allocation structured strictly for principal protection.",
          status: "active",
          created_at: firebase.firestore.FieldValue.serverTimestamp()
        }
      ];

      const batch = db.batch();
      defaultTiers.forEach(plan => {
        const docRef = db.collection('plans').doc();
        batch.set(docRef, plan);
      });
      await batch.commit();
      console.info("Seeded initial market plans in Firestore.");
    }
  } catch (err) {
    console.warn("Plans check notice:", err.message);
  }
}

if (db) {
  seedDefaultPlansIfEmpty();
}

window.firebaseConfig = firebaseConfig;
window.auth = auth;
window.db = db;
window.storage = storage;
window.ADMIN_CONFIG = ADMIN_CONFIG;
window.seedDefaultPlansIfEmpty = seedDefaultPlansIfEmpty;
