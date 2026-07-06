import { auth, db, ref, set, push, query, orderByChild, equalTo, get, update } from './firebase-config.js';
import { friendlyError, showToast, escapeHtml } from './utils.js';

let userReferralCode = null;
let userAffiliateCode = null;

export function getUserReferralCode() { return userReferralCode; }
export function getUserAffiliateCode() { return userAffiliateCode; }

export async function loadAffiliateData(currentUser) {
    if (!currentUser) return;
    try {
        const userSnap = await get(ref(db, 'users/' + currentUser.uid));
        if (!userSnap.exists()) {
            console.log('User data not found for affiliate');
            return;
        }
        const userDataVal = userSnap.val();
        userReferralCode = userDataVal.referralCode || '';
        userAffiliateCode = userDataVal.affiliateCode || '';
        const wallet = userDataVal.wallet || 0;
        const earnings = userDataVal.totalEarnings || 0;
        document.getElementById('walletBalanceDisplay').textContent = '₦' + wallet.toLocaleString();
        document.getElementById('totalEarningsDisplay').textContent = '₦' + earnings.toLocaleString();
        document.getElementById('refCodeDisplay').textContent = userReferralCode || '------';
        const refLink = `${window.location.origin}${window.location.pathname}?ref=${userReferralCode}`;
        document.getElementById('refLinkInput').value = refLink;
        // Load referrals
        const refsSnap = await get(ref(db, 'referrals/' + currentUser.uid));
        let refCount = 0;
        const referralRows = [];
        if (refsSnap.exists()) {
            const refs = refsSnap.val();
            refCount = Object.keys(refs).length;
            for (const [key, val] of Object.entries(refs)) {
                referralRows.push({ user: val.referredUserEmail || 'User', bonus: val.bonusAmount || 200, date: val.timestamp ? new Date(val.timestamp).toLocaleDateString() : 'N/A' });
            }
        }
        document.getElementById('totalReferralsDisplay').textContent = refCount;
        const refBody = document.getElementById('referralHistoryBody');
        if (referralRows.length > 0) {
            refBody.innerHTML = referralRows.map(r => `<tr><td>${escapeHtml(r.user)}</td><td>₦${r.bonus}</td><td>${r.date}</td></tr>`).join('');
        } else refBody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--text-secondary);">No referrals yet</td></tr>';
        // Load withdrawals
        const withdrawalsQuery = query(ref(db, 'withdrawal_requests'), orderByChild('userId'), equalTo(currentUser.uid));
        const withdrawalsSnap = await get(withdrawalsQuery);
        const wBody = document.getElementById('withdrawalHistoryBody');
        if (withdrawalsSnap.exists()) {
            const withdrawals = withdrawalsSnap.val();
            const wRows = Object.values(withdrawals).sort((a,b) => (b.timestamp || 0) - (a.timestamp || 0)).map(w => `<tr><td>₦${(w.amount || 0).toLocaleString()}</td><td>${escapeHtml(w.bankName || '')}</td><td>${escapeHtml(w.accountName || '')}</td><td>${w.timestamp ? new Date(w.timestamp).toLocaleDateString() : 'N/A'}</td><td><span class="status-badge status-${w.status || 'pending'}">${w.status || 'pending'}</span></td></tr>`);
            wBody.innerHTML = wRows.join('');
        } else wBody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--text-secondary);">No withdrawal history yet</td></tr>';
    } catch (error) {
        console.error('Load affiliate data error:', error);
        showToast(friendlyError(error.code, 'Failed to load affiliate data. Please refresh.'));
    }
}

export function copyReferralLink() {
    const input = document.getElementById('refLinkInput');
    input.select();
    try {
        navigator.clipboard.writeText(input.value).then(() => {
            showToast('Referral link copied!');
        }).catch(() => {
            document.execCommand('copy');
            showToast('Referral link copied!');
        });
    } catch (e) {
        document.execCommand('copy');
        showToast('Referral link copied!');
    }
}

export async function submitWithdrawal(currentUser) {
    if (!currentUser) { showToast('Please sign in first'); return; }
    const amount = parseInt(document.getElementById('withdrawAmount').value);
    const accountName = document.getElementById('withdrawAccountName').value.trim();
    const bankName = document.getElementById('withdrawBankName').value.trim();
    const accountNumber = document.getElementById('withdrawAccountNumber').value.trim();
    const errorDiv = document.getElementById('withdrawError');
    errorDiv.textContent = '';
    if (!amount || amount < 5000) { errorDiv.textContent = 'Minimum withdrawal amount is ₦5,000'; return; }
    if (!accountName || !bankName || !accountNumber) { errorDiv.textContent = 'Please fill in all bank details'; return; }
    const userSnap = await get(ref(db, 'users/' + currentUser.uid));
    if (!userSnap.exists()) return;
    const userDataVal = userSnap.val();
    const wallet = userDataVal.wallet || 0;
    if (amount > wallet) { errorDiv.textContent = 'Insufficient balance'; return; }
    const btn = document.getElementById('withdrawSubmitBtn');
    btn.disabled = true; btn.textContent = 'Processing...';
    try {
        const withdrawRef = push(ref(db, 'withdrawal_requests'));
        const withdrawalData = { userId: currentUser.uid, userName: userDataVal.displayName || currentUser.displayName || 'User', userEmail: currentUser.email, amount: amount, accountName: accountName, bankName: bankName, accountNumber: accountNumber, status: 'pending', timestamp: Date.now() };
        await set(withdrawRef, withdrawalData);
        await update(ref(db, 'users/' + currentUser.uid), { wallet: wallet - amount });
        console.log('📧 WITHDRAWAL EMAIL TO: marketcirclekanis1@gmail.com');
        console.log('================================');
        console.log('User Name:', withdrawalData.userName);
        console.log('User Email:', withdrawalData.userEmail);
        console.log('Withdrawal Amount: ₦' + amount.toLocaleString());
        console.log('Account Name:', accountName);
        console.log('Bank Name:', bankName);
        console.log('Account Number:', accountNumber);
        console.log('Date:', new Date().toLocaleString());
        console.log('================================');
        showToast('Withdrawal request submitted!');
        document.getElementById('withdrawAmount').value = '';
        document.getElementById('withdrawAccountName').value = '';
        document.getElementById('withdrawBankName').value = '';
        document.getElementById('withdrawAccountNumber').value = '';
        await loadAffiliateData(currentUser);
    } catch (error) { errorDiv.textContent = friendlyError(error.code, 'Failed to submit withdrawal.'); }
    finally { btn.disabled = false; btn.textContent = 'Request Withdrawal'; }
}
