import { auth, db, ref, set, push, onValue, query, orderByChild, get, update, remove } from './firebase-config.js';
import { friendlyError, showToast, escapeHtml, formatPrice, showLoading } from './utils.js';

let allProducts = [];
let userLikes = [];

export function getAllProducts() { return allProducts; }
export function setAllProducts(products) { allProducts = products; }

export async function addProduct(productData) {
    const user = auth.currentUser;
    if (!user) return { success: false, error: 'Please sign in to list products.' };
    try {
        const productRef = push(ref(db, 'products'));
        await set(productRef, { ...productData, sellerId: user.uid, sellerName: user.displayName || 'Anonymous', createdAt: Date.now(), status: 'active', likes: 0 });
        await set(ref(db, `userProducts/${user.uid}/${productRef.key}`), true);
        return { success: true, productId: productRef.key };
    } catch (error) { return { success: false, error: friendlyError(error.code, error.message) }; }
}

export async function updateProduct(productId, updatedData) {
    try { await update(ref(db, `products/${productId}`), updatedData); return { success: true }; }
    catch (error) { return { success: false, error: friendlyError(error.code, error.message) }; }
}

export async function deleteProduct(productId) {
    const user = auth.currentUser;
    if (!user) return { success: false, error: 'Please sign in first.' };
    try {
        await remove(ref(db, `products/${productId}`));
        await remove(ref(db, `userProducts/${user.uid}/${productId}`));
        await remove(ref(db, `likes/${productId}`));
        return { success: true };
    } catch (error) { return { success: false, error: friendlyError(error.code, error.message) }; }
}

export function listenToProducts(callback) {
    showLoading();
    const productsRef = query(ref(db, 'products'), orderByChild('createdAt'));
    onValue(productsRef, (snapshot) => {
        const list = [];
        snapshot.forEach((child) => { list.unshift({ id: child.key, ...child.val() }); });
        callback(list);
        allProducts = list;
    }, (error) => {
        console.error('Products load error:', error);
        showToast(friendlyError(error.code, 'Failed to load products. Please check your connection.'));
    });
}

export async function toggleLike(productId) {
    const user = auth.currentUser;
    if (!user) return { success: false, error: 'Please sign in to like products.' };
    try {
        const likeRef = ref(db, `likes/${productId}/${user.uid}`);
        const snapshot = await get(likeRef);
        if (snapshot.exists()) {
            await remove(likeRef);
            const currentLikes = (await get(ref(db, `products/${productId}/likes`))).val() || 0;
            await update(ref(db, `products/${productId}`), { likes: currentLikes - 1 });
            return { success: true, liked: false };
        } else {
            await set(likeRef, { timestamp: Date.now() });
            const currentLikes = (await get(ref(db, `products/${productId}/likes`))).val() || 0;
            await update(ref(db, `products/${productId}`), { likes: currentLikes + 1 });
            return { success: true, liked: true };
        }
    } catch (error) { return { success: false, error: friendlyError(error.code, error.message) }; }
}

export function renderProducts(productsToRender, currentUser, userLikesList) {
    userLikes = userLikesList || [];
    const grid = document.getElementById('productsGrid');
    if (!productsToRender.length) {
        grid.innerHTML = '<p style="text-align: center; grid-column: 1/-1; padding: 40px; color: var(--text-secondary);">No products found. Be the first to sell!</p>';
        return;
    }
    grid.innerHTML = productsToRender.map(product => {
        const isLiked = userLikes.includes(product.id);
        const whatsappNum = product.whatsapp?.replace(/[^0-9]/g, '') || '';
        const message = encodeURIComponent(`Hi! I'm interested in "${product.title}" for ${formatPrice(product.price, product.currency)}. Is it available?`);
        const whatsappLink = whatsappNum ? `https://wa.me/${whatsappNum}?text=${message}` : '#';
        const priceDisplay = formatPrice(product.price, product.currency);
        const rating = (product.rating || (Math.random() * 2 + 3)).toFixed(1);
        const stock = Math.floor(Math.random() * 20) + 1;
        return `<div class="product-card">
            <div class="product-image-container">
                <img src="${product.image || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(product.title?.substring(0,2) || 'P') + '&background=4F8CFF&color=fff&size=400'}" alt="${escapeHtml(product.title)}" class="product-image" loading="lazy">
                <span class="product-badge">${escapeHtml(product.category)}</span>
                <button class="like-btn ${isLiked ? 'liked' : ''}" onclick="event.stopPropagation(); window.handleLike('${product.id}', this)">
                    <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                </button>
            </div>
            <div class="product-info">
                <h3 class="product-title">${escapeHtml(product.title)}</h3>
                <div class="product-price">${priceDisplay}</div>
                <div class="product-meta">
                    <span class="rating">⭐ ${rating}</span>
                    <span class="stock-badge">${stock} left</span>
                </div>
                <div class="action-buttons">
                    <button class="btn-cart" onclick="event.stopPropagation(); window.handleAddToCart('${product.id}')">🛒 Cart</button>
                    ${whatsappNum ? `<a href="${whatsappLink}" target="_blank" class="btn-contact">💬 Chat</a>` : '<button class="btn-contact" disabled style="opacity:0.5; cursor:not-allowed;">No Chat</button>'}
                </div>
            </div>
        </div>`;
    }).join('');
}

