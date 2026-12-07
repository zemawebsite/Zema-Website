/**
 * KHALINT MEDIA & PRINTS - FIREBASE CONFIGURATION & INITIALIZATION (firebase-config.js)
 * 
 * Provides Firebase Auth, Firestore Database, and Storage initializations.
 * Includes graceful fallback mock store for offline testing.
 */

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDq1DspfXqmMg5Ee-GKeyZsYvbX5olRBIQ",
    authDomain: "khalint-prints.firebaseapp.com",
    projectId: "khalint-prints",
    storageBucket: "khalint-prints.firebasestorage.app",
    messagingSenderId: "917311634651",
    appId: "1:917311634651:web:5000376ab7879d6e7620fe",
    measurementId: "G-TLKCZWXQEG"
};

// Initialize Firebase App, Auth, Firestore & Storage
let firebaseApp = null;
let firebaseAuth = null;
let firebaseDb = null;
let firebaseStorage = null;

if (typeof firebase !== 'undefined') {
    try {
        if (!firebase.apps.length) {
            firebaseApp = firebase.initializeApp(firebaseConfig);
        } else {
            firebaseApp = firebase.app();
        }
        firebaseAuth = firebase.auth();
        firebaseDb = firebase.firestore();
        firebaseStorage = firebase.storage();
        console.log("🔥 Khalint Firebase Connected:", firebaseConfig.projectId);
    } catch (err) {
        console.warn("Firebase initialization notice:", err.message);
    }
}

const isFirebaseConfigured = true;

// Global Khalint App State & Local Storage Fallback Store
const KhalintStore = (function() {
    const STORAGE_KEY_USER = 'khalint_active_user';
    const STORAGE_KEY_ORDERS = 'khalint_orders_data';
    const STORAGE_KEY_CHATS = 'khalint_chats_data';

    // Mock initial demo user
    const defaultUser = {
        uid: "usr_demo_101",
        fullName: "Jane Doe",
        email: "jane@example.com",
        phone: "+2348012345678",
        role: "customer",
        companyName: "Acme Enterprise",
        deliveryAddresses: [
            { id: "addr_1", title: "Headquarters", address: "14 Broad Street, Marina, Lagos", isDefault: true }
        ]
    };

    // Initial demo orders
    const defaultOrders = [
        {
            orderId: "KHL-2026-0891",
            customerUid: "usr_demo_101",
            productName: "Standard Business Cards",
            quantity: 500,
            size: "Standard (3.5\" x 2.0\")",
            paperStock: "300gsm Matte Art Card",
            finishing: ["Spot UV Coating", "Matte Lamination"],
            totalAmount: 24500,
            status: "in_production", // received | in_production | finishing | ready | dispatched
            paymentStatus: "Paid via Paystack",
            paymentRef: "PST-987123-KHL",
            createdAt: "2026-08-27T14:30:00Z",
            artworkFile: "acme_business_card_front_back.pdf",
            timeline: [
                { stage: "received", title: "Order Received", time: "2026-08-27 14:30", done: true },
                { stage: "in_production", title: "In Production / Press", time: "2026-08-27 16:15", done: true, current: true },
                { stage: "finishing", title: "Finishing & Coating", time: "Pending", done: false },
                { stage: "ready", title: "Ready for Pickup / Dispatch", time: "Pending", done: false },
                { stage: "dispatched", title: "Delivered", time: "Pending", done: false }
            ]
        },
        {
            orderId: "KHL-2026-0742",
            customerUid: "usr_demo_101",
            productName: "Flex Banners & SAV Vinyl",
            quantity: 2,
            size: "6ft x 4ft (24 sq ft)",
            paperStock: "Heavy Duty Flex Banner",
            finishing: ["Eyelets & Grommets"],
            totalAmount: 46800,
            status: "ready",
            paymentStatus: "Paid via Bank Transfer",
            paymentRef: "TRF-881290-KHL",
            createdAt: "2026-08-20T10:15:00Z",
            artworkFile: "launch_event_banner.ai",
            timeline: [
                { stage: "received", title: "Order Received", time: "2026-08-20 10:15", done: true },
                { stage: "in_production", title: "In Production", time: "2026-08-21 09:00", done: true },
                { stage: "finishing", title: "Finishing & Grommets", time: "2026-08-21 14:00", done: true },
                { stage: "ready", title: "Ready for Dispatch", time: "2026-08-22 08:30", done: true, current: true },
                { stage: "dispatched", title: "Delivered", time: "Pending", done: false }
            ]
        }
    ];

    function getUser() {
        const stored = localStorage.getItem(STORAGE_KEY_USER);
        return stored ? JSON.parse(stored) : null;
    }

    function setUser(userObj) {
        if (userObj) {
            localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(userObj));
        } else {
            localStorage.removeItem(STORAGE_KEY_USER);
        }
    }

    function getOrders() {
        const stored = localStorage.getItem(STORAGE_KEY_ORDERS);
        return stored ? JSON.parse(stored) : [];
    }

    function saveOrder(newOrder) {
        const orders = getOrders();
        orders.unshift(newOrder);
        localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(orders));
    }

    function getOrderById(orderId) {
        return getOrders().find(o => o.orderId === orderId);
    }

    return {
        getUser: getUser,
        setUser: setUser,
        getOrders: getOrders,
        saveOrder: saveOrder,
        getOrderById: getOrderById
    };
})();
