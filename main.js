import { auth, db, ref, onValue, get, update } from './firebase-config.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { showToast, initAdsScroll, showLoading, setupPWA, installApp } from './utils.js';
import { signUp, signIn, logOut, getUserData, updateUserProfile } from './auth.js';
import { addProduct, updateProduct, deleteProduct, listenToProducts, toggleLike, renderProducts, loadUserProducts, renderMyListings, openEditModal, closeEditModal, handleEditImageUpload, removeEditImage, deleteListing, getAllProducts, setAllProducts, getCurrentEditProductId, getCurrentEditImageBase64 } from './products.js';
import { addToCart, listenToCart, removeFromCart, updateCartQuantity, renderCart, updateQuantity, removeItem, toggleCart, handleAddToCart } from './cart.js';
import { loadAffiliateData, copyReferralLink, submitWithdrawal } from './affiliate.js';
import { selectColor, handleHeroImage, removeHeroImage, updatePreview, publishWebsite, copySiteLink, loadMyWebsites, deleteWebsite, handleSiteParam } from './builder.js';

// Global state
let currentUser = null;
let userData = null;
let allProducts = [];
let cartItems = [];
let currentProductImageBase64 = null;
let currentAvatarBase64 = null;
let userLikes = [];
let isGuestMode = false;
let currentCategory = 'all';

// Expose functions to window for inline onclick handlers
window.showToast = showToast;
window.installApp = installApp;
window.signUp = signUp;
window.signIn = signIn;
window.logOut = logOut;
window.getUserData = getUserData;
window.updateUserProfile = updateUserProfile;
window.addProduct = addProduct;
window.updateProduct = updateProduct;
window.deleteProduct = deleteProduct;
window.listenToProducts = listenToProducts;
window.toggleLike = toggleLike;
window.addToCart = addToCart;
window.listenToCart = listenToCart;
window.removeFromCart = removeFromCart;
window.updateCartQuantity = updateCartQuantity;
window.copyReferralLink = copyReferralLink;
window.submitWithdrawal = submitWithdrawal;
window.deleteListing = deleteListing;
window.openEditModal = (productId) => openEditModal(productId, allProducts);
window.closeEditModal = closeEditModal;
window.handleEditImageUpload = handleEditImageUpload;
window.removeEditImage = removeEditImage;
window.handleImageUpload = handleImageUpload;
window.removeProductImage = removeProductImage;
window.handleAvatarUpload = handleAvatarUpload;
window.logout = async () => { await logOut(); showToast('Logged out'); };
window.showPage = showPage;
window.showAuthPage = showAuthPage;
window.searchProducts = searchProducts;
window.filterCategory = filterCategory;
window.handleLike = handleLike;
window.handleAddToCart = (productId) => handleAddToCart(productId, allProducts, currentUser);
window.toggleCart = () => toggleCart(currentUser);
window.updateQuantity = updateQuantity;
window.removeItem = removeItem;
window.selectColor = selectColor;
window.handleHeroImage = handleHeroImage;
window.removeHeroImage = removeHeroImage;
window.updatePreview = updatePreview;
window.publishWebsite = () => publishWebsite(currentUser);
window.copySiteLink = copySiteLink;
window.deleteWebsite = deleteWebsite;
window.requireAuthFor = requireAuthFor;
window.continueAsGuest = continueAsGuest;

function updateUIForAuth(user) {
    currentUser = user;
    const guestBanner = document.getElementById('guestBanner');
    const loginNavBtn = document.getElementById('loginNavBtn');
    const userAvatar = document.getElementById('userAvatar');
    if (user) {
        isGuestMode = false;
        guestBanner.style.display = 'none';
        loginNavBtn.style.display = 'none';
        userAvatar.style.display = 'block';
        document.getElementById('authPages').classList.add('hidden');
        document.getElementById('mainApp').classList.remove('hidden');
        document.getElementById('adsScroll').style.display = 'block';
        document.getElementById('adsScroll').style.marginTop = '70px';
        showPage('home');
        loadUserData();
        loadCart();
        loadUserLikes();
        loadUserProducts(currentUser, (productIds) => {
            const myProducts = allProducts.filter(p => productIds.includes(p.id));
            renderMyListings(myProducts);
        });
        loadAffiliateData(currentUser);
        loadMyWebsites(currentUser);
    } else {
        isGuestMode = true;
        guestBanner.style.display = 'flex';
        loginNavBtn.style.display = 'flex';
        userAvatar.style.display = 'none';
        document.getElementById('authPages').classList.add('hidden');
        document.getElementById('mainApp').classList.remove('hidden');
        document.getElementById('adsScroll').style.display = 'block';
        document.getElementById('adsScroll').style.marginTop = '0';
        showPage('home');
    }
}

function requireAuthFor(page) {
    if (!currentUser) { showToast('Please login to access this'); showAuthPage('login'); sessionStorage.setItem('intendedPage', page); }
    else { showPage(page); if (page === 'affiliate') loadAffiliateData(currentUser); if (page === 'builder') { updatePreview(); loadMyWebsites(currentUser); } }
}

