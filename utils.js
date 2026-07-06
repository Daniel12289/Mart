import { auth } from './firebase-config.js';

/* ===== FRIENDLY ERROR MESSAGES ===== */
export function friendlyError(errorCode, defaultMsg) {
    const map = {
        'auth/user-not-found': 'No account found with this email. Please sign up first.',
        'auth/wrong-password': 'Incorrect password. Please try again.',
        'auth/invalid-email': 'Please enter a valid email address.',
        'auth/email-already-in-use': 'This email is already registered. Try signing in instead.',
        'auth/weak-password': 'Password is too weak. Use at least 6 characters.',
        'auth/invalid-credential': 'Invalid email or password. Please check and try again.',
        'auth/too-many-requests': 'Too many failed attempts. Please wait a moment and try again.',
        'auth/network-request-failed': 'Connection error. Please check your internet and try again.',
        'auth/user-disabled': 'This account has been disabled. Contact support for help.',
        'auth/requires-recent-login': 'Please sign in again to complete this action.',
        'auth/invalid-verification-code': 'Invalid verification code. Please try again.',
        'auth/invalid-verification-id': 'Verification failed. Please restart the process.',
        'auth/popup-closed-by-user': 'Sign-in was cancelled. Please try again.',
        'auth/cancelled-popup-request': 'Sign-in popup was closed. Please try again.',
        'auth/popup-blocked': 'Popup was blocked. Please allow popups for this site.',
        'auth/operation-not-allowed': 'This sign-in method is not enabled. Contact support.',
        'auth/account-exists-with-different-credential': 'An account already exists with this email using a different sign-in method.',
        'auth/timeout': 'Request timed out. Please check your connection and try again.',
        'auth/internal-error': 'Something went wrong on our end. Please try again later.',
        'PERMISSION_DENIED': 'You don\'t have permission to do this. Please sign in.',
        'NETWORK_ERROR': 'Network error. Please check your internet connection.',
        'DISCONNECTED': 'You appear to be offline. Please check your connection.'
    };
    return map[errorCode] || map[defaultMsg] || defaultMsg || 'Something went wrong. Please try again.';
}

let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; });

export async function installApp() {
    if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') showToast('App installed!');
        deferredPrompt = null;
    } else showToast('Add to home screen manually.');
}

export function initAdsScroll() {
    const track = document.getElementById('adsTrack');
    const ads = [
        { type: 'product', icon: '📱', title: 'Latest Smartphones', discount: '-20%' },
        { type: 'product', icon: '👗', title: 'Summer Fashion Sale', discount: 'Up to 50%' },
        { type: 'product', icon: '⌚', title: 'Smart Watches', discount: 'Limited Offer' },
        { type: 'install', icon: '📲', title: 'Get the App', description: 'Install Quinzo on your phone' }
    ];
    const duplicated = [...ads, ...ads, ...ads, ...ads];
    track.innerHTML = duplicated.map(ad => {
        if (ad.type === 'install') {
            return `<div class="ad-card" style="background: linear-gradient(135deg, #FF9800, #FF5722); color: white;"><div class="ad-icon">${ad.icon}</div><div class="ad-title">${ad.title}</div><div style="font-size: 13px; opacity: 0.9;">${ad.description}</div><button class="install-btn" onclick="installApp()">Install Now</button></div>`;
        } else {
            return `<div class="ad-card"><div class="ad-icon">${ad.icon}</div><div class="ad-title">${ad.title}</div><div class="ad-discount">${ad.discount}</div><small style="color: var(--primary); font-weight: 600; margin-top: 6px;">Shop now →</small></div>`;
        }
    }).join('');
}

export function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

export function showLoading() {
    const grid = document.getElementById('productsGrid');
    const skeletonCount = window.innerWidth > 1024 ? 8 : (window.innerWidth > 640 ? 6 : 4);
    let skeletonHTML = '';
    for (let i = 0; i < skeletonCount; i++) {
        skeletonHTML += `<div class="skeleton-card"><div class="skeleton-image"></div><div class="skeleton-content"><div class="skeleton-line"></div><div class="skeleton-line short"></div></div></div>`;
    }
    grid.innerHTML = `<div class="loading-container" style="grid-column: 1 / -1;"><div class="loading-spinner"></div><div class="loading-text">Loading amazing products...</div></div><div class="skeleton-grid" style="display: contents;">${skeletonHTML}</div>`;
}

export function formatPrice(price, currency) {
    const symbol = currency === 'NGN' ? '₦' : '$';
    return symbol + price.toFixed(2);
}

export function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) { if (m === '&') return '&amp;'; if (m === '<') return '&lt;'; if (m === '>') return '&gt;'; return m; });
}

export function setupPWA() {
    const swCode = `self.addEventListener('install', event => { self.skipWaiting(); }); self.addEventListener('fetch', event => { event.respondWith(fetch(event.request)); });`;
    const swBlob = new Blob([swCode], { type: 'application/javascript' });
    const swUrl = URL.createObjectURL(swBlob);
    navigator.serviceWorker.register(swUrl).then(reg => console.log('SW registered')).catch(err => console.log('SW failed', err));
    const manifest = { name: "Quinzo", short_name: "Quinzo", start_url: ".", display: "standalone", background_color: "#4F8CFF", theme_color: "#4F8CFF", icons: [{ src: "https://ui-avatars.com/api/?name=Q&background=4F8CFF&color=fff&size=192", sizes: "192x192", type: "image/png" }, { src: "https://ui-avatars.com/api/?name=Q&background=4F8CFF&color=fff&size=512", sizes: "512x512", type: "image/png" }] };
    const manifestBlob = new Blob([JSON.stringify(manifest)], { type: 'application/json' });
    const manifestUrl = URL.createObjectURL(manifestBlob);
    document.querySelector('#manifest-placeholder').setAttribute('href', manifestUrl);
}
