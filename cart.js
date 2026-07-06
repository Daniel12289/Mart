import { auth, db, ref, set, push, onValue, update, remove } from './firebase-config.js';
import { friendlyError, showToast, escapeHtml, formatPrice } from './utils.js';

let cartItems = [];

export function getCartItems() { return cartItems; }

export async function addToCart(product) {
    const user = auth.currentUser;
    if (!user) return { success: false, error: 'Please sign in to add to cart.' };
    try {
        const cartRef = push(ref(db, `carts/${user.uid}`));
        await set(cartRef, { ...product, addedAt: Date.now(), quantity: 1 });
        return { success: true };
    } catch (error) { return { success: false, error: friendlyError(error.code, error.message) }; }
}

export function listenToCart(callback) {
    const user = auth.currentUser;
    if (!user) return;
    const cartRef = ref(db, `carts/${user.uid}`);
    onValue(cartRef, (snapshot) => {
        const items = [];
        snapshot.forEach((child) => items.push({ id: child.key, ...child.val() }));
        callback(items);
        cartItems = items;
        renderCart();
    }, (error) => {
        showToast(friendlyError(error.code, 'Failed to load cart. Please try again.'));
    });
}

export async function removeFromCart(itemId) {
    const user = auth.currentUser;
    if (!user) return { success: false };
    await remove(ref(db, `carts/${user.uid}/${itemId}`));
    return { success: true };
}

export async function updateCartQuantity(itemId, quantity) {
    const user = auth.currentUser;
    if (!user) return { success: false };
    await update(ref(db, `carts/${user.uid}/${itemId}`), { quantity });
    return { success: true };
}

export function renderCart() {
    const container = document.getElementById('cartItems');
    const countEl = document.getElementById('cartCount');
    const totalEl = document.getElementById('cartTotal');
    const badge = document.getElementById('cartBadge');
    const fabBadge = document.getElementById('fabBadge');
    if (!cartItems.length) {
        container.innerHTML = '<p style="text-align: center; padding: 40px; color: var(--text-secondary);">Your cart is empty</p>';
        countEl.textContent = '0'; totalEl.textContent = '';
        badge.style.display = 'none'; fabBadge.style.display = 'none';
        return;
    }
    // Group totals by currency for mixed-currency carts
    const totalsByCurrency = {};
    cartItems.forEach(item => {
        const curr = item.currency || 'USD';
        if (!totalsByCurrency[curr]) totalsByCurrency[curr] = 0;
        totalsByCurrency[curr] += (item.price * item.quantity);
    });
    const totalText = Object.entries(totalsByCurrency).map(([curr, total]) => formatPrice(total, curr)).join(' + ');
    const totalQty = cartItems.reduce((s, i) => s + i.quantity, 0);
    countEl.textContent = totalQty;
    totalEl.textContent = totalText;
    badge.textContent = totalQty; badge.style.display = 'flex';
    fabBadge.textContent = totalQty; fabBadge.style.display = 'flex';
    container.innerHTML = cartItems.map(item => `<div class="cart-item">
        <img src="${item.image}" class="cart-item-image" onerror="this.src='https://ui-avatars.com/api/?name=P&background=4F8CFF&color=fff&size=100'">
        <div class="cart-item-details">
            <div class="cart-item-title">${escapeHtml(item.title)}</div>
            <div class="cart-item-price">${formatPrice(item.price, item.currency)} <span style="color:var(--text-muted);font-size:12px;font-weight:500">(${item.quantity}x)</span></div>
            <div style="display: flex; justify-content: space-between;">
                <div class="quantity-control">
                    <button class="qty-btn" onclick="window.updateQuantity('${item.id}', -1)">−</button>
                    <span style="font-weight: 700; min-width: 20px; text-align: center;">${item.quantity}</span>
                    <button class="qty-btn" onclick="window.updateQuantity('${item.id}', 1)">+</button>
                </div>
                <span class="remove-item" onclick="window.removeItem('${item.id}')">Remove</span>
            </div>
        </div>
    </div>`).join('');
}

export async function updateQuantity(itemId, change) {
    const item = cartItems.find(i => i.id === itemId);
    if (!item) return;
    const newQty = item.quantity + change;
    if (newQty < 1) return;
    await updateCartQuantity(itemId, newQty);
}

export async function removeItem(itemId) {
    await removeFromCart(itemId);
    showToast('Item removed');
}

export function toggleCart(currentUser) {
    if (!currentUser) { showToast('Please login to view cart'); return false; }
    document.getElementById('cartOverlay').classList.toggle('active');
    document.getElementById('cartSidebar').classList.toggle('active');
    return true;
}

export async function handleAddToCart(productId, allProducts, currentUser) {
    if (!currentUser) { showToast('Login to add to cart'); return; }
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;
    const result = await addToCart({ productId: product.id, title: product.title, price: product.price, currency: product.currency, image: product.image, sellerId: product.sellerId });
    if (result.success) { showToast('Added to cart!'); toggleCart(currentUser); }
    else showToast(result.error);
}