function continueAsGuest() {
    document.getElementById('authPages').classList.add('hidden');
    document.getElementById('mainApp').classList.remove('hidden');
    document.getElementById('guestBanner').style.display = 'flex';
    showPage('home');
}

async function loadUserData() {
    if (!currentUser) return;
    const result = await getUserData(currentUser.uid);
    if (result.success) {
        userData = result.data;
        document.getElementById('profileName').textContent = userData.displayName;
        document.getElementById('profileEmail').textContent = currentUser.email;
        document.getElementById('editName').value = userData.displayName || '';
        document.getElementById('editPhone').value = userData.phone || '';
        document.getElementById('editLocation').value = userData.location || '';
        if (userData.avatar) {
            document.getElementById('userAvatar').src = userData.avatar;
            document.getElementById('profileAvatar').src = userData.avatar;
            currentAvatarBase64 = userData.avatar;
        } else {
            document.getElementById('userAvatar').src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(userData.displayName || 'User') + '&background=4F8CFF&color=fff&size=80';
            document.getElementById('profileAvatar').src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(userData.displayName || 'User') + '&background=4F8CFF&color=fff&size=200';
        }
    }
}

async function loadUserLikes() {
    if (!currentUser) return;
    const likesRef = ref(db, `likes`);
    onValue(likesRef, (snapshot) => {
        const likes = [];
        snapshot.forEach((productSnap) => { productSnap.forEach((userSnap) => { if (userSnap.key === currentUser.uid) likes.push(productSnap.key); }); });
        userLikes = likes;
        renderProducts(allProducts, currentUser, userLikes);
    });
}

function loadProducts() {
    listenToProducts((newProducts) => {
        allProducts = newProducts;
        setAllProducts(newProducts);
        renderProducts(allProducts, currentUser, userLikes);
        if (currentUser) loadUserProducts(currentUser, (productIds) => {
            const myProducts = allProducts.filter(p => productIds.includes(p.id));
            renderMyListings(myProducts);
        });
    });
}

function loadCart() {
    listenToCart((items) => {
        cartItems = items;
        renderCart();
    });
}

function handleImageUpload(input) {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 1024 * 1024) { showToast('Image too large. Max 1MB.'); return; }
    const reader = new FileReader();
    reader.onload = (e) => {
        currentProductImageBase64 = e.target.result;
        document.getElementById('imagePreview').src = currentProductImageBase64;
        document.getElementById('imagePreview').classList.add('show');
        document.getElementById('uploadPlaceholder').classList.add('hidden');
        document.getElementById('imageUpload').classList.add('has-image');
        document.getElementById('removeImage').style.display = 'flex';
    };
    reader.readAsDataURL(file);
}

function removeProductImage() {
    currentProductImageBase64 = null;
    document.getElementById('productImage').value = '';
    document.getElementById('imagePreview').src = '';
    document.getElementById('imagePreview').classList.remove('show');
    document.getElementById('uploadPlaceholder').classList.remove('hidden');
    document.getElementById('imageUpload').classList.remove('has-image');
    document.getElementById('removeImage').style.display = 'none';
}

function handleAvatarUpload(input) {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 500 * 1024) { showToast('Max 500KB for profile picture'); return; }
    const reader = new FileReader();
    reader.onload = async (e) => {
        currentAvatarBase64 = e.target.result;
        document.getElementById('profileAvatar').src = currentAvatarBase64;
        document.getElementById('userAvatar').src = currentAvatarBase64;
        await updateUserProfile({ avatar: currentAvatarBase64 });
        showToast('Profile picture updated');
    };
    reader.readAsDataURL(file);
}