export function loadUserProducts(currentUser, callback) {
    if (!currentUser) return;
    const userProductsRef = ref(db, `userProducts/${currentUser.uid}`);
    onValue(userProductsRef, (snapshot) => {
        const productIds = [];
        snapshot.forEach((child) => productIds.push(child.key));
        callback(productIds);
    });
}

export function renderMyListings(products) {
    const container = document.getElementById('myListingsContainer');
    if (!products.length) { container.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 20px;">You haven't listed any products yet.</p>'; return; }
    container.innerHTML = products.map(product => `<div class="listing-item">
        <img src="${product.image || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(product.title?.substring(0,2) || 'P') + '&background=4F8CFF&color=fff&size=100'}" class="listing-image">
        <div class="listing-info">
            <div class="listing-title">${escapeHtml(product.title)}</div>
            <div class="listing-price">${formatPrice(product.price, product.currency)}</div>
            <div class="listing-meta">${escapeHtml(product.category)} • ${new Date(product.createdAt).toLocaleDateString()}</div>
        </div>
        <div class="listing-actions">
            <button class="edit-btn" onclick="window.openEditModal('${product.id}')">Edit</button>
            <button class="delete-btn" onclick="window.deleteListing('${product.id}')">Delete</button>
        </div>
    </div>`).join('');
}

let currentEditProductId = null;
let currentEditImageBase64 = null;

export function openEditModal(productId, allProducts) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;
    currentEditProductId = productId;
    document.getElementById('editTitle').value = product.title;
    document.getElementById('editPrice').value = product.price;
    document.getElementById('editCurrency').value = product.currency || 'USD';
    document.getElementById('editCategory').value = product.category;
    document.getElementById('editDescription').value = product.description;
    document.getElementById('editWhatsapp').value = product.whatsapp || '';
    document.getElementById('editAddress').value = product.address || '';
    currentEditImageBase64 = product.image || null;
    if (currentEditImageBase64) {
        document.getElementById('editImagePreview').src = currentEditImageBase64;
        document.getElementById('editImagePreview').classList.add('show');
        document.getElementById('editUploadPlaceholder').classList.add('hidden');
        document.getElementById('editImageUpload').classList.add('has-image');
        document.getElementById('editRemoveImage').style.display = 'flex';
    } else {
        document.getElementById('editImagePreview').classList.remove('show');
        document.getElementById('editUploadPlaceholder').classList.remove('hidden');
        document.getElementById('editImageUpload').classList.remove('has-image');
        document.getElementById('editRemoveImage').style.display = 'none';
    }
    document.getElementById('editModal').classList.add('active');
}

export function closeEditModal() { document.getElementById('editModal').classList.remove('active'); }

export function handleEditImageUpload(input) {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 1024 * 1024) { showToast('Image too large. Max 1MB.'); return; }
    const reader = new FileReader();
    reader.onload = (e) => {
        currentEditImageBase64 = e.target.result;
        document.getElementById('editImagePreview').src = currentEditImageBase64;
        document.getElementById('editImagePreview').classList.add('show');
        document.getElementById('editUploadPlaceholder').classList.add('hidden');
        document.getElementById('editImageUpload').classList.add('has-image');
        document.getElementById('editRemoveImage').style.display = 'flex';
    };
    reader.readAsDataURL(file);
}

export function removeEditImage() {
    currentEditImageBase64 = null;
    document.getElementById('editProductImage').value = '';
    document.getElementById('editImagePreview').src = '';
    document.getElementById('editImagePreview').classList.remove('show');
    document.getElementById('editUploadPlaceholder').classList.remove('hidden');
    document.getElementById('editImageUpload').classList.remove('has-image');
    document.getElementById('editRemoveImage').style.display = 'none';
}

export async function deleteListing(productId) {
    if (confirm('Are you sure you want to delete this product?')) {
        const result = await deleteProduct(productId);
        if (result.success) { showToast('Product deleted'); }
        else showToast(result.error);
    }
}

export function getCurrentEditProductId() { return currentEditProductId; }
export function getCurrentEditImageBase64() { return currentEditImageBase64; }