function showPage(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
    const pageEl = document.getElementById(page + 'Page');
    if (pageEl) {
        pageEl.classList.remove('hidden');
        if (page === 'affiliate' && currentUser) loadAffiliateData(currentUser);
        if (page === 'builder') { updatePreview(); if (currentUser) loadMyWebsites(currentUser); }
    }
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    document.querySelectorAll('.bottom-nav-item').forEach(b => b.classList.remove('active'));
    const navMap = { home: 'navHome', sell: 'navSell', affiliate: 'navAffiliate', profile: 'navProfile', builder: 'navBuilder' };
    const bottomMap = { home: 'bottomHome', sell: 'bottomSell', affiliate: 'bottomAffiliate', profile: 'bottomProfile', builder: 'bottomBuilder' };
    if (navMap[page]) document.getElementById(navMap[page])?.classList.add('active');
    if (bottomMap[page]) document.getElementById(bottomMap[page])?.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showAuthPage(page) {
    document.getElementById('authPages').classList.remove('hidden');
    document.getElementById('mainApp').classList.add('hidden');
    document.querySelectorAll('#authPages > div').forEach(p => p.classList.add('hidden'));
    const authPageEl = document.getElementById(page + 'Page');
    if (authPageEl) authPageEl.classList.remove('hidden');
    const urlParams = new URLSearchParams(window.location.search);
    const refParam = urlParams.get('ref');
    if (refParam && page === 'signup') document.getElementById('signupRefCode').value = refParam;
}

function searchProducts(term) {
    const filtered = allProducts.filter(p => p.title.toLowerCase().includes(term.toLowerCase()) || p.category.toLowerCase().includes(term.toLowerCase()));
    renderProducts(filtered, currentUser, userLikes);
}

function filterCategory(category, btn) {
    currentCategory = category;
    document.querySelectorAll('.category-chip').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    if (category === 'all') renderProducts(allProducts, currentUser, userLikes);
    else renderProducts(allProducts.filter(p => p.category === category), currentUser, userLikes);
}

function handleLike(productId, btn) {
    if (!currentUser) { showToast('Please login to like'); showAuthPage('login'); return; }
    toggleLike(productId).then(result => {
        if (result.success) {
            if (result.liked) btn.classList.add('liked'); else btn.classList.remove('liked');
            loadUserLikes();
        } else showToast(result.error);
    });
}

// Event Listeners
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('loginBtn');
    btn.disabled = true; btn.textContent = 'Signing in...';
    const result = await signIn(document.getElementById('loginEmail').value, document.getElementById('loginPassword').value);
    if (!result.success) {
        const errDiv = document.getElementById('loginError');
        errDiv.textContent = result.error; errDiv.classList.add('show');
        btn.disabled = false; btn.textContent = 'Sign In';
    } else {
        const intendedPage = sessionStorage.getItem('intendedPage');
        if (intendedPage) { sessionStorage.removeItem('intendedPage'); showPage(intendedPage); }
    }
});

document.getElementById('signupForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('signupBtn');
    btn.disabled = true; btn.textContent = 'Creating...';
    const refCode = document.getElementById('signupRefCode').value.trim();
    const result = await signUp(document.getElementById('signupEmail').value, document.getElementById('signupPassword').value, document.getElementById('signupName').value, document.getElementById('signupPhone').value, document.getElementById('signupLocation').value, refCode);
    if (!result.success) {
        const errDiv = document.getElementById('signupError');
        errDiv.textContent = result.error; errDiv.classList.add('show');
        btn.disabled = false; btn.textContent = 'Create Account';
    }
});

document.getElementById('sellForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentProductImageBase64) { showToast('Please upload an image'); return; }
    const btn = document.getElementById('publishBtn');
    btn.disabled = true; btn.textContent = 'Publishing...';
    const productData = { title: document.getElementById('productTitle').value, price: parseFloat(document.getElementById('productPrice').value), currency: document.getElementById('productCurrency').value, category: document.getElementById('productCategory').value, description: document.getElementById('productDescription').value, whatsapp: document.getElementById('sellerWhatsApp').value, address: document.getElementById('sellerAddress').value, image: currentProductImageBase64 };
    const result = await addProduct(productData);
    if (result.success) {
        showToast('Product listed!');
        document.getElementById('sellForm').reset();
        removeProductImage();
        showPage('home');
    } else showToast(result.error);
    btn.disabled = false; btn.textContent = 'Publish Listing';
});

document.getElementById('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const result = await updateUserProfile({ displayName: document.getElementById('editName').value, phone: document.getElementById('editPhone').value, location: document.getElementById('editLocation').value, avatar: currentAvatarBase64 });
    if (result.success) { showToast('Profile updated'); loadUserData(); }
    else showToast(result.error);
});

document.getElementById('editProductForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const updatedData = { title: document.getElementById('editTitle').value, price: parseFloat(document.getElementById('editPrice').value), currency: document.getElementById('editCurrency').value, category: document.getElementById('editCategory').value, description: document.getElementById('editDescription').value, whatsapp: document.getElementById('editWhatsapp').value, address: document.getElementById('editAddress').value, image: getCurrentEditImageBase64() || null, updatedAt: Date.now() };
    const result = await updateProduct(getCurrentEditProductId(), updatedData);
    if (result.success) { showToast('Product updated'); closeEditModal(); loadUserProducts(currentUser, (productIds) => { const myProducts = allProducts.filter(p => productIds.includes(p.id)); renderMyListings(myProducts); }); }
    else showToast(result.error);
});

window.addEventListener('scroll', () => {
    const navbar = document.getElementById('navbar');
    if (window.scrollY > 10) navbar.classList.add('scrolled');
    else navbar.classList.remove('scrolled');
});

window.addEventListener('load', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const refParam = urlParams.get('ref');
    if (refParam && !currentUser) sessionStorage.setItem('pendingRefCode', refParam);
});

// Check if viewing a published site BEFORE auth state
if (handleSiteParam()) {
    // Stop here - standalone site is being rendered
} else {
    // Normal app initialization
    onAuthStateChanged(auth, (user) => {
        updateUIForAuth(user);
        if (user) {
            const pendingRef = sessionStorage.getItem('pendingRefCode');
            if (pendingRef) {
                sessionStorage.removeItem('pendingRefCode');
            }
        }
    });

    loadProducts();
    initAdsScroll();
    setupPWA();
}
